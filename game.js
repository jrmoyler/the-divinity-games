import {art,load,render,heroes,modes,powerInfo} from './court.js'
import * as music from './audio.js'
import * as fight from './games/fight.js'
import * as platform from './games/platform.js'
import * as dungeon from './games/dungeon.js'
import * as puzzle from './games/puzzle.js'
import * as olympics from './games/olympics.js'
const games=[fight,platform,dungeon,puzzle,olympics]
const $=s=>document.querySelector(s), ui=$('#ui'), play=$('#play'), field=$('#field'), ctx=field.getContext('2d'),modal=$('#modal')
const storeKey='divinity-court-v1'
let profile={level:1,wins:[0,0,0,0,0],crowns:[],save:null,muted:false}
// Preserve valid progress even if an older or interrupted save is missing fields.
try{
 const data=JSON.parse(localStorage.getItem(storeKey)) || {}
 const index=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
 if(index(data.level,3))profile.level=data.level
 if(Array.isArray(data.wins))profile.wins=profile.wins.map((_,i)=>index(data.wins[i],Number.MAX_SAFE_INTEGER)?data.wins[i]:0)
 if(Array.isArray(data.crowns))profile.crowns=[...new Set(data.crowns.filter(id=>index(id,heroes.length)))]
 if(index(data.save?.id,heroes.length)&&index(data.save.mode,modes.length)&&index(data.save.level,3))profile.save=data.save
 profile.muted=data.muted===true
}catch{}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(profile))}catch{}}
let mode=0,picks=[0,3],flow='story',view='',goBack,live,paused=false,pending,started=0
const cpu=()=>flow!=='duo',story=()=>flow==='story',hero=i=>heroes[picks[i]]
const levels=['Gentle','Normal','Fierce']
const held=[new Set(),new Set()],pressed=[new Set(),new Set()]
const clear=()=>{
 ;[...held,...pressed].forEach(s=>s.clear())
 for(const b of touches.values())b.classList.remove('held')
 touches.clear()
}
const press=(i,k)=>{if(!held[i].has(k))pressed[i].add(k);held[i].add(k)}
const btn=(id,title,cls='')=>`<button data-act="${id}" class="${cls}">${title}</button>`
const tag=t=>`<small>${t}</small>`
const doll=(id,pose='idle',face=1)=>`<canvas class="doll" width="360" height="360" data-id="${id}" data-pose="${pose}" data-face="${face}"></canvas>`
let dolls=[],actions={}
function screen(id,html,handlers,back,bg='throne'){
 clear();live=null;paused=false;pending=null;view=id;started=performance.now()
 document.body.className=id;document.body.dataset.screen=id
 $('#scene').style.backgroundImage='url("assets/'+bg+'.webp")'
 $('#back').hidden=!back;goBack=back
 play.hidden=true;ui.hidden=false;ui.innerHTML=html;ui.scrollTop=0
 actions=handlers;dolls=[...ui.querySelectorAll('.doll')]
 music.pause(false);music.setMusic(id==='home'?'title':id==='win'?'victory':'story')
}
function toggleSound(){profile.muted=!profile.muted;save();soundState()}
function soundState(){music.mute(profile.muted);$('#sound').setAttribute('aria-pressed',String(!profile.muted));$('#sound').textContent=profile.muted?'Sound off':'Sound on'}
soundState()
document.addEventListener('pointerdown',music.unlock,{capture:true})
$('#sound').onclick=toggleSound
if(!document.fullscreenEnabled)$('#expand').hidden=true
$('#expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})
$('#back').onclick=()=>goBack?.()
ui.onclick=e=>{
 const el=e.target.closest('[data-act]');if(!el)return
 const [id,value]=el.dataset.act.split(':');music.sfx('select');actions[id]?.(Number(value))
}
$('#dust').innerHTML=Array.from({length:28},(_,i)=>`<i style="left:${(i*43)%100}%;animation-delay:-${i*.71}s;animation-duration:${6+i%9}s"></i>`).join('')
function home(){
 const run=profile.save
 screen('home',`<div class="title">
 <img class="logo" src="assets/logo.webp" alt="The Divinity Games">
 <div class="sides">${doll(0)}${doll(3,'idle',-1)}</div>
 <div class="homeActions">
 ${btn('story',run?'Continue · '+heroes[run.id].name+'  '+(run.mode+1)+'/5':'Story mode','primary')}
 ${btn('solo','Quick play')}${btn('duo','Two players')}
 </div>
 <div class="under">${run?btn('new','New story','plain'):''}${btn('help','How to play','plain')}${btn('record','My trophies','plain')}</div></div>`,{
 story(){flow='story';if(run){picks[0]=run.id;mode=run.mode;profile.level=run.level;chapter()}else {mode=0;intro()}},
 new(){flow='story';mode=0;intro()},solo(){flow='solo';chooseMode()},duo(){flow='duo';chooseMode()},help,record})
}
function help(){
 screen('info',`<article>${tag('Field guide')}<h1>How to play</h1>
 <p>In Story mode, win all five trials with one champion to claim the Universal Heart Throne. A loss lets you retry the same trial. Your journey saves on this device.</p>
 <p>Quick play lets you pick a single event and a computer rival. Two players share one screen and compete on the same device.</p>
 <p>Move with WASD and use F, G, H for actions A, B, C. Player 2 uses arrow keys and J, K, L. On touchscreens use the pad and action buttons. Turn your phone sideways for a wider view.</p>
 <p>Check each trial’s guide before you start. Pause with Esc to see the controls again.</p>${btn('ok','Got it','primary')}</article>`,{ok:home},home)
}
function record(){screen('info',`<article>${tag('On this device')}<h1>My trophies</h1><p>Heart Throne · ${profile.crowns.length} / 10</p><div class="trophies">${heroes.map(h=>`<span title="${h.name}" class="${profile.crowns.includes(h.id)?'':'locked'}">${doll(h.id,'win')}</span>`).join('')}</div>${modes.map((m,i)=>`<p>${m.name} · ${profile.wins[i]} solo wins</p>`).join('')}${btn('ok','Return','primary')}</article>`,{ok:home},home)}
function chooseMode(){
 screen('modes',`<section>${tag(cpu()?'Quick play · VS Computer':'Local versus · 2 players')}<h1>Choose your trial</h1><div class="trials">${modes.map((m,i)=>btn('try:'+i,`<img alt="" src="assets/stage${m.bg}.webp"><span>${m.name}</span><b>${m.type}</b>`)).join('')}</div></section>`,{try(i){mode=i;select(0)}},home)
}
function select(player){
 let h=hero(player),kit=fight.kits[h.id]
 const title=story()?'Choose your champion':player?(cpu()?'Choose your rival':'Player 2 · Choose a rival'):'Player 1 · Choose a champion'
 const grid=heroes.map(v=>`<button aria-label="${v.name}" data-act="hero:${v.id}" style="--accent:${v.color}" class="pick ${v===h?'active':''}" ${player&&v===hero(0)?'disabled':''}><span style="background-image:url(assets/h${v.id}.webp)"></span><b>${v.name}</b></button>`).join('')
 screen('select',`<section>${tag(story()?'The Universal Heart Throne':modes[mode].name)}<h1>${title}</h1>
 <div class="selection"><div class="preview" style="--accent:${h.color}">${doll(h.id,'show',player?-1:1)}
 <div>${tag(h.title)}<h2>${h.name}</h2><b>${h.special}</b><p>${powerInfo(mode,h.id)||kit.effect}</p></div></div>
 <div class="options"><div class="roster">${grid}</div>
 ${cpu()&&(!player&&story()||player)?`<div class="levels">${levels.map((l,i)=>btn('level:'+i,l,i===profile.level?'active':'')).join('')}</div>`:''}
 ${btn('next',story()?profile.save?'Replace saved story':'Begin journey':player?'View controls':'Choose rival','primary')}</div>
 </div></section>`,{
 hero(i){picks[player]=i;select(player)},level(i){profile.level=i;save();select(player)},next(){
 if(story()){mode=0;checkpoint();chapter()}
 else if(!player){if(picks[1]===picks[0])picks[1]=(picks[0]+1)%10;select(1)}else briefing()
 }},player?()=>select(0):story()?home:chooseMode)
}
function checkpoint(){profile.save={id:picks[0],mode,level:profile.level};save()}
function movie(scenes,next,exit){
 let i=0
 function show(){
  const current=i
  let [label,words,bg,actor,other]=scenes[i]
  screen('movie',`<section class="film">
   <div class="cast">${actor==null?'':doll(actor,'show')}${other==null?'':doll(other,'idle',-1)}</div>
   <div class="caption">${tag(label)}<h2>${words}</h2>${btn('advance',i===scenes.length-1?'Continue':'Next','primary')}</div>
   ${btn('skip','Skip scene','plain')}</section>`,{advance(){if(++i===scenes.length)next();else show()},skip:next},exit,bg)
  const film=$('.film')
  setTimeout(()=>{if(film.isConnected&&i===current&&!document.hidden)actions.advance()},5500)
 }
 show()
}
function intro(){
 movie([['The last heartbeat','At midnight, the Universal Heart stopped beating. The queen’s throne stood empty.','throne'],['A challenge','Ten champions answered the call. Each brought one wish for her world.','stage0',0,3],['Five seals','Win five trials. Wake the Heart. Claim the throne.','stage1',2,6]],()=>select(0),home)
}
function chapter(){
 picks[1]=(picks[0]+[3,7,1,6,9][mode])%10
 let m=modes[mode]
 movie([['Trial '+(mode+1)+' · '+m.name,m.line,'stage'+m.bg,picks[0],picks[1]],[hero(1).name+' · '+hero(1).title,'“'+hero(1).line+'”','stage'+m.bg,picks[1]]],briefing,home)
}
function finale(){
 let h=hero(0)
 movie([['The fifth seal','The palace falls silent. Then a single heartbeat shakes the marble.','throne',h.id],['The wish of '+h.name,'“'+h.line+'”','throne',h.id],['A new reign',h.ending,'throne',h.id]],()=>screen('win',`<article>${tag('All five seals earned')}<h1>Queen ${h.name}</h1>${doll(h.id,'win')}<p>The Universal Heart Throne is yours.</p>${btn('home','Return to court','primary')}</article>`,{home},home),null)
}
function instructions(){
 let guide=games[mode].guide
 const commands=[hero(0),hero(1)].slice(0,cpu()?1:2).map(h=>`<p><b style="color:${h.color}">${h.name}</b> · ${mode===0?`Down + A · ${fight.techniques[h.id].name} / A A B · ${fight.kits[h.id].finisher} / C · ${h.special}`:h.special+' · '+powerInfo(mode,h.id)}</p>`).join('')
 let line=(p,move,keys)=>`<div class="keyline">P${p} <kbd>${move}</kbd> ${Object.values(guide.actions).map((n,i)=>`<kbd>${keys[i]}</kbd> ${'ABC'[i]} · ${n}`).join(' ')}</div>`
 return `<p class="goal">${guide.goal}</p>${line(1,'WASD','FGH')}${cpu()?'':line(2,'Arrows','JKL')}<div class="tips">${guide.tips.map(t=>`<p>${t}</p>`).join('')}${commands}</div>`
}
function briefing(){
 screen('brief',`<article>${tag(story()?'Story · Trial '+(mode+1)+' / 5':cpu()?'Quick play · '+levels[profile.level]:'Local versus')}
 <h1>${modes[mode].name}</h1>
 <div class="matchup">${doll(picks[0])}<b>${hero(0).name}</b><i>VS</i><b>${hero(1).name}</b>${doll(picks[1],'idle',-1)}</div>
 ${instructions()}${btn('go','Start trial','primary')}</article>`,{go:start},story()?home:()=>select(1),'stage'+modes[mode].bg)
}
function result(w,summary){
 const won=w===0,m=modes[mode]
 if(cpu()&&won)profile.wins[mode]++
 const last=mode===4
 if(story()&&won){
  if(last){profile.save=null;if(!profile.crowns.includes(picks[0]))profile.crowns.push(picks[0])}
  else profile.save={id:picks[0],level:profile.level,mode:mode+1}
 }
 save()
 let title=w===-1?'Draw':story()&&won?m.seal+' seal earned':hero(w).name+' wins'
 screen(won||(!cpu()&&w===1)?'win':'loss',`<article>${tag(m.name)}<h1>${title}</h1>
 ${w<0?'':doll(picks[w],'win')}<p>${summary}</p>
 ${btn('next',story()?won?last?'Claim the throne':'Next trial':'Try again':'Rematch','primary')}
 ${story()?'':btn('change','Choose champions')}${btn('back',story()?'Main menu':'Choose trial','plain')}</article>`,
 {next(){if(story()&&won){if(last)finale();else{mode++;chapter()}}else start()},change(){select(0)},back:story()?home:chooseMode},null,'stage'+m.bg)
 music.sfx(w<0?'select':won||!cpu()?'win':'lose')
}
function start(){
 dt=0;clear();paused=false;pending=null;dolls=[];goBack=null
 view='playing';document.body.dataset.screen=view;document.body.className='playing'
 ui.hidden=true;play.hidden=false;ui.innerHTML=''
 let m=modes[mode],game=games[mode]
 $('#bar strong').textContent=m.name+'  ·  '+(story()?'Trial '+(mode+1)+' of 5':cpu()?levels[profile.level]:'Local versus')
 $('#keys').textContent='P1   WASD  /  F  G  H'+(cpu()?'':'      •      P2   Arrows  /  J  K  L')+'      •      '+Object.values(game.guide.actions).map((v,i)=>'ABC'[i]+'  '+v).join('     ')
 let pad=i=>`<div class="pad"><div class="directions">${['left','up','right','down'].map((k,j)=>`<button aria-label="${k}" data-ctrl="${i}${k}">${'◀▲▶▼'[j]}</button>`).join('')}</div><div class="acts">${Object.entries(game.guide.actions).map(([k,v])=>`<button data-ctrl="${i}${k}">${k.toUpperCase()}<b>${v}</b></button>`).join('')}</div></div>`
 $('#pads').innerHTML=pad(0)+(cpu()?'':pad(1))
 $('#pads').className=cpu()?'':'double'
 music.pause(false);music.setMusic(m.id)
 ctx.imageSmoothingEnabled=false
 live=game.default({
 ctx,heroes:[hero(0),hero(1)],cpu:cpu(),difficulty:profile.level,
 held:(i,k)=>held[i].has(k),pressed:(i,k)=>pressed[i].has(k),
 sprite:(...p)=>render(ctx,...p),
 backdrop:()=>ctx.drawImage(art['stage'+m.bg],0,0,960,540),
 text(str,x,y,size=20,color='#fff',align='center'){
  ctx.save();ctx.font='700 '+size+'px Condensed, sans-serif';ctx.lineJoin='round'
  ctx.textBaseline='middle';ctx.textAlign=align;ctx.strokeStyle='#130e29';ctx.lineWidth=Math.max(2,size*.155)
  ctx.fillStyle=color;ctx.strokeText(str,x,y);ctx.fillText(str,x,y);ctx.restore()
 },
 sfx:music.sfx,finish(w,summary){pending??=[w,summary]}
 })
}
function pause(){
 if(!live||paused)return
 paused=true;clear();music.pause(true)
 modal.innerHTML=`<h1>Paused</h1>${instructions()}${btn('resume','Resume','primary')}${btn('retry','Restart')}${btn('sound',profile.muted?'Sound off':'Sound on')}${btn('quit','Main menu','plain')}`
 modal.showModal()
}
function unpause(){modal.close();clear();paused=false;music.pause(false)}
modal.onclick=e=>{
 let id=e.target.dataset.act;if(!id)return
 if(id==='sound'){toggleSound();e.target.textContent=$('#sound').textContent;return}
 unpause();if(id==='quit')home();if(id==='retry')start()
}
modal.oncancel=e=>{e.preventDefault();unpause()}
$('#pause').onclick=pause
const map=[['KeyA','KeyD','KeyW','KeyS','KeyF','KeyG','KeyH'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL']]
function key(e,down){
 if(down&&!e.repeat)music.unlock()
 if($('#appInfo').open)return
 if(e.code==='Escape'&&down&&!e.repeat){e.preventDefault();if(live)paused?unpause():pause();else goBack?.();return}
 if(paused)return
 if(!live){
  if(!down)return
  const items=[...ui.querySelectorAll('button:not(:disabled)')]
  if(e.code.startsWith('Arrow')){
   e.preventDefault()
   let k=items.indexOf(document.activeElement),step=(view==='select'&&k<10?5:1)
   items[(k+({ArrowUp:-step,ArrowDown:step,ArrowLeft:-1,ArrowRight:1})[e.code]+items.length)%items.length]?.focus()
  }else if(e.code==='Enter'&&document.activeElement.tagName!=='BUTTON'&&!e.repeat){e.preventDefault();(ui.querySelector('.primary')||items[0])?.click()}
  return
 }
 for(let i=0;i<(cpu()?1:2);i++){
  let j=map[i].indexOf(e.code);if(j<0)continue
  e.preventDefault();let k=['left','right','up','down','a','b','c'][j]
  if(down&&!e.repeat)press(i,k)
  if(!down)held[i].delete(k)
 }
}
window.onkeydown=e=>key(e,true);window.onkeyup=e=>key(e,false)
document.addEventListener('contextmenu',e=>{if(live&&!paused)e.preventDefault()})
window.onblur=()=>{clear();pause()}
window.addEventListener('pagehide',()=>{clear();pause()})
document.onvisibilitychange=()=>{if(document.hidden)pause()}
const touches=new Map()
function padTouch(e){
 e.preventDefault()
 let target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-ctrl]')
 const old=touches.get(e.pointerId)
 if(e.type==='pointerdown')$('#pads').setPointerCapture(e.pointerId)
 else if(!old&&e.type!=='pointermove')return
 if(e.type==='pointermove'&&(!e.buttons||old===target))return
 if(old){
  touches.delete(e.pointerId);const [i,...k]=old.dataset.ctrl
  if(![...touches.values()].includes(old)){held[i].delete(k.join(''));old.classList.remove('held')}
 }
 if(target&&['pointerdown','pointermove'].includes(e.type)&&!paused){
  touches.set(e.pointerId,target)
  let [i,...k]=target.dataset.ctrl;press(i,k.join(''));target.classList.add('held')
 }
}
// A system gesture or app switch may cancel a finger without a pointerup.
$('#pads').addEventListener('lostpointercapture',e=>{
 if(touches.has(e.pointerId))padTouch(e)
})
for(const type of ['pointerdown','pointermove','pointerup','pointercancel']){
 $('#pads').addEventListener(type,padTouch)
 field.addEventListener(type,e=>{
  if(!live||paused)return
  e.preventDefault();let r=field.getBoundingClientRect()
  if(type==='pointerdown')field.setPointerCapture(e.pointerId)
  live.pointer?.((e.clientX-r.left)*960/r.width,(e.clientY-r.top)*540/r.height,type==='pointercancel'?'up':type.slice(7))
 })
}
let prev=0,dt=0,lastMenuFrame=-Infinity
const reduced=matchMedia("(prefers-reduced-motion: reduce)")
function tick(now){
 let elapsed=Math.min(.1,(now-prev)/1000);prev=now
 if(live&&!paused){
  dt+=elapsed
  while(dt>=1/60&&!pending){
    live.update(1/60);pressed.forEach(s=>s.clear());dt-=1/60
  }
  ctx.save();live.draw();ctx.restore()
  if(pending)result(...pending)
 }else if(!live&&now-lastMenuFrame>45){
  lastMenuFrame=now
  const age=now-started
  for(let d of dolls){
   let c=d.getContext('2d'),p=d.dataset.pose
   c.clearRect(0,0,360,360);c.imageSmoothingEnabled=false
   let pose=reduced.matches&&p!=='win'?'idle':p==='show'?(age%4500<900?'special':'idle'):p
   render(c,heroes[d.dataset.id],180,318,273,+d.dataset.face,pose,p==='win'?1:reduced.matches?0:p==='show'&&pose==='special'?age%4500/900:undefined)
  }
 }
 requestAnimationFrame(tick)
}
load(progress=>{ $('.loading progress').value=progress }).then(()=>{
 home()
 const url=new URL(location.href)
 const shortcut=url.searchParams.get('play')
 if(['story','solo','duo'].includes(shortcut)){
  url.searchParams.delete('play')
  history.replaceState(null,'',url)
  actions[shortcut]()
 }
 requestAnimationFrame(tick)
}).catch(e=>{console.error(e);ui.innerHTML='<button onclick="location.reload()">Retry loading the court</button>'})
