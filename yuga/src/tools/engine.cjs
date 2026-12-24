'use strict'
const fs=require('node:fs')
for(const name of ['data','base','balance','week','deck','choice','shift','moments','keepsakes','exhibition','arc','life','traditions','friday','familyplay','reschedule','reunion','coda','finale','flow','parents']){
 let file=__dirname+'/../game/'+name+'.js'
 if(fs.existsSync(file))require(file)
}
module.exports=globalThis.Yuga
