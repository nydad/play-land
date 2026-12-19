import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const source=readFileSync('worker.mjs','utf8');
const page=readFileSync('dist/client/index.html','utf8');
mkdirSync('dist/server',{recursive:true});
writeFileSync('dist/server/index.js',source.replace('/*__GAME_HTML__*/null',()=>JSON.stringify(page)));
