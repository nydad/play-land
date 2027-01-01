// The 1부 input code hash (docs/SEQUEL.md §8): freeze-check prints it, and stage-digest --campaign=spring binds it (3.8.0: one copy, so the two
// never disagree on which files are 1부's). src/sim/** and src/data/** without spring/, forest-*.js, zones.js, bars.js, gear.js and events.js:
// what 2부 and the endless forest's year add to src/data, nothing a story stage reads. 6.0.0: nor v6/ (a 4.0.0 run never reads it). campaigns.js and constants.js are in.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC=fileURLToPath(new URL('../src/',import.meta.url));
const NOT_STORY=name=>/^forest-.*\.js$/.test(name) || ['zones.js','bars.js','gear.js','events.js'].includes(name);

function listFiles(dir,keep) {
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    const path=dir+'/'+entry.name;
    if (entry.isDirectory()) return keep(entry.name,true) ? listFiles(path,keep) : [];
    return keep(entry.name,false) ? [path] : [];
  });
}
export function storyCodeFiles() {
  const sim=listFiles(SRC+'sim',()=>true);
  const data=listFiles(SRC+'data',(name,dir)=>dir ? name!=='spring' && name!=='v6' : !NOT_STORY(name));
  return [...sim,...data].map(path=>relative(SRC,path).split('\\').join('/')).sort();
}
// Each file's path relative to src, a NUL, its byte length, a NUL and its bytes, in path order.
export function storyCodeHash() {
  const files=storyCodeFiles(), hash=createHash('sha256');
  for (const file of files) {
    const bytes=readFileSync(SRC+file);
    hash.update(file+'\0'+bytes.length+'\0'); hash.update(bytes);
  }
  return {hash:hash.digest('hex'),files};
}
