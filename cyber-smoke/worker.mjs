// Each tab owns an unguessable session key. Other visitors receive only a public numeric id.
// Heartbeats and the most recent gesture expire together. No free-form content is accepted.
const rooms=new Set(['scene','sea','pacific','vinyl','forest','snow']);
const actions=new Set(['','light','puff','ring','out','flick','say0','say1','say2','say3','say4','say5']);
const response=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store'}});
const maxAge=22000;
const upsert=`INSERT INTO visitors(session_key,room,epoch,seq,action,event_ms,lit,seen_ms)
  VALUES(?,?,?,?,?,?,?,?)
  ON CONFLICT(session_key) DO UPDATE SET
    room=excluded.room,epoch=excluded.epoch,seq=excluded.seq,action=excluded.action,
    event_ms=CASE WHEN excluded.seq>visitors.seq OR excluded.epoch>visitors.epoch THEN excluded.event_ms ELSE visitors.event_ms END,
    lit=excluded.lit,seen_ms=excluded.seen_ms
  WHERE excluded.epoch>visitors.epoch OR (excluded.epoch=visitors.epoch AND
    (excluded.seq>visitors.seq OR (excluded.seq=visitors.seq AND excluded.seen_ms-visitors.seen_ms>=6000)))`;
async function presence(req,db){
  if(req.method!=='POST')return response({error:'method'},405);
  const origin=req.headers.get('origin');
  if((origin&&origin!==new URL(req.url).origin)||req.headers.get('sec-fetch-site')==='cross-site')return response({error:'origin'},403);
  if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return response({error:'format'},415);
  if(Number(req.headers.get('content-length'))>512)return response({error:'size'},413);
  let packet;
  try{
    const text=await req.text();
    if(text.length>512)return response({error:'size'},413);
    packet=JSON.parse(text);
  }catch{return response({error:'json'},400)}
  const {key,room,seq,action,lit,epoch,leave}=packet||{};
  if(typeof key!=='string'||!/^[0-9a-f]{32}$/.test(key)||!rooms.has(room))return response({error:'session'},400);
  if(leave===true){
    await db.prepare('DELETE FROM visitors WHERE session_key=? AND room=?').bind(key,room).run();
    return response({ok:true});
  }
  if(!actions.has(action)||typeof lit!=='boolean'||![seq,epoch].every(v=>Number.isSafeInteger(v)&&v>=0))
    return response({error:'gesture'},400);
  const now=Date.now(),cutoff=now-maxAge;
  const [, ,me,others,occupancy]=await db.batch([
    db.prepare('DELETE FROM visitors WHERE seen_ms < ?').bind(cutoff),
    db.prepare(upsert).bind(key,room,epoch,seq,action,now,lit?1:0,now),
    db.prepare('SELECT id FROM visitors WHERE session_key=?').bind(key),
    db.prepare('SELECT id,seq,action,lit,? - event_ms AS age FROM visitors WHERE room=? AND session_key<>? AND seen_ms>=? ORDER BY id LIMIT 32')
      .bind(now,room,key,cutoff),
    db.prepare('SELECT room, COUNT(*) AS n FROM visitors WHERE seen_ms>=? GROUP BY room').bind(cutoff)
  ]);
  const counts=Object.fromEntries(occupancy.results.map(row=>[row.room,row.n]));
  return response({self:me.results[0].id,guests:others.results,counts});
}
const home=/*__GAME_HTML__*/null;
export default {
  async fetch(request,env){
    const path=new URL(request.url).pathname;
    if(path==='/api/presence')return presence(request,env.DB);
    if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405});
    if(home&&(path==='/'||path==='/index.html'))return new Response(home,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}});
    if(env.ASSETS)return env.ASSETS.fetch(request);
    return new Response('Not Found',{status:404});
  }
};
