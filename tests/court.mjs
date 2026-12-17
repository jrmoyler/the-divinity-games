import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes,modes,powerInfo} from '../court.js'
import {kits,techniques} from '../games/fight.js'
test('Every contender has a unique kit and story',()=>{
 for(const field of ['id','special','name','title','line','ending','element']){
  assert.equal(new Set(heroes.map(h=>h[field])).size,10)
 }
 assert.equal(new Set(techniques.map(t=>t.name)).size,10)
 assert.equal(new Set(kits.map(k=>k.finisher)).size,10)
 for(let m=1;m<5;m++)assert.equal(new Set(heroes.map(h=>powerInfo(m,h.id))).size,10)
})
test('The complete lineup and all five settings ship with the court',()=>{
 for(const key of ['throne','logo',...heroes.flatMap(h=>['h'+h.id,'m'+h.id]),...modes.map(m=>'stage'+m.bg)]){
  const b=readFileSync(new URL('../assets/'+key+'.webp',import.meta.url))
  assert.equal(b.subarray(8,12).toString(),'WEBP')
  assert.ok(b.length>50000)
 }
})
test('All ten heroes play each discipline against a rival until the result screen',async()=>{
 const no=()=>{}
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>no})})}
 for(const [index,m] of modes.entries()){
 const mod=await import('../games/'+m.id+'.js')
 assert.ok(mod.guide.goal)
 assert.deepEqual(Object.keys(mod.guide.actions),['a','b','c'])
 for(const hero of heroes){
 let end=null,tick=0
 let game=mod.default({
   heroes:[hero,heroes[(hero.id+index+1)%10]],cpu:true,difficulty:0,
   held:(i,k)=>k==='right'||k==='a',pressed:(i,k)=>tick%37===0&&k==='a',
   sfx:no,finish:(w,summary)=>{assert.equal(end,null);assert.ok([-1,0,1].includes(w));end=summary}
 })
 while(!end&&tick++<12000)game.update(1/60)
 assert.ok(end,hero.name+' did not finish '+m.name)
 }
 }
})
