import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {appendFileSync, cpSync, mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'

const root = fileURLToPath(new URL('../',import.meta.url))
const read = file => readFileSync(join(root,file),'utf8')
const manifest = JSON.parse(read('manifest.webmanifest'))

test('Standalone launch, app shortcuts and PNGs match their declarations', () => {
  const html = read('index.html')
  assert.match(html, /rel="manifest" href="\/manifest.webmanifest"/)
  assert.match(html, /rel="apple-touch-icon" sizes="180x180" href="\/assets\/icons\/heart-180.png"/)
  assert.equal(manifest.display,'standalone')
  assert.equal(manifest.start_url,'/')
  assert.equal(manifest.scope,'/')
  assert.deepEqual(manifest.shortcuts.map(item => item.url), ['/?play=story','/?play=solo','/?play=duo'])
  assert.deepEqual(manifest.icons.map(i => [i.sizes,i.purpose]), [
    ['192x192','any'],['512x512','any'],['512x512','maskable']
  ])
  for(const {src,sizes} of [...manifest.icons,...[32,180].map(n => ({src:'/assets/icons/heart-'+n+'.png', sizes:n+'x'+n}))]){
    const png = readFileSync(join(root,src))
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes)
  }
})

test('The build caches every game resource and updates when content changes', t => {
  const cwd = mkdtempSync(join(tmpdir(),'divinity-'))
  t.after(() => rmSync(cwd,{recursive:true,force:true}))
  for(const file of ['assets','games','index.html','manifest.webmanifest','style.css','game.js','court.js','install.js','audio.js','worker.js']){
    cpSync(join(root,file),join(cwd,file),{recursive:true})
  }
  function build(){
    execFileSync(process.execPath,[join(root,'build.js')],{cwd})
    const script = readFileSync(join(cwd,'dist/sw.js'),'utf8')
    const context = {self:{addEventListener(){}}}
    runInNewContext(script+'\nthis.build = JSON.stringify({release,files})',context)
    return JSON.parse(context.build)
  }
  const first = build()
  const files = readdirSync(join(cwd,'dist'),{recursive:true, withFileTypes:true})
    .filter(f => f.isFile() && !f.name.endsWith('.txt') && f.name!=='sw.js')
    .map(f => (join(f.parentPath,f.name).slice(join(cwd,'dist').length)).replaceAll('\\','/')).sort()
  assert.deepEqual(first.files,files)
  assert.equal(files.filter(f => f.startsWith('/games/') && f.endsWith('.js')).length,5)
  for(const path of ['/index.html','/game.js','/install.js','/manifest.webmanifest',...manifest.icons.map(i=>i.src)]){
    assert.ok(files.includes(path),path)
  }
  assert.deepEqual(build(),first)
  appendFileSync(join(cwd,'game.js'),'\n')
  const changed = build()
  assert.notEqual(changed.release,first.release)
  appendFileSync(join(cwd,'worker.js'),'\n')
  assert.notEqual(build().release,changed.release)
})

test('The worker requires a full cache, isolates releases and limits interception', async () => {
  const origin = 'https://game.example'
  const files = ['/index.html','/game.js']
  const events = {}
  const deleted = []
  const stored = new Set()
  let claimed = false
  let skipped = false
  const self = {
    addEventListener(type,handler){events[type]=handler},
    clients:{claim(){claimed=true}}, location:{origin}, skipWaiting(){skipped=true}
  }
  const caches = {
    keys:async()=>['divinity-games-v1-new','divinity-games-v1-old','unrelated'],
    delete:key=>deleted.push(key),
    open:async()=>({keys:async()=>[...stored].map(path=>({url:origin+path}))}),
    match:async(path,{cacheName})=>{assert.equal(cacheName,'divinity-games-v1-new');return path}
  }
  runInNewContext(read('worker.js'),{files,release:'new',self,caches,URL})
  const dispatch = async(type,props={})=>{
    let result
    events[type]({...props,waitUntil:p=>{result=p},respondWith:p=>{result=p}})
    return result
  }
  let ready
  const check = ()=>dispatch('message',{data:'CHECK_OFFLINE',ports:[{postMessage:value=>{ready=value}}]})
  stored.add(files[0])
  await check()
  assert.equal(ready,false)
  stored.add(files[1])
  await check()
  assert.equal(ready,true)
  await dispatch('activate')
  assert.ok(claimed)
  assert.deepEqual(deleted,['divinity-games-v1-old'])
  assert.equal(skipped,false)
  await dispatch('message',{data:'APPLY_UPDATE'})
  assert.ok(skipped)
  const route = (url,init)=>dispatch('fetch',{request:new Request(new URL(url,origin),init)})
  assert.equal(await route('/?play=duo'),'/index.html')
  assert.equal(await route('/game.js'),'/game.js')
  for(const path of ['/game.js?v=demo','/missing','https://elsewhere.example/game.js']){
    assert.equal(await route(path),undefined)
  }
  assert.equal(await route('/',{method:'POST'}),undefined)
  assert.equal(await route('/game.js',{headers:{Range:'bytes=0-10'}}),undefined)
})
