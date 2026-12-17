import {cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const output = 'dist'
rmSync(output, {recursive:true, force:true})
mkdirSync(output)
for (const path of ['index.html','manifest.webmanifest','style.css','install.js','game.js','court.js','audio.js','assets','games']) {
  cpSync(path, output + '/' + path, {recursive:true})
}

// One immutable set per release. A change to any asset also updates the worker.
const files = readdirSync(output, {recursive:true, withFileTypes:true})
  .filter(entry => entry.isFile())
  .map(entry => (entry.parentPath + '/' + entry.name).replaceAll('\\','/').slice(output.length))
  .filter(path => !path.endsWith('.txt')).sort()
const worker = readFileSync('worker.js', 'utf8')
const hash = createHash('sha256').update(worker)
for (const file of files) {
  hash.update(file).update(readFileSync(output+file))
}
const release = hash.digest('hex').slice(0,20)
writeFileSync(output+'/sw.js', 'const release = '+JSON.stringify(release)+'\nconst files = '+JSON.stringify(files)+'\n'+worker)
console.log('Built', release, 'with', files.length, 'offline resources')
