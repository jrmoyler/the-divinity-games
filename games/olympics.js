// Star Games • three simultaneous trials, one medal per trial.
export const guide = {
  goal: 'Outscore your rival in three events. Most medals wins.',
  actions: { a: 'Act', b: 'Skill', c: 'Power' },
  tips: [
    'Jump or slide in Sunrun. Aim up and down in Moonshot.',
    'Catch jewels in Crownfall. Use C when your power bar is full.'
  ]
}

const events = [
  ['SUNRUN', 'Run the farthest in 18 seconds.',
    'A  Jump spikes       B  Hold to slide under gates'],
  ['MOONSHOT', 'Break the targets. Gold scores three.',
    'Up / Down  Aim       A  Hold to fire       B  Focus'],
  ['CROWNFALL', 'Catch gems. Gold +3. Red mines cost two.',
    'Left / Right  Move       A  Jump       B  Dash']
]

// Power descriptions are also shown on the pre-event cards.
const boons = [
  ['Crystal shield', 'Giant bolts', 'Gem magnet'],
  ['Phase sprint', 'Piercing bolts', 'Phase through mines'],
  ['Radiant speed', 'Guided bolts', 'Gold gems +3 extra'],
  ['Blink ahead', 'Triple shot', 'Lucky gems +1 to +3'],
  ['Burn hurdles', 'Rapid fire', 'Burn mines for +2'],
  ['Slow rival', 'Freeze targets', 'Freeze mines'],
  ['Clear hurdles for speed', 'Double score', 'Blue gems worth 3'],
  ['Wind sprint', 'Bigger targets', 'Swift steps'],
  ['Surge on each jump', 'Chain lightning', 'Chain harvest'],
  ['Pouncing jumps', 'Gold hits worth 7', 'Longer dashes']
]

const ink = '#151029', navy = '#201a40', gold = '#ffcd63', ivory = '#fff3cf'
const accent = ['#77edff', '#ff92b5']
const clamp = (a, b, x) => Math.max(a, Math.min(b, x))
const { abs, sin, cos, floor, round, hypot, PI } = Math
const duration = 18, introTime = 4.6, podiumTime = 2.85
const playerX = i => i === 0 ? 82 : 878
const side = i => i === 0 ? 1 : -1
const flip = (i, x) => i === 0 ? x : 960 - x

// Indexed pixel stamps for the emblems and collectibles.
const jewel = [
  '   00000   ',
  '  0322110  ',
  ' 032322110 ',
  '03333332210',
  '01133222110',
  ' 012322110 ',
  '  0122110  ',
  '   01110   ',
  '    010    ',
  '     0     '
]
const star = [
  '     0     ',
  '    030    ',
  '    030    ',
  '   03220   ',
  '00033222000',
  ' 032322210 ',
  '  0322210  ',
  '  0322210  ',
  ' 021101110 ',
  ' 0100 0010 ',
  ' 00     00 '
]
const trap = [
  '  0   0   0  ',
  '  01 010 10  ',
  '0 010232010 0',
  '0102221222010',
  ' 01211011210 ',
  ' 02003330020 ',
  '0120322230210',
  ' 02003330020 ',
  ' 01211011210 ',
  '0102221222010',
  '0 010232010 0',
  '  01 010 10  ',
  '  0   0   0  '
]
const goldPalette = ['#5e2d32', '#d7722e', gold, '#fff9d8']
const icePalette = ['#112656', '#3469cc', '#62e4ff', '#fff']
const trapPalette = ['#310e38', '#aa2053', '#ff4360', '#ffedb9']

export default function create(api) {
  const { ctx: c, text, heroes, sprite, sfx } = api
  const difficulty = clamp(0, 2, api.difficulty ?? 1)
  const scores = [0, 0], medals = [0, 0]
  let event = 0, stage, elapsed, time = 0, players, winner, sparkles, drops, waves
  let ended = false

  // Deterministic obstacle sequences are shared by the two tracks.
  const course = []
  for (let k = 0, x = 535; x < 9400; ++k) {
    course.push({ x, gate: '0010101101'[k % 10] === '1' })
    x += [475, 427, 460, 399, 483, 408][k % 6]
  }
  const ai = i => i === 1 && api.cpu
  const active = (p, id) => p.boost > 0 && heroes[p.i].id === id
  function label(i) { return ai(i) ? 'CPU' : 'P' + (i + 1) }

  function trial() {
    stage = 'intro'
    elapsed = 0
    winner = -1
    sparkles = []
    drops = []
    waves = 0
    scores.fill(0)
    players = heroes.map((h, i) => ({
      i, h, boost: 0, charge: 0, hurt: 0, move: 0, flash: 0, message: '', msgTime: 0,
      x: i ? 708 : 252, y: 0, v: 0, dir: side(i), dash: 0, recover: 0, running: false,
      // Sunrun
      distance: 0, next: 0, slide: false, speedUp: 0,
      // Moonshot
      angle: .18, bolts: [], fire: 0, focus: false,
      targets: [0, 1, 2].map(k => ({
        n: k, t: 0, delay: 0, x: [237, 322, 405][k], y: [284, 200, 323][k]
      })),
      // AI
      think: 0, selected: -1, aim: 0, plan: null, dest: 480, skill: 0
    }))
    if (event === 1) for (const p of players) moveTargets(p, 0)
    sfx('select')
  }
  trial()

  function burst(x, y, color, count = 10, intensity = 1) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * 2 * PI, speed = (40 + Math.random() * 135) * intensity
      sparkles.push({
        x, y, u: speed * cos(angle), v: speed * sin(angle) - 65,
        color: i % 3 ? color : ivory, life: .26 + Math.random() * .28, size: 2 + i % 4
      })
    }
  }
  function notice(p, txt) { p.message = txt; p.msgTime = .72 }
  function trigger(p) {
    if (p.charge > 0) return
    p.boost = 3.5
    p.charge = 8.8
    p.flash = .35
    const [x,y] = location(p)
    burst(x, y - 50, p.h.color, 24)
    notice(p, p.h.special)
    sfx('magic')
    if (event === 0 && p.h.id === 3) {
      p.distance += 177
      while (p.distance > course[p.next].x) p.next++
    }
  }

  // Sunrun. The upper and lower cameras follow the same physical course.
  const runnerX = p => 184 + clamp(-52, 52, (p.distance - players[1 - p.i].distance) * .23)
  const ground = i => i ? 446 : 267
  function run(p, dt) {
    const rival = players[1 - p.i]
    const obstacle = course[p.next]
    let jump = api.pressed(p.i, 'a') || api.pressed(p.i, 'up')
    let slide = api.held(p.i, 'b') || api.held(p.i, 'down')
    const dx = obstacle.x - p.distance
    if (ai(p.i)) {
      if (!p.plan || p.plan.n !== p.next) {
        const good = Math.random() < [.42, .74, .95][difficulty]
        p.plan = {n: p.next, good, timing: .32 + Math.random() * .10}
      }
      const triggerIn = dx / Math.max(1, p.move)
      const timely = triggerIn < p.plan.timing && p.plan.good
      jump = timely && !obstacle.gate && dx > 14
      slide = timely && obstacle.gate
    }
    p.slide = slide && !p.hurt
    if (p.y === 0 && jump && !p.slide && !p.hurt) {
      p.v = 430
      if (active(p, 8)) p.speedUp = .52
      if (active(p, 9)) p.speedUp = .43
      sfx('jump')
    }
    p.v -= 1140 * dt
    if (p.slide) p.v = Math.min(p.v, -520)
    p.y = Math.max(0, p.y + p.v * dt)
    if (!p.y) p.v = 0
    p.speedUp = Math.max(0, p.speedUp - dt)
    const surge = p.boost > 0 ? [46, 65, 108, 24, 43, 32, 32, 124, 36, 49][p.h.id] : 0
    const pace = 322 + 37 * (p.h.speed - 1) + surge +
      (p.speedUp ? 128 : 0) - (active(rival, 5) ? 77 : 0)
    p.move = p.hurt ? 80 : p.slide ? pace * .87 : pace
    p.distance += p.move * dt
    // Check the leading edge for the full hazard width.
    const gap = obstacle.x - p.distance
    if (abs(gap) <= 27) {
      const clear = obstacle.gate ? p.slide && p.y === 0 : p.y > 29
      if (!clear && !active(p, 0) && !active(p, 1) && !active(p, 4)) {
        p.hurt = .54
        p.next++
        burst(runnerX(p), ground(p.i) - 25, '#ff675d')
        sfx('hit')
        notice(p, 'STUMBLE')
      } else if (!clear || active(p, 4)) {
        if (active(p, 4)) p.speedUp = .62
        p.next++
        burst(runnerX(p), ground(p.i) - 25, p.h.color)
        sfx('break')
      }
    }
    if (gap < -27) {
      p.next++
      if (active(p, 6)) p.speedUp = 1.1
      burst(runnerX(p), ground(p.i) - 10, gold, 7)
      sfx('coin')
    }
    scores[p.i] = floor(p.distance / 10)
  }

  // Moonshot. The steering angle and collision math use a local +X axis
  // for both players. Only rendering is mirrored.
  function moveTargets(p, dt) {
    for (const t of p.targets) {
      if (!active(p, 5)) t.t += dt
      t.delay = Math.max(0, t.delay - dt)
      t.y = [287, 242, 282][t.n] + [77, 94, 99][t.n] *
        sin(t.t * [2, 2.6, 1.7][t.n] + [0, 3.4, .28][t.n])
    }
  }
  const aimAt = t => Math.atan2(t.y - 333, t.x - 98)
  function popTarget(p, t) {
    const value = (t.n === 1 ? active(p, 9) ? 7 : 3 : 1) * (active(p, 6) ? 2 : 1)
    scores[p.i] += value
    t.delay = .97
    burst(flip(p.i, t.x), t.y, t.n === 1 ? gold : '#76eaff', 16)
    notice(p, '+' + value)
    sfx(t.n === 1 ? 'magic' : 'coin')
  }
  function shoot(p, dt) {
    moveTargets(p, dt)
    p.fire = Math.max(0, p.fire - dt)
    let fire = api.held(p.i, 'a') || api.pressed(p.i, 'a')
    let tilt = Number(api.held(p.i, 'down')) - Number(api.held(p.i, 'up'))
    p.focus = api.held(p.i, 'b')
    if (ai(p.i)) {
      p.think -= dt
      if (p.think <= 0) {
        const available = p.targets.filter(t => !t.delay)
        let t = available[floor(Math.random() * available.length)]
        if (!p.targets[1].delay && Math.random() < .27) t = p.targets[1]
        p.selected = t?.n ?? -1
        p.think = [.57, .42, .28][difficulty]
        p.aim = (Math.random() - .5) * [.47, .32, .19][difficulty]
      }
      const t = p.targets[p.selected]
      const delta = t ? aimAt(t) + p.aim - p.angle : 0
      tilt = clamp(-1, 1, delta * 22)
      fire = t && !t.delay && abs(delta) < .10
      p.focus = false
    }
    p.angle = clamp(-1.04, .39, p.angle + tilt * dt * (p.focus ? .63 : 1.65))
    if (fire && !p.fire) {
      p.fire = (active(p, 4) ? .128 : p.focus ? .46 : .35)
        + (ai(p.i) ? [.34, .11, 0][difficulty] : 0)
      if (active(p, 2)) {
        const t = p.targets.filter(t => !t.delay).sort((a, b) =>
          abs(aimAt(a) - p.angle) - abs(aimAt(b) - p.angle))[0]
        if (t) p.angle = aimAt(t)
      }
      for (const offset of (active(p, 3) ? [-.21, 0, .21] : [0])) {
        const a = p.angle + offset
        p.bolts.push({x: 98, y: 333, u: cos(a), v: sin(a), life: 1})
      }
      sfx('dash')
    }
    for (const b of p.bolts) {
      b.x += b.u * 990 * dt
      b.y += b.v * 990 * dt
      for (const t of p.targets) {
        const radius = (t.n === 1 ? 19 : 23) + (p.focus ? 7 : 0) +
          (active(p, 0) ? 20 : active(p, 7) ? 13 : 0)
        if (!t.delay && hypot(t.x - b.x, t.y - b.y) <= radius) {
          popTarget(p, t)
          if (active(p, 8)) {
            const next = p.targets.find(t => !t.delay)
            if (next) popTarget(p, next)
          }
          if (!active(p, 1)) { b.life = 0; break }
        }
      }
    }
    p.bolts = p.bolts.filter(b => b.life && b.x < 458 && b.y > 118 && b.y < 445)
  }

  // Crownfall. Mirrored drops plus a contested bonus on the center line.
  function spawnWave() {
    const k = waves++
    const x = 92 + (k * 139 + 43) % 302
    const item = k % 6 === 3 ? 'gold' : 'blue'
    const speed = 142 + (k * 31) % 53
    function pair(x, type, v) {
      for (const u of [x, 960-x]) drops.push({ x: u, y: 97, v, type, phase: u })
    }
    pair(x, item, speed)
    if (k % 2 === 1) pair(x < 243 ? x + 148 : x - 139, 'mine', speed + 35)
    if (k % 4 === 2) drops.push({x: 480, y: 97, v: 161, type: 'gold', phase: k})
  }
  function collect(p, dt) {
    let move = Number(api.held(p.i, 'right')) - Number(api.held(p.i, 'left'))
    let jump = api.pressed(p.i, 'a') || api.pressed(p.i, 'up')
    let dash = api.pressed(p.i, 'b')
    p.recover = Math.max(0, p.recover - dt)
    p.dash = Math.max(0, p.dash - dt)
    if (ai(p.i)) {
      p.think -= dt
      if (p.think <= 0) {
        p.think = [.65, .37, .14][difficulty]
        let best = Infinity
        for (const d of drops) {
          if (d.type === 'mine') continue
          const eta = (413 - d.y) / d.v
          const travel = abs(d.x - p.x) / 280
          if (eta + .25 < travel) continue
          const cost = eta + .52 * travel - (d.type === 'gold' ? .50 : 0)
          if (cost < best) {
            p.dest = d.x + (Math.random() - .5) * [122, 82, 35][difficulty]
            best = cost
          }
        }
        if (best === Infinity) p.dest = 650
      }
      const dist = p.dest - p.x
      move = abs(dist) > 7 ? Math.sign(dist) : 0
      dash = abs(dist) > 166 && difficulty !== 0
      jump = difficulty > 0 && drops.some(d => d.type !== 'mine' && abs(d.x-p.x) < 39 &&
        d.y > 232 && d.y < 312)
    }
    if (move && !p.dash) p.dir = move
    if (dash && !p.recover && !p.hurt) {
      p.dash = active(p, 9) ? .20 : .135
      p.recover = active(p, 9) ? .42 : .90
      sfx('dash')
    }
    if (jump && p.y === 0 && !p.hurt) { p.v = 510; sfx('jump') }
    p.v -= dt * 1050
    p.y = Math.max(0, p.y + p.v * dt)
    p.running = !!move || !!p.dash
    const velocity = p.dash ? 810 * p.dir : move * (active(p, 7) ? 405 : 290) * p.h.speed
    p.x = clamp(45, 915, p.x + dt * velocity * (p.hurt ? .45 : 1))
  }
  function resolveDrops(dt) {
    if (elapsed >= waves * .73 && elapsed < duration - 1.5) spawnWave()
    for (const d of drops) {
      if (d.done) continue
      const mine = d.type === 'mine'
      if (!(mine && players.some(p => active(p, 5)))) d.y += dt * d.v
      const dist = p => hypot((p.x - d.x) * 1.13, 399 - p.y - d.y)
      const hits = players.filter(p => !p.hurt && !(mine && (active(p,1) || p.dash)) &&
        dist(p) < (active(p,0) && !mine ? 95 : 48))
      if (!hits.length) continue
      d.done = true
      for (const p of hits) {
        if (hits.some(q => dist(q) + .1 < dist(p))) continue
        let points = mine ? active(p,4) ? 2 : -2 :
          d.type === 'gold' ? active(p,2) ? 6 : 3 : active(p,6) ? 3 : 1
        if (!mine && active(p,3)) points += 1 + floor(Math.random() * 3)
        if (!mine && active(p,8)) {
          const extra = drops.find(o => o.type !== 'mine' && !o.done && abs(o.x - d.x) < 280)
          if (extra) {
            extra.done = true
            points += extra.type === 'gold' ? 3 : 1
            burst(extra.x, extra.y, p.h.color)
          }
        }
        if (points < 0) { p.hurt = .35; sfx('hit') }
        else sfx('coin')
        scores[p.i] = Math.max(0, scores[p.i] + points)
        notice(p, (points > 0 ? '+' : '') + points)
        burst(d.x, d.y, points < 0 ? '#ff4565' : gold)
      }
    }
    drops = drops.filter(d => !d.done && d.y < 458)
  }

  function update(dt) {
    if (ended) return
    elapsed += dt
    time += dt
    for (const f of sparkles) {
      f.life -= dt
      f.x += f.u * dt
      f.y += f.v * dt
      f.v += 356 * dt
    }
    sparkles = sparkles.filter(f => f.life > 0)
    if (stage === 'intro') {
      if (Math.ceil(introTime-elapsed) !== Math.ceil(introTime-elapsed+dt)) sfx('select')
      if (elapsed >= introTime) { stage = 'play'; elapsed = 0; sfx('magic') }
      return
    }
    if (stage === 'podium') {
      if (elapsed > podiumTime) {
        if (event < 2) { event++; trial() }
        else {
          ended = true
          const victor = medals[0] === medals[1] ? -1 : medals[0] > medals[1] ? 0 : 1
          api.finish(victor, 'Star Games  •  ' + medals[0] + ' – ' + medals[1] + ' medals')
        }
      }
      return
    }
    for (const p of players) {
      for (const key of ['boost', 'charge', 'hurt', 'flash', 'msgTime']) {
        p[key] = Math.max(0, p[key] - dt)
      }
      const power = ai(p.i) ? elapsed > [9.5, 2.8, 1.25][difficulty] : api.pressed(p.i, 'c')
      if (power && !p.charge) trigger(p)
    }
    for (const p of players) [run, shoot, collect][event](p, dt)
    if (event === 2) resolveDrops(dt)
    if (elapsed >= duration - .00001) {
      stage = 'podium'
      elapsed = 0
      winner = scores[0] === scores[1] ? -1 : scores[0] > scores[1] ? 0 : 1
      if (winner !== -1) medals[winner]++
      burst(480, 185, winner < 0 ? gold : heroes[winner].color, 46, 1.65)
      sfx(winner === 1 && api.cpu ? 'lose' : 'win')
    }
  }

  // Rendering -------------------------------------------------------------
  function rect(x, y, w, h, fill) {
    c.fillStyle = fill
    c.fillRect(round(x), round(y), round(w), round(h))
  }
  function stamp(map, palette, x, y, scale = 3) {
    const dx = round(x - map[0].length * scale * .5)
    const dy = round(y - map.length * scale * .5)
    for (let j=0; j<map.length; j++) for (let k=0; k<map[j].length; k++) {
      const color = palette[map[j][k]]
      if (color) rect(dx + k * scale, dy + j * scale, scale, scale, color)
    }
  }
  function glow(x,y,r,color) {
    const g = c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'transparent')
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = .51
    rect(x-r,y-r,2*r,2*r,g)
    c.restore()
  }
  function oval(x,y,w,h,color) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,2*PI)
    c.fill()
  }
  function frame(x,y,w,h,edge,fill = '#140f2bee') {
    rect(x+7,y,w-14,h,edge)
    rect(x,y+7,w,h-14,edge)
    rect(x+8,y+2,w-16,h-4,fill)
    rect(x+2,y+8,w-4,h-16,fill)
    for (const u of [x+5,x+w-9]) for (const v of [y+5,y+h-9]) rect(u,v,4,4,ivory)
  }
  function location(p) {
    if (event === 0) return [runnerX(p), ground(p.i) - p.y]
    if (event === 1) return [playerX(p.i), 391]
    return [p.x, 446 - p.y]
  }
  function person(p, base, height, pose, dir, phase) {
    const [x, y] = location(p)
    const h = p.h
    oval(x, base, height * .44, 5, '#0c0a2599')
    if (p.boost) {
      glow(x, y-height*.55, height, h.color)
      for (let k=0;k<9;k++) {
        const a = k * 2.4 + time * 3.9
        const dx = (height*.52)*cos(a)
        rect(x+dx,y-height*((k*.33 + time*.7)%1),3,7,h.color)
      }
    }
    if (p.dash || p.speedUp || (event===0 && p.boost)) {
      for (let k=0;k<6;k++) {
        const width = 15 + 43*abs(sin(k+time*5))
        rect(x-dir*26-(dir===1 ? width : 0), y-height*(k+1)/8,width,2,k%2 ? h.color : ivory)
      }
    }
    if (p.hurt) pose = 'hit'
    if (p.flash) pose = 'special'
    c.save()
    if (p.hurt && floor(time*17)%2) c.globalAlpha = .58
    sprite(h,round(x),round(y),height,dir,pose,phase)
    c.restore()
    const ty = clamp(114,410,y-height-17)
    if (event === 2 || p.msgTime) {
      const txt = p.msgTime ? p.message : label(p.i)
      const tx = p.msgTime ? clamp(91,869,x) : x
      text(txt, tx, ty, 17, p.msgTime ? gold : accent[p.i])
    }
  }

  function bridge(y, offset, hue) {
    rect(0,y,960,31,ink)
    rect(0,y,960,4,ivory)
    rect(0,y+4,960,4,hue)
    rect(0,y+9,960,8,'#594263')
    rect(0,y+17,960,4,'#342842')
    rect(0,y+21,960,2,'#9c6a55')
    for (let x=-(floor(offset)%112);x<960;x+=112) {
      rect(x,y,3,20,'#34234c')
      rect(x+4,y+8,2,10,'#907384')
      rect(x+8,y+9,42,3,'#7b5c75')
      rect(x+53,y+9,12,13,ink)
      rect(x+57,y+11,4,7,gold)
      rect(x+55,y+13,8,3,ivory)
    }
  }
  function lanes() {
    for (const p of players) {
      const x = runnerX(p), y = ground(p.i)
      bridge(y, p.distance - x, accent[p.i])
      for (let n=p.next; n<course.length; n++) {
        const o = course[n]
        const tx = round(x + o.x - p.distance)
        if (tx > 1020) break
        if (o.gate) {
          glow(tx, y-84, 64,'#2cbaff')
          // Suspended barrier with a bright downward chevron.
          for (const s of [-1,1]) {
            rect(tx+s*24-3,y-115,6,50,ink)
            rect(tx+s*24-1,y-113,2,47,gold)
          }
          frame(tx-32,y-109,64,46,'#77efff','#1d3761')
          for (let k=0;k<6;k++) {
            for (const s of [-1,1]) {
              rect(tx+s*k*3-2, y-79-k*3+sin(time*8)*3,5,8,ivory)
            }
          }
          rect(tx-22,y-62,44,3,'#a8faff')
          rect(tx-24,y-4,48,4,'#5ebafe')
        } else {
          glow(tx,y-12,49,'#fa4949')
          for (const s of [-1,0,1]) {
            const height = s ? 24 : 33
            for (let k=0;k<height;k+=3) {
              const w = floor(7*(height-k)/height)
              rect(tx+s*15-w-2,y-k-5,2*w+5,5,'#711645')
              rect(tx+s*15-w,y-k-4,w+2,5,'#ff413f')
              rect(tx+s*15+1,y-k-4,w+1,5,ivory)
            }
          }
        }
        if (tx-x>60 && tx<930) {
          const cueY = y - (o.gate ? 132 : 62)
          oval(tx, cueY, 17, 17, ink)
          oval(tx, cueY, 15, 15, o.gate ? '#163865' : '#932a40')
          text(o.gate ? 'B' : 'A',tx,cueY,21,ivory)
        }
      }
      const jumping = p.y>0
      const pose = jumping ? 'jump' : p.slide ? 'guard' : stage==='play' ? 'run' : 'idle'
      person(p,y,p.slide?59:77,pose,1,jumping ? clamp(0,1,.5-p.v/870) : p.slide ? .62 : undefined)
      if (p.slide && !jumping) rect(x-49,y-4,59,4,gold)
      text(label(p.i),39,y-27,21,accent[p.i])
    }
  }

  function moonshot() {
    rect(477,94,6,392,ink)
    rect(479,94,2,392,gold)
    bridge(391, 0, '#a290d3')
    for (const p of players) {
      for (const t of p.targets) {
        if (t.delay > 0) continue
        const tx = flip(p.i,t.x), ty = round(t.y)
        const mid = t.n === 1, hue = mid ? gold : '#6be2ff'
        const r = (mid ? 19 : 23) + (active(p,7) ? 13 : 0)
        glow(tx,ty,r*2,hue)
        for (const [inset,color] of [[-3,ink],[0,hue],[4,navy],[9,hue],[13,ink]]) {
          oval(tx,ty,r-inset,r-inset,color)
        }
        if (mid) stamp(star,goldPalette,tx,ty,2)
        else stamp(jewel,icePalette,tx,ty,2)
      }
      const u=cos(p.angle), v=sin(p.angle)
      for (let d=50; d<410; d+=p.focus?7:12) {
        const x=98+u*d, y=333+v*d
        if (x>=463 || y<115 || y>402) break
        rect(flip(p.i,x)-1,y-1,6,6,'#20162f88')
        rect(flip(p.i,x),y,4,4,p.focus?gold:ivory)
      }
      for (const b of p.bolts) {
        const bx=flip(p.i,b.x)
        glow(bx,b.y,25,p.h.color)
        for(let j=0;j<8;j++) {
          const k = active(p,0) ? 22-j : 9-j
          rect(bx-b.u*j*4*side(p.i)-k/2,b.y-b.v*j*4-k/2,k,k,j<3?ivory:p.h.color)
        }
      }
      person(p,391,100,p.fire>.18?'special':'idle',side(p.i))
      const tip = flip(p.i,98+u*44), ty=333+v*44
      oval(tip,ty,6,6,p.h.color)
      oval(tip,ty,3,3,ivory)
      text(p.focus?'FOCUS':'GOLD +3',flip(p.i,240),453,20,p.focus?accent[p.i]:gold)
    }
  }

  function crownfall() {
    bridge(446,0,gold)
    for (const d of drops) {
      const x=d.x, y=d.y
      const isGold=d.type==='gold', mine=d.type==='mine'
      const hue=mine?'#ff334b':isGold?gold:'#70eaff'
      glow(x,y,38,hue)
      for(let j=0;j<5;j++) rect(x+sin(j*3+d.phase)*9,y-16-j*6,2,5,hue)
      stamp(mine?trap:isGold?star:jewel,mine?trapPalette:isGold?goldPalette:icePalette,x,y,mine?3:isGold?4:3)
      oval(x,443,8,3,hue)
    }
    for (const p of players) {
      if (active(p,0)) {
        c.strokeStyle = p.h.color
        c.lineWidth = 2
        c.beginPath()
        c.arc(p.x,399-p.y,92,0,2*PI)
        c.stroke()
      }
      person(p,446,92,p.y?'jump':p.running?'run':'idle',p.dir,
        p.y?clamp(0,1,.5-p.v/1030):undefined)
      rect(p.x-21,454,42,5,ink)
      rect(p.x-20,455,40*(1-p.recover/.9),3,accent[p.i])
    }
  }

  function hud() {
    rect(0,0,960,91,'#100e28ed')
    rect(0,90,960,2,gold)
    for (const p of players) {
      const i = p.i, x = i ? 615 : 22
      const col = accent[i]
      text(label(i)+' '+p.h.name,flip(i,22),24,20,col,i?'right':'left')
      const value = scores[i]+(event===0?' m':'')
      text(value,flip(i,345),27,28,ivory,i?'left':'right')
      for (let k=0;k<3;k++) {
        const mx=flip(i,236-24*k)
        if (k<medals[i]) stamp(star,goldPalette,mx,23,2)
        else oval(mx,24,7,7,'#494469')
      }
      const ready=p.boost?'ACTIVE':p.charge?Math.ceil(p.charge)+'s':'READY'
      const meter=p.boost?p.boost/3.5:1-p.charge/8.8
      rect(x,72,323,7,'#463951')
      rect(i?x+323*(1-meter):x,72,meter*323,7,p.boost?gold:p.h.color)
      text('C  '+p.h.special,flip(i,22),56,17,ivory,i?'right':'left')
      text(ready,flip(i,345),56,17,p.charge?ivory:gold,i?'left':'right')
    }
    text(events[event][0],480,23,21,gold)
    const seconds=stage==='intro'?duration:stage==='play'?Math.ceil(duration-elapsed):0
    text(String(seconds).padStart(2,'0'),480,62,36,seconds<=4?'#ff8c8a':ivory)
    rect(0,488,960,52,'#100e28ed')
    rect(0,488,960,2,gold)
    text(events[event][2]+'       C  Power',480,515,20,ivory)
  }
  function card() {
    rect(0,92,960,396,'#100c2880')
    frame(109,119,742,341,gold,'#15112ef8')
    text('STAR GAMES    /    '+(event+1)+' OF 3',480,153,18,gold)
    if (stage==='intro') {
      text(events[event][0],480,204,42,ivory)
      text(events[event][1],480,254,24,ivory)
      for (const p of players) {
        const x = flip(p.i,308)
        text('C  '+p.h.special,x,305,20,accent[p.i])
        text(boons[p.h.id][event],x,336,19,ivory)
      }
      const s = Math.ceil(introTime-elapsed)
      text(s>3?'GET READY':String(s),480,401,33,gold)
      rect(183,441,594*elapsed/introTime,3,gold)
    } else {
      text(winner<0?'EVEN SCORE':label(winner)+' WINS GOLD',480,211,36,ivory)
      for (const p of players) {
        const i = p.i
        const x = flip(i,301)
        sprite(p.h,x,392,141,side(i),winner===i?'win':'idle')
        text(p.h.name,x,420,21,accent[i])
      }
      stamp(star,goldPalette,480,289,6)
      text(medals[0]+'  -  '+medals[1],480,359,29,ivory)
      text('MEDALS',480,395,17,gold)
    }
  }

  function draw() {
    c.save()
    api.backdrop()
    rect(0,90,960,398,'#1a0e3d66')
    ;[lanes,moonshot,crownfall][event]()
    if (stage!=='play') card()
    for (const f of sparkles) {
      c.globalAlpha = Math.min(1,f.life*4)
      rect(f.x,f.y,f.size,f.size,f.color)
    }
    c.globalAlpha = 1
    hud()
    c.restore()
  }
  return { update, draw }
}
