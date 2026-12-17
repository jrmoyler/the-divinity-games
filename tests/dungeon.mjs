// Public game contract smoke tests. No browser or dependencies required.
import assert from 'node:assert/strict'
import create,{guide} from '../games/dungeon.js'

const heroes=Array.from({length:10},(_,id)=>({
  id,name:'Hero '+id,special:'Cast '+id,color:'#5cdea1',
  speed:.9+id*.02,power:1.1-id*.02
}))
const finite=(...args)=>args.forEach(arg=>{
  if(typeof arg==='number')assert(Number.isFinite(arg))
})
const ctx=new Proxy({createRadialGradient(...args){finite(...args);return {addColorStop:finite}}},
  {get:(o,k)=>o[k]??finite})
function battle({id=0,cpu=false,difficulty=1}={}){
  let keys=[[],[]],prev=[[],[]],finished=null
  const labels=[],poses=[],sounds=[],actors=[heroes[id],heroes[(id+1)%10]]
  const game=create({
    ctx,heroes:actors,cpu,difficulty,
    held:(i,k)=>keys[i].includes(k),
    pressed:(i,k)=>keys[i].includes(k)&&!prev[i].includes(k),
    sfx:key=>sounds.push(key),
    text(s,...args){finite(...args);labels.push(s)},
    sprite(h,x,y,height,direction,pose,phase){
      finite(x,y,height,direction,phase)
      assert(actors.includes(h))
      assert(x>40&&x<920&&y>=145&&y<488)
      assert(phase===undefined||phase>=0&&phase<=1)
      poses.push({i:actors.indexOf(h),x,y,pose})
    },
    finish(winner,score){
      assert.equal(finished,null,'finish called twice')
      finished={winner,score}
    }
  })
  return {
    labels,poses,sounds,
    run(frames,left=[],right=[],draw=true){
      keys=[left,right]
      for(let i=0;i<frames;i++){
        game.update(1/60);prev=keys
      }
      if(draw)game.draw()
      return finished
    }
  }
}
assert.deepEqual(guide.actions,{a:'Slash',b:'Dash',c:'Power'})
const original=Math.random
let seed=882
try{
  Math.random=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<10;i++){
    const b=battle({id:i})
    b.run(96)
    b.run(2,['right','b'],['left','b'])
    assert(b.poses.slice(-2).every(a=>a.pose==='jump'))
    b.run(15)
    b.run(2,['c'],['c'])
    assert(b.labels.includes('Cast '+i))
    assert(b.labels.includes('Cast '+((i+1)%10)))
    assert(b.poses.slice(-2).every(a=>a.pose==='special'))
    assert.equal(b.sounds.filter(k=>k==='magic').length,2)
    b.run(34)
    b.run(3,['c'],['c'])
    assert.equal(b.sounds.filter(k=>k==='magic').length,2,'special ignored cooldown')
    b.run(510,['up'],['up'])
    assert(b.poses.slice(-2).every(a=>a.y>=145))
  }
  for(const winner of [-1,0,1]){
    const b=battle()
    const outcome=b.run(5400,winner===0?['a']:[],winner===1?['a']:[])
    assert.equal(outcome.winner,winner)
    assert.deepEqual(b.run(60),outcome)
  }
  const scenes=battle({cpu:true})
  for(const steps of [100,1650,1650])scenes.run(steps)
  assert(scenes.labels.includes('1/3   The Sunken Hall'))
  assert(scenes.labels.includes('2/3   The Moonseal'))
  assert(scenes.labels.includes('3/3   The Crucible'))
  for(let id=0;id<10;id++)for(let difficulty=0;difficulty<3;difficulty++){
    const b=battle({id,difficulty,cpu:true})
    const outcome=b.run(5400,[],[],false)
    assert.equal(outcome.winner,1)
    const result=outcome.score.match(/^(\d+) – (\d+) treasure  ·  (\d+) – (\d+) keys$/)
    assert(result&&+result[4]>0&&+result[2]>=6*result[4],'CPU must navigate and bank a key')
  }
}finally{Math.random=original}
console.log('Dungeon passed. Checked all 10 casts and cooldowns, movement, 3 chambers, local results and 30 AI runs.')
