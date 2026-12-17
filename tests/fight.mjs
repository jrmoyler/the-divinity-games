// Run with node tests/fight.mjs. Exercise the public API with no DOM.
import assert from 'node:assert/strict'
import duel,{kits,techniques} from '../games/fight.js'
const roster=kits.map((kit,id)=>({
  id,name:'Hero'+id,special:'Power'+id,color:'#43bffa',
  power:.9+.02*id,speed:1.1-.02*id
}))
const check=(...args)=>args.filter(x=>typeof x==='number').forEach(x=>assert(Number.isFinite(x)))
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:check})},{get:(o,k)=>o[k]??check})
function play(a=0,b=1,cpu=false,difficulty=1){
  let keys=[[],[]],prev=[[],[]], result=null
  const poses=[],sounds=[],labels=[],heroes=[roster[a],roster[b]]
  const game=duel({
    cpu,difficulty,heroes,ctx,backdrop(){},
    held:(i,k)=>keys[i].includes(k),
    pressed:(i,k)=>keys[i].includes(k)&&!prev[i].includes(k),
    sprite:(hero,x,y,h,dir,pose,phase)=>{
      check(x,y,h,dir,phase)
      assert(x>=0&&x<=960&&y<=454&&phase>=0&&phase<=1)
      poses.push({id:hero.id,x,y,pose})
    },
    text:(s,...args)=>{labels.push(s);check(...args)},
    sfx:k=>sounds.push(k),
    finish:(winner,score)=>{assert.equal(result,null);result={winner,score}}
  })
  function step(n,p=[],q=[],draw=true){
    keys=[p,q]
    for(let i=0;i<n;i++){
      game.update(1/60)
      if(draw)game.draw()
      prev=keys
    }
    return result
  }
  step(80)
  return {step,poses,sounds,labels}
}
for(let i=0;i<10;i++){
  const {step,sounds,labels,poses}=play(i,(i+1)%10)
  step(31,['right'],['left'])
  step(1,['c']);step(110)
  assert(labels.includes('POWER'+i))
  assert(sounds.includes('magic')&&sounds.includes('heavy'),'No hit from hero '+i)
  assert(poses.some(p=>p.id!==i&&p.pose==='hit'))
  const skill=play(i,(i+1)%10)
  skill.step(36,['right'],['left'])
  skill.step(1,['down','a']);skill.step(40)
  assert(skill.labels.includes(techniques[i].name.toUpperCase()))
  assert(skill.sounds.includes('heavy'),'Technique missed for hero '+i)
}
{
  const {step,sounds,poses,labels}=play()
  step(32,['right'],['left']);step(3,['a']);step(20,[],['down'])
  assert(labels.includes('PARRY'))
  assert(sounds.includes('block'))
  step(40)
  step(3,['left']);step(3);step(4,['left'])
  assert(sounds.includes('dash'))
  step(37,['up'])
  assert(poses.some(p=>p.pose==='jump'&&p.y<380))
}
for(const winner of [0,1]){
  const {step,labels}=play()
  const results=step(2600,...(winner===0?[['right','a'],[]]:[[],['left','a']]))
  assert.equal(results?.winner,winner)
  assert(labels.includes(kits[winner].finisher.toUpperCase()))
}
assert.equal(play().step(2700,[],[],false).winner,-1)
let seed=99
const origRandom=Math.random
try {
  Math.random=()=>((seed=seed*16807%2147483647)/2147483647)
  // All 100 pairings play to a result on all three settings.
  for(let level=0;level<3;level++)for(let a=0;a<10;a++)for(let b=0;b<10;b++){
    const {step}=play(a,b,true,level)
    const result=step(11000,[],[],false)
    assert.equal(result?.winner,1)
  }
}finally{Math.random=origRandom}
console.log('Fight passed 10 signatures, 10 techniques, counters, movement, both local winners, draw and 300 idle-opponent AI matchups.')
