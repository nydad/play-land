// Vanilla standalone HTML or an optional play-land site entry.
import { mkdirSync, copyFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const root=dirname(fileURLToPath(import.meta.url)),args=process.argv.slice(2)
const i=args.indexOf('--outDir')
if(i>=0&&!args[i+1])throw Error('--outDir needs a folder')
const out=resolve(i<0?resolve(root,'dist'):args[i+1])
assert(out!==root&&out!==resolve(root,'src/game'),'Use a separate output folder')
const page=resolve(out,'index.html')
mkdirSync(out,{recursive:true})
execFileSync(process.execPath,[resolve(root,'src/tools/content.cjs')],{cwd:root,stdio:'inherit'})
const builder=process.env.PLAY_LAND_SITE==='1'?'site.mjs':'build.mjs'
execFileSync(process.execPath,[resolve(root,'src/tools',builder),page],{cwd:root,stdio:'inherit'})
copyFileSync(resolve(root,'integration/card.webp'),resolve(out,'card.webp'))
