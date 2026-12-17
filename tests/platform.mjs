// Run with node tests/platform.mjs. No clock mocks, game state edits or asset downloads.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import create from '../games/platform.js'

function run({cpu=false,difficulty=1,id=0,move=()=>false,ticks=6005}={}){
  let frame=0,result,depth=0
  const events=new Set(),poses=new Set(),labels=new Set()
  const check=(...args)=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n))}
  const ctx=new Proxy({save(){++depth},restore(){--depth}},{get:(obj,k)=>obj[k]??check})
  const api={
    ctx,cpu,difficulty,heroes:[id,(id+1)%10].map(i=>({
      id:i,color:'#efcd8c',name:'Racer '+i,special:'Skill '+i,power:1,speed:1
    })),
    held:(i,key)=>move(i,key,frame),
    pressed:(i,key)=>move(i,key,frame)&&(!frame||!move(i,key,frame-1)),
    sfx:name=>events.add(name),backdrop(){},
    text(str,...args){check(...args);labels.add(str)},
    sprite(hero,x,y,height,dir,pose,t){
      check(x,y,height,dir,t)
      assert(t>=0&&t<=1)
      poses.add(pose)
    },
    finish(winner,msg){assert.equal(result,undefined);result={winner,msg}}
  }
  const g=create(api)
  for(;frame<ticks;frame++){
    g.update(1/60)
    if(frame%12===0||result){g.draw();assert.equal(depth,0)}
    if(result)break
  }
  if(result)g.update(1/60) // no duplicate finishes
  return {frame,result,events,labels,poses}
}
test('All ten power animations can be cast through the controls',()=>{
  for(let id=0;id<10;id++){
    const race=run({id,ticks:143,move:(i,k,t)=>!i&&(k==='right'||k==='c'&&t%7===0)})
    assert(race.events.has('coin'))
    assert(race.events.has('magic'))
    assert(race.poses.has('special'))
    assert(race.labels.has('SKILL '+id))
  }
})
test('Both local players can finish all three legs independently',()=>{
  for(let side=0;side<2;side++){
    const race=run({move:(i,k,t)=>i===side&&(k==='right'||k==='a'&&t%44<28||k==='b'&&t%64===0||k==='c'&&t%12===0)})
    assert.equal(race.result.winner,side)
    assert(race.labels.has('FINISH'))
    for(const pose of ['run','jump','kick','special','win'])assert(race.poses.has(pose),pose)
    assert(race.frame<6000)
  }
})
test('Solo CPU plays to the gate across every hero and difficulty',()=>{
  for(let difficulty=0;difficulty<3;difficulty++)for(let id=0;id<10;id++){
    const r=run({cpu:true,difficulty,id})
    assert.equal(r.result.winner,1)
    assert.match(r.result.msg,/gems/)
    assert(r.frame>1800&&r.frame<6000,r.frame)
  }
})
test('Two stationary local rivals draw at timeout',()=>{
  const r=run()
  assert.equal(r.result.winner,-1)
  assert.match(r.result.msg,/Time/)
})
