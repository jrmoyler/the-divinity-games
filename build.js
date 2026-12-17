import {cpSync,mkdirSync,rmSync} from 'node:fs'
rmSync('dist',{recursive:true,force:true})
mkdirSync('dist')
for(const path of ['index.html','style.css','game.js','court.js','audio.js','assets','games'])cpSync(path,'dist/'+path,{recursive:true})
