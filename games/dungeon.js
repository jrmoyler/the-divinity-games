// The Heartvault. Coordinates refer to the feet on a 20 by 9 raised stone floor.
export const guide = {
  goal: 'Bank keys in the golden chest. Most treasure after three chambers wins.',
  actions:{a:'Slash', b:'Dash', c:'Power'},
  tips:[
    'Move in four directions. Hold Slash to chain attacks. Dash through danger.',
    'Hunt the warden, touch runes in order, then slay the dragon. A key is worth 6. Knock out a rival for 2 and steal their key.'
  ]
}
const {sin,cos,PI,abs,hypot,round,floor,max,min}=Math, TAU=PI*2
const GOLD='#ffdc75', IVORY='#fff0cb', INK='#100f26', RED='#ff6373', MINT='#8ff6d2'
const P=['#63ecfc','#ffa0bc']
const rooms=[
  {name:'The Sunken Hall',accent:'#6dffda',rock:['#172037','#283b52','#344e63','#456277','#628095'],water:['#092136','#0d354b','#12637b','#4fa8b4'],
    layout:['','','....##........##','....#...#..#...#','........#..#','....#..........#','....##........##','','']},
  {name:'The Moonseal',accent:'#d4acff',rock:['#211c39','#393257','#4c4168','#695687','#8b7dac'],water:['#171635','#271657','#5d3193','#b98fe2'],
    layout:['','','......##....##','...#............#','...#............#','......##....##','....#..........#','','']},
  {name:'The Crucible',accent:'#ffa574',rock:['#2a1828','#402735','#553141','#734657','#965e6b'],water:['#631c39','#9d2430','#ec5730','#ffa94d'],
    layout:['','','..##...#....#...##','.......#....#','.....#........#','.......#....#','..##...#....#...##','','']}
]
const C=20,R=9,T=44, left=40,top=91,
  clamp=(v,a,b)=>max(a,min(b,v)), dist=(a,b)=>hypot(a.x-b.x,a.y-b.y),
  direction=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),
  cell=(x,y)=>clamp(floor((x-left)/T),0,C-1)+C*clamp(floor((y-top)/T),0,R-1),
  center=k=>({x:left+(k%C+.5)*T,y:top+(floor(k/C)+.5)*T}),
  chest={x:480,y:138}, seals=[{x:480,y:428},{x:194,y:201},{x:766,y:201},{x:480,y:289}]
function walkable(room,x,y){
  return x>=left && x<960-left && y>=top && y<top+R*T && room.layout[floor((y-top)/T)][floor((x-left)/T)]!=='#'
}
function fits(room,x,y,r=11){
  if(r>0 && y<145)return false
  return walkable(room,x-r,y-r)&&walkable(room,x+r,y-r)&&walkable(room,x-r,y+r)&&walkable(room,x+r,y+r)
}
function line(room,a,b,r=0){
  const n=Math.ceil(dist(a,b)/10)
  for(let i=1;i<=n;i++)if(!fits(room,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r))return false
  return true
}
// Use the furthest visible waypoint on the shortest walkable route. No CPU warps.
function route(room,a,b) {
  if(line(room,a,b,11))return b
  const start=cell(a.x,a.y), goal=cell(b.x,b.y), q=[start], prev=new Int16Array(C*R).fill(-1)
  prev[start]=start
  for(let i=0;i<q.length;i++){
    const current=q[i]
    if(current===goal)break
    for(let next of [current-1,current+1,current+C,current-C]){
      if(prev[next]!==-1||abs(next%C-current%C)>1)continue
      const p=center(next)
      if(!fits(room,p.x,p.y))continue
      q.push(next);prev[next]=current
    }
  }
  if(prev[goal]===-1 || start===goal)return b
  let next=goal
  while(prev[next]!==start&&!line(room,a,center(next),11))next=prev[next]
  return center(next)
}

export default function create(api){
  const c=api.ctx
  let level=-1, room, floorArt, time, intro, elapsed=0, done=false, end=0, shake=0
  let foes, shots, zones, effects, labels, motes, token, owner, rune, reset, lid, returns
  let cpuThink=0, cpuInput={}, cpuTarget=null
  const difficulty=clamp(api.difficulty??1,0,2)
  const players=api.heroes.map((hero,i)=>({hero,i,color:P[i],score:0,keys:0}))
  const live=u=>u.hp>0
  const targets=p=>[players[1-p.i],...foes].filter(live)
  function spawn(p){
    Object.assign(p,{x:p.i?854:106,y:289,dir:p.i?PI:0,hp:7,maxHp:7,face:p.i?-1:1,
      dx:0,dy:0,down:0,protect:1.1,hurt:0,slash:0,step:0,cast:0,dash:0,
      combo:0,power:0,root:0,slow:0,move:false,swipe:0})
  }
  function summon(type,x,y){
    const hp=type==='bat'?2:type==='warden'?7:14
    foes.push({type,x,y,hp,maxHp:hp,protect:.3,hurt:0,root:0,slow:0,
      dx:0,dy:0,wind:0,attack:type==='dragon'?1.15:1.65,think:0,
      dir:0,face:x<480?1:-1,phase:Math.random()*TAU})
    burst(x,y-12,room.accent,16)
  }
  function objective(){
    rune=0;reset=0
    if(level!==1)summon(level===0?'warden':'dragon',480,314)
  }
  function enter(){
    room=rooms[++level];time=26;intro=1.5
    foes=[];shots=[];zones=[];effects=[];labels=[];motes=[];returns=[]
    owner=null;token=null;lid=0;shake=0;cpuThink=0
    for(let p of players)spawn(p)
    objective()
    summon('bat',282,430);summon('bat',678,430)
    floorArt=null
  }
  function pop(x,y,t,color=GOLD,size=17){
    labels.push({x,y,t,color,size,life:.95})
  }
  function burst(x,y,col,count){
    for(let n=0;n<count;n++){
      const a=TAU*n/count, s=40+Math.random()*136
      motes.push({x,y,dx:cos(a)*s,dy:sin(a)*s-60,col:n%4?col:IVORY,life:.18+Math.random()*.35})
    }
  }
  function ring(x,y,color,r,d=.34,style){
    effects.push({x,y,color,r,life:d,d,style})
  }
  function move(u,x,y){
    const steps=max(1,Math.ceil(hypot(x,y)/6))
    for(let n=0;n<steps;n++){
      if(fits(room,u.x+x/steps,u.y))u.x+=x/steps
      if(fits(room,u.x,u.y+y/steps))u.y+=y/steps
    }
  }
  function award(p,n){
    p.score+=n
    pop(p.x,p.y-84,'+'+n,GOLD,21)
  }
  function hit(u,p,damage,a,force,fx=''){
    if(!live(u)||u.protect>0||u.dash>0)return false
    const ink=p?p.hero.color:RED
    u.hp=max(0,u.hp-damage)
    u.hurt=.17;u.protect=u.hero ? .48 : .19
    let k=force*(u.type==='dragon' ? .14 : u.type==='warden' ? .35 : 1)
    u.dx=cos(a)*k;u.dy=sin(a)*k
    if(fx==='root')u.root=1.45
    if(fx==='slow')u.slow=2
    burst(u.x,u.y-20,ink,9)
    shake=max(shake,force>=240?4:1.5)
    api.sfx(damage>1?'heavy':'hit')
    if(!live(u)){
      burst(u.x,u.y-18,ink,23)
      ring(u.x,u.y-8,ink,58)
      if(u.hero){
        u.down=2
        if(owner===u){owner=null;token={x:u.x,y:u.y};pop(u.x,u.y-47,'Key dropped')}
        if(p)award(p,2)
      } else if(u.type==='bat'){
        if(p)award(p,1)
        returns.push({delay:5,x:u.x<480?282:678})
      } else {
        token={x:u.x,y:u.y}
        pop(u.x,u.y-45,'Vault key')
        api.sfx('break')
      }
    }
    return true
  }
  function missile(p,a,speed,damage,style,opts={}){
    const x=p.x,y=p.y
    shots.push({p:p.hero?p:null,x,y,vx:cos(a)*speed,vy:sin(a)*speed,
      color:p.hero?p.hero.color:RED,r:9,damage,style,life:1.7,bounces:0,...opts})
  }
  function aim(p){
    let best,score=Infinity
    for(let u of targets(p)){
      let d=dist(p,u)+(u.type==='bat'?20:0)
      if(d<score&&line(room,p,u)){score=d;best=u}
    }
    return best
  }
  function zone(p,style,r,pulses,delay,wait=0){
    zones.push({p,x:p.x,y:p.y,style,r,pulses,delay,wait})
  }
  function cast(p){
    const h=p.hero,t=aim(p),a=t?direction(p,t):p.dir
    p.cast=.4;p.power=7;p.dir=a;p.face=cos(a)>=0?1:-1
    pop(p.x,p.y-85,h.special,h.color)
    ring(p.x,p.y-14,h.color,62)
    api.sfx('magic')
    switch(h.id){
      case 0: // Crownflare
        for(let i=0;i<12;i++)missile(p,a+i*TAU/12,319,2,'gem')
        break
      case 1: { // Nightfall
        let reach=min(214,t?max(0,dist(t,p)-18):214)
        const ox=p.x,oy=p.y
        move(p,cos(a)*reach,sin(a)*reach)
        for(let i=0;i<5;i++)ring(ox+(p.x-ox)*i/5,oy+(p.y-oy)*i/5-24,INK,21,.18+i*.04)
        p.protect=.8
        zone(p,'shade',102,1,0)
        break
      }
      case 2:
        p.hp=min(7,p.hp+3);zone(p,'sun',122,1,0);break
      case 3:
        for(let i=-2;i<3;i++)missile(p,a+i*.43,336,1,'card',{bounces:4,life:2.8})
        break
      case 4:
        p.protect=.45;zone(p,'flare',161,1,0,.28);break
      case 5:
        for(let i=-3;i<=3;i++)missile(p,a+i*.19,290,2,'tide',{r:15,life:1.3})
        break
      case 6:zone(p,'vine',170,2,.72);break
      case 7:zone(p,'wind',152,4,.38);break
      case 8: {
        let last=p,remaining=targets(p)
        while(remaining.length){
          remaining.sort((x,y)=>dist(last,x)-dist(last,y))
          const u=remaining.shift()
          if(dist(last,u)>245)break
          effects.push({x:last.x,y:last.y-22,to:{x:u.x,y:u.y-22},color:h.color,life:.38,d:.38})
          hit(u,p,2,direction(last,u),120,'slow')
          last=u
        }
        break
      }
      case 9:
        p.protect=1
        zone(p,'fang',82,3,.32)
        break
    }
  }
  function tickZones(dt){
    for(let z of zones){
      z.wait-=dt
      const p=z.p, h=p.hero
      if(!live(p)){z.pulses=0;continue}
      if(z.wait>0)continue
      z.wait=z.delay;z.pulses--
      if(z.style==='fang'){
        const t=aim(p)
        if(t){
          const a=direction(p,t),reach=min(96,max(0,dist(p,t)-23))
          move(p,cos(a)*reach,sin(a)*reach)
          p.face=cos(a)>=0?1:-1;p.swipe=.18;p.dir=a
        }
        z.x=p.x;z.y=p.y
      }
      ring(z.x,z.y-14,h.color,z.r,.42,z.style)
      burst(z.x,z.y-14,h.color,18)
      const dmg={shade:3,sun:1,flare:4,vine:1,wind:1,fang:2}[z.style]
      for(let u of targets(p))if(dist(u,z)<z.r){
        const force=z.style==='wind'?-190:z.style==='flare'?380:90
        hit(u,p,dmg,direction(z,u),force,z.style==='vine'?'root':'')
      }
    }
    zones=zones.filter(z=>z.pulses>0)
  }
  function input(p,dt){
    if(!api.cpu||!p.i)return {
      x:+!!api.held(p.i,'right')-!!api.held(p.i,'left'),
      y:+!!api.held(p.i,'down')-!!api.held(p.i,'up'),
      a:api.held(p.i,'a')||api.pressed(p.i,'a'),b:api.pressed(p.i,'b'),c:api.pressed(p.i,'c')
    }
    cpuThink-=dt
    if(cpuThink<=0){
      cpuThink=[.29,.16,.085][difficulty]
      let boss=foes.find(u=>live(u)&&u.type!=='bat')
      const target=owner===p?chest:owner||token||(level===1&&reset<=0?seals[rune]:boss)
      const enemy=aim(p), d=enemy?dist(p,enemy):Infinity
      const stop=target===boss&&boss?39:0
      cpuTarget=(target&&dist(target,p)>stop)?route(room,p,target):null
      let danger=foes.some(u=>u.wind>0&&dist(p,u)<80)
      cpuInput={
        a:d<63&&Math.random()<[.48,.83,1][difficulty],
        b:!p.step&&Math.random()<[.02,.15,.24][difficulty]&&
          ((danger&&difficulty>0)||(cpuTarget&&dist(cpuTarget,p)>125)),
        c:d<110&&Math.random()<[.07,.29,.58][difficulty]
      }
      if(!difficulty&&Math.random()<.22)cpuTarget=null
    }
    let a=cpuTarget?direction(p,cpuTarget):0
    const speed=cpuTarget&&dist(cpuTarget,p)>4?[.63,.85,1][difficulty]:0
    const result={x:cos(a)*speed,y:sin(a)*speed,...cpuInput}
    cpuInput.b=cpuInput.c=false
    return result
  }
  function status(u,dt){
    for(let key of ['protect','hurt','root','slow'])u[key]=max(0,u[key]-dt)
    move(u,u.dx*dt,u.dy*dt)
    u.dx*=Math.exp(-11*dt);u.dy*=Math.exp(-11*dt)
  }
  function player(p,dt){
    if(!live(p)){
      p.down-=dt
      if(p.down<=0){spawn(p);p.power=2;ring(p.x,p.y-10,p.color,56)}
      return
    }
    status(p,dt)
    for(let key of ['cast','swipe','slash','step','dash','power'])p[key]=max(0,p[key]-dt)
    const k=input(p,dt), mag=hypot(k.x,k.y)
    p.move=false
    if(p.hurt>.08)return
    if(!p.dash&&mag>.04&&!p.cast){
      p.dir=Math.atan2(k.y,k.x)
      if(abs(k.x)>.05)p.face=k.x>0?1:-1
    }
    if(k.b&&!p.step&&!p.root&&!p.cast){
      p.dash=.165;p.step=1.85;p.dashDir=p.dir;p.connected=new Set()
      api.sfx('dash')
    }
    if(p.dash){
      move(p,cos(p.dashDir)*dt*650,sin(p.dashDir)*dt*650)
      burst(p.x,p.y-16,p.hero.color,2)
      for(let u of targets(p))if(!p.connected.has(u)&&dist(u,p)<36){
        p.connected.add(u);hit(u,p,1,p.dashDir,236)
      }
      return
    }
    if(mag&&!p.root){
      const speed=182*p.hero.speed*(owner===p ? .85 : 1)*(p.cast ? .35 : p.slow ? .52 : 1)/max(mag,1)
      move(p,k.x*dt*speed,k.y*dt*speed);p.move=true
    }
    if(k.c&&!p.power){cast(p);return}
    if(k.a&&!p.slash&&!p.cast){
      p.combo=elapsed-(p.last??-10)<.85?(p.combo+1)%3:0
      const heavy=p.combo===2
      p.slash=(heavy ? .53 : .34)/p.hero.power;p.swipe=.21;p.last=elapsed
      const target=aim(p)
      p.arc=target&&dist(p,target)<82?direction(p,target):p.dir
      if(abs(cos(p.arc))>.12)p.face=cos(p.arc)>0?1:-1
      let contact=false
      for(let u of targets(p)){
        const a=direction(p,u)
        if(dist(p,u)<(heavy?79:68)&&cos(a-p.arc)>-.25&&line(room,p,u)){
          contact=hit(u,p,heavy?2:1,a,heavy?267:92)||contact
        }
      }
      if(!contact)api.sfx('dash')
    }
  }
  function enemy(u,dt){
    if(!live(u))return
    status(u,dt)
    const bat=u.type==='bat',dragon=u.type==='dragon'
    const [victim]=players.filter(live).sort((a,b)=>dist(u,a)-dist(u,b))
    if(!victim||u.root)return
    u.attack-=dt
    if(u.wind>0){
      u.wind-=dt
      if(u.wind<=0){
        if(dragon){
          const count=u.hp<=7?15:10
          for(let n=0;n<count;n++)missile(u,u.dir+n*TAU/count,count===15?218:174,1,'fire',{r:8,life:2.7})
        }
        const radius=bat?44:dragon?82:94
        ring(u.x,u.y-7,RED,radius)
        for(let p of players)if(dist(p,u)<radius)hit(p,null,bat?1:2,direction(u,p),244)
        u.attack=bat?1.58:dragon&&u.hp>7?2.15:1.72
      }
      return
    }
    if(u.attack<=0&&(dragon||dist(u,victim)<(bat?34:79))){
      u.wind=bat ? .37 : .69;u.dir=direction(u,victim)
      return
    }
    if(dist(u,victim)<(bat?24:dragon?54:38))return
    u.think-=dt
    if(u.think<=0||!u.goal||dist(u,u.goal)<4){
      u.goal=route(room,u,victim);u.think=.16
    }
    const a=direction(u,u.goal),speed=(bat?79:dragon?58:64)*(u.slow ? .4 : 1)
    u.face=cos(a)>0?1:-1
    move(u,cos(a)*speed*dt,sin(a)*speed*dt)
  }
  function tickShots(dt){
    for(let m of shots){
      m.life-=dt
      const x=m.x+m.vx*dt,y=m.y+m.vy*dt
      if(!walkable(room,x,y)){
        if(m.bounces--<=0){m.life=0;continue}
        const flip=!walkable(room,x,m.y)
        if(flip)m.vx*=-1
        if(!flip||!walkable(room,m.x,y))m.vy*=-1
      } else {m.x=x;m.y=y}
      for(let u of m.p?targets(m.p):players){
        if(dist(m,u)<m.r+15&&hit(u,m.p,m.damage,Math.atan2(m.vy,m.vx),m.style==='tide'?400:114,m.style==='tide'?'slow':'')){
          m.life=0;break
        }
      }
    }
    shots=shots.filter(m=>m.life>0)
  }
  function quest(dt){
    lid=max(0,lid-dt)
    if(reset>0){
      reset-=dt
      if(reset<=0)objective()
      return
    }
    if(owner){
      if(dist(owner,chest)<41){
        award(owner,6);owner.keys++;owner.hp=min(7,owner.hp+2)
        owner=null;reset=2.8;lid=2.35
        burst(chest.x,chest.y-20,GOLD,34);ring(chest.x,chest.y-15,GOLD,86)
        api.sfx('coin')
      }
    } else if(token||level===1){
      let target=token||seals[rune]
      const near=players.filter(live).filter(p=>dist(target,p)<(token?34:29))
      if(!near.length)return
      const p=near.sort((a,b)=>dist(target,a)-dist(target,b)||(floor(elapsed*60)%2?1:-1))[0]
      if(token||rune===3){
        owner=p;token=null
        labels=labels.filter(l=>l.t!=='Vault key')
        pop(p.x,p.y-94,'Key taken',GOLD)
      }else rune++
      api.sfx('coin');ring(target.x,target.y-7,GOLD,45);burst(target.x,target.y,GOLD,12)
    }
  }
  function update(dt){
    if(done)return
    elapsed+=dt
    if(end){
      end-=dt
      if(end<=0){
        const [a,b]=players
        const delta=a.score-b.score
        done=true
        api.finish(!delta?-1:delta>0?0:1,`${a.score} – ${b.score} treasure  ·  ${a.keys} – ${b.keys} keys`)
      }
      return
    }
    if(intro>0){intro=max(0,intro-dt);return}
    time=max(0,time-dt)
    if(!time){
      if(level<2)enter()
      else end=.9
      return
    }
    shake=max(0,shake-21*dt)
    const first=floor(elapsed*60)%2
    player(players[first],dt);player(players[1-first],dt)
    tickZones(dt)
    for(let u of foes)enemy(u,dt)
    tickShots(dt)
    // Keep grounded combatants readable even when sprinting into one another.
    for(const p of players){
      if(!live(p)||p.dash)continue
      for(const u of targets(p)){
        if(u.dash||u.hero&&p.i===1)continue
        const reach=u.type==='bat'?19:30, overlap=reach-dist(p,u)
        if(overlap<=0)continue
        const a=direction(p,u), amount=min(4,overlap/2)
        move(p,-cos(a)*amount,-sin(a)*amount)
        move(u,cos(a)*amount,sin(a)*amount)
      }
    }
    foes=foes.filter(live)
    for(let b of returns){
      b.delay-=dt
      if(b.delay<=0)summon('bat',b.x,430)
    }
    returns=returns.filter(b=>b.delay>0)
    quest(dt)
    for(let e of motes){e.x+=e.dx*dt;e.y+=e.dy*dt;e.dy+=450*dt}
    for(let l of labels)l.y-=dt*30
    const alive=e=>(e.life-=dt)>0
    motes=motes.filter(alive);labels=labels.filter(alive);effects=effects.filter(alive)
  }

  // Indexed sprite art. Dark outlines keep silhouettes legible on every stone palette.
  const pixels={
    chest:[
      '  000000000000  ',' 02222222222220 ','0224444444444220','0252333333332520',
      '0252333333332520','0222222222222220','0000002222000000','0253222552223520',
      '0253332002333520','0253112222113520','0222222222222220',' 00000000000000 '
    ],
    open:[
      '  000000000000  ',' 02222222222220 ','0221111111111220','0200000000000020',
      '0200025002500020','0222522522252220','0000002222000000','0253222552223520',
      '0253332002333520','0253112222113520','0222222222222220',' 00000000000000 '
    ],
    key:[
      '  0000       ',' 025520      ','0200020 00000','0500022225550',
      '0200022222220',' 02220 020020','  000  000000'
    ],
    bat:[
      ' 000           000 ','025200 0   0 002520',' 02223020 02032220 ',
      '  023302222203320  ','  032024444420230  ','  030215515512030  ',
      '  00 021111120 00  ','  0   0151510   0  ','       00000       '
    ],
    warden:[
      '    0   000   0    ','   020 02520 020   ','   0520255520250   ',
      '   0522222222250   ','    01111111110    ','    03155155130    ',
      ' 00003111111130000 ','0222203114113022220','0552200222220055220',
      '0223303255523033220','0331103215123011330',' 000 031111130 000 ',
      ' 030  0222220  030 ','  0  033303330  0  ','     011101110     ','     000000000     '
    ],
    dragon:[
      '        0         0        ','       050       050       ','  00   0520  0  0250   00  ',
      ' 0220  0322025202230  0220 ','025220 0322222222230 022520','020332002552222255200233020',
      '030442202222252222202244030','030444203011222110302444030','030442030551222155030244030',
      '030420030111222111030024030',' 0040 03222222222230  0400 ','   0  003250555052300  0   ',
      '     02203000000030220     ','    0223305533355033220    ','    0331100333330011330    ',
      '    055510 00000 015550    ','     0000         0000     '
    ],
    heart:[' 00 00 ','0220220','0252220','0222220',' 02220 ','  020  ','   0   ']
  }
  const treasure=[INK,'#673137',GOLD,'#9e4436','#d37837',IVORY]
  const creature={
    bat:[INK,'#332256','#8976d3','#563f96','#baa5f2','#ffdb75'],
    warden:[INK,'#172b4a',GOLD,'#596689','#9d81a5',MINT],
    dragon:[INK,'#532245','#e14b48','#982944','#ffad54','#ffdf84']
  }
  function box(x,y,w,h,color,ctx=c){
    ctx.fillStyle=color;ctx.fillRect(round(x),round(y),round(w),round(h))
  }
  function art(id,x,y,palette,scale=3){
    const rows=pixels[id]
    const left=round(x-rows[0].length*scale/2),top=round(y-rows.length*scale)
    for(let i=0;i<rows.length;i++){
      const row=rows[i]
      for(let j=0;j<row.length;j++){
        if(row[j]===' ')continue
        const from=j
        while(row[j+1]===row[from])j++
        box(left+from*scale,top+i*scale,(j-from+1)*scale,scale,palette[row[from]])
      }
    }
  }
  function disc(x,y,rx,ry,color){
    c.fillStyle=color;c.beginPath();c.ellipse(round(x),round(y),rx,ry,0,0,TAU);c.fill()
  }
  function arc(x,y,r,col,w,start=0,end=TAU){
    c.beginPath();c.strokeStyle=col;c.lineWidth=w;c.arc(round(x),round(y),r,start,end);c.stroke()
  }
  function glint(x,y,col,n=4){
    box(x-n,y-1,n*2+2,2,col);box(x-1,y-n,2,n*2+2,col)
  }
  function halo(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'92');g.addColorStop(1,col+'00')
    box(x-r,y-r,r*2,r*2,g)
  }
  function tileMap(ctx){
    const [dark,shade,base,edge,light]=room.rock,[abyss,deep,foam,shine]=room.water
    let seed=1595+level
    const random=bound=>floor(((seed=seed*16807%2147483647)/2147483647)*bound)
    const b=(x,y,w,h,col)=>box(x,y,w,h,col,ctx)
    b(0,0,960,540,INK)
    for(let y=65;y<510;y+=16){
      for(let x=(y%32===1?-22:0);x<960;x+=44){
        b(x+1,y,42,15,dark);b(x+1,y,42,2,shade)
        b(x+2,y+2,40,9,random(3)?shade:base)
      }
    }
    b(left-6,top-4,892,408,INK)
    for(let k=0;k<C*R;k++){
      const p=center(k), x=p.x-22,y=p.y-22
      if(!walkable(room,p.x,p.y)){
        b(x,y,44,44,deep)
        if(walkable(room,p.x,p.y-44)){
          b(x,y,44,13,abyss);b(x,y,44,5,dark)
          b(x,y+12,44,2,foam)
        }
        if(walkable(room,p.x-44,p.y))b(x,y,6,44,abyss)
        if(walkable(room,p.x+44,p.y))b(x+40,y,4,44,foam)
        if(walkable(room,p.x,p.y+44))b(x,y+41,44,3,foam)
        for(let i=0;i<12;i++)b(x+6+random(22),y+10+random(30),4+random(8),2,i===1?shine:random(4)?foam:abyss)
        continue
      }
      const stone=random(10)?base:shade
      b(x,y,44,44,dark);b(x,y,43,41,shade);b(x+2,y,41,2,edge)
      b(x,y+2,2,37,edge);b(x+2,y+2,39,35,stone)
      b(x+4,y+37,33,2,stone)
      for(let i=0;i<8;i++)b(x+4+random(30),y+4+random(30),2+random(6),2,random(4)?stone:edge)
      if(!random(4))for(let j=0;j<5;j++){
        b(x+28+j*3,y+j*3,4,3,shade);b(x+27+j*3,y+j*3+3,4,1,edge)
      }
      if(k<C||k>=C*(R-1)||! (k%C)||k%C===C-1){
        b(x+5,y+4,34,32,edge);b(x+7,y+6,30,28,base)
        b(x+13,y+16,18,8,shade);b(x+18,y+11,8,18,shade)
        b(x+20,y+18,4,4,edge)
      }
    }
    // Inlaid processional aisle and shadows of the perimeter wall.
    for(const x of [438,520]){
      b(x,top,2,394,light)
      for(let y=top;y<484;y+=44){
        b(x-3,y+17,8,8,shade);b(x-1,y+19,4,4,room.accent)
      }
    }
    b(left,top,880,16,'#0c0a224b');b(left,top,12,396,'#0c0a224b')
    b(left+866,top,14,396,'#0c0a224b')
    // Gold-inlaid upper gallery with banners, sconces and a recessed vault.
    for(let x=40;x<920;x+=44){
      b(x,87,44,50,INK); b(x+1,89,42,44,shade)
      b(x+3,91,38,35,base);b(x+5,93,34,29,shade)
      b(x+7,95,30,2,dark); b(x+7,95,2,25,dark)
      b(x+4,125,36,3,edge); b(x+1,133,42,2,edge)
    }
    for(const x of [172,392,568,788]){
      b(x-14,82,28,5,INK);b(x-13,82,26,2,GOLD)
      for(let i=-5;i<=5;i++){
        const h=35-abs(i)*2
        b(x+i*2,86,2,h+4,INK);b(x+i*2,86,2,h+1,GOLD)
        if(abs(i)<5)b(x+i*2,86,2,h-1,['#165265','#642792','#91263c'][level])
      }
      for(let i=-3;i<=3;i++)b(x-5+abs(i)*2,95+i*2,12-abs(i)*4,2,room.accent)
    }
    for(let i=0;i<8;i++){
      const w=30+i*3
      b(480-w,75+i*4,w*2,63-i*4,edge)
      b(483-w,78+i*4,w*2-6,60-i*4,light)
      b(487-w,82+i*4,w*2-14,56-i*4,dark)
    }
    b(438,111,84,26,INK)
    for(const x of [432,526]){
      b(x-3,102,9,34,edge); b(x-2,102,3,34,light)
      b(x-6,100,15,4,GOLD);b(x-6,133,15,4,GOLD)
    }
    for(const x of [4,918])for(let y=76;y<485;y+=98){
      b(x,y,38,36,INK);b(x+2,y,34,30,shade);b(x+2,y,34,22,light)
      b(x+5,y+3,28,18,base);b(x+8,y+6,22,12,edge)
      b(x+15,y+9,8,8,shade)
      for(let i=0;i<7;i++){
        const vx=x+6+(i%3)*4
        b(vx,y+28+i*4,7,4,level===2?'#aa4857':'#287065')
        b(vx+1,y+28+i*4,5,2,level===2?'#ff975d':'#60ae84')
      }
    }
    for(let x=40;x<920;x+=44){
      b(x,487,42,9,dark);b(x,487,42,3,edge)
      b(x,76,42,11,base);b(x,76,42,3,light);b(x,84,42,3,shade)
    }
    for(let x of [106,854]){
      const color=x===106?P[0]:P[1]
      for(let i=-9;i<=9;i++)b(x-19+2*abs(i),289+i*2,38-abs(i)*4,2,color+'55')
      b(x-4,286,8,8,color)
    }
  }
  function landscape(){
    if(!floorArt&&typeof document!=='undefined'){
      floorArt=document.createElement('canvas');floorArt.width=960;floorArt.height=540
      tileMap(floorArt.getContext('2d'))
    }
    if(floorArt)c.drawImage(floorArt,0,0)
    else tileMap(c)
    for(let k=0;k<C*R;k++){
      const p=center(k)
      if(walkable(room,p.x,p.y))continue
      const t=elapsed*3+k*5
      box(p.x+10*sin(t)-5,p.y+6*cos(t),10,2,room.water[3])
      box(p.x+5*cos(t)+6,p.y+9+4*sin(t),6,2,room.water[2])
    }
    for(let x of [62,348,612,898]){
      const y=94
      box(x-6,y-12,12,21,INK);box(x-4,y-12,8,18,'#8d5238')
      box(x-10,y-16,20,6,INK);box(x-8,y-15,16,3,GOLD)
      halo(x,y-17,47,'#ffb243')
      box(x-7,y-24,14,9,'#ff7936');box(x-5,y-31+sin(elapsed*13+x)*2,9,14,GOLD)
      box(x-2,y-22,5,7,IVORY)
    }
    for(let x of [238,722]){
      box(x-13,98,26,10,INK);box(x-11,99,22,8,room.rock[4])
      box(x-8,102,16,5,INK)
      for(let j=0;j<3;j++){
        box(x-6+j*5,106,5,29,room.water[2])
        box(x-6+j*5,107+((elapsed*44+j*19)%22),3,7,room.water[3])
      }
      disc(x,136,14,4,room.water[1])
      box(x-10+sin(elapsed*7)*3,134,17,2,room.water[3])
    }
    for(let n=0;n<25;n++){
      const x=54+(n*199)%839,y=top+389-((n*37+elapsed*22)%385)
      if(sin(n*1.5+elapsed*3)>.65)box(x+sin(y*.03)*6,y,3,3,room.accent)
    }
  }
  function runePad(p,n){
    const active=rune===n&&!owner,spent=rune>n||owner
    disc(p.x,p.y,31,22,INK)
    disc(p.x,p.y-2,28,19,active?GOLD:spent?MINT:room.rock[4])
    disc(p.x,p.y-2,25,17,room.rock[0])
    if(active){
      halo(p.x,p.y-2,44,GOLD)
      arrow(p.x,p.y-29,GOLD)
    }
    api.text(spent?'◆':String(n+1),p.x,p.y-2,22,active?GOLD:spent?MINT:IVORY)
  }
  function arrow(x,y,col){
    y+=round(3*sin(elapsed*6))
    for(let i=0;i<5;i++){
      box(x-10+i*2,y+i*2,20-i*4,3,INK)
      if(i<4)box(x-8+i*2,y+i*2+1,16-i*4,2,col)
    }
  }
  function goals(){
    if(level===1&&!reset&&!token)for(let i=0;i<4;i++)runePad(seals[i],i)
    disc(chest.x,chest.y+1,32,8,'#110c2588')
    if(owner||lid)halo(chest.x,chest.y-17,59,GOLD)
    art(lid?'open':'chest',chest.x,chest.y+3,treasure)
    if(owner)arrow(chest.x,chest.y-53,GOLD)
    if(lid)for(let i=0;i<5;i++)glint(chest.x+22*cos(elapsed*4+i*3),chest.y-27+13*sin(i*8+elapsed*5),GOLD)
    if(token)disc(token.x,token.y,22,6,'#1407255e')
  }
  function actor(u){
    const {x,y}=u
    if(!u.hero){
      const big=u.type!=='bat', scale=u.type==='dragon'?3:big?3:2
      const h=pixels[u.type].length*scale
      const bob=sin(elapsed*4+u.phase)*4
      disc(x,y,big?26:14,big?8:5,'#170d2e75')
      if(u.wind>0){
        const r=!big?44:u.type==='dragon'?82:94
        disc(x,y,r,r,'#ff31412b')
        arc(x,y,r,RED,2)
        arc(x,y,r*(1-u.wind/(big ? .69 : .37)),RED,2)
      }
      if(u.type==='dragon'&&u.hp<=7)halo(x,y-18,55,RED)
      if(u.hurt>0)c.globalAlpha=.56
      art(u.type,x,y-6+bob,creature[u.type],scale)
      if(u.type!=='warden'){
        const wing=u.type==='dragon'?35:17, flap=u.type==='dragon'?10:6
        for(let sign of [-1,1])for(let j=0;j<5;j++){
          const wx=x+sign*(wing+j*2), wy=y-5+bob-h*.69+(j+1)*sin(elapsed*flap+u.phase)*2.3
          box(wx-1,wy-2,4,13-j*2,INK)
          box(wx,wy,2,9-j*2,creature[u.type][2])
        }
      }
      c.globalAlpha=1
      const w=big?59:27
      box(x-w/2-2,y-h-17+bob,w+4,8,INK)
      box(x-w/2,y-h-15+bob,w*u.hp/u.maxHp,4,big?GOLD:RED)
      if(big&&!token&&!owner)art('key',x,y-h-22+bob,treasure,2)
    }else{
      const down=!live(u), pose=down?'ko':end?'win':u.hurt?'hit':u.cast?'special':u.swipe?(u.combo===2?'kick':'punch'):u.dash?'jump':u.move?'run':'idle'
      disc(x,y+1,23,8,'#0f092665')
      disc(x,y+1,22,7,u.color);disc(x,y,19,5,room.rock[0])
      if(u.protect>0&&!u.hurt)arc(x,y-25,33,u.color+'9f',2)
      if(u.dash)halo(x,y-19,36,u.hero.color)
      if(down)c.globalAlpha=.63
      else if(u.hurt)c.globalAlpha=.6
      const phase=down?min(1,(2-u.down)*2):u.cast?1-u.cast/.4:u.swipe?1-u.swipe/.21:undefined
      api.sprite(u.hero,x,y,62,u.face,pose,phase)
      c.globalAlpha=1
      if(u.swipe>0&&!u.cast){
        const a=u.arc??u.dir, progress=1-u.swipe/.21, rad=u.combo===2?66:56
        const turn=(u.combo===1?-1:1)*(progress-.5)*1.95
        const start=a+turn-1.03, end=a+turn+1.03
        arc(x,y-18,rad,u.hero.color,6,start,end);arc(x,y-18,rad+3,IVORY,2,start,end)
      }
      if(down)api.text('Return '+Math.ceil(u.down),x,y-47,16,IVORY)
      else if(owner===u){
        art('key',x,y-65,treasure,2)
      } else {
        const label=u.i&&api.cpu?'CPU':'P'+(u.i+1)
        api.text(label,x,y-67,15,u.color)
      }
    }
    if(u.root>0)for(let i=0;i<5;i++)arc(x+i*9-18,y-5,7,'#84fd88',3,PI,TAU)
    if(u.slow>0)arc(x,y-4,22,'#78e5ff',3,0,PI)
  }
  function pulse(e){
    const t=1-e.life/e.d, r=e.r*t
    c.save()
    c.translate(e.x,e.y)
    if(e.style==='shade'){
      disc(0,0,r,r,'#16082590')
      arc(0,0,r,e.color,5,t*7,t*7+PI)
      arc(0,0,r,IVORY,2,t*7+.5,t*7+PI)
    }else if(e.style==='sun'){
      for(let i=0;i<12;i++){
        c.rotate(TAU/12)
        box(-2,r*.6,5,r*.4,GOLD)
        if(i%2)glint(0,r,IVORY,8)
      }
      arc(0,0,r*.8,GOLD,2)
    }else if(e.style==='vine'){
      arc(0,0,r,'#7cdb8a',4)
      for(let j=0;j<14;j++){
        c.rotate(TAU/14)
        box(-2,r-12,4,18,'#7cdb8a')
        box(-9,r+2,18,7,e.color)
        box(-4,r-3,8,16,e.color)
        box(-2,r+3,4,4,IVORY)
      }
    }else if(e.style==='fang'){
      c.rotate(-.52)
      for(let j=-1;j<2;j++){
        const x=j*18+t*43-24
        box(x,-54,8,104,e.color)
        box(x+2,-66,3,125,IVORY)
      }
    }else if(e.style==='wind'){
      for(let j=0;j<4;j++){
        const a=t*7+j*1.6
        c.beginPath()
        c.ellipse(0,-j*10,(e.r-r)*(.5+.12*j),25,0,a,a+PI)
        c.strokeStyle=j%2===0?e.color:IVORY;c.lineWidth=4;c.stroke()
      }
    }else{
      if(e.style==='flare'){
        for(let j=0;j<18;j++){
          c.rotate(TAU/18)
          box(-6,r-25,12,31,e.color)
          box(-3,r-15,6,29,GOLD)
        }
        disc(0,0,r,r,'#ff612432')
      }
      arc(0,0,r,e.color,5)
    }
    c.restore()
  }
  function magic(){
    for(let z of zones)arc(z.x,z.y-12,z.r,z.p.hero.color+'aa',2)
    for(let m of shots){
      const x=m.x,y=m.y-18
      halo(x,y,24,m.color)
      if(m.style==='card'){
        c.save();c.translate(x,y);c.rotate(elapsed*12)
        box(-7,-10,14,20,IVORY);box(-4,-5,8,10,m.color);c.restore()
      }else if(m.style==='gem'){
        for(let i=-5;i<=5;i++)box(x-6+abs(i),y+i*2,13-abs(i)*2,2,m.color)
        glint(x,y,IVORY)
      }else if(m.style==='tide'){
        const a=Math.atan2(m.vy,m.vx)
        arc(x,y,17,m.color,11,a-1.5,a+1.5)
        arc(x,y,21,IVORY,3,a-1.5,a+1.5)
      }else{
        disc(x,y,m.r,m.r,m.color);disc(x,y,4,4,IVORY)
      }
    }
    for(let e of effects){
      c.globalAlpha=e.life/e.d
      if(e.to){
        c.beginPath();c.moveTo(e.x,e.y)
        for(let i=1;i<=9;i++)c.lineTo(e.x+(e.to.x-e.x)*i/9,e.y+(e.to.y-e.y)*i/9+(i===9?0:i%2?9:-9))
        c.strokeStyle=e.color;c.lineWidth=9;c.stroke();c.strokeStyle=IVORY;c.lineWidth=3;c.stroke()
      }else pulse(e)
    }
    c.globalAlpha=1
    for(let m of motes)box(m.x,m.y,m.life>.2?5:3,m.life>.2?5:3,m.col)
    if(token){
      halo(token.x,token.y-15,49,GOLD)
      art('key',token.x,token.y-4+round(4*sin(elapsed*5)),treasure)
    }
    for(let l of labels){
      c.globalAlpha=min(1,l.life*4)
      api.text(l.t,clamp(l.x,89,871),max(85,l.y),l.size,l.color)
    }
    c.globalAlpha=1
  }
  function hud(){
    box(0,0,960,68,INK);box(0,67,960,2,room.accent)
    for(let p of players){
      const x=p.i?612:18
      box(x,11,4,46,p.color)
      api.text((p.i&&api.cpu?'CPU':('P'+(p.i+1)))+'  '+p.hero.name,x+13,18,21,p.color,'left')
      api.text(String(p.score),x+322,27,36,GOLD,'right')
      art('key',x+255,32,treasure,2)
      for(let j=0;j<7;j++)art('heart',x+21+j*17,53,[INK,'',j<p.hp?RED:'#453b5c','','',j<p.hp?'#ffb5a2':'#514365'],2)
      for(const [off,t,frac,ink] of [[145,'Dash',1-p.step/1.85,p.color],[214,'Power',1-p.power/7,p.hero.color]]){
        const start=x+off
        api.text(t,start+30,42,14,frac>=1?IVORY:'#988fab')
        box(start,52,60,5,'#443458');box(start,52,60*frac,5,ink)
      }
    }
    api.text((level+1)+'/3   '+room.name,480,18,19,room.accent)
    api.text(String(Math.ceil(time)),480,46,29,time<=5?RED:IVORY)
    box(0,495,960,45,INK);box(0,495,960,2,room.accent)
    let msg=objectiveText()
    if(owner)msg=(owner.i&&api.cpu?'CPU':('P'+(owner.i+1)))+' has the key  •  Bank it at the chest or steal it by KO!'
    else if(token)msg='Grab the golden key and run to the chest!'
    else if(reset>0)msg='Key banked!   +6 treasure   •   +2 health'
    api.text(msg,480,518,19,IVORY)
    if(intro>0||end){
      box(0,205,960,110,'#0b081eee');box(0,205,960,2,GOLD);box(0,313,960,2,GOLD)
      api.text(end?'Vault sealed':room.name,480,241,33,GOLD)
      api.text(end?'The count is in':objectiveText(),480,282,21,IVORY)
    }
  }
  function objectiveText(){
    return ['Slay the warden for the vault key.','Touch the four runes in order to forge a key.','Dodge the fire and slay the dragon for its key.'][level]
  }
  function draw(){
    c.save()
    box(0,0,960,540,INK)
    c.save()
    if(shake)c.translate(round(sin(elapsed*80)*shake),round(cos(elapsed*93)*shake))
    landscape();goals()
    for(let actorUnit of [...foes,...players].sort((a,b)=>a.y-b.y))actor(actorUnit)
    magic()
    c.restore()
    hud()
    c.restore()
  }
  enter()
  return {update,draw}
}
