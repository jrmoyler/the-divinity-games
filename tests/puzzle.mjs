// Run with node tests/puzzle.mjs. Drives the same input and canvas contract as the shell.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import create from '../games/puzzle.js';

const noop=()=>{}, all=Array.from({length:49},(_,i)=>i);
const x=i=>i%7, y=i=>Math.floor(i/7), screen=(id,i)=>[44+560*id+52*x(i),108+52*y(i)];
const colors=['#be76ff','#ffcc88'];
function harness(hero=0,cpu=false,difficulty=1){
  let seed=47+hero;
  const realRandom=Math.random, origDoc=globalThis.document;
  const icons=[];
  globalThis.document={createElement:()=>{
    const tile={getContext:()=>({fillRect:noop})}; icons.push(tile);return tile;
  }};
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const score=[0,0],boards=[[],[]], ready=[false,false], actions=[], hits=[],poses=[],notes=[];
  let key=[], complete;
  const game=create({
    cpu,difficulty,heroes:[hero,(hero+3)%10].map((id,i)=>({
      id,name:'Hero'+id,color:colors[i],special:'Spell'+id
    })),sfx:n=>hits.push(n),
    pressed:(id,k)=>key[id]===k,held:()=>false,
    sprite:(h,cx,cy,height,dir,pose)=>poses.push(pose),
    backdrop:noop,finish:(winner,summary)=>{assert.equal(complete,undefined);complete={winner,summary};},
    ctx:{save:noop,restore:noop,beginPath:noop,clip:noop,rect:noop,fillRect:noop,
      drawImage(img,sx,sy,w,h){
        const id=sx>480?1:0;
        const col=(sx+w/2-44-id*560)/52, row=(sy+h/2-108)/52;
        if(Number.isInteger(col)&&Number.isInteger(row))boards[id][col+row*7]=icons.indexOf(img);
      }
    },
    text(str,cx,cy){
      const id=cx>480?1:0;
      if(cy===37&&/^\d+$/.test(str))score[id]=Number(str);
      if(cy===494&&cx===60+560*id)ready[id]=str==='CAST';
      notes.push(str);
    }
  });
  const step=(n=1,keys=[])=>{
    for(let i=0;i<n;i++){key=i?[]:keys;game.update(1/60);}
    boards[0]=[];boards[1]=[];
    game.draw();
  };
  const down=(id,i)=>game.pointer(...screen(id,i),'down');
  const up=(id,i)=>game.pointer(...screen(id,i),'up');
  const tap=(id,i)=>{down(id,i);up(id,i);};
  const move=(id,[a,b])=>{down(id,a);game.pointer(...screen(id,b),'move');up(id,b);actions.push([id,a,b]);};
  step(1);
  return {game,score,boards,ready,actions,hits,poses,notes,step,move,tap,down,up,finish:()=>complete,
    close:()=>{Math.random=realRandom;globalThis.document=origDoc;}};
}
function matched(tiles,i){
  return [1,7].some(dir=>{
    let n=1;
    for(const sign of [-1,1]){
      for(let j=i+dir*sign;j>=0&&j<49&&(dir!==1||y(j)===y(i))&&tiles[i]===tiles[j];j+=dir*sign)n++;
    }
    return n>=3;
  });
}
function find(tiles,valid=true){
  assert.equal(tiles.length,49);
  for(const a of all)for(const b of [a+1,a+7]){
    if(b>=49||Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b))!==1||tiles[a]===tiles[b])continue;
    const board=tiles.slice();
    [board[a],board[b]]=[board[b],board[a]];
    if((matched(board,a)||matched(board,b))===valid)return [a,b];
  }
  throw Error('No swap found');
}

test('Mirrored playable start, invalid-swap rollback, tap/drag parity and score tie',()=>{
  const g=harness();
  try{
    const initial=g.boards[0].slice();
    assert.deepEqual(initial,g.boards[1]);
    assert.equal(initial.some((_,i)=>matched(initial,i)),false);
    g.move(0,find(initial,false));g.step(30);
    assert.deepEqual(g.boards[0],initial);
    assert.deepEqual(g.score,[0,0]);
    const good=find(initial);
    g.tap(0,good[0]);g.tap(0,good[1]);g.move(1,good);
    g.step(240);
    assert.ok(g.score[0]>=30);
    assert.equal(g.score[0],g.score[1]);
    assert.deepEqual(g.boards[0],g.boards[1]);
    g.step(4500);
    assert.equal(g.finish().winner,-1);
  }finally{g.close();}
});

test('Both players can select and swap with keyboard',()=>{
  const g=harness();
  try{
    const [a,b]=find(g.boards[1]);
    const key=k=>g.step(1,[k,k]);
    for(let i=0;i<Math.abs(x(a)-3);i++)key(x(a)>3?'right':'left');
    for(let i=0;i<Math.abs(y(a)-3);i++)key(y(a)>3?'down':'up');
    key('a'); key(x(b)>x(a)?'right':'down');key('a');
    g.step(240);
    assert.ok(g.score[0]>=30);
    assert.deepEqual(g.boards[0],g.boards[1]);
  }finally{g.close();}
});

test('Ten hero casts resolve, award points, consume charge, and leave legal moves',()=>{
  for(let id=0;id<10;id++){
    const g=harness(id);
    try{
      for(let n=0;n<6&&!g.ready[0];n++){g.move(0,find(g.boards[0]));g.step(360);}
      assert.ok(g.ready[0]);
      const before=g.score[0];
      if(id%2)g.step(1,['c']);else g.game.pointer(120,475,'down');
      g.step(8);
      assert.ok(g.poses.includes('special'));
      assert.ok(g.hits.includes('magic'));
      g.step(420);
      assert.ok(g.score[0]>before);
      assert.equal(g.ready[0],false);
      assert.ok(find(g.boards[0]));
    }finally{g.close();}
  }
});

test('AI plays real swaps and casts at every difficulty; timer finalizes exactly once',()=>{
  for(let level=0;level<3;level++){
    const g=harness(3,true,level);
    try{
      g.move(1,find(g.boards[1]));g.step(36);assert.equal(g.score[1],0);
      for(let i=0;i<74;i++)g.step(60);
      assert.equal(g.finish(),undefined);
      g.step(330);
      assert.equal(g.finish().winner,1);
      assert.ok(g.hits.includes('magic'));
      assert.ok(g.score[1]>200);
      g.step(200);
    }finally{g.close();}
  }
});

test('Independent touch gestures can overlap across the two courts',()=>{
  const g=harness();
  try{
    const [a,b]=find(g.boards[0]);
    g.down(0,a);g.down(1,a);g.up(1,a);g.up(0,a);
    g.down(1,b);g.down(0,b);g.up(1,b);g.up(0,b);
    g.step(300);
    assert.equal(g.score[0],g.score[1]);
    assert.ok(g.score[1]>0);
  }finally{g.close();}
});

test('The final swap counts through a cascade, then input is locked',()=>{
  const g=harness();
  try{
    const good=find(g.boards[0]);
    g.step(4498);
    g.move(0,good);
    g.step(1);
    g.move(1,good);
    g.step(360);
    assert.equal(g.finish().winner,0);
    assert.ok(g.score[0]>0);
    assert.equal(g.score[1],0);
    const final=g.score.slice();
    g.move(1,good);g.step(200);
    assert.deepEqual(g.score,final);
  }finally{g.close();}
});
