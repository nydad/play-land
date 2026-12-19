// Local HTTP preview, using the same SQL and request handler as the hosted Worker.
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFile, readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import worker from './worker.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const sql=new DatabaseSync(':memory:');
for(const name of (await readdir('drizzle')).filter(n=>n.endsWith('.sql')).sort()){
  sql.exec(await readFile('drizzle/'+name,'utf8'));
}
const DB={
  prepare(query){
    return {bind(...args){
      const stmt=sql.prepare(query);
      return {run(){return {results:stmt.all(...args)}}};
    }};
  },
  async batch(stmts){
    sql.exec('BEGIN');
    try{const r=stmts.map(s=>s.run());sql.exec('COMMIT');return r}
    catch(e){sql.exec('ROLLBACK');throw e}
  }
};
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2',txt:'text/plain'};
const ASSETS={async fetch(req){
  const pathname=new URL(req.url).pathname;
  const route=pathname==='/'?'/index.html':pathname;
  if(!/^\/(?:assets\/)?[\w-]+\.[\w]+$/.test(route))return new Response(null,{status:404});
  try{
    const data=await readFile('dist/client'+route);
    return new Response(data,{headers:{'Content-Type':types[route.split('.').pop()]||'application/octet-stream','Cache-Control':'no-cache'}});
  }catch{return new Response(null,{status:404})}
}};
const port=Number(process.env.PORT||4178);
const host=process.env.HOST||'127.0.0.1';
createServer(async(req,res)=>{
  try{
    const parts=[];let n=0;
    for await(const chunk of req){
      if((n+=chunk.length)>512){res.writeHead(413).end();return}
      parts.push(chunk);
    }
    const request=new Request('http://'+req.headers.host+req.url,{
      headers:req.headers,method:req.method,body:parts.length?Buffer.concat(parts):undefined
    });
    const result=await worker.fetch(request,{DB,ASSETS});
    res.writeHead(result.status,Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  }catch(e){console.error(e.message);res.writeHead(500).end()}
}).listen(port,host,()=>console.log('http://'+host+':'+port+'/'));
