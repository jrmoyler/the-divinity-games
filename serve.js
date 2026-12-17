import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(process.argv[2]||'.')
http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname
 const file=path.resolve(root,'.'+(name==='/'?'/index.html':name))
 if(!file.startsWith(root+'/')||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({js:'application/javascript',css:'text/css',html:'text/html',webmanifest:'application/manifest+json',png:'image/png',woff:'font/woff',webp:'image/webp'})[file.split('.').pop()]||'application/octet-stream')
 res.setHeader("Cache-Control","no-cache")
 fs.createReadStream(file).pipe(res)
}).listen(4110,'127.0.0.1')
