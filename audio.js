// The Divinity Games · score & sound design
// The crown motif rises a fourth and a third, then sighs down a step.
// A phrase has four bars. Capitals denote octave 4, lowercase octave 5.
// B is B-flat, X is C#5, Y is natural B4, Z is Eb5. A dash ties one
// sixteenth to the previous note. Dots are rests. The waltzes use 12 ticks.
const pitch = {D:62,E:64,F:65,G:67,A:69,B:70,Y:71,c:72,X:73,d:74,e:76,Z:75,f:77,g:79,a:81,b:82};
// Bass note, then close-position upper voices in ascending order.
const chord = {
  d:[38,53,57,62,64], b:[34,53,58,62,69], f:[41,53,57,60,64],
  c:[36,52,55,60,62], g:[43,53,58,62,67], a:[45,52,57,60,67],
  x:[45,52,57,61,67], s:[39,55,58,63,65], h:[45,53,57,60,65],
  i:[40,55,60,64,67], t:[43,55,59,62,69], w:[36,53,58,62,65],
  r:[38,53,58,62,65], z:[38,54,57,62,69]
};
// The first eight bars return after the bridge with a new orchestration.
const reprise = [0,1,2,3,0,1,4,5];
const scores = {
  title:{
    bpm:104, key:-2, voice:'reed', echo:.22,
    phrases:[
      ['dbfc','A--- d--- f--- e---','d----- A- B--- c---','A--- F--- G-A- c---','G------- .... E-F-'],
      ['gd sx','G--- B--- d--- c-B-','A----- F- D--- E-F-','G--- B-Z- f--- Z---','e------- X--- ....'],
      ['bc dh','f--- d--- A-B- d---','e--- g--- e----- c-','d--- A--- F--- A---','c------- A--- G-F-'],
      ['gb xd','G--- B-d- g--- f---','d------- f-e- d---','X--- A--- E--- X---','d------- --------'],
      ['ra gs','.... F-A- B--- d---','c--- E--- G----- A-','B--- d--- f--- g---','Z------- B--- ....'],
      ['gb wx','d--- G--- B--- A-G-','F--- B--- d--- f---','g--- f-e- d--- c---','A------- .... E---']
    ],
    // Resolve on the first beat of the returning theme.
    order:[0,1,2,3,4,5,2,3], piano:'1234 3232 1423 4323', bass:'0--- .... 7--. ..c.', kit:1
  },
  story:{
    bpm:79, key:3, voice:'flute', echo:.32, waltz:true,
    phrases:[
      ['dr fc','.... A--- d---','f--- ---- e---','c--- A--- F---','G--- ---- ....'],
      ['gb xd','.... B--- d-e-','f--- d--- A---','X--- ---- E---','D--- ---- ....'],
      ['bs fa','B--- ---- f---','Z--- ---- B---','A--- c--- G---','E--- ---- ....'],
      ['gb wx','G--- d--- B---','A--- F--- B---','c--- ---- d---','X--- A--- ....']
    ], order:[0,1,2,3,0,1], piano:'1.2. 3.4. 3.2.', bass:'0--- ---- ....', kit:0
  },
  fight:{
    bpm:146, key:0, voice:'edge', echo:.16,
    phrases:[
      ['dd bx','D-.D .-A- ..c- d-D-','F--. .E-F G-A- ....','B-.. d--- ..A- F-G-','E-.. X--- ..A- .X-.'],
      ['dg sx','d-F- .-A- ..d- f-e-','d--. .-B- G-B- d---','Z-.Z ..G- B-Z- g-Z-','e--- X--- A-.. E-F-'],
      ['bf ca','f--- --d- A--- F-A-','c--- ---- f-e- c---','e--- ..c- G--- d-c-','A--- ---- G--- E---'],
      ['gb xd','B-.. d-B- ..g- f-d-','B--- d--- f-g- a---','g-.e .-X- A--- X---','d--- ---- .... A-A-'],
      ['ds ds','A-.A d--- ..F- E-D-','Z-.Z B--- ..G- Z---','A-.A d--- ..F- A-d-','Z-.Z f--- ..Z- B---'],
      ['bg xx','B--- d-A- ..B- d-f-','g--- f--- d--- B---','A-.. E-A- ..X- e---','X--- ..A- .... X-X-']
    ], order:reprise, piano:'..21 ..32 .143 .213', bass:'0-.0 ..c. 0-.7 .c.7', kit:2
  },
  platform:{
    bpm:132, key:2, voice:'chip', echo:.15, swing:.16,
    phrases:[
      ['fh bc','F-.A .-c- ..f- e-c-','A--- ..F- .-A- ....','B-.d .-f- ..g- f-d-','e--- c-.. G-A- G---'],
      ['df gc','A-d- .-f- e-d- ..A-','c--- ..A- F--- ....','G-B- .-d- f-d- B-G-','E-.. G--- .... G-E-'],
      ['bf tc','.... f-d- B--- d-f-','a--- g-f- .-c- ....','Y-d- g--- ..d- Y---','c--- ---- .... c-e-'],
      ['dg wc','f-A- ..A- d--- f-e-','d-G- ..G- B--- d-c-','B--- A--- G--- F---','G--- ..E- c--- ....'],
      ['fs fs','A-.F ..A- c--- f---','Z--- B-.. ..G- f-Z-','c-.A ..c- f--- a---','g--- Z-.. ..B- G---'],
      ['bd gc','B-d- f--- ..B- d---','A-d- f--- ..A- d---','G-B- d--- f-d- B---','c--- E--- G--- ....']
    ], order:reprise, piano:'..23 ..43 ..21 ..34', bass:'0--. ..c. 7--. ..c.', kit:3
  },
  dungeon:{
    bpm:97, key:-3, voice:'flute', echo:.34,
    phrases:[
      ['ds dx','.... E-F- A-------','Z----- B- G--- ....','.... F--- A--- c-d-','X------- .... A---'],
      ['rg sx','B--- F--- ..d- A---','G------- B--- ....','G-B- Z--- ---- d---','X--- A--- E--- ....'],
      ['ga bc','.... G--- B--- d---','c--- ---- .... E---','F--- B--- d--- f---','e--- c--- .... G---'],
      ['ds gx','d--- ---- f-e- d---','Z------- B-G- ....','B--- A-G- F--- G---','E------- --------'],
      ['sb dg','Z--- .... G--- ....','A--- B--- d--- ....','d--- .... F--- ....','G--- B--- d--- ....'],
      ['ds dx','A--- d--- f--- e---','Z--- ---- .... G---','A--- D--- F-A- d---','X--- ---- A--- ....']
    ], order:reprise, piano:'1..3 ..21 ..4. 3.2.', bass:'0--- --.. ..7- ..c.', kit:4
  },
  puzzle:{
    bpm:96, key:4, voice:'bell', echo:.24, waltz:true, swing:.15, level:1.18,
    phrases:[
      ['fi db','A-c- f--- ..A-','G-c- e--- ....','F-A- d--- e-f-','d--- ---- ....'],
      ['ga bc','B-d- g--- f-d-','c--- A--- E---','F-A- B--- d---','c--- ---- ....'],
      ['bt fc','B--- d-f- g---','Y--- d--- ....','c--- A-c- f---','e--- ---- G---'],
      ['dg wc','A-d- f--- e---','d-B- G--- ....','F--- B--- d---','G--- c--- ....'],
      ['sb fa','G-B- Z--- f-Z-','d--- B--- ....','A-c- f--- g-f-','e--- c--- ....'],
      ['bg wc','d--- ..A- B-d-','G--- ..F- G-B-','c--- d--- f---','e--- ---- ....']
    ], order:reprise, piano:'1.23 4.3. 2.3.', bass:'0--- .... 7-..', kit:0
  },
  olympics:{
    bpm:150, key:0, voice:'brass', echo:.16,
    phrases:[
      ['ff bc','c-c- ..A- c--- f---','a--- f--- c--- A---','B-B- ..d- f--- d-f-','g--- ---- e--- ....'],
      ['da gc','A-A- ..d- f--- e-d-','c--- ..A- E--- ....','G-G- B--- d-d- g---','e--- c--- .... G---'],
      ['bf tc','B--- d-f- g--- f-d-','c--- f--- a-------','g--- Y-d- g--- ..Y-','c--- ---- .... c---'],
      ['bg wc','d--- ..B- f--- d---','g--- ..d- B--- G---','F-B- d--- f-g- a---','g--- e--- c--- ....'],
      ['dg dx','A--- d--- f--- e---','d--- B--- G-G- ....','F--- A--- d--- f---','e--- X--- A-A- ....'],
      ['bc gc','B-B- d--- .... f---','e-e- c--- .... G---','G-B- d--- g--- f---','e--- c--- .... G-G-']
    ], order:reprise, piano:'12.. 32.. 43.. 23..', bass:'0--. c-.. 7--. c-..', kit:5
  },
  victory:{
    bpm:112, key:0, voice:'brass', echo:.23,
    phrases:[
      ['fb cf','.... .... F-A- c---','d--- f--- ..d- f---','g--- e--- c--- e---','f--- ---- ---- ....'],
      ['dg cf','A--- d--- f--- e---','d--- B--- d--- g---','e--- c--- G--- A-G-','F--- ---- ---- ....'],
      ['bf tw','B--- ---- f--- d---','c--- ---- A-F- ....','G--- Y--- d--- g---','f--- ---- ---- ....']
    ], order:[0,1,2,1], piano:'1.23 4.3. 1.23 4.3.', bass:'0--- .... 7--- ....', kit:1
  }
};

// Custom chip waves keep a stepped timbre without the piercing upper
// harmonics of a raw square wave. Each row is [amplitude, attack, decay,
// sustain level, release, harmonic weights].
const instruments = {
  chip:  [.093,.007,.07,.50,.083,[1,.08,.31,0,.12,0,.048]],
  reed:  [.103,.024,.14,.72,.16,[1,.25,.22,.013,.05,.02,.014]],
  flute: [.098,.036,.15,.74,.21,[1,.11,.046,.018]],
  brass: [.105,.019,.09,.60,.14,[1,.39,.20,.19,.068,.06]],
  edge:  [.099,.008,.08,.61,.075,[1,.45,.12,.21,.13,0,.08,.035]],
  bell:  [.090,.005,.31,.12,.38,[1,.32,.018,.13,0,.034]],
  harp:  [.051,.004,.12,.09,.19,[1,.21,.042,.01,.021]],
  pad:   [.032,.23,.47,.70,.39,[1,.35,.13,.072,.04,.02]],
  bass:  [.108,.011,.14,.55,.084,[1,.34,.068,.13,0,.034]],
  tone:  [.124,.004,.085,.30,.072,[1,.16,.17,0,.04]],
  sine:  [.15,.003,.09,.18,.047,[1]]
};

const drums = [
  null, // No kit
  ['0','8','4 12'], // court
  ['0 6 10','4 12','0 2 4 6 8 10 12 14'], // arena
  ['0 10','4 12','2 6 10 14'], // chase
  ['0','10','3 6 14'], // catacombs
  ['0 6 8','4 12 14','0 2 6 8 10 14'] // parade
].map(kit => kit && kit.map(line => line.split(' ').map(Number)));

const compact = s => s.replace(/\s/g,'');
function compile(score) {
  const len = score.waltz ? 12 : 16;
  const bars = score.order.flatMap((part, p) => {
    const [chords,...lines] = score.phrases[part];
    return lines.map((line,i) => {
      const key = compact(chords)[i];
      const melody = compact(line);
      const harmony = chord[key].map(note => note+score.key);
      const lead = [...melody].map((note,tick) => {
        if (!pitch[note]) return null;
        let n=1;
        while (melody[tick+n] === '-') n++;
        return {m:pitch[note]+score.key,n};
      });
      return {harmony, lead, key, part, p};
    });
  });
  return {...score, bars, len, piano:compact(score.piano),
    bass:compact(score.bass), tick:15/score.bpm};
}
const songs = Object.fromEntries(Object.entries(scores).map(([k,s])=>[k,compile(s)]));
const hz = midi => 440 * 2**((midi-69)/12);
let ctx, master, output, effects, waves, samples;
let scene='title', track, timer, paused=false, muted=false;
const lastEffect = new Map();

// Percussion and impact noise are generated once per context.
// A short, fixed seed noise burst avoids allocations in the gameplay loop.
function noiseSample(low,high) {
  const rate = ctx.sampleRate;
  const b = ctx.createBuffer(1, Math.ceil(rate*.55), rate);
  const data = b.getChannelData(0);
  let seed = 213, body=0, dark=0;
  const coeff = f => 1 - Math.exp(-2*Math.PI*f/rate);
  const l=coeff(low), h=coeff(high);
  for(let i=0; i<data.length; i++){
    seed = seed * 16807 % 2147483647;
    const x = seed/1073741824 - 1;
    body += (x-body)*h;
    dark += (x-dark)*l;
    data[i] = body-dark;
  }
  return b;
}
function init(Audio) {
  ctx = new Audio();
  master = ctx.createGain();
  master.gain.value = paused || muted ? 0 : .88;
  output = ctx.createDynamicsCompressor();
  output.threshold.value = -12;
  output.knee.value = 8;
  output.ratio.value = 5;
  output.attack.value = .003;
  output.release.value = .16;
  master.connect(output);
  // Give simultaneous finishers a soft ceiling while keeping ordinary
  // music and effects in the linear part of the transfer curve.
  const ceiling=ctx.createWaveShaper();
  ceiling.curve=Float32Array.from({length:2049},(_,i)=>{
    const v=i/1024-1, m=Math.abs(v);
    return m<=.65 ? v : Math.sign(v)*(.65+.25*(1-Math.exp(-4*(m-.65))));
  });
  output.connect(ceiling); ceiling.connect(ctx.destination);
  effects = ctx.createGain();
  effects.connect(master);
  waves = Object.fromEntries(Object.entries(instruments).map(([name, row]) => {
    const imag = Float32Array.from([0,...row[5]]);
    return [name,ctx.createPeriodicWave(new Float32Array(imag.length),imag)];
  }));
  samples = {
    air:noiseSample(3500,11000),
    snap:noiseSample(600,5800),
    rush:noiseSample(85,1600),
    thud:noiseSample(35,720)
  };
  ctx.onstatechange = refresh;
}

function voice(bus, type, time, freq, duration, volume=1, glide=0, fine=0) {
  const [level, attack, decay, sustain, release] = instruments[type];
  const oscillator = ctx.createOscillator();
  oscillator.setPeriodicWave(waves[type]);
  oscillator.frequency.setValueAtTime(freq,time);
  if(glide) oscillator.frequency.exponentialRampToValueAtTime(glide,time+duration);
  oscillator.detune.value = fine;
  const amp = ctx.createGain(), gain = amp.gain;
  // Sources can start one sample before an automation event when the
  // beat lands between samples. Keep that sample silent too.
  gain.value = 0;
  const peak = level*volume;
  const start = time + Math.min(attack,duration*.45);
  const end = time + duration;
  gain.setValueAtTime(0,time);
  gain.linearRampToValueAtTime(peak,start);
  // Short ornaments and drum transients keep their attack.
  const fraction = Math.min(1,(end-start)/decay);
  const hold = peak*sustain**fraction;
  gain.exponentialRampToValueAtTime(hold,Math.min(start+decay,end));
  gain.setValueAtTime(hold,end);
  gain.exponentialRampToValueAtTime(.00002,end+release);
  oscillator.connect(amp); amp.connect(bus);
  oscillator.start(time); oscillator.stop(end+release+.005);
}

function noise(bus,type,time,duration,gain,attack=.002,rate=1) {
  const src = ctx.createBufferSource();
  src.buffer = samples[type];
  src.playbackRate.value = rate;
  const envelope = ctx.createGain();
  envelope.gain.value = 0;
  envelope.gain.setValueAtTime(0,time);
  envelope.gain.linearRampToValueAtTime(gain,time+attack);
  envelope.gain.exponentialRampToValueAtTime(.00002,time+duration);
  src.connect(envelope); envelope.connect(bus);
  src.start(time); src.stop(time+duration+.003);
}
function pan(bus,p) {
  if(!ctx.createStereoPanner) return bus;
  const node = ctx.createStereoPanner();
  node.pan.value = p;
  node.connect(bus);
  return node;
}
function scoreBus(song,time) {
  const bus=ctx.createGain();
  bus.gain.value=0;
  bus.gain.setValueAtTime(0,time);
  bus.gain.linearRampToValueAtTime(song.level??.93,time+.19);
  bus.connect(master);
  // A single dotted-eighth reflection gives melodies depth at low CPU cost.
  const lead=ctx.createGain();
  lead.connect(bus);
  const delay=ctx.createDelay(1);
  delay.delayTime.value=song.tick*3;
  const wet=ctx.createGain();
  wet.gain.value=song.echo;
  lead.connect(delay); delay.connect(wet); wet.connect(pan(bus,.37));
  return {bus, lead, left:pan(bus,-.26), right:pan(bus,.26)};
}

function playTick(at, index, part) {
  const {bus,lead,left,right,song}=part;
  const {len,bars,tick,swing,voice:instrument,bass,piano,kit}=song;
  const step=index%len;
  const bar=Math.floor(index/len)%bars.length;
  const {harmony:h,lead:line,part:phrase,p,key}=bars[bar];
  const lastBar = bar%4===3;
  const bridge = phrase>=4;
  const soft = (scene==='story'||scene==='puzzle'||scene==='dungeon');
  const time=at+((step%4>=2 && swing)?swing*tick:0);
  const secondPass = Math.floor(index/len/bars.length)%2;
  const echoTheme = (secondPass ? p===0 : p===4) && !bridge;
  const accent = step%4===0 ? 1 : .83;
  const note = line[step];
  if(note){
    const type = echoTheme ? 'bell' : instrument;
    voice(lead,type,time,hz(note.m),tick*note.n*.86,accent*(soft?.87:1));
    if((p===3||p===7||scene==='victory') && note.n>=4)
      voice(right,'reed',time+.018,hz(note.m-12),tick*note.n*.77,.36,0,4);
  }
  const b = bass[step];
  if(b && b!=='.' && b!=='-'){
    let n=1;
    while(bass[step+n]==='-') n++;
    const fifth = key==='i' || key==='h' ? 8 : 7;
    voice(bus,'bass',time,hz(h[0]+(b==='c'?12:b==='7'?fifth:0)),tick*n*.86,
      (b==='0'?1.18:.78)*(soft?.76:1));
  }
  if(step===0 && (!kit || !bridge || p%2===1)){
    for(let i=1;i<4;i++)
      voice(i===2?right:left,'pad',time,hz(h[i]),tick*len*.92,
        soft?.89:.78,0,i*5-11);
  }
  const pnote=Number(piano[step]);
  if(pnote && !(p===0&&bar%4<2&&scene==='title'&&step%2)){
    const high = step%4===0 || (p%2===1 && step%4===2);
    const octave = high && !bridge ? 12 : 0;
    voice(step%4>1?right:left,kit===2?'chip':'harp',time,
      hz(h[pnote]+octave),tick*1.28,(kit===2?.36:.78)*accent);
  }
  if(!kit) return;
  const [kick,snare,hat]=drums[kit];
  const strength = kit===1?.52:kit===4?.61:1;
  if(kick.includes(step) || (lastBar && kit===2 && step===8)){
    voice(bus,'sine',time,136,.108,strength,46);
    noise(bus,'thud',time,.095,.15*strength);
  }
  if(snare.includes(step)||(lastBar && step===15 && (kit===2||kit===5))){
    const snap=step>=14?.53:1;
    voice(bus,'sine',time,225,.065,strength*.4*snap,124);
    noise(bus,'snap',time,.16,.115*strength*snap);
  }
  if(hat.includes(step)){
    const open = step===14 && !lastBar;
    noise(right,'air',time,open?.14:.067,.045*strength*accent);
  }
}

function schedule() {
  if(!track || ctx.state!=='running') return;
  const now=ctx.currentTime;
  const {tick}=track.song;
  // Skip missed beats instead of firing a burst after a long frame.
  if(track.time < now-.02){
    const skipped=Math.ceil((now-track.time)/tick);
    track.index+=skipped;
    track.time+=tick*skipped;
  }
  while(track.time<now+.16){
    playTick(Math.max(now,track.time),track.index++,track);
    track.time+=tick;
  }
}
function stopScore() {
  if(!track) return;
  clearInterval(timer);
  const {bus}=track;
  const t=ctx.currentTime;
  const volume = bus.gain.value;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(volume,t);
  bus.gain.setTargetAtTime(0,t,.032);
  setTimeout(()=>bus.disconnect(),250);
  track=null;
}

let frozen;
function refresh(){
  if(!ctx) return;
  const quiet=muted || paused;
  const running=ctx.state==='running' && !quiet;
  const now=ctx.currentTime;
  master.gain.setTargetAtTime(quiet?0:.88,now,.016);
  if(track && (!running || track.id!==scene)){
    frozen={id:track.id, index:Math.max(0,track.index-Math.round((track.time-now)/track.song.tick))};
    stopScore();
  }
  if(running && !track && songs[scene]){
    const song=songs[scene];
    track={...scoreBus(song,now), id:scene, song, time:now+.018, index:frozen?.id===scene?frozen.index:0};
    frozen=null;
    schedule();
    timer=setInterval(schedule,36);
  }
}

/** Call synchronously inside a user gesture. Safe to call repeatedly. */
export function unlock(){
  const Audio=globalThis.AudioContext || globalThis.webkitAudioContext;
  if(!Audio) return;
  try {
    if(!ctx) init(Audio);
    if(ctx.state!=='running') {
      const promise=ctx.resume();
      if(promise) promise.then(refresh,()=>{});
    }
    if(!track && !muted && !paused) refresh();
  } catch { /* An unavailable audio device shouldn't block gameplay. */ }
}
export function setMusic(id){
  if(scene===id) return;
  scene=id; frozen=null; refresh();
}
export function mute(value){
  if(muted===!!value) return;
  muted=!!value; refresh();
}
export function pause(value){
  if(paused===!!value) return;
  paused=!!value; refresh();
}

const fxSpacing = {coin:.038, magic:.095, jump:.075, heavy:.083, win:1, lose:1};
// A small cooldown per sound prevents stacked hits from clipping when a
// large group of pieces resolves or both contestants touch the same item.
export function sfx(name){
  if(!ctx || muted || paused || ctx.state!=='running') return;
  const t=ctx.currentTime+.005;
  if(t-(lastEffect.get(name)??-1)<(fxSpacing[name]??.043)) return;
  lastEffect.set(name,t);
  const tone=(type,start,duration,frequency,vol,end=0)=>
    voice(effects,type,t+start,frequency,duration,vol,end);
  const burst=(type,start,duration,vol,attack,rate)=>
    noise(effects,type,t+start,duration,vol,attack,rate);
  const run=(notes,space,len,vol,key=songs[scene]?.key??0)=>{
    notes.forEach((n,i)=>tone('bell',i*space,len,hz(n+key),vol*(1-.04*i)));
  };
  switch(name){
    case 'select':
      tone('tone',0,.048,555,.88,754);
      tone('sine',.035,.067,1011,.45);
      break;
    case 'jump':
      tone('chip',0,.117,205,.72,595);
      tone('sine',.025,.16,180,.29,655);
      burst('rush',0,.12,.14);
      break;
    case 'coin':
      run([81,88],.061,.113,.91);
      break;
    case 'dash':
      burst('rush',0,.215,.47,.041,1.45);
      burst('air',0,.159,.07,.044);
      tone('sine',0,.117,303,.34,92);
      break;
    case 'block':
      burst('snap',0,.125,.29);
      tone('bell',0,.126,664,.97,581);
      tone('bell',0,.15,913,.59);
      tone('sine',0,.095,211,.46,85);
      break;
    case 'hit':
      burst('snap',0,.118,.42);
      burst('rush',0,.15,.39);
      tone('sine',0,.083,224,1.31,54);
      tone('edge',0,.051,178,.61,72);
      break;
    case 'heavy':
      burst('snap',0,.16,.42);
      burst('thud',0,.39,.69);
      burst('rush',.025,.28,.33,.02,.7);
      tone('sine',0,.15,189,1.44,36);
      tone('edge',0,.104,137,.86,47);
      tone('sine',.066,.22,87,.69,32);
      break;
    case 'break':
      burst('snap',0,.19,.32);
      burst('air',.026,.24,.10);
      tone('sine',0,.104,354,.59,99);
      for(let i=0;i<5;i++) tone('bell',.026*i,.071,1410-i*185,.45,960-i*135);
      break;
    case 'magic':
      burst('rush',0,.43,.32,.075);
      tone('sine',0,.23,142,.64,721);
      run([69,76,81,86,88,93],.048,.18,.79);
      break;
    case 'win':
      run([65,69,72,77,81,84],.079,.33,1,0);
      tone('brass',.308,.57,hz(65),.71);
      tone('reed',.39,.46,hz(72),.55);
      break;
    case 'lose':
      [69,67,65,62].forEach((n,i)=>tone('flute',.13*i,i===3?.46:.135,hz(n),.83));
      tone('bass',.39,.52,hz(38),.7);
      break;
  }
}
