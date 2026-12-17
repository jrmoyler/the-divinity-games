export const heroes=[
 ['Amethyst','Crystal Princess','#d8a2ff','crystal','Crownflare',1,1,'My kingdom has a thousand mirrors. I want a window.','She opens the first road between the ten kingdoms.'],
 ['Nyx','Moon Queen','#aaafff','shadow','Nightfall',1.07,.93,'I promised the night it would see its stars again.','One by one, all the missing stars answer her call.'],
 ['Solene','Angel of Dawn','#ffdf7c','light','Daybreak',.94,1.06,'Somewhere a child is still waiting for sunrise.','For the first time in years, the eastern gates open at dawn.'],
 ['Rook','Trickster Queen','#ff7e94','chaos','Wildcard',1.06,.94,'You put a joker in the deck. What did you expect?','Rook slips a new rule into the royal charter. Anyone may challenge a queen.'],
 ['Ember','Phoenix Knight','#ff9658','fire','Supernova',1.04,.96,'I came back from ashes. So can my city.','Every hearth in the ruined capital catches fire at once. Her people come home.'],
 ['Marina','Tide Goddess','#63e7ff','tide','Undertow',.93,1.07,'I hear bells beneath the sea. That city is still alive.','The drowned city rises on a single wave. Its bells ring above water.'],
 ['Briar','Thorn Empress','#ff739d','rose','Thornbind',.96,1.04,'They buried our gardens under stone. I kept the seeds.','Roses split the marble and climb the towers all the way to heaven.'],
 ['Zephyr','Keeper of Winds','#75ffcc','wind','Skybreak',1.1,.9,'The islands drift apart. I can bring them back.','A warm wind gathers the lost islands around the steps of the throne.'],
 ['Ion','Storm Oracle','#c5f85e','lightning','Overdrive',1.09,.91,'I saw this palace fall. Today we change the ending.','Ion sends a bolt into the future. A different tomorrow flashes in the glass.'],
 ['Sable','Tiger Regent','#ffb45c','tiger','Wildfang',.9,1.1,'My pride is waiting beyond the walls. I need the key.','Sable unlocks the wild gates. The great cats walk into the court beside her.']
].map(([name,title,color,element,special,speed,power,line,ending],id)=>({id,name,title,color,element,special,speed,power,line,ending}))
export const modes=[
 ['fight','Heart Duel','Arcade fighting',0,'Steel','Stand your ground. The first seal hears only the last fighter standing.'],
 ['platform','Skybound','Platform race',1,'Flight','The bridges are falling. Reach the gate before your rival seals it.'],
 ['dungeon','Heartvault','Dungeon adventure',4,'Secrets','A dragon sleeps below the court. Three chambers stand between you and its hoard.'],
 ['puzzle','Jewel Rush','Royal match-3',2,'Fortune','The royal jewels have lost their magic. Bind them in chains to bring it back.'],
 ['olympics','Star Games','Three sporting events',3,'Glory','The whole court is watching. Two medals will decide who takes the throne.']
].map(([id,name,type,bg,seal,line])=>({id,name,type,bg,seal,line}))
export const art={}
export async function load(report=()=>{}){
 let loaded=0
 const urls=['throne','logo',...heroes.flatMap(h=>['h'+h.id,'m'+h.id]),...modes.map(m=>'stage'+m.bg)]
 await Promise.all(urls.map(async key=>{
  const img=new Image()
  img.src='assets/'+key+'.webp'
  await img.decode()
  art[key]=img
  report(++loaded/urls.length)
 }))
}
const cycles={idle:[0,0,1,0],run:[2,3,2,4],guard:[5],jump:[4],hit:[6],ko:[7],win:[14,15,15],punch:[8,9],kick:[10,11],special:[12,13]}
export function render(ctx,hero,x,y,height,facing=1,pose='idle',phase){
 const frames=cycles[pose]||cycles.idle
 const p=phase??((performance.now()/(pose==='run'?360:1080))%1)
 if(pose==='run'||pose==='idle'){
  const step=Math.max(0,Math.min(5,Math.floor(p*6)))
  const n=hero.id===6&&pose==='run'?[0,1,3,5,4,2][step]:step
  const scale=height/240
  ctx.save()
  ctx.translate(Math.round(x),Math.round(y))
  ctx.scale(facing<0?-scale:scale,scale)
  ctx.drawImage(art['m'+hero.id],256*n,pose==='run'?0:256,256,256,-133,-250,256,256)
  ctx.restore()
  return
 }
 const n=frames[Math.max(0,Math.min(frames.length-1,Math.floor(frames.length*p)))]??0
 const scale=height/246
 ctx.save()
 ctx.translate(Math.round(x),Math.round(y))
 ctx.scale(facing<0?-scale:scale,scale)
 ctx.drawImage(art['h'+hero.id],n%4*320,Math.floor(n/4)*320,320,320,-160,-290,320,320)
 ctx.restore()
}

// The same affinity changes its effect across disciplines.
const effects=[
 [],
 ['A crystal ward breaks sentries on contact.','Sprint through danger and refresh your dash.','Pull nearby gems to you.','Chain three bursts of speed.','Burn away sentries ahead.','Float over gaps with a protective tide.','Slow your rival with vines.','Gain three midair jumps.','Surge ahead at lightning speed.','Chain dashes through sentries.'],
 ['Fan out crystal shards.','Blink through enemies.','Heal in a burst of sunlight.','Bounce playing cards off walls.','Plant a delayed fire blast.','Slow enemies with a tidal wave.','Root enemies with vines.','Pull enemies into a vortex.','Chain lightning across targets.','Pounce three times.'],
 ['Clear a row and column.','Clear one accessory type.','Clear two diagonal rays.','Draw 14 random tiles.','Blast a diamond of tiles.','Wash away two rows.','Clear a square ring.','Sweep two columns.','Clear zigzag lanes.','Rake the board with claw marks.'],
 ['Crystal shield, giant bolts, gem magnet.','Phase sprint, piercing bolts, mine immunity.','Speed, guided bolts, bonus gold.','Blink, triple shot, lucky gems.','Burn hurdles, rapid fire, burn mines.','Slow your rival, freeze targets and mines.','Clear hurdles, double score, boost blue gems.','Wind sprint, big targets, swift steps.','Surge jumps, chain lightning, chain harvest.','Pounce, bonus gold targets, longer dashes.']
]
export const powerInfo=(mode,id)=>effects[mode][id]
