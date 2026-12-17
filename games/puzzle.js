// Jewel Rush · race the other court for the largest collection of enchanted regalia.
export const guide = {
  goal: 'Score the most in 75 seconds. Swap neighbors to form rows or columns of three.',
  actions: { a: 'Pick', b: 'Hint', c: 'Cast' },
  tips: [
    'Drag a jewel, tap a pair, or pick two neighbors with the cursor.',
    'Match four to forge a bomb or five for a color burst. Match it again to detonate.',
    'Aim with the cursor and cast when the bar fills. Chains multiply your score.'
  ]
};

const N = 7, COUNT = N * N, CELL = 52, SIDE = CELL * N;
const TOP = 82, LEFT = [18, 578], TIME = 75, FULL = 24;
const cream = '#fff4d3', gold = '#ffcd75', dark = '#140e27';
const range = n => Array.from({length:n}, (_,i) => i);
const all = range(COUNT), row = i => Math.floor(i / N), col = i => i % N;
const point = (x,y) => x + y * N;
const near = (a,b) => Math.abs(row(a)-row(b))+Math.abs(col(a)-col(b)) === 1;
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const ease = p => p*p*(3-2*p);
const directions = [['left',-1,0],['right',1,0],['up',0,-1],['down',0,1]];
function stream(seed) {
  return () => {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Tiles are kind + 6 * enchantment. 1 is a splash bomb, 2 is a color burst.
const kind = v => v % 6;
function exchange(tiles,a,b) {
  const t = tiles[a]; tiles[a] = tiles[b]; tiles[b] = t;
}
function lines(tiles) {
  const runs = [];
  for (let d=0; d<2; d++) for (let n=0;n<N;n++) {
    const stride = d ? N : 1, offset = d ? n : n*N;
    let start = 0;
    for (let end=1;end<=N;end++) {
      if (end < N && kind(tiles[offset+end*stride])===kind(tiles[offset+start*stride])) continue;
      if (end-start >= 3) runs.push(range(end-start).map(i=>offset+(i+start)*stride));
      start = end;
    }
  }
  return runs;
}
function legal(tiles) {
  const options = [];
  for (const a of all) for (const b of [a+1,a+N]) {
    if (b>=COUNT || !near(a,b) || kind(tiles[a])===kind(tiles[b])) continue;
    exchange(tiles,a,b);
    const groups = lines(tiles);
    if (groups.length) {
      let weight = 0;
      for (const run of groups) {
        weight += run.length + Math.max(0,run.length-3)*2;
        for (const i of run) if (tiles[i]>=6) weight += 4;
      }
      options.push({a,b,weight});
    }
    exchange(tiles,a,b);
  }
  return options.sort((a,b)=>b.weight-a.weight);
}
function fresh(random) {
  // Excluding two previous kinds prevents pre-existing matches on either axis.
  const tiles = [];
  for (const i of all) {
    const blocked = [];
    if (col(i)>1 && tiles[i-1]===tiles[i-2]) blocked.push(tiles[i-1]);
    if (row(i)>1 && tiles[i-N]===tiles[i-N*2]) blocked.push(tiles[i-N]);
    const pool = range(6).filter(k=>!blocked.includes(k));
    tiles.push(pool[Math.floor(random()*pool.length)]);
  }
  return tiles;
}
function shuffled(tiles,random) {
  // Try to retain every enchanted piece when a dead board needs reshuffling.
  for (let n=0;n<80;n++) {
    for (let i=COUNT-1;i>0;i--) exchange(tiles,i,Math.floor(random()*(i+1)));
    if (!lines(tiles).length && legal(tiles).length) return tiles;
  }
  let next;
  do { next = fresh(random); } while (!legal(next).length);
  const charms = tiles.filter(t=>t>=6);
  for (const t of charms) {
    let i = next.indexOf(kind(t));
    if (i<0) i = next.findIndex(x=>x<6);
    if (i>=0) next[i] += t-kind(t);
  }
  return next;
}

const spells = [
  'Cross', 'One color', 'Twin rays', 'Wild draw', 'Nova',
  'Two rows', 'Vine ring', 'Two lanes', 'Zigzag', 'Claw marks'
];
// The preview and resolution share a target function. Rook rolls only at cast time.
function targets(hero,tiles,focus,random) {
  const x=col(focus), y=row(focus), cx=clamp(x,2,4), cy=clamp(y,2,4);
  switch(hero.id){
    case 0: return all.filter(i=>col(i)===x || row(i)===y);
    case 1: return all.filter(i=>kind(tiles[i])===kind(tiles[focus]));
    case 2: return all.filter(i=>(col(i)-x-row(i)+y)%N===0 || (col(i)-x+row(i)-y)%N===0);
    case 3: {
      if (!random) return [];
      const deck=all.slice();
      for(let i=0;i<14;i++) exchange(deck,i,i+Math.floor(random()*(COUNT-i)));
      return deck.slice(0,14);
    }
    case 4: return all.filter(i=>Math.abs(col(i)-cx)+Math.abs(row(i)-cy)<=2);
    case 5: return all.filter(i=>row(i)===y || row(i)===(y+1)%N);
    case 6: return all.filter(i=>Math.max(Math.abs(col(i)-cx),Math.abs(row(i)-cy))===2);
    case 7: return all.filter(i=>col(i)===x || col(i)===(x+1)%N);
    case 8: return all.filter(i=>col(i)===(x+row(i)%2)%N || col(i)===(x+3+row(i)%2)%N);
    default:return all.filter(i=>Math.abs(row(i)-cy)<=2 && (col(i)-x+N+row(i))%N<3);
  }
}

// Each row is the left half, including the center pixel, of a 21px accessory.
// 0–5 outline through specular, g/G gold hardware, r/R inlaid gemstones.
const gems = [
  ['#753418','#c0631b','#f59d25','#ffd04b','#fff292','#fffef2',[
    '.........00','........054','.........04','..0......03','.0540...043','..0430.0432','..043204321','..043143221','...04332210','...0432210r','...042210rR','...0422210r','....0432210','....0554444','....0111111','...04433r33','...05443R43','....0221111','.....000000'
  ]],
  ['#5f112e','#a31340','#eb2752','#ff5277','#ffa4a1','#fff2dc',[
    '..G.......G','...g.....Gg','....g...Gg.','....0gggg00','..003340044','.0434553043','04545543304','05455433330','04444333332','03333333322','02333233222','.0222222221','..022222211','...02222111','....0211110','.....01110G','......00GgG','........0Gg','.........0G','..........0'
  ]],
  ['#30206a','#5928a2','#9656e6','#bc88ff','#e5c1ff','#ffffff',[
    '.........00','........0Gg','.......00Gg','.....003443','....0433222','...04314455','...03214554','..043145543','..032145432','..032144322','...03114322','...02101221','....0221000','.....001rrR','.......00Gg','.........04','.........03','.........02','........043','........011','.........00'
  ]],
  ['#064655','#08738d','#0ba9c4','#30dbe4','#8bfff7','#f1ffff',[
    '.......0000','.....005433','....0544554','...05445543','...04554332','....0433212','.....032212','....GG02112','...GggG0111','..Gg...Ggg0','..Gg.....gg','.Gg........','.Gg........','.Gg........','..Gg.......','..Ggg......','...Ggg.....','....Gggg...','.....GGgggg','.......GGGG'
  ]],
  ['#10432e','#157338','#26ad58','#4bdb66','#adff91','#f7fff0',[
    '.....0.....','....040....','...0430....','...0320....','..003210...','.0430210...','.0432010...','.032210....','..02210....','.000110....','.043320....','..043220...','...022210..','...001110..','...0433220.','....0432210','.....0011Gg','.......GG0R','......Gg.0r','..........0'
  ]],
  ['#1b2c75','#2945ad','#406af5','#6a97ff','#accdff','#fcfbff',[
    '..........G','.........G5','.........G4','........G53','.......G432','..G....G431','..GG..G4321','..G4GG43211','...G44321Gg','....G321G54','GggGG21G543','.G4321G5432','..G44321G43','...GG4321GG','....G544321','....G443211','...G44321GG','...G332GG..','..G4GG.....','..GG.......'
  ]]
];
function icons() {
  return gems.map(g=>{
    const c=document.createElement('canvas');
    c.width=c.height=23;
    const p=c.getContext('2d');
    const map={...g,g:'#c87932',G:'#ffd772',r:'#bc1752',R:'#ff5688'};
    const pix=[];
    g[6].forEach((s,y)=>{
      for(let x=0;x<=10;x++){
        const token=s[x];
        if(!map[token]) continue;
        pix.push([x+1,y+1,map[token]],[21-x,y+1,map[token]]);
      }
    });
    p.fillStyle='#100c20';
    for (const [x,y] of pix) p.fillRect(x-1,y-1,3,4);
    for (const [x,y,c] of pix) { p.fillStyle=c; p.fillRect(x,y,1,1); }
    return c;
  });
}

export default function create(api) {
  const {ctx:c,text,sfx}=api;
  const art=icons(), seed=Math.floor(Math.random()*4294967296);
  let now=0, remaining=TIME, done=false;
  const fx=[], floats=[];
  const bots=[3.95,2.75,1.65], level=clamp(api.difficulty??1,0,2);
  const botDelay=()=>bots[level]*(.88+Math.random()*.24);
  const players=api.heroes.map((hero,id)=>{
    const random=stream(seed);
    let tiles, moves;
    do { tiles=fresh(random); moves=legal(tiles); } while(!moves.length);
    return {
      id,hero,random,tiles,moves,x:LEFT[id],cpu:!!(id && api.cpu),
      ai:stream(seed ^ 0xb61a5983),think:botDelay(),plan:null,
      score:0,shown:0,cursor:24,pick:-1,charge:9,combo:0,
      timer:0,mode:'idle',idle:0,repeat:0,repeatKey:'',hint:0,
      spell:false,pose:0,cheer:0,flash:0,press:null,visible:false,
      note:'',noteTime:0
    };
  });
  const pos=(p,i)=>[p.x+CELL*(col(i)+.5),TOP+CELL*(row(i)+.5)];
  function note(p,msg,ttl=.9){ p.note=msg; p.noteTime=ttl; }
  function clearPick(p){ p.pick=-1; p.press=null; p.hint=0; p.idle=0; }
  function state(p,mode,duration){p.mode=mode; p.timer=duration; p.duration=duration;}
  function burst(x,y,color,n) {
    for(let k=0;k<n;k++){
      const a=Math.random()*Math.PI*2,r=40+Math.random()*135,ttl=.26+Math.random()*.31;
      fx.push({x,y,vx:Math.cos(a)*r,vy:Math.sin(a)*r-50,t:ttl,ttl,color:k%3?color:cream});
    }
  }
  function swap(p,a,b) {
    if(p.mode!=='idle' || remaining<=0 || !near(a,b)) return;
    clearPick(p);
    p.cursor=b; p.swap=[a,b]; p.spell=false; p.combo=0; p.plan=null;
    state(p,'swap',.13);
    if(!p.cpu) sfx('select');
  }
  function activate(p,i) {
    if(p.mode!=='idle'||remaining<=0) return;
    p.cursor=i; p.idle=0; p.hint=0; p.visible=true;
    if(p.pick>=0 && near(p.pick,i)) swap(p,p.pick,i);
    else {p.pick=p.pick===i?-1:i; sfx('select');}
  }
  function cast(p) {
    if(p.mode!=='idle'||remaining<=0) return;
    if(p.charge<FULL){note(p,'Charge '+p.charge+'/'+FULL,.65);return;}
    clearPick(p);
    p.spell=true; p.charge=0; p.combo=0; p.plan=null; p.pose=.9;
    p.targets=targets(p.hero,p.tiles,p.cursor,p.random);
    state(p,'cast',.43);
    note(p,p.hero.special,1.1);
    sfx('magic');
  }
  function clear(p,groups,targets=[]) {
    const removal=new Set(targets), forged=new Map();
    for(const g of groups){
      for(const i of g)removal.add(i);
      if(g.length>=4){
        const preferred = p.combo===0&&!p.spell ? p.swap.slice().reverse() : [];
        const at=[...preferred,g[Math.floor(g.length/2)],...g].find(i=>g.includes(i)&&p.tiles[i]<6);
        if(at!==undefined)forged.set(at,Math.max(forged.get(at)||0,g.length>=5?12:6));
      }
    }
    // Set iteration traverses extras too: bombs trigger adjacent bombs exactly once.
    let detonated=false;
    for(const i of removal){
      const t=p.tiles[i];
      if(t<6) continue;
      detonated=true;
      for(const j of all){
        const hit=t>=12 ? kind(p.tiles[j])===kind(t) :
          Math.abs(col(i)-col(j))<=1 && Math.abs(row(i)-row(j))<=1;
        if(hit)removal.add(j);
      }
    }
    for(const [i,bonus] of forged){
      p.tiles[i]+=bonus; removal.delete(i);
    }
    p.removal=removal; p.combo++;
    const points=10*(removal.size+forged.size)*Math.min(5,p.combo);
    p.score+=points; p.cheer=.73;
    if(!p.spell) p.charge=Math.min(FULL,p.charge+removal.size+forged.size);
    let x=0,y=0;
    for(const i of removal){
      const [px,py]=pos(p,i);
      x+=px; y+=py;
      burst(px,py,gems[kind(p.tiles[i])][3],6);
    }
    floats.push({x:clamp(x/removal.size,p.x+63,p.x+SIDE-63),
      y:clamp(y/removal.size,TOP+45,TOP+SIDE-12),value:'+'+points,t:.66});
    if(p.combo>1)note(p,'Chain ×'+p.combo);
    else if(detonated)note(p,'Burst!');
    else if(forged.size) note(p,[...forged.values()].includes(12)?'Color burst':'Bomb forged');
    if(!p.cpu||detonated||p.combo>1)sfx(detonated?'break':'coin');
    state(p,'clear',.2);
  }
  function collapse(p) {
    let max=0;
    p.fall=all.map(()=>0);
    for(let x=0;x<N;x++){
      let dst=N-1;
      for(let y=N-1;y>=0;y--){
        const i=point(x,y);
        if(p.removal.has(i))continue;
        const to=point(x,dst);
        p.tiles[to]=p.tiles[i];p.fall[to]=dst-y;dst--;
      }
      max=Math.max(max,dst+1);
      for(let y=0;y<=dst;y++){
        const i=point(x,y);
        p.tiles[i]=Math.floor(p.random()*6);
        p.fall[i]=dst+1;
      }
    }
    state(p,'drop',.15+.044*max);
  }
  function settle(p) {
    p.moves=legal(p.tiles);
    if(!p.moves.length) {
      p.tiles=shuffled(p.tiles,p.random);
      p.moves=legal(p.tiles);
      note(p,'Reshuffled');
    }
    p.idle=0;p.think=botDelay();p.plan=null;p.spell=false;
    state(p,'idle',0);
  }
  function advance(p){
    switch(p.mode){
      case 'swap':{
        exchange(p.tiles,...p.swap);
        const groups=lines(p.tiles);
        if(!groups.length) {
          state(p,'return',.16); p.flash=.22;
          if(!p.cpu)sfx('block');
        } else clear(p,groups);
        break;
      }
      case 'return':exchange(p.tiles,...p.swap); settle(p);break;
      case 'cast':clear(p,[],p.targets);break;
      case 'clear':collapse(p);break;
      case 'drop':{
        const groups=lines(p.tiles);
        if(groups.length)clear(p,groups);else settle(p);
        break;
      }
    }
  }
  function bot(p,dt) {
    p.think-=dt;
    if(!p.plan && p.think<=.61){
      if(p.charge===FULL){
        // Prefer clearing charged jewels, never inspect future refills.
        let best=-1;
        for(const i of all){
          const cost=targets(p.hero,p.tiles,i).reduce((n,j)=>n+(p.tiles[j]>=6?4:1),0)+p.ai()*2;
          if(cost>best){best=cost;p.cursor=i;}
        }
        p.plan={cast:true};
      } else {
        const good=p.ai()<[.15,.6,.96][level];
        p.plan=p.moves[good?0:Math.floor(p.ai()*p.moves.length)];
        p.pick=p.plan.a; p.cursor=p.plan.b;
      }
    }
    if(p.think<=0) {
      if(p.plan.cast)cast(p);else swap(p,p.plan.a,p.plan.b);
    }
  }
  function input(p,dt) {
    const id=p.id;
    let moving=false;
    for(const [key,dx,dy] of directions) {
      const edge=api.pressed(id,key);
      if(!edge&&!api.held(id,key))continue;
      moving=true;
      if(edge||p.repeatKey!==key||p.repeat<=0){
        const x=clamp(col(p.cursor)+dx,0,N-1),y=clamp(row(p.cursor)+dy,0,N-1);
        p.cursor=point(x,y);p.idle=0;p.hint=0;p.visible=true;
        p.repeat=(edge || p.repeatKey!==key) ? .23 : .115; p.repeatKey=key;
      }
      p.repeat-=dt;break;
    }
    if(!moving)p.repeatKey='';
    if(api.pressed(id,'a'))activate(p,p.cursor);
    else if(api.pressed(id,'b')){
      clearPick(p);p.cursor=p.moves[0].a;p.hint=3;p.visible=true;sfx('select');
    } else if(api.pressed(id,'c'))cast(p);
  }
  function pointer(x,y,type) {
    if(done||remaining<=0)return;
    for(const p of players){
      if(p.cpu||p.mode!=='idle')continue;
      const inside=x>=p.x&&x<p.x+SIDE;
      const index=inside&&y>=TOP&&y<TOP+SIDE?point(Math.floor((x-p.x)/CELL),Math.floor((y-TOP)/CELL)):-1;
      if(type==='down'){
        if(inside&&y>=460&&y<=525)cast(p);
        if(index!==-1){
          p.press={i:index,x,y};p.idle=0;p.hint=0;p.cursor=index;p.visible=true;
        }
      } else if(p.press){
        const {x:sx,y:sy,i}=p.press;
        // A second player can be tapping the opposite board at the same time.
        if(!inside && x>=LEFT[1-p.id] && x<LEFT[1-p.id]+SIDE) continue;
        if(!inside&&type==='move')continue;
        const dx=x-sx,dy=y-sy;
        if(Math.max(Math.abs(dx),Math.abs(dy))>=CELL*.38 && inside){
          const j=i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):N*Math.sign(dy));
          if(j>=0&&j<COUNT&&near(i,j))swap(p,i,j);
          p.press=null;
        }else if(type==='up'){
          if(index!==-1)activate(p,index);
          p.press=null;
        }
      }
    }
  }
  function update(dt) {
    if(done)return;
    now+=dt;
    const before=Math.ceil(remaining);
    remaining=TIME-now<1e-7 ? 0 : TIME-now;
    if(before<=5&&before!==Math.ceil(remaining))sfx('select');
    for(const p of players){
      p.noteTime-=dt;p.pose-=dt;p.cheer-=dt;p.flash-=dt;p.hint-=dt;
      p.shown=Math.min(p.score,p.shown+Math.max(1,Math.ceil((p.score-p.shown)*dt*14)));
      if(p.mode!=='idle'){
        p.timer-=dt;if(p.timer<=0)advance(p);
      } else if(remaining>0){
        p.idle+=dt;
        if(p.cpu) bot(p,dt);else input(p,dt);
      }
    }
    for(let i=fx.length-1;i>=0;i--){
      const f=fx[i]; f.t-=dt; f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=300*dt;
      if(f.t<=0)fx.splice(i,1);
    }
    for(let i=floats.length-1;i>=0;i--){
      const f=floats[i];f.t-=dt;f.y-=dt*55;if(f.t<=0)floats.splice(i,1);
    }
    // A move committed on the final tick still resolves its complete chain.
    if(!remaining&&players.every(p=>p.mode==='idle')){
      done=true;
      const [a,b]=players.map(p=>p.shown=p.score);
      api.finish(a===b?-1:a>b?0:1,a+' vs '+b+' points');
    }
  }
  function rect(x,y,w,h,color) {
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function bevel(x,y,w,h,color,cut=5) {
    rect(x+cut,y,w-cut*2,h,color);
    rect(x,y+cut,cut,h-cut*2,color);rect(x+w-cut,y+cut,cut,h-cut*2,color);
    if(cut>3) {
      for(const a of [x+2,x+w-cut])for(const b of [y+2,y+h-cut]){
        rect(a,b,cut-2,cut-2,color);
      }
    }
  }
  function frame(x,y,w,h,col,fill) {
    bevel(x,y+3,w,h,'#0d071a',8);
    bevel(x,y,w,h,'#130f26',8);
    bevel(x+2,y+2,w-4,h-4,col,6);
    bevel(x+4,y+4,w-8,h-8,fill,5);
  }
  function star(x,y,size,color) {
    rect(x-size,y-1,size*2,2,color);rect(x-1,y-size,2,size*2,color);
    if(size>4)rect(x-2,y-2,4,4,cream);
  }
  function cursor(x,y,color,len=11,offset=24) {
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const a=x+offset*dx,b=y+offset*dy;
      rect(a-(dx<0?0:len),b-(dy<0?0:3),len,3,color);
      rect(a-(dx<0?0:3),b-(dy<0?0:len),3,len,color);
    }
  }
  function tile(v,x,y,k=1) {
    x=Math.round(x);y=Math.round(y);
    const s=Math.round(23*k);
    if(s<=0)return;
    c.drawImage(art[kind(v)],x-s,y-s,s*2,s*2);
    if(v>=6){
      const color=v>=12?'#f492ff':gold;
      cursor(x,y,color,6,22);
      star(x+15,y-13,6+Math.sin(now*8)*2,cream);
      star(x-16,y+12,4,color);
    }
  }
  // Route each spell through the actual targeted cells, including wrap-around casts.
  function enchant(p,i,x,y,t) {
    const hue=p.hero.color, extent=Math.sin(Math.PI*t);
    const wave=t*6.283, cross=25*extent;
    const spark=(dx,dy,r=4)=>star(x+dx,y+dy,r,cream);
    const ring=(radius,color,start=0)=>{
      for(let a=start;a<start+6.25;a+=.23){
        rect(x+radius*Math.cos(a)-2,y+radius*Math.sin(a)-2,4,4,color);
      }
    };
    c.globalAlpha=Math.min(1,extent*2);
    switch(p.hero.id){
      case 0: // Crystal facets link into one cross.
        if(col(i)===col(p.cursor))rect(x-2,y-26,4,52,cream);
        if(row(i)===row(p.cursor))rect(x-26,y-2,52,4,cream);
        for(let k=-5;k<=5;k++)rect(x-6+Math.abs(k),y+2*k,12-2*Math.abs(k),2,hue);
        spark(0,0,8*extent);break;
      case 1: // A rim of shadow closes over every matching stone.
        ring(24-16*t,hue,wave);
        ring(20-16*t,dark,-wave);
        spark((24-16*t)*Math.cos(wave),(24-16*t)*Math.sin(wave));break;
      case 2: // Twin rays follow the two wrapped diagonals.
        for (const sign of [-1,1]){
          if((col(i)-col(p.cursor)+sign*(row(i)-row(p.cursor)))%N!==0)continue;
          for(let d=-26;d<26;d+=2)rect(x+d-2,y-d*sign-2,5,5,gold);
          spark(52*t-26,(26-52*t)*sign,9);
        }
        break;
      case 3: { // A rotating court card flips in over the wild draw.
        const width=Math.round(13*Math.abs(Math.sin(wave+i)))+1;
        bevel(x-width-2,y-18,2*width+4,36,hue,2);
        bevel(x-width,y-16,2*width,32,cream,1);
        if(width>5)for(let d=-4;d<=4;d++)rect(x-5+Math.abs(d),y+d*2,10-2*Math.abs(d),2,i%2?'#e62652':dark);
        break;
      }
      case 4:
        ring(26*t,'#ff872b',wave);
        spark(0,0,cross);
        for(let d=0;d<4;d++)rect(x-15+10*d,y+18-(t*50+d*7)%39,4,7,gold);
        break;
      case 5:
        for(let d=-26;d<26;d+=2){
          const oy=y+Math.sin((d+x)/10+wave)*7+16*(1-2*t);
          rect(x+d,oy,2,10,hue);rect(x+d,oy,2,3,cream);
        }
        break;
      case 6:
        ring(21-6*extent,'#30ae61',wave);
        for(let d=0;d<6;d++){
          const angle=d*Math.PI/3+wave*.5;
          const dx=x+Math.cos(angle)*(21-6*extent),dy=y+Math.sin(angle)*(21-6*extent);
          bevel(dx-4,dy-4,9,9,hue,3);rect(dx-1,dy-1,3,3,gold);
        }
        break;
      case 7:
        for(let d=-26;d<26;d+=2){
          const ox=x+Math.sin((d+y)/10+wave)*12;
          rect(ox,d+y,4,2,hue);rect(2*x-ox,d+y,2,2,cream);
        }
        spark(Math.sin(wave)*12,26-52*t,8);
        break;
      case 8:
        for(let d=0;d<26;d++){
          const j=Math.round(4*Math.sin(d*3+wave*2))+(row(i)%2?-1:1)*(Math.abs(13-d)*2);
          rect(x+j-5,y-26+d*2,10,4,hue);rect(x+j-2,y-26+d*2,5,4,cream);
        }
        break;
      case 9:
        for(let n=-1;n<=1;n++){
          for(let d=-10;d<-10+20*t;d++)rect(x+n*11-d-2,y+d*2,5,3,cream);
          spark(n*11+10-20*t,40*t-20,5);
        }
        break;
    }
    c.globalAlpha=1;
  }
  function board(p) {
    const {x,hero,tiles,mode}=p, hue=hero.color;
    const t=p.duration?clamp(1-p.timer/p.duration,0,1):0;
    const ready=p.charge===FULL, active=mode==='idle'&&remaining>0;
    const hint=active&&!p.cpu&&p.pick<0&&(p.hint>0||p.idle>4);
    const holding=p.press?.i??p.pick;
    const aim=mode==='cast'?p.targets:
      ready&&active&&(p.visible||p.plan?.cast)?targets(hero,tiles,p.cursor):[];
    frame(x-5,9,SIDE+10,57,hue,'#221636');
    bevel(x+5,18,60,38,'#442958',4);
    text(p.cpu?'CPU':'P'+(p.id+1),x+35,37,20,cream);
    text(hero.name,x+75,37,24,hue,'left');
    text(String(p.shown),x+SIDE-10,37,28,gold,'right');

    frame(x-9,TOP-9,SIDE+18,SIDE+18,p.flash>0?'#ff797e':'#cc8747',dark);
    for (const dx of [x-5,x+SIDE+5]) for (const dy of [TOP-5,TOP+SIDE+5]) {
      bevel(dx-7,dy-7,14,14,dark,4);
      bevel(dx-5,dy-5,10,10,gold,3);
      bevel(dx-3,dy-3,6,6,hue,2);
      rect(dx-1,dy-2,2,2,cream);
    }
    c.save();
    c.beginPath(); c.rect(x,TOP,SIDE,SIDE); c.clip();
    for(const i of all){
      const [cx,cy]=pos(p,i);
      const floor=i%2?'#261a40':'#362451';
      rect(cx-25,cy-25,50,50,floor);
      rect(cx-25,cy-25,50,2,i%2?'#403259':'#4a3864');
      if(aim.includes(i)){
        c.globalAlpha=mode==='cast' ? .35+.6*t : .17+.1*Math.sin(now*5);
        rect(cx-25,cy-25,50,50,hue);c.globalAlpha=1;
      }
      if(holding===i){c.globalAlpha=.5;rect(cx-25,cy-25,50,50,hue);c.globalAlpha=1;}
    }
    for(const i of all){
      let [cx,cy]=pos(p,i), k=1;
      if((mode==='swap'||mode==='return')&&p.swap.includes(i)) {
        const [ox,oy]=pos(p,p.swap[0]===i?p.swap[1]:p.swap[0]);
        cx+=(ox-cx)*ease(t);cy+=(oy-cy)*ease(t);
      }else if(mode==='clear'&&p.removal.has(i)){
        k=t<.24?1+t*.75:1.18*(1-(t-.24)/.76);
      }else if(mode==='drop'&&p.fall[i]){
        const a=clamp(t/.83,0,1);
        cy-=p.fall[i]*CELL*(1-a*a);
        if(t>.83)cy-=Math.sin(Math.PI*(t-.83)/.17)*3;
      }
      if(hint&&(i===p.moves[0].a||i===p.moves[0].b)){
        k=1+.07*Math.sin(now*8);
        cursor(cx,cy,gold,8);
      }
      if(holding===i)cy-=2;
      tile(tiles[i],cx,cy,k);
      if(mode==='cast'&&aim.includes(i))enchant(p,i,cx,cy,t);
      if(mode==='clear'&&p.removal.has(i))star(cx,cy,11*(1-t),cream);
      else if((Math.floor(now*8)+p.id*28)%91===i)star(cx-8,cy-8,4,cream);
    }
    if(holding>=0)cursor(...pos(p,holding),gold,17);
    if(active&&(p.visible||p.plan)&&p.cursor!==holding)cursor(...pos(p,p.cursor),cream);
    c.restore();
    frame(x-5,461,SIDE+10,67,ready?gold:'#826482',ready?'#56344b':'#221636');
    const tag=ready?'CAST':p.charge+'/'+FULL;
    const pulse=.5+.5*Math.sin(now*6);
    bevel(x+5,470,74,47,ready?'#bc7024':'#423056',5);
    text(tag,x+42,494,18,ready?cream:gold);
    text(hero.special,x+88,484,18,cream,'left');
    text(spells[hero.id],x+SIDE-8,484,15,'#eed5fd','right');
    rect(x+89,501,264,11,dark);
    for(let i=0;i<FULL;i++){
      rect(x+90+i*11,502,10,9,i<p.charge?hue:'#483755');
      if(i<p.charge)rect(x+90+i*11,502,10,2,cream);
    }
    if(ready){
      c.globalAlpha=pulse*.52;
      rect(x+89,501,264,11,gold);
      c.globalAlpha=1;star(x+74,473,5+pulse*3,gold);
    }
  }
  function draw() {
    c.save();
    api.backdrop();
    rect(0,0,960,540,'rgba(18,9,34,.3)');
    for(const p of players)board(p);
    const last=remaining<=10;
    frame(410,11,140,65,last?'#ff746d':gold,'#1d1331');
    const sec=Math.ceil(remaining);
    text(Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'),480,43,32,last?'#ff9182':cream);
    for(const p of players){
      const y=p.id?427:213;
      const dir=p.id?-1:1;
      const pose=p.pose>0?'special':p.cheer>0?'win':'idle';
      const progress=p.pose>0?1-p.pose/.9:p.cheer>0?1-p.cheer/.73:undefined;
      bevel(412,y-9,136,14,dark,5);
      bevel(416,y-10,128,11,'#b67648',4);
      bevel(418,y-11,124,9,p.hero.color,4);
      bevel(426,y-10,108,6,'#2c183e',3);
      for (let j=0;j<2;j++) {
        star(422+116*j,y-6,4,gold);
        const h=(now*19+p.id*30+j*25)%55;
        c.globalAlpha=.7*Math.sin(Math.PI*h/55);
        star(423+j*114+Math.sin(h*.12)*4,y-10-h,3,p.hero.color);
        c.globalAlpha=1;
      }
      api.sprite(p.hero,480,y,123,dir,pose,progress);
      if(p.noteTime>0){
        const width=clamp(16+p.note.length*13,58,168);
        bevel(480-width/2,y+6,width,29,dark,5);
        text(p.note,480,y+20,17,gold);
      }
    }
    for(const x of [404,512]){
      rect(x,270,44,2,gold);
      star(x+22,271,4,cream);
    }
    bevel(448,249,64,44,gold,10);bevel(451,252,58,38,dark,9);
    text('VS',480,271,22,cream);
    const diff=players[0].score-players[1].score;
    frame(397,471,166,47,'#ac7e56',dark);
    text(diff?(diff>0?'P1':api.cpu?'CPU':'P2')+' +'+Math.abs(diff):'Even',480,494,18,diff?players[diff>0?0:1].hero.color:cream);
    for(const f of fx) {
      c.globalAlpha=Math.min(1,f.t*5);
      star(f.x,f.y,1+4*f.t/f.ttl,f.color);
    }
    for(const f of floats) {
      c.globalAlpha=Math.min(1,f.t*5);
      text(f.value,f.x,f.y,23,gold);
    }
    c.restore();
  }
  return {draw,update,pointer};
}
