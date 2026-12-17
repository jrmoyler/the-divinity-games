// Skybound • a three-stage pursuit through the flying courts
export const guide={
  goal:'Race right through three sky courts. Reach the heart gate first.',
  actions:{a:'Jump',b:'Dash',c:'Power'},
  tips:['Jump again in the air. Stomp sentries or dash through them.', 'Fill five gems for your power. A dash can also stun your rival.']
}
const portals=['Pearl Heights','Jade Gardens','Dusk Spires']
const palettes=[
  ['#fff8df','#a2f3ff','#4882ba','#284379','#1f234f','#29cbdf'],
  ['#ffefd2','#91ffb4','#36b7a2','#195566','#20234b','#65eaa2'],
  ['#fff0c2','#ecbaff','#a460cc','#602978','#251538','#ef86b9']
]
const ink='#15102d',gold='#ffbd55',cream='#fff3c6',ice='#64eaff',rose='#ff9ba3'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const toward=(a,b,d)=>a+clamp(b-a,-d,d)
const {sin,cos,abs,floor,round,PI}=Math
const chargeTime=[3.5,2.6,3.8,3.1,3,3,2.4,3.8,2.2,3.2]
const speedUp=[1.23,1.4,1.2,1.1,1.29,1.24,1.16,1.27,1.56,1.26]

function course(){
  const land=[],jewels=[],enemies=[],gates=[]
  const gem=(x,y)=>jewels.push({x,y,taken:0})
  let start=0
  const layouts=[
    [430,410,365,400,445,392,353,416,440,397,343,415,430,375,430],
    [430,355,406,345,390,450,377,428,360,400,335,398,456,380,430],
    [430,365,327,404,459,395,341,416,357,419,460,388,327,399,430]
  ]
  layouts.forEach((ys,zone)=>{
    if(zone)gates.push(start+110)
    ys.forEach((y,i)=>{
      const w=i===0?370:160+((i*7+zone)%5)*29
      const gap=i===14?58:54+(i*21+zone*7)%47+zone*13
      const bounce=i===3||i===10
      const boost=i===0||i===6||i===12
      const base={x:start,y,w,zone,boost,bounce}
      land.push(base)
      gem(start+w*.44,y-41)
      gem(start+w*.78,y-44)
      if(i<14) gem(start+w+gap*.45,Math.min(y,ys[i+1])-79)
      if([2,5,8,11,13].includes(i))enemies.push({x:start+w*.66,y:y-24,w,zone,dead:false})
      if(bounce||i===4||i===11){
        const x=start+w-35,top=y-(bounce?146:123)
        land.push({x,y:top,w:170,zone,upper:true,boost:true})
        for(let j=0;j<4;j++)gem(x+22+j*38,top-34)
      }
      start+=w+gap
    })
  })
  const end=start+190
  gates.push(end)
  land.push({x:start,y:430,w:540,zone:2})
  return {land,jewels,enemies,gates,end}
}
function racer(hero,i,ground){
  return {hero,i,x:75,y:ground.y,vx:0,vy:0,face:1,zone:0,energy:3,gems:0,
    floor:ground,safe:ground,air:1,grace:0,buffer:0,dash:0,cool:0,hasDash:true,
    power:0,stun:0,immune:0,boost:0,slow:0,respawn:0,flash:0,slip:0,
    banner:1.9,cam:0,rise:0,falls:0,anim:0,trail:[]}
}
export default function create(api){
  const {ctx:c,heroes,cpu,difficulty,sprite,text,sfx}=api
  const {land,jewels,enemies,gates,end}=course()
  const runners=heroes.map((h,i)=>racer(h,i,land[0]))
  const particles=[],tags=[]
  const lane=cpu?960:480
  const phase=(v,n)=>((v%n)+n)%n
  let clock=0,over=false
  function spark(x,y,color,count=9,force=1){
    for(let k=0;k<count;k++){
      const d=k*2.4
      particles.push({x,y,color,dx:cos(d)*(60+k*6)*force,dy:(sin(d)*(74+k*4)-57)*force,life:.25+.035*(k%6)})
    }
  }
  function popup(r,label,color=cream){
    tags.push({x:r.x,y:r.y-100,label,color,life:.84})
  }
  function sound(r,id){if(!cpu||r.i===0||abs(runners[0].x-r.x)<380)sfx(id)}
  function removeEnemy(r,e){
    e.dead=true
    spark(e.cx,e.cy,rose,15)
    sound(r,'break')
    r.energy=Math.min(5,r.energy+1)
  }
  function buff(r,id){return r.power>0&&r.hero.id===id}
  function cast(r){
    const id=r.hero.id,o=runners[1-r.i]
    r.power=chargeTime[id]; r.energy=0; r.flash=.34
    popup(r,r.hero.special.toUpperCase(),r.hero.color)
    spark(r.x,r.y-38,r.hero.color,20,1.35); sound(r,'magic')
    switch(id){
      case 0: r.immune=r.power;break // Crownflare • crystal ward
      case 1: r.immune=r.power;r.cool=0; r.hasDash=true;break // Nightfall • ghost sprint
      case 2: r.air=2;break // Daybreak • solar magnet
      case 3: r.slip=.16;break // Wildcard • three free kicks
      case 4:
        for(const e of enemies)if(!e.dead&&e.x>=r.x-40&&e.x<r.x+740)removeEnemy(r,e)
        break
      case 5: r.immune=r.power; r.air=2; break // Undertow • surf across gaps
      case 6:
        if(o.immune<=0&&o.respawn<=0){o.slow=1.8;popup(o,'BOUND','#ff9abb');spark(o.x,o.y,rose)}
        break
      case 7: r.air=3;break // Skybreak • extra jumps
      case 8: r.boost=.52;break // Overdrive • speed surge
      case 9: r.cool=0;r.hasDash=true;break // Wildfang • chain dash
    }
  }
  function input(r){
    const i=r.i
    if(!cpu||i===0)return {
      dir:Number(api.held(i,'right'))-Number(api.held(i,'left')),
      jump:api.pressed(i,'up')||api.pressed(i,'a'),
      hold:api.held(i,'up')||api.held(i,'a'),
      dash:api.pressed(i,'b'),power:api.pressed(i,'c'),pace:1
    }
    const tier=clamp(difficulty|0,0,2)
    const lip=r.floor?r.floor.x+r.floor.w-r.x:Infinity
    const danger=enemies.some(e=>!e.dead&&e.cx>r.x&&e.cx-r.x<73&&abs(e.cy-r.y+26)<40)
    // Only spend the second jump when a ballistic landing would miss the next ledge.
    const clear=r.floor||r.vy<90||land.some(p=>{
      if(p.x+p.w<r.x||p.x>r.x+460||p.y<r.y)return false
      const flight=(Math.sqrt(r.vy*r.vy+2580*(p.y-r.y))-r.vy)/1290
      const x=r.x+flight*r.vx
      return x>p.x-6&&x<p.x+p.w+3
    })
    const atEdge=lip<18+tier*4
    const rescue=!r.floor&&r.vy>90&&r.air&&!clear&&r.y>220
    const push=clock%(3.8-tier)>.52
    const close=abs(r.x-runners[0].x)<86&&abs(r.y-runners[0].y)<57
    return {dir:1,jump:atEdge||rescue||(r.floor&&danger&&!r.dash&&push),hold:true,
      dash:(close&&tier>0)||(danger&&push)||(!r.floor&&r.vy>0&&tier>0&&clock%(tier===1?4:2)<(tier===1?1:1.5)&&r.y>195&&r.y<316&&r.air&&r.falls<4),
      pace:[.65,.79,.96][tier],power:tier===2||clock%[12,7,2][tier]<.5}
  }
  function hurt(r,dir){
    if(r.stun||r.immune||r.respawn||r.dash)return
    r.stun=.32;r.immune=1.25;r.vx=dir*110;r.vy=-230;r.floor=null;r.air=1;r.spring=false
    spark(r.x,r.y-36,rose);sound(r,'hit')
  }
  function tick(r,dt,u){
    for(const k of ['grace','buffer','cool','dash','stun','immune','power','slow','boost','banner','flash'])r[k]=Math.max(0,r[k]-dt)
    if(r.respawn>0){
      r.respawn-=dt
      if(r.respawn<=0){
        const p=r.safe
        r.x=p.x+Math.min(p.w-36,85);r.y=p.y;r.floor=p;r.immune=1.2
        r.air=1;r.hasDash=true;r.cool=0;r.vx=0;r.vy=0
        spark(r.x,r.y-32,r.hero.color,14)
      }
      return
    }
    if(r.floor){r.spring=false;r.air=buff(r,7)?3:1;r.grace=.09;r.hasDash=true}
    if(buff(r,3)){
      r.slip-=dt
      if(r.slip<=0){r.boost=.51;r.slip=1.03;spark(r.x,r.y-24,r.hero.color)}
    }
    if(u.jump)r.buffer=.135
    if(!r.stun){
      if(u.power&&r.energy===5&&!r.power)cast(r)
      if(u.dir&&!r.dash)r.face=u.dir
      if(u.dash&&!r.cool&&(r.hasDash||buff(r,9))){
        r.cool=buff(r,9)?.32:.92; r.dash=.165;r.hasDash=false
        sound(r,'dash');spark(r.x,r.y-26,r.hero.color)
      }
      if(r.buffer>0&&(r.grace||r.air>0)){
        if(!r.grace){r.air--;spark(r.x,r.y-3,ice)}
        r.spring=false;r.vy=r.grace?-538:-508;r.floor=null;r.grace=0;r.buffer=0
        sound(r,'jump')
      }
      if(!u.hold&&r.vy<-285&&!r.spring)r.vy+=1900*dt
      let pace=248*u.pace*(1+(r.hero.speed-1)*.56)
      if(r.slow>0)pace*=.54
      if(r.power)pace*=speedUp[r.hero.id]
      if(r.boost>0)pace*=1.32
      r.vx=r.dash?r.face*565:toward(r.vx,u.dir*pace,(r.floor?1910:1550)*dt)
    }
    if(r.dash||r.boost||r.power){
      if(!r.trail.length||abs(r.trail[0].x-r.x)>11)r.trail.unshift({x:r.x,y:r.y,life:.13})
    }
    r.trail=r.trail.filter(p=>(p.life-=dt)>0)
    const lastY=r.y
    r.vy=Math.min(buff(r,5)?225:850,r.vy+1290*dt)
    if(r.dash&&r.vy>0)r.vy=0
    r.x=clamp(r.x+r.vx*dt,0,end+40);r.y+=r.vy*dt
    if(r.y<103){r.vy=Math.max(r.vy,0);r.y=103}
    r.anim+=dt*(1.7+abs(r.vx)*.004)
    const old=r.floor
    r.floor=null
    if(r.vy>=0){
      for(const p of land){
        if(r.x<p.x-11||r.x>p.x+p.w+11||lastY>p.y||r.y<p.y)continue
        r.y=p.y;r.vy=0;r.floor=p
      }
    }
    if(r.floor){
      const p=r.floor
      if(r.x>=p.x)r.safe=p
      if(!old)spark(r.x,r.y,cream,5,.6)
      if(p.boost&&abs(r.x-(p.x+p.w*.53))<29&&!r.boost){
        r.boost=.54;sound(r,'dash');spark(r.x,r.y,ice)
      }
      if(p.bounce&&abs(r.x-(p.x+p.w*.73))<23){
        r.spring=true;r.vy=-722;r.floor=null;r.air=1;r.grace=0;sound(r,'jump');spark(r.x,r.y,gold)
      }
    }
    if(r.y>565){
      r.falls++;r.respawn=.46;r.dash=0;r.power=0;r.boost=0;r.trail=[]
      spark(r.x,513,rose);sound(r,'break');return
    }
    for(const j of jewels){
      if((j.taken&(1<<r.i))||abs(r.x-j.x)>180)continue
      if(Math.hypot(r.x-j.x,r.y-33-j.y)<(buff(r,2)?165:37)){
        j.taken|=1<<r.i;r.gems++
        r.energy=Math.min(5,r.energy+1)
        spark(j.x,j.y,ice,7);sound(r,'coin')
      }
    }
    for(const e of enemies){
      if(e.dead||abs(r.x-e.cx)>34||abs(r.y-32-e.cy)>49)continue
      if(r.dash||buff(r,0)||buff(r,5)||buff(r,9))removeEnemy(r,e)
      else if(r.vy>=0&&lastY<e.cy-6){
        removeEnemy(r,e);r.vy=-452;r.floor=null;r.air=1
      }else hurt(r,-1)
    }
    if(r.zone<2&&r.x>=gates[r.zone]){
      r.zone++;r.banner=1.7;sound(r,'magic');spark(r.x,r.y-45,gold,21)
    }
    r.cam=toward(r.cam,clamp(r.x-lane*.29,0,end-lane*.69),Math.max(580,abs(r.vx),abs(r.cam-r.x+lane*.29)*9)*dt)
    r.rise=toward(r.rise,clamp(236-r.y,0,64),690*dt)
  }
  function update(dt){
    if(over)return
    clock+=dt
    for(const e of enemies){
      e.cx=e.x+sin(e.x+clock*2.7)*32
      e.cy=e.y+cos(clock*4+e.x)*8
    }
    for(const p of particles){p.life-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=390*dt}
    for(const t of tags){t.life-=dt;t.y-=39*dt}
    for(const a of [particles,tags])for(let i=a.length-1;i>=0;i--)if(a[i].life<=0)a.splice(i,1)
    const commands=runners.map(input)
    runners.forEach((r,i)=>tick(r,dt,commands[i]))
    const [a,b]=runners
    if(clock>.48&&abs(a.x-b.x)<42&&abs(a.y-b.y)<60){
      if(a.dash)hurt(b,a.face)
      if(b.dash)hurt(a,b.face)
    }
    if(clock>=100||a.x>=end||b.x>=end){
      over=true
      const difference=a.x-b.x
      const winner=abs(difference)<1?(a.gems===b.gems?-1:a.gems>b.gems?0:1):difference>0?0:1
      api.finish(winner,clock>=100?'Time • '+round(a.x/end*100)+'% vs '+round(b.x/end*100)+'%':clock.toFixed(2)+' s • '+a.gems+' vs '+b.gems+' gems')
    }
  }
  // Draw to an integer grid. The two local racers get independent tracking.
  function block(x,y,w,h,col){
    c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))
  }
  function jewel(x,y,col,scale=1){
    const width=[3,6,8,9,8,6,4,2]
    block(x-5*scale,y-9*scale,10*scale,2*scale,ink)
    block(x-2*scale,y+8*scale,4*scale,2*scale,ink)
    width.forEach((w,j)=>{
      const yy=y+(j-4)*2*scale, ww=w*scale
      block(x-ww-3,yy,2*ww+6,2*scale,ink)
      block(x-ww,yy,ww*2,2*scale,j<3?'#f2ffff':col)
      block(x-ww,yy,ww,2*scale,j<3?col:'#2863bb')
      if(j===3)block(x-ww,yy,5*scale,2*scale,'#fff')
    })
  }
  function glint(x,y,s,col){
    block(x-s,y-1,s*2,2,col);block(x-1,y-s,2,s*2,col)
  }
  function scene(r){
    block(0,0,lane,540,'#2927603b')
    if(r.zone===1)block(0,0,lane,540,'#34ded327')
    if(r.zone===2)block(0,0,lane,540,'#56104d6e')
    // Wisps drift at a different speed than the courts and the stage art.
    for(let j=0;j<5;j++){
      const x=phase(j*237-r.cam*.37-clock*14,lane+200)-110
      const y=490+round(35*sin(j*5+clock*.43))
      for(let k=0;k<5;k++){
        const w=160-k*21
        block(x-w/2+k*6,y-k*6,w,6,'#fff5f063')
        block(x-w*.4-26,y+12-k*6,w*.68,5,'#ffefce50')
      }
    }
    for(let i=0;i<19;i++){
      const x=phase(i*121-r.cam*.46-clock*(7+i%5),lane)
      const y=120+phase(i*89+clock*3,372)
      glint(x,y,2+sin(clock*3+i)*2,'#fff8cfcd')
    }
  }
  function island(p){
    const {x,y,w,zone}=p,[a,b,d,e,f,h]=palettes[zone]
    const depth=p.upper?22:56
    for(let j=0;j<depth;j+=4){
      const inset=floor(j/8)*4
      block(x+inset,y+j,w-2*inset,5,f)
      block(x+inset+4,y+j,w-2*inset-8,4,j<20?d:e)
    }
    if(!p.upper){
      for(let j=38;j<w-25;j+=34){
        const len=6+round(sin(j+x)*3)
        for(let k=0;k<len;k++){
          const ww=14-floor(k*13/len)
          block(x+j-ww,y+depth+4*k,ww*2,4,f)
          block(x+j-ww+2,y+depth+4*k,ww*.68,4,e)
          if(k<len-2)block(x+j-ww+2,y+depth+4*k,3,4,d)
        }
      }
      for(const anchor of [x+24,x+w-24]){
        for(let j=0;j<7;j++){
          const pos=anchor+sin(clock+j*.22)*j*.53
          block(pos-2,y+30+j*7,4,6,gold)
          block(pos-1,y+30+j*7,2,3,a)
        }
        jewel(anchor+sin(clock+1.4)*4,y+83,h,.75)
      }
      for(let j=32;j<w-35;j+=22){
        block(x+j-3,y+30,15,10,f)
        block(x+j,y+27,9,4,f)
        block(x+j-2,y+31,2,9,b)
        block(x+j+9,y+31,2,9,d)
        block(x+j+1,y+28,7,2,d)
        block(x+j+3,y+32,3,6,gold)
      }
      for(const ax of [x+23,x+w-23]){
        block(ax-8,y+16,16,10,gold)
        block(ax-5,y+23,10,23,b)
        block(ax-1,y+26,5,19,d)
        block(ax-7,y+44,14,4,gold)
      }
      block(x+22,y+23,w-44,3,gold)
      block(x+22,y+41,w-44,3,d)
    }
    block(x-4,y-3,w+8,12,f)
    block(x-2,y-2,w+4,4,a)
    block(x-2,y+2,w+4,5,b)
    block(x,y+10,w,3,gold)
    for(let j=18;j<w-5;j+=28)block(x+j,y,2,6,d)
    if(p.boost){
      const xx=x+w*.53
      block(xx-36,y-6,72,12,f)
      for(let j=-1;j<=1;j++)for(let k=-3;k<=3;k++)
        block(xx+j*20+3-abs(k)*2,y+k*2-2,9,2,phase(j-clock*6,3)>2?a:ice)
    }
    if(p.bounce){
      const xx=x+w*.73
      block(xx-20,y-6,40,12,ink)
      for(let k=-3;k<=3;k++)block(xx+k*4,y-12+abs(k)*3,5,8,rose)
      block(xx-22,y,44,3,cream)
    }
  }
  function gate(x,i){
    const y=430
    for(let j=-1;j<=1;j+=2){
      const px=x+j*64
      block(px-10,y-152,20,152,ink)
      block(px-8,y-152,16,152,'#ae6a47')
      block(px-6,y-152,6,152,cream)
      for(let k=0;k<2;k++){
        block(px-16,y-152+137*k,32,15,ink)
        block(px-14,y-150+137*k,28,10,gold)
      }
    }
    for(let j=-8;j<=8;j++){
      const yy=y-200+abs(j)*6
      block(x+j*8-5,yy,10,26,ink)
      block(x+j*8-4,yy+3,8,19,gold)
      block(x+j*8-4,yy+5,8,4,cream)
    }
    for(let j=0;j<23;j++)glint(x-48+phase(j*37,99),y-6-phase(clock*80+j*7,155),2,cream)
    jewel(x,y-183,i===2?rose:ice,1.75)
    text(i===2?'FINISH':portals[i+1].toUpperCase(),x,y-221,18,cream)
  }
  function sentry(e){
    const x=e.cx,y=e.cy
    const flap=sin(clock*14+e.x)
    for(let d=-1;d<=1;d+=2){
      for(let j=0;j<5;j++){
        block(x-3+d*(12+j*4),y-11-j*flap*3,6,17-j*3,ink)
        block(x-2+d*(12+j*4),y-9-j*flap*3,4,12-j*2,rose)
      }
      block(x+d*9-3,y-20,6,13,gold)
    }
    for(let j=-4;j<=4;j++){
      const w=16-floor(j*j*.55)
      block(x-w,y+j*4-2,w*2,4,ink)
      block(x-w+2,y+j*4-2,w*2-4,4,j<-2?'#ffa16a':j>2?'#851554':'#d82a59')
    }
    block(x-13,y-8,26,12,ink)
    for(const d of [-1,1]){
      block(x+d*6-3,y-6,5,7,gold)
      block(x+d*6-2,y-6,3,4,cream)
    }
    block(x-5,y+10,10,2,rose)
  }
  // Each power has its own geometry, telegraph and movement benefit.
  function aura(r,x,y){
    const t=clock,bright=r.hero.color
    const id=r.slow?6:r.hero.id
    switch(id){
      case 0:
        for(let k=0;k<6;k++){
          const a=t*3+k*PI/3
          jewel(x+cos(a)*41,y-34+sin(a)*38,bright,.6)
        }
        break
      case 1:
        for(let j=0;j<6;j++)for(let i=0;i<8;i++){
          const a=t*7+j*PI/3+i*.09
          block(x+cos(a)*38,y-33+sin(a)*39,2+i*.65,3,i<6?ink:bright)
        }
        break
      case 2:
        for(let j=0;j<21;j++){
          const a=j*2*PI/21+t*5
          block(x+cos(a)*44,y-37+sin(a)*44,j%3?2:5,j%3?2:5,j%3?cream:gold)
        }
        for(let k=0;k<7;k++)glint(x-50+phase(k*39+t*59,101),y-24+sin(k+t)*20,3,cream)
        break
      case 3:
        for(let k=0;k<3;k++){
          const a=t*6+k*2*PI/3
          const xx=x+cos(a)*41,yy=y-33+sin(a)*38
          block(xx-6,yy-8,13,17,ink)
          block(xx-5,yy-7,11,15,k===1?bright:cream)
          glint(xx,yy,4,k===1?ink:'#ba2451')
        }
        break
      case 4:
        for(let k=0;k<14;k++){
          const xx=x-53+8*k,yy=y-6*sin(k*3+t*12)
          block(xx,yy-13,7,17,'#fb4437')
          block(xx+1,yy-7,5,11,gold)
          block(xx+2,yy-5-phase(t*100+k*23,36),3,5,cream)
        }
        break
      case 5:
        for(let k=0;k<24;k++){
          const yy=y-3+sin(k*.35-t*12)*5
          block(x+k*4-48,yy,4,7,'#008ed9')
          block(x+k*4-48,yy-3,4,3,'#d4fffd')
        }
        break
      case 6:
        for(let k=0;k<35;k++){
          const xx=x+cos(k*.32+t*3)*33,yy=y-k*1.1
          block(xx,yy,7,4,'#2f7960')
          if(k%6===0){block(xx-3,yy-3,9,9,rose);block(xx,yy,3,3,gold)}
        }
        break
      case 7:
        for(let k=0;k<5;k++){
          for(let j=0;j<7;j++){
            const a=t*6+k*1.52+j*.17
            block(x+cos(a)*(24+6*k),y-k*12+sin(a)*6,9,2,j%2?bright:cream)
          }
        }
        break
      case 8:
        for(let side of [-1,1])for(let k=0;k<15;k++){
          const xx=x+side*(36+sin(k*1.35+floor(t*24))*6)
          block(xx-6,y-k*5,12,5,bright);block(xx-4,y-k*5,7,5,cream)
        }
        break
      case 9:
        for(let k=0;k<3;k++)for(let j=0;j<9;j++){
          const xx=x+r.face*(27+k*7+j*2)
          block(xx,y-12-j*4-k*5,5,4,j>4?cream:gold)
        }
        break
    }
  }
  function drawRunner(r,me){
    if(r.respawn>0)return
    const {hero,y,face}=r
    const sep=r.x-runners[1-r.i].x
    const x=r.x+(r.i===0?1:-1)*clamp(1-clock*1.6,0,1)*34
    const pose=over&&r.x>=end?'win':r.stun?'hit':r.flash?'special':r.dash?'kick':!r.floor?'jump':abs(r.vx)>5?'run':'idle'
    const phaseAt=r.dash?1-r.dash/.165:r.flash?1-r.flash/.34:!r.floor?clamp(.46+r.vy/1350,.05,.98):phase(r.anim,1)
    if(r.floor)block(x-22,y-2,44,5,'#1f183b8d')
    c.save()
    for(const t of r.trail){
      c.globalAlpha=t.life*1.85
      sprite(hero,round(t.x),round(t.y),72,face,pose,phaseAt)
    }
    c.globalAlpha=(r.immune>0&&!r.power&&floor(clock*9)%2)?.54:1
    if(clock>.55&&r!==me&&abs(r.x-me.x)<52&&abs(r.y-me.y)<65)c.globalAlpha=.52
    sprite(hero,round(x),round(y),72,face,pose,phaseAt)
    c.restore()
    if(r.power||r.slow)aura(r,x,y)
    if(r.boost||r.dash)for(let j=0;j<5;j++)block(x-face*(49+j*6),y-13-j*8,23+8*sin(clock*17+j),3,j%2?cream:hero.color)
    const label=r.i===0?'P1':cpu?'CPU':'P2'
    const ix=x+(clock>.55&&abs(sep)<40?(r.i===0?-24:24):0)
    text(label,ix,y-90,16,r.i===0?ice:rose)
    if(!r.cool&&(r.hasDash||buff(r,9)))block(ix-8,y-80,16,2,cream)
  }
  function view(me,offset){
    c.save()
    c.translate(offset,0)
    c.beginPath();c.rect(0,0,lane,540);c.clip()
    scene(me)
    c.save()
    c.translate(-round(me.cam),round(me.rise))
    const visible=(x,pad=76)=>x>=me.cam-pad&&x<=me.cam+lane+pad
    gates.forEach((x,i)=>{if(visible(x,96))gate(x,i)})
    for(const p of land)if(visible(p.x,p.w))island(p)
    for(const j of jewels){
      if(!visible(j.x)||j.taken&(1<<me.i))continue
      const y=j.y+sin(clock*3+j.x)*3
      jewel(j.x,y,'#08cff8',1.35)
      if(sin(j.x+clock*4)>.78)glint(j.x+4,y-4,5,cream)
    }
    for(const e of enemies)if(!e.dead&&visible(e.cx))sentry(e)
    const rival=runners[1-me.i]
    if(visible(rival.x))drawRunner(rival,me)
    drawRunner(me,me)
    for(const p of particles)if(visible(p.x))block(p.x,p.y,2+8*p.life,2+8*p.life,p.color)
    for(const t of tags)if(visible(t.x))text(t.label,t.x,t.y,18,t.color)
    c.restore()
    if(me.respawn>0)text('RECOVERING',lane/2,266,22,cream)
    if(me.banner>.1){
      c.globalAlpha=Math.min(1,me.banner*2)
      text((me.zone+1)+' / 3   '+portals[me.zone].toUpperCase(),lane/2,102,22,cream)
    }else if(cpu&&(rival.x<me.cam||rival.x>me.cam+lane)){
      const left=rival.x<me.cam
      text('CPU  '+round(abs(rival.x-me.x)/20)+' m '+(left?'behind':'ahead'),left?17:lane-17,101,17,rose,left?'left':'right')
    }
    c.restore()
  }
  function hud(){
    block(0,0,960,74,'#100d28e8')
    block(0,72,960,2,'#f3bf75')
    const left=298,right=662,w=right-left
    block(left,45,w,5,'#574675')
    gates.forEach(x=>block(left+x/end*w-2,39,4,16,gold))
    text(Math.max(0,Math.ceil(100-clock))+'s',480,21,22,cream)
    for(const r of runners){
      const col=r.i===0?ice:rose,side=r.i===0?'left':'right',x=r.i===0?18:942
      const tag=r.i===0?'P1':cpu?'CPU':'P2'
      text(tag+'  '+r.hero.name.toUpperCase(),x,22,21,col,side)
      for(let j=0;j<5;j++){
        const px=x+(r.i===0?1:-1)*(10+23*j)
        jewel(px,51,j<r.energy?col:'#493959',.87)
        if(r.energy<=j)block(px-6,46,12,10,'#30254dda')
      }
      const tx=x+(r.i===0?1:-1)*126
      const label=r.power?'POWER '+Math.ceil(r.power)+'s':r.energy===5?'READY':floor(clamp((r.x-75)/(end-75),0,1)*100)+'%'
      text(label,tx,51,17,r.energy===5||r.power?cream:col,side)
      const px=left+clamp(r.x/end,0,1)*w
      block(px-2,39,4,16,col)
      text(tag,clamp(px,left,right),r.i?61:33,15,col)
    }
  }
  function draw(){
    c.save()
    api.backdrop()
    view(runners[0],0)
    if(!cpu){view(runners[1],480);block(478,0,4,540,ink);block(479,0,2,540,gold)}
    hud()
    c.restore()
  }
  return {update,draw}
}
