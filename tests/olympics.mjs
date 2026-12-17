// Run with node tests/olympics.mjs. Only use the public game API.
import assert from 'node:assert/strict'
import create, {guide} from '../games/olympics.js'

assert.deepEqual(Object.keys(guide.actions), ['a','b','c'])
let seed = 31
const saved = Math.random
const noop = () => {}
const check = (...args) => {
  for (const x of args) if (typeof x === 'number') assert(Number.isFinite(x))
}
const ctx = new Proxy({
  createRadialGradient: (...values) => { check(...values); return {addColorStop:check} }
},{ get:(o,k) => o[k]??check })
const hero = id => ({id, name:'Star '+id, special:'Burst '+id, color:'#fea816', speed:1, power:1})
function play(a,b,cpu,difficulty,buttons) {
  let result = null, frame = 0, draws = 0, event = -1
  const labels = new Set(), poses = new Set()
  const previous = [new Set(),new Set()], current = [new Set(),new Set()]
  const score = [[0,0],[0,0],[0,0]], titles = ['SUNRUN','MOONSHOT','CROWNFALL']
  const game = create({
    ctx, heroes:[hero(a),hero(b)],cpu,difficulty,backdrop:noop,sfx:noop,
    held:(i,k) => current[i].has(k),
    pressed:(i,k) => current[i].has(k) && !previous[i].has(k),
    text:(s,x,y,...args) => {
      check(x,y,...args)
      labels.add(s)
      if (titles.includes(s)) event=titles.indexOf(s)
      if (event>=0 && y===27) {
        const i=x>480?1:0
        score[event][i]=Math.max(score[event][i],parseInt(s))
      }
    },
    sprite:(h,x,y,z,dir,pose,phase) => {
      check(x,y,z,dir,phase)
      assert(z>0 && x>0 && x<960 && y<=446 && y>80 && Math.abs(dir)===1)
      if (phase!==undefined) assert(phase>=0 && phase<=1)
      poses.add(pose)
    },
    finish:(winner,summary) => {
      assert.equal(result,null)
      assert([-1,0,1].includes(winner))
      assert.match(summary,/medals/)
      result={winner,summary,frame}
    }
  })
  for (;frame<4800;frame++) {
    for (const i of [0,1]) {
      previous[i]=current[i]
      current[i]=new Set(buttons(frame,i,event))
    }
    game.update(1/60)
    if (frame%24===0) {
      game.draw()
      draws++
    }
  }
  assert(result && result.frame>4400 && result.frame<4650)
  for (const t of titles) assert(labels.has(t))
  assert(draws===200)
  return {labels,poses,score,...result}
}

try {
  Math.random=()=> (seed=seed*16807%2147483647)/2147483647
  const tie=play(0,0,false,1,()=>[])
  assert.equal(tie.winner,-1)
  assert.equal(tie.score[0][0],tie.score[0][1])
  assert.deepEqual(tie.score[1],[0,0])
  for (const active of [0,1]) {
    const local=play(0,0,false,1,(f,i,e)=>i===active ?
      [f%60===0?'c':'',e===1?'a':'',e===2?(f%120<60?'right':'left'):''] : [])
    assert.equal(local.winner,active)
    assert(local.score[0][active]>local.score[0][1-active])
    assert(local.score[1][active]>0)
    assert(local.poses.has('special'))
  }
  for (let id=0;id<10;id++) {
    for (const difficulty of [0,1,2]) {
      const tour=play(id,(id+5)%10,true,difficulty,(f,i,e)=>{
        if (i) return []
        const keys=[]
        if (f%29===0) keys.push('c')
        if (e===0 && f%73===0) keys.push('a')
        if (e===0 && f%178<25) keys.push('b')
        if (e===1) keys.push('a', f%132<66?'up':'down')
        if (e===2) keys.push(f%130<65?'right':'left')
        if (e===2 && f%77===0) keys.push('b')
        return keys
      })
      assert(tour.poses.has('jump') && tour.poses.has('run') && tour.poses.has('guard'))
      assert(tour.labels.has('ACTIVE'))
      assert(tour.score[0].every(x=>x>300))
      assert(tour.score[1].every(x=>x>0))
      assert(tour.score[2][1]>0)
    }
  }
  console.log('Star Games passed 33 complete tournaments, 99 events, all powers and CPU levels.')
} finally {
  Math.random=saved
}
