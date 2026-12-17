// Run with node tests/audio.mjs. Simulate the Web Audio clock so tests
// can cover two loops of every score without an output device.
import assert from 'node:assert/strict';
import {mute,pause,setMusic,sfx,unlock} from '../audio.js';

const timers = new Set();
const finite = (...xs) => xs.forEach(x=>assert(Number.isFinite(x)));
const param = () => ({
  value: 1, setValueAtTime:finite, linearRampToValueAtTime:finite,
  exponentialRampToValueAtTime(v,t){ finite(v,t); assert(v>0); },
  cancelScheduledValues:finite, setTargetAtTime:finite
});
let clock, voices=0, stops=0, contexts=0;
function node() {
  return {
    connect(to){ assert(to); }, disconnect(){}, setPeriodicWave(w){assert(w);},
    start(t){ finite(t); assert(t>=clock.currentTime); voices++; this.t=t; },
    stop(t){ finite(t); assert(t>this.t && t<this.t+5); stops++; },
    frequency:param(), gain:param(), pan:param(), detune:param(),
    delayTime:param(), playbackRate:param(), threshold:param(), knee:param(),
    ratio:param(), attack:param(), release:param()
  };
}
class FakeContext {
  constructor(){
    contexts++; clock=this;
    this.currentTime=0; this.state='suspended'; this.sampleRate=48000;
    this.destination=node();
  }
  resume(){ this.state='running'; this.onstatechange(); }
  createBuffer(n,size){ return {getChannelData:()=>new Float32Array(size)}; }
  createPeriodicWave(real,imag){ assert.equal(real.length,imag.length); return imag; }
}
for(const kind of ['Gain','Delay','Oscillator','BufferSource','DynamicsCompressor','StereoPanner','WaveShaper'])
  FakeContext.prototype['create'+kind]=node;

const saved = {setInterval,clearInterval,AudioContext:globalThis.AudioContext};
try {
  globalThis.setInterval=fn=>{ timers.add(fn); return fn; };
  globalThis.clearInterval=fn=>timers.delete(fn);
  globalThis.AudioContext=undefined;
  unlock(); sfx('coin'); setMusic('story');
  assert.equal(timers.size,0);
  globalThis.AudioContext=FakeContext;
  mute(true); unlock(); unlock();
  assert.equal(contexts,1);
  assert.equal(voices,0);
  mute(false);
  const step=(dt=.036)=>{
    clock.currentTime+=dt;
    for(const fn of timers) fn();
    assert.equal(voices,stops);
  };
  for(const id of ['title','story','fight','dungeon','platform','puzzle','olympics','victory']){
    setMusic(id); unlock(); setMusic(id);
    assert.equal(timers.size,1);
    const before=voices;
    for(let i=0;i<4500;i++) step();
    assert(voices-before>500,id);
    // Recovery after a throttled tab should skip missing beats.
    const late=voices; step(90); assert(voices-late<32);
  }
  for(const fx of 'hit heavy magic jump coin select win lose block dash break'.split(' ')){
    const old=voices; sfx(fx); const count=voices-old;
    assert(count>0,fx);
    sfx(fx); assert.equal(voices-old,count,'duplicate '+fx);
  }
  pause(true); const old=voices; step(3); sfx('hit');
  assert.equal(voices,old); assert.equal(timers.size,0);
  mute(true); pause(false); assert.equal(timers.size,0);
  mute(false); assert.equal(timers.size,1);
  clock.state='interrupted'; clock.onstatechange(); assert.equal(timers.size,0);
  unlock(); assert.equal(timers.size,1);
  mute(true); assert.equal(voices,stops);
  assert.equal(timers.size,0);
  console.log('Audio passed eight scores, 11 effects, pause, mute, interruption and timer cleanup.');
} finally {
  Object.assign(globalThis,saved);
}
