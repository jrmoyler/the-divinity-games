// Heart Throne duels. All hit timings are measured in the shell's 60 Hz ticks.
export const guide = {
  goal: 'Win two rounds by knockout or by leading on health when time runs out.',
  actions: { a:'Strike', b:'Kick', c:'Power' },
  tips: [
    'Move sideways, jump with Up and double-tap a direction to dash.',
    'Hold Down to block. Tap it just before impact to parry.',
    'Chain two strikes into a kick. Down + Strike spends 25. Power costs 50.'
  ]
}

export const kits = [
  { finisher:'Prism Break', effect:'Crack guards with a crystal bolt.', reach:8, launch:15 },
  { finisher:'Shade Cut', effect:'Vanish and slash from the far side.', reach:1, launch:18 },
  { finisher:'Halo Rise', effect:'Call a healing pillar at your rival’s feet.', reach:4, launch:30 },
  { finisher:'Loaded Dice', effect:'Bounce three cards across the court.', reach:5, launch:14 },
  { finisher:'Cinder Heel', effect:'Ignite nearby rivals in a fire burst.', reach:0, launch:19 },
  { finisher:'Riptide', effect:'Drag a rival close with a cresting wave.', reach:13, launch:17 },
  { finisher:'Briar Lash', effect:'Snare a rival on a bed of thorns.', reach:16, launch:28 },
  { finisher:'Cyclone', effect:'Launch rivals with a moving whirlwind.', reach:9, launch:10 },
  { finisher:'Arc Knee', effect:'Flash forward with a lightning strike.', reach:1, launch:12 },
  { finisher:'Feral Rake', effect:'Leap into a diving claw attack.', reach:3, launch:10 }
]

// Down + Strike trades a quarter of the power meter for a character
// technique. Values describe startup, reach, damage, step speed and arc.
export const techniques = [
  { name:'Glass Edge', wind:13, reach:193, damage:17, step:3, guardDamage:96, fx:'prism' },
  { name:'Ghost Step', wind:10, reach:230, damage:15, step:-10, dodge:9, fx:'shade' },
  { name:'Dawn Kiss', wind:11, reach:164, damage:16, step:4, heal:8, fx:'halo' },
  { name:'False Deal', wind:16, reach:148, damage:13, step:6, guardDamage:110, fx:'card' },
  { name:'Hot Rush', wind:15, reach:158, damage:20, step:22, burn:24, fx:'sun' },
  { name:'Tide Hook', wind:11, reach:230, damage:14, step:2, push:-16, fx:'wave' },
  { name:'Rose Pin', wind:14, reach:207, damage:14, step:3, root:43, fx:'thorns' },
  { name:'Sky Heel', wind:8, reach:165, damage:16, step:9, lift:20, kick:true, fx:'vortex' },
  { name:'Wire Tap', wind:3, reach:156, damage:11, step:7, stun:25, fx:'arc' },
  { name:'Lynx Dive', wind:14, reach:159, damage:24, step:14, leap:10, kick:true, fx:'fang' }
]

const FLOOR=454, MAX=235, ROUND=40*60
const ink='#130e29', gold='#ffe39a', paper='#fff6e6'
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const sat=v=>clamp(v,0,1)
const keys=['left','right','up','down','a','b','c']
const neutral=()=>({left:false,right:false,up:false,down:false,a:false,b:false,c:false})
const random=(a,b)=>a+Math.random()*(b-a)
const grounded=p=>p.y===FLOOR
const gain=(p,amount)=>{p.mana=Math.min(100,p.mana+amount)}
const fighter=(hero,i)=>({
  hero,i,id:hero.id,kit:kits[hero.id],x:i?712:248,y:FLOOR,dir:i?-1:1,
  hp:MAX,delayed:MAX,mana:50,shield:100,vx:0,vy:0,walking:false,
  step:0,dash:0,dashCD:0,lastDir:0,tap:0,guard:false,parry:0,parryCD:0,
  inv:0,stun:0,flash:0,move:null,next:null,buffer:0,jump:0,chain:0,chainTime:0,
  root:0,burn:0,combo:0,comboTime:0,grace:0,message:'',label:0,
  mind:neutral(),think:0
})

export default function create(api){
  const {ctx:g,text,sfx,heroes}=api
  const difficulty=clamp(api.difficulty??1,0,2)
  const score=[0,0]
  let ps,shots,fx,time,stop,shake,intro,outro,victor,done=false,elapsed=0
  function reset(){
    ps=heroes.map(fighter)
    shots=[]; fx=[]; time=ROUND; stop=shake=outro=0
    intro=80; victor=-1
  }
  reset()
  function tag(p,msg,life=42){
    p.message=msg;p.label=life
  }
  function effect(kind,x,y,color,life,dir=1,size=1){
    fx.push({kind,x,y,color,life,max:life,dir,size})
  }
  function burst(x,y,color,strength=1){
    effect('spark',x,y,color,11,1,strength)
    for(let i=0;i<9*strength;i++){
      const a=random(0,Math.PI*2),speed=random(2,11)*strength
      const life=Math.floor(random(11,24))
      fx.push({kind:'chip',x,y,life,max:life,color:i%3?color:paper,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed})
    }
  }
  function stepFX(){
    for(const e of fx){
      e.life--
      if(e.kind==='chip'){e.x+=e.vx;e.y+=e.vy;e.vy+=.35}
    }
    fx=fx.filter(e=>e.life>0)
    shake=Math.max(0,shake-.62)
  }
  // A CPU makes decisions on a clock. It sees telegraphs, distance and
  // projectiles, never a player's button presses or the next buffered move.
  function robot(p,o){
    const press=neutral()
    if(--p.think<=0){
      const k=neutral(),gap=Math.abs(o.x-p.x)
      const toward=o.x>p.x?'right':'left', away=toward==='left'?'right':'left'
      const incoming=o.move&&!o.move.spent&&o.move.age<o.move.wind+o.move.active
      const danger=(incoming&&(gap<194||o.move.type==='c'))||
        shots.some(s=>s.owner===o && Math.abs(s.x-p.x)<155)
      const opening=o.move&&(o.move.spent||o.move.age>=o.move.wind+o.move.active)
      const attempt=key=>{k[key]=true;press[key]=true}
      p.think=Math.round(random(10,19)*[1.36,.92,.65][difficulty])
      if(p.stun>6 || p.move?.type==='c'){
        p.think=6
      }else if(danger && Math.random()<[.21,.48,.83][difficulty] && p.shield>23){
        attempt(Math.random()<.17 && grounded(p)?'up':'down')
        if(k.up)k[toward]=true
      }else if(grounded(p)&&!p.move&&p.mana>=25&&gap<techniques[p.id].reach&&Math.random()<[.08,.14,.21][difficulty]){
        attempt('down');attempt('a')
      }else if(opening&&gap<181&&Math.random()<[.09,.33,.84][difficulty]){
        attempt(gap>142||p.chain===2?'b':'a')
      }else if(gap>151&&gap<173&&difficulty===2&&Math.random()<.58){
        attempt('b')
      }else if(p.mana>=50 && (p.id===4?gap<209:p.id===8||p.id===9?gap<365:true) && Math.random()<[.14,.24,.36][difficulty]){
        attempt('c')
      }else if(gap>166){
        k[toward]=true
        if(gap<320&&Math.random()<.18)attempt('up')
        if(gap<220-19*difficulty&&Math.random()<.43)attempt('b')
      }else{
        const r=Math.random()
        if(r<[.19,.13,.09][difficulty]) k[away]=true
        else if(r<[.40,.25,.19][difficulty])attempt('down')
        else{
          if(gap>123)k[toward]=true
          attempt(p.chain===2||gap>151||Math.random()<[.42,.31,.18][difficulty]?'b':'a')
        }
      }
      p.mind=k
    }
    return {hold:p.mind,press}
  }
  function read(p){
    const hold=neutral(),press=neutral()
    for(const k of keys){
      hold[k]=api.held(p.i,k)
      press[k]=api.pressed(p.i,k)
    }
    return {hold,press}
  }
  function buffer(p,press){
    for(const k of ['c','b','a']){
      if(!press[k])continue
      if(k==='c' && p.mana<50){
        tag(p,'NEED 50',25)
        continue
      }
      p.next=k;p.buffer=10;break
    }
    if(press.up)p.jump=7
  }
  function begin(p,type,o){
    if(type==='tech'){
      const skill=techniques[p.id]
      p.dir=Math.sign(o.x-p.x)||p.dir
      p.move={type,age:0,wind:skill.wind,active:5,duration:skill.wind+24,skill}
      p.next=null;p.buffer=p.chain=p.parry=0
      p.mana-=25;p.vx=skill.step*p.dir;p.inv=skill.dodge||0
      if(skill.leap&&!p.root){p.vy=-skill.leap;p.y--}
      tag(p,skill.name.toUpperCase());sfx('dash')
      return
    }
    const superMove=type==='c', kick=type==='b',stage=superMove?0:p.chain
    const fin=stage===2
    const wind=superMove?p.kit.launch:Math.round(((kick?10:5)+(fin?2:0))/p.hero.speed)
    const active=superMove?1:kick?6:5
    const duration=superMove?wind+([23,24,18,30,26,21,20,20,28,34][p.id]):
      wind+active+(fin?24:kick?18:13)
    p.dir=Math.sign(o.x-p.x)||p.dir
    p.move={type,age:0,wind,active,duration,stage,hit:false,target:o.x,air:!grounded(p)}
    p.next=null;p.buffer=0
    if(superMove){
      p.mana-=50;p.chain=0
      tag(p,p.hero.special.toUpperCase(),duration+15)
      effect('charge',p.x,p.y-101,p.hero.color,wind,p.dir)
      sfx('magic')
    }else{
      p.vx=p.dir*(fin?7:kick?4:3)
      sfx('dash')
    }
  }
  function fire(p,o){
    const {id,dir,x,y,move:m}=p
    const send=(type,opts)=>shots.push({type,owner:p,dir,x:x+57*dir,y:y-97,vx:0,life:70,
      age:0,rx:23,ry:23,damage:28,push:13,lift:0,...opts})
    const color=p.hero.color
    switch(id){
      case 0:
        send('prism',{vx:dir*13,damage:32,rx:34,ry:32,guardDamage:106})
        break
      case 1:{
        burst(x,y-98,color,.85)
        const side=o.x+dir*101
        p.x=(side>872||side<88)?o.x-dir*101:side
        p.y=o.y;p.dir=Math.sign(o.x-p.x)||-dir;p.vy=0;p.inv=6
        effect('slash',p.x+71*p.dir,p.y-89,color,17,p.dir,1.35)
        send('shade',{x:p.x+67*p.dir,dir:p.dir,vx:0,rx:65,ry:70,y:p.y-90,damage:24,life:2})
        break
      }
      case 2:
        send('halo',{x:m.target,y:FLOOR-167,rx:45,ry:180,life:14,damage:23,lift:12})
        break
      case 3:
        for(let k=0;k<3;k++)send('card',{vx:dir*(7+k),delay:6*k,life:120,phase:k*1.6,damage:12,rx:18,ry:25,push:6})
        break
      case 4:
        send('sun',{x,y:y-91,rx:184,ry:120,life:11,damage:29,push:20,lift:10})
        break
      case 5:
        send('wave',{vx:dir*10,y:FLOOR-70,rx:43,ry:65,damage:22,push:-18,life:96})
        break
      case 6:
        send('thorns',{x:m.target,y:FLOOR-51,rx:67,ry:51,life:25,damage:23,push:1})
        break
      case 7:
        send('vortex',{vx:dir*8,rx:40,ry:106,damage:22,push:5,lift:23,life:90})
        break
      case 8: case 9:
        if(id===9){p.vy=-11;p.y-=2}
        p.inv=5
        send(id===8?'arc':'fang',{life:id===8?13:19,rx:54,ry:68,damage:id===8?27:32,push:18,lift:9})
        break
    }
  }
  const counters=['stun','inv','flash','dash','dashCD','tap','parry','parryCD','jump','root','grace','comboTime','chainTime','label']
  function move(p,o,input){
    const {press,hold}=input
    for(const k of counters)if(p[k]>0)p[k]--
    if(!p.comboTime)p.combo=0
    if(!p.chainTime)p.chain=0
    if(p.burn>0 && --p.burn%12===0){
      p.hp=Math.max(1,p.hp-2)
      effect('ember',p.x+random(-35,35),p.y-42,'#ff8438',16)
    }
    p.delayed=Math.max(p.hp,p.delayed-.48)
    gain(p,.045)
    buffer(p,press)
    const axis=Number(!!hold.right)-Number(!!hold.left)
    p.walking=false;p.guard=false
    if(!p.stun&&!p.dash){
      const m=p.move
      const cancel=m&&m.hit&&m.stage<2&&m.type!=='c'&&m.age>=m.wind+4
      if(!m)p.dir=Math.sign(o.x-p.x)||p.dir
      if((!m||cancel)&&grounded(p)&&hold.down&&p.next==='a'&&p.mana>=25){
        begin(p,'tech',o)
      }else if(!m&&grounded(p)&&hold.down){
        p.guard=true
        if(press.down&&!p.parryCD){
          p.parry=6;p.parryCD=31
        }
      }else if(!m||cancel){
        if(!m&&p.jump&&grounded(p)&&!p.root){
          p.vy=-18.7;p.jump=0;p.y--
          effect('dust',p.x,FLOOR,p.hero.color,13)
          sfx('jump')
        }
        const approach=axis&&Math.abs(o.x-p.x)>(hold.b?160:136)+p.kit.reach
        const type=p.next||(approach?null:hold.b?'b':hold.a?'a':null)
        if(type && (type!=='c'||p.mana>=50)){
          begin(p,type,o)
        }else if(!m&&axis&&!p.root){
          if((press.left||press.right)&&grounded(p)&&!p.dashCD){
            if(p.lastDir===axis&&p.tap>0){
              p.dash=8;p.dashCD=34;p.vx=axis*15;p.inv=4;sfx('dash')
            }
            p.lastDir=axis;p.tap=13
          }
          if(!p.dash){
            p.walking=true
            p.x+=axis*(grounded(p)?5.1:5.4)*p.hero.speed
            p.step=(p.step+.072)%1
          }
        }
      }
    }
    if(p.buffer>0 && --p.buffer===0)p.next=null
    if(!p.guard&&!p.stun)p.shield=Math.min(100,p.shield+.56)
    const m=p.move
    if(m){
      m.age++
      if(m.type==='c'){
        if(m.age===m.wind)fire(p,o)
        if((p.id===8||p.id===9)&&m.age>=m.wind&&m.age<m.wind+(p.id===8?13:19)){
          p.x+=p.dir*(p.id===8?22:15)
          effect('trail',p.x,p.y-95,p.hero.color,7,p.dir)
        }
      }else if(m.skill){
        if(m.age===m.wind){
          const x=p.x+p.dir*(m.skill.reach-61)
          effect('tech',x,p.y-92,p.hero.color,11,p.dir)
          fx[fx.length-1].shape=m.skill.fx
        }
      }else{
        if(m.air&&!grounded(p)&&!p.root)p.x+=axis*3.5
        if(m.age===m.wind)effect(m.type==='b'?'sweep':'slash',p.x+p.dir*63,p.y-(m.type==='b'?88:121),p.hero.color,11,p.dir,m.stage===2?1.2:.9)
      }
      if(m.age>=m.duration)p.move=null
    }
    if(p.dash)effect('trail',p.x,p.y-72,p.hero.color,8,Math.sign(p.vx))
    p.x+=p.vx
    if(!p.dash)p.vx*=.79
    // Constrain airborne knockback to the visible space. Compress the
    // final part of an upward launch instead of clipping the crown.
    if(p.y<302&&p.vy<0)p.vy*=.66
    p.y+=p.vy
    if(p.y>=FLOOR){
      if(p.vy>7)effect('dust',p.x,FLOOR,p.hero.color,13)
      p.y=FLOOR;p.vy=0
    }else p.vy+=1.15
    p.x=clamp(p.x,81,879)
  }
  function separate(){
    let [l,r]=ps
    if(l.x>r.x)[l,r]=[r,l]
    if(Math.abs(l.y-r.y)>133)return
    const overlap=96-(r.x-l.x)
    if(overlap>0){
      l.x=Math.max(81,l.x-overlap*.5)
      r.x=Math.min(879,Math.max(l.x+96,r.x+overlap*.5))
      l.x=Math.min(l.x,r.x-96)
    }
  }
  function resolve(p,o,s){
    if(o.inv>0||o.grace>0)return
    const melee=s.type==='a'||s.type==='b'
    const x=o.x-s.dir*37,y=o.y-104
    let blocked=o.guard
    if(blocked&&o.parry){
      tag(o,'PARRY');o.inv=16;o.parry=0;gain(o,16)
      burst(x,y,'#7afaff',1.4);stop=7;shake=3;sfx('block')
      if(melee||Math.abs(p.x-o.x)<170){p.move=null;p.stun=29;p.vx=-s.dir*9}
      return
    }
    if(blocked){
      o.shield-=s.guardDamage??(melee?24:48)
      if(o.shield<=0){
        blocked=false;o.shield=70;tag(o,'GUARD BREAK');sfx('break')
      }else{
        o.hp=Math.max(1,o.hp-(melee?1:3))
        o.vx=s.dir*6;gain(o,4);gain(p,3)
        effect('guard',x,y,'#acfaff',15,-s.dir)
        stop=3;sfx('block')
        return
      }
    }
    const fin=melee&&s.stage===2
    p.combo++;p.comboTime=47
    const damage=Math.round(s.damage*p.hero.power*Math.max(.64,1-(p.combo-1)*.085))
    o.hp=Math.max(0,o.hp-damage);gain(o,damage*.74)
    o.move=null;o.dash=o.chain=o.combo=o.parry=o.jump=0
    o.stun=fin?23:melee?14:20
    o.inv=melee?5:4
    o.vx=s.dir*s.push;o.vy=-s.lift;o.flash=5
    if(melee){
      if(p.move===s.move)p.move.hit=true
      p.chain=fin?0:s.stage+1;p.chainTime=30
      gain(p,fin?17:10)
      if(fin)tag(p,p.kit.finisher.toUpperCase())
    }
    if(s.skill){
      const k=s.skill
      if(k.heal&&p.hp>0)p.hp=Math.min(MAX,p.hp+k.heal)
      if(k.root)o.root=k.root
      if(k.burn)o.burn=k.burn
      if(k.stun)o.stun=k.stun
    }else if(!melee||fin){
      switch(p.id){
        case 0:o.shield=Math.max(1,o.shield-32);break
        case 1:p.inv=16;break
        case 2:if(p.hp>0)p.hp=Math.min(MAX,p.hp+(fin?4:10));break
        case 3:if(fin)gain(p,13);break
        case 4:o.burn=fin?36:60;break
        case 5:o.vx=-s.dir*(fin?10:18);break
        case 6:o.root=fin?37:67;o.vx=0;break
        case 7:o.vy=fin?-18:-23;break
        case 8:o.stun=28;break
        case 9:if(fin)o.vx=s.dir*25;break
      }
    }
    // A brief escape window caps corner loops, even against held attacks.
    if(p.combo>=5){o.grace=32;o.stun=13;o.vx=s.dir*21;p.comboTime=0}
    const heavy=fin||!melee||s.type==='b'
    burst(x,y,p.hero.color,heavy?1.35:1)
    stop=Math.max(stop,heavy?6:3);shake=heavy?6:3
    sfx(heavy?'heavy':'hit')
  }
  function impacts(){
    const pending=[]
    for(const p of ps){
      const o=ps[1-p.i],m=p.move
      if(!m||m.type==='c'||m.spent||m.age<m.wind||m.age>=m.wind+m.active)continue
      const kick=m.type==='b',fin=m.stage===2
      const reach=m.skill?.reach??((kick?174:148)+p.kit.reach+(fin?10:0))
      const dx=(o.x-p.x)*p.dir
      if(dx<0||dx>reach||Math.abs(o.y-p.y+(kick?-9:12))>127||o.inv||o.grace)continue
      m.spent=true
      if(m.skill){
        pending.push([p,o,{type:'tech',skill:m.skill,dir:p.dir,damage:m.skill.damage,
          push:m.skill.push??9,lift:m.skill.lift??0,guardDamage:m.skill.guardDamage??41}])
        continue
      }
      pending.push([p,o,{type:m.type,stage:m.stage,move:m,dir:p.dir,
        damage:(kick?15:10)+(fin?8:m.stage*2)+(m.air?3:0),
        push:fin?16:kick?6:3,lift:fin?9:0,guardDamage:fin?50:kick?33:20}])
    }
    for(const s of shots){
      if(s.delay>0){s.delay--;continue}
      const p=s.owner,o=ps[1-p.i]
      s.x+=s.vx;s.age++;s.life--
      if(s.type==='card')s.y=FLOOR-92+Math.sin(s.age*.13+s.phase)*61
      if(s.type==='arc'||s.type==='fang'){
        if(p.stun||!p.move){s.life=0;continue}
        s.x=p.x+57*s.dir;s.y=p.y-91
      }
      if(!s.spent&&Math.abs(s.x-o.x)<s.rx+39&&Math.abs(s.y-(o.y-92))<s.ry+82&&!o.inv&&!o.grace){
        s.spent=true
        if(s.vx)s.life=0
        if(s.type==='sun')s.dir=Math.sign(o.x-p.x)||s.dir
        pending.push([p,o,s])
      }
    }
    shots=shots.filter(s=>s.life>0&&s.x>-80&&s.x<1040)
    for(const hit of pending)resolve(...hit)
  }
  function update(){
    if(done)return
    elapsed++
    if(intro){
      if(--intro===23)sfx('select')
      return
    }
    if(stop){
      stop--
      for(const p of ps)if(!p.i||!api.cpu)buffer(p,read(p).press)
      return
    }
    stepFX()
    if(outro){
      for(const p of ps)p.y=Math.min(FLOOR,p.y+9)
      if(--outro===0){
        if(victor===-1||score[victor]===2){
          done=true;outro=1 // Preserve the victory and knockout poses underneath the results.
          const result=score[0]===score[1]?-1:Number(score[1]>score[0])
          api.finish(result,'Rounds  '+score[0]+' – '+score[1])
        }else reset()
      }
      return
    }
    time--
    const inputs=[read(ps[0]),api.cpu?robot(ps[1],ps[0]):read(ps[1])]
    for(const p of ps)move(p,ps[1-p.i],inputs[p.i])
    separate();impacts()
    if(time<=0||ps.some(p=>!p.hp)){
      const diff=ps[0].hp-ps[1].hp
      victor=diff===0?-1:Number(diff<0)
      if(victor>=0)score[victor]++
      outro=98
      shots=[];sfx('heavy')
    }
  }
  // Pixel geometry for the duel overlays and signature effects.
  function box(x,y,w,h,c){
    g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  function poly(c,...xy){
    g.fillStyle=c;g.beginPath();g.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1])
    g.closePath();g.fill()
  }
  function gem(x,y,r,c){
    poly(c,x-r,y,x,y-r,x+r,y,x,y+r)
  }
  function oval(x,y,rx,ry,c){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()
  }
  function star(x,y,r,c){
    poly(c,x-r,y,x-r*.18,y-r*.18,x,y-r,x+r*.18,y-r*.18,x+r,y,x+r*.18,y+r*.18,x,y+r,x-r*.18,y+r*.18)
  }
  function glow(x,y,size,color,strength=.48){
    const gradient=g.createRadialGradient(x,y,0,x,y,size)
    gradient.addColorStop(0,color);gradient.addColorStop(1,'transparent')
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=strength
    box(x-size,y-size,size*2,size*2,gradient);g.restore()
  }
  function drawFX(e){
    const t=1-e.life/e.max, c=e.color
    g.save();g.translate(Math.round(e.x),Math.round(e.y))
    g.scale((e.dir||1)*(e.size||1),e.size||1)
    g.globalAlpha=sat((1-t)*1.75)
    switch(e.kind){
      case 'tech':
        g.scale(.54,.54)
        drawShot({type:e.shape,owner:{hero:{color:c}},x:0,y:0,dir:1,age:Math.round(4+t*12)})
        break
      case 'charge':
        glow(42,0,60+t*70,c,.8)
        star(42,0,15+t*45,paper)
        for(let j=0;j<10;j++){
          const a=j*.628+t*1.2,r=148*(1-t)
          gem(42+Math.cos(a)*r,Math.sin(a)*r,3+4*t,c)
        }
        break
      case 'spark':
        star(0,0,60+t*16,c);g.rotate(.76)
        star(0,0,48+t*14,gold);gem(0,0,(1-t)*19,paper)
        break
      case 'dust':
        for(let j=-3;j<=3;j++)oval(22*j*t,-6-Math.cos(j*7)*12*t,13,6,'#fceac294')
        break
      case 'chip':gem(0,0,4*(1-t)+1,c);break
      case 'ember':star(0,-t*48,9,c);break
      case 'guard':
        oval(-12,0,26+18*t,87,'#96eaff60')
        poly(c,7,-67,24,-30,28,22,6,73,18,25,16,-29)
        star(18,0,21,paper);break
      case 'trail':poly(c,-112,-46,7,-22,13,23,-48,34,-20,8,-132,4,-40,-13);break
      case 'slash':case 'sweep':{
        if(e.kind==='sweep')g.rotate(-1.12)
        g.rotate(t*.8-.4)
        poly(c,-55,-71,35,-50,75,-8,64,30,21,69,44,22,43,-9,13,-41)
        poly(paper,-16,-59,39,-41,67,-9,51,23,51,-6,26,-38);break
      }
    }
    g.restore()
  }
  function drawShot(s){
    if(s.delay>0)return
    const c=s.owner.hero.color,a=s.age
    g.save();g.translate(Math.round(s.x),Math.round(s.y));g.scale(s.dir,1)
    if(s.spent)g.globalAlpha=sat(s.life/6)
    glow(0,0,s.type==='sun'?233:93,c,.84)
    switch(s.type){
      case 'prism':
        for(let k=-3;k<=3;k++){
          const end=-90+30*Math.sin(k*5+a*.46)
          box(end,k*7,-end-6,5,k%2?c:'#fff4bc97')
          gem(end-10,k*8,3,c)
        }
        gem(0,0,39,ink);gem(0,0,37,gold);gem(0,0,31,c)
        poly('#3c0c757e',0,0,31,0,0,31,-31,0)
        poly('#fff1a9a0',0,0,-31,0,0,-31)
        star(1,0,37,paper);star(0,0,20,'#fff')
        star(0,-30,7+3*Math.sin(a*.58),paper)
        break
      case 'shade':case 'fang':case 'arc':
        for(let j=-1;j<=1;j++){
          g.save();g.translate(-j*12,23*j)
          if(s.type==='arc'){
            poly(c,-178,-8,-69,-19,-47,-5,9,-18,51,0,-15,-4,-50,9,-82,-6)
            poly(paper,-152,-7,-72,-13,-45,4,-4,-11,42,-2,-10,-7,-47,7,-74,-9)
          }else poly(j?c:paper,-46,-82,40,-13,48,11,4,78,28,8)
          g.restore()
        }
        break
      case 'halo':
        box(-51,-320,102,500,'#fff2af5e');box(-21,-320,42,500,'#fff3abc4')
        box(-4,-320,8,500,paper)
        for(let j=0;j<6;j++)star(Math.cos(j*3+a*.2)*42,j*69-252,22,gold)
        break
      case 'card':
        g.rotate(a*.19);box(-17,-24,34,48,ink);box(-15,-22,30,44,paper)
        box(-13,-20,26,40,'#bf7d4a');box(-12,-19,24,38,paper)
        gem(0,0,12,ink);gem(0,0,9,c);gem(-8,-15,3,ink);gem(8,15,3,ink)
        star(0,0,6,paper);break
      case 'sun':
        for(let j=0;j<19;j++){
          g.rotate(Math.PI*2/19)
          const d=148+28*Math.sin(j*5+a*.7)
          poly(c,38,-22,d,0,46,26);poly(gold,33,-12,d*.82,0,38,11)
        }
        oval(0,0,62,62,'#ffe894ae');star(0,0,88,paper);break
      case 'wave':
        poly(c,-98,70,-64,32,-29,-39,4,-71,41,-66,59,-39,16,-50,10,-11,55,54,43,70)
        poly('#eefaff',-64,26,-25,-55,6,-79,44,-68,54,-50,15,-61,-15,-43)
        for(let j=0;j<8;j++)gem(Math.sin(a*.2+j*5)*66,57-(a*4+j*27)%139,5,paper)
        break
      case 'thorns':
        for(let j=-3;j<=3;j++){
          let h=(103-15*Math.abs(j))*sat(a/4),x=j*18
          poly('#176650',x-12,51,x+j*8,51-h,x+14,51)
          poly(c,x,51,x+j*8,51-h,x+10,51)
          gem(x+j*8,51-h,8,c);star(x+j*8,51-h,5,paper)
        }
        break
      case 'vortex':
        for(let j=0;j<13;j++){
          const x=Math.sin(a*.38+j*.51)*16,w=j*4+14,y=86-j*16
          poly(j%3?c:paper,x-w,y-15,x+w,y-8,x+1,y+3,x-w*.72,y-4)
        }
        break
    }
    g.restore()
  }
  function drawFighter(p){
    const m=p.move,c=p.hero.color,x=Math.round(p.x),y=Math.round(p.y)
    const h=207
    let pose='idle',phase=(elapsed%78)/78
    if(outro){
      pose=victor===p.i?'win':victor===-1?'idle':'ko';phase=sat((98-outro)/43)
    }else if(p.stun){
      pose='hit';phase=1-sat(p.stun/22)
    }else if(m){
      pose=m.skill?(m.skill.kick?'kick':'punch'):m.type==='a'?'punch':m.type==='b'?'kick':'special'
      phase=m.age<=m.wind?.61*m.age/m.wind:.61+.38*(m.age-m.wind)/(m.duration-m.wind)
      if(m.type==='c'&&m.age<m.wind&&(p.id===2||p.id===6)){
        const x=m.target,w=p.id===2?45:67
        oval(x,FLOOR,w,9,'#ff9d9890')
        for(let i=-1;i<=1;i++)star(x+i*w,FLOOR-12,9,c)
      }
    }else if(p.guard){pose='guard';phase=.61}
    else if(!grounded(p)){pose='jump';phase=sat((p.vy+19)/38)}
    else if(p.walking||p.dash){pose='run';phase=p.step}
    if(p.parry&&p.guard)glow(x+34*p.dir,y-112,87,'#86ffec',.9)
    if(p.root&&!outro){
      for(let j=-3;j<=3;j++){
        const base=x+j*19
        poly('#277254',base-11,FLOOR,base+j*2,FLOOR-51,base+10,FLOOR)
        gem(base+j*2,FLOOR-48,7,'#ff7097')
      }
    }
    g.save()
    if(p.inv&&p.id===1&&m?.type==='c')g.globalAlpha=.57
    if(p.flash>0&&stop>0)g.filter='brightness(1.75)'
    api.sprite(p.hero,x,y,h,p.dir,pose,Math.min(.999,phase))
    g.restore()
    // Keep sides legible after a cross-up and during mirror matches.
    if(!intro&&!outro&&(heroes[0].id===heroes[1].id||ps[0].x>ps[1].x)){
      const markerY=Math.max(113,y-h-23)
      const tint=p.i?'#ffa3cc':'#8ceaff'
      poly(ink,x-27,markerY-13,x+27,markerY-13,x+27,markerY+11,x+6,markerY+11,x,markerY+17,x-6,markerY+11,x-27,markerY+11)
      text(p.i&&api.cpu?'CPU':'P'+(p.i+1),x,markerY,15,tint)
    }
    if(p.guard&&!outro){
      box(x-40,y+10,80,6,ink);box(x-39,y+11,78*p.shield/100,4,p.shield<34?'#ff857c':'#aafff2')
    }
  }
  function hud(p){
    const right=p.i===1,x=right?930:30,align=right?'right':'left',side=right?-1:1
    const c=p.hero.color
    g.save();g.translate(x,0);g.scale(side,1)
    poly(ink,-14,10,377,10,404,39,382,75,0,75,-14,61)
    poly(gold,-7,41,394,41,378,67,6,67)
    poly(ink,-4,43,390,43,377,65,7,65)
    g.save()
    g.beginPath();g.moveTo(-1,45);g.lineTo(386,45);g.lineTo(376,63);g.lineTo(9,63);g.closePath();g.clip()
    box(0,45,386*p.delayed/MAX,18,'#f07b65')
    const length=386*p.hp/MAX
    box(0,45,length,18,p.hp<MAX*.25?'#ff5974':c)
    box(0,45,length,4,'#ffffff9c');box(0,59,length,4,'#160b335c')
    for(let j=1;j<10;j++)box(j*38.6,45,1,18,'#100b3259')
    g.restore()
    for(let j=0;j<2;j++){
      gem(362-j*24,26,10,gold);gem(362-j*24,26,8,j<score[p.i]?gold:'#352646')
      if(j<score[p.i])star(362-j*24,26,8,paper)
    }
    poly(ink,-13,521,-13,487,1,474,304,474,332,510,321,528,-4,528)
    for(let j=0;j<2;j++){
      const mx=j*150,left=sat((p.mana-50*j)/50)
      box(mx,504,146,14,'#685579');box(mx+2,506,142,10,'#241936')
      box(mx+2,506,142*left,10,left===1?gold:c)
      box(mx+2,506,142*left,3,paper)
      if(left===1)star(mx+16+(elapsed%100)*1.14,511,7,paper)
    }
    g.restore()
    text((right&&api.cpu?'CPU':'P'+(p.i+1))+'  '+p.hero.name.toUpperCase(),x,26,20,paper,align)
    text(p.hero.special.toUpperCase(),x,489,17,p.mana>=50?gold:paper,align)
    text(Math.floor(p.mana)+'%',x+side*295,489,16,paper,right?'left':'right')
    if(p.comboTime&&p.combo>=2)text(p.combo+' HIT',x,108,29,gold,align)
    if(p.label)text(p.message,x,p.comboTime&&p.combo>=2?141:105,20,paper,align)
  }
  function draw(){
    g.save()
    api.backdrop()
    // A few wind-blown petals carry the cherry trees across the court.
    for(let i=0;i<26;i++){
      const phase=i*13.5+elapsed*.034
      const x=(i*141+elapsed*(i%3*.38+.59))%1060-50+Math.sin(phase)*21
      const y=(i*99+elapsed*(.22+i%5*.11))%470+Math.cos(phase)*5
      const w=Math.round(4+Math.sin(phase)*3)
      box(x,y,w,4,'#ff98bea0');box(x+1,y+2,w,2,'#fff2fbcb')
    }
    if(shake)g.translate(Math.round(Math.sin(elapsed*2)*shake),Math.round(Math.cos(elapsed*3)*shake*.55))
    for(const p of ps){
      oval(p.x,FLOOR+2,78-(FLOOR-p.y)*.18,10,'#120b2f7d')
      oval(p.x,FLOOR+2,51-(FLOOR-p.y)*.14,6,'#120b2f61')
    }
    for(const p of ps)drawFighter(p)
    for(const s of shots)drawShot(s)
    for(const e of fx)drawFX(e)
    g.restore();g.save()
    for(const p of ps)hud(p)
    gem(480,50,47,gold);gem(480,50,44,ink)
    gem(480,19,4,gold);gem(480,81,4,gold)
    text(String(Math.ceil(time/60)).padStart(2,'0'),480,49,32,time<600?'#ff877c':gold)
    if(intro||outro){
      const title=outro?(!time?'TIME':victor===-1?'DRAW':'K.O.'):intro>23?'ROUND '+(score[0]+score[1]+1):'FIGHT!'
      const msg=outro?(victor===-1?'EVEN MATCH':heroes[victor].name.toUpperCase()+' WINS'):''
      g.globalAlpha=intro?sat(Math.min((81-intro)/10,intro/6)):sat((99-outro)/8)
      poly('#130d2de6',273,142,687,142,716,181,687,220,273,220,244,181)
      box(294,142,372,2,gold);box(294,218,372,2,gold)
      gem(274,181,9,gold);gem(686,181,9,gold)
      text(title,480,msg?167:180,37,gold)
      if(msg)text(msg,480,201,18,paper)
    }
    g.restore()
  }
  return {update,draw}
}
