// Serve only the client. Keep the APK, extraction cache and Git metadata private.
import {createServer} from 'node:http'
import fs from 'node:fs'
import {readFile,stat} from 'node:fs/promises'
import {promisify} from 'node:util'
import {packMotion} from './server-motion.js'
import {packTerrain} from './server-terrain.js'
import {terrainType} from './web/terrain-data.js'
import {motionType} from './web/motion-data.js'
import {extname} from 'node:path'
import {createGzip,gzip as compress} from 'node:zlib'
import {pipeline} from 'node:stream'

const gzipBytes=promisify(compress)
const types={'.wav':'audio/wav','.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.bin':'application/octet-stream'}

// Wildcards must not opt a generic JSON request into the private format.
function quality(list,token){
  for(const entry of list.split(',')){
    const [name,...params]=entry.trim().toLowerCase().split(/\s*;\s*/)
    if(name!==token)continue
    const q=params.find(s=>s.startsWith('q='))
    return q===undefined?1:Number(q.slice(2))
  }
  return 0
}

// Keep compressed bytes only. Revalidate file metadata on every request,
// including when another client has warmed this local server's cache.
const maxBytes=16*1024*1024
const compressed=new Map()
let retained=0
function remember(key,body){
  if(compressed.has(key)||body.length>maxBytes)return
  while(retained+body.length>maxBytes){
    const oldest=compressed.keys().next().value
    retained-=compressed.get(oldest).length
    compressed.delete(oldest)
  }
  // Small gzip outputs often retain a full 16 KiB zlib work buffer.
  compressed.set(key,body.buffer.byteLength>2*body.length?Buffer.from(body):body)
  retained+=body.length
}

async function encode(url,format,gzip,signal){
  let bytes
  if(format===terrainType){
    const [source,layout]=await Promise.all([readFile(url,{signal}),readFile(new URL('scene.json',url),{signal})])
    bytes=packTerrain(source,JSON.parse(layout))
  }else{
    const source=await readFile(url,{signal})
    bytes=format===motionType?packMotion(JSON.parse(source)):source
  }
  if(!bytes||signal.aborted)return
  return gzip?gzipBytes(bytes,{level:2}):bytes
}

export async function serveClient(req,res,{revalidate=false}={}){
  const path=req.url.split('?')[0]
  if(!/^\/(?:[a-zA-Z0-9_-]+\/)*(?:[a-zA-Z0-9_.-]+)?$/.test(path)||path.includes('..')){
    res.writeHead(404).end();return
  }
  const url=new URL('./web'+(path==='/'?'/index.html':path),import.meta.url)
  const ext=extname(url.pathname),info=await stat(url).catch(()=>null)
  if(res.destroyed)return
  if(!types[ext]||!info?.isFile()){res.writeHead(404).end();return}
  res.setHeader('Content-Type',types[ext])
  // Reuse APK artwork across screens, including short connection drops.
  const media=path.startsWith('/assets/')&&['.png','.webp','.wav','.woff2'].includes(ext)
  res.setHeader('Cache-Control',media&&!revalidate?'private, max-age=3600':'no-cache')
  const gzip=['.js','.json','.bin','.css'].includes(ext)&&quality(req.headers['accept-encoding']||'','gzip')>0
  const variant=path==='/assets/terrain/scene.bin'?terrainType:
    ext==='.json'&&path.startsWith('/assets/')?motionType:null
  const accept=req.headers.accept||''
  const weight=variant?quality(accept,variant):0
  let format=weight>0&&weight>=quality(accept,types[ext])?variant:null
  res.setHeader('Vary',variant?'Accept, Accept-Encoding':'Accept-Encoding')
  let version=info.size+'-'+info.mtimeMs
  if(format===terrainType){
    // The byte ordering depends on both the mesh and its batch table.
    const layout=await stat(new URL('scene.json',url)).catch(()=>null)
    if(res.destroyed)return
    if(layout)version+='-'+layout.size+'-'+layout.mtimeMs
    else format=null
  }
  const rawTag='W/"'+info.size+'-'+info.mtimeMs+'"'
  const tag=format?'W/"'+format+'-'+version+'"':rawTag
  res.setHeader('ETag',tag)
  if(req.headers['if-none-match']===tag){res.writeHead(304).end();return}
  // Large ordinary downloads stay streaming and interruptible. Bound
  // buffered compression to the loader formats and small text assets.
  if(format||gzip&&ext!=='.bin'&&info.size<=2*1024*1024){
    const key=path+':'+tag
    let body=gzip&&compressed.get(key)
    if(body){
      compressed.delete(key)
      compressed.set(key,body)
    }else{
      const abort=new AbortController()
      const stop=()=>abort.abort()
      res.once('close',stop)
      try{
        body=await encode(url,format,gzip,abort.signal)
        if(gzip&&body)remember(key,body)
      }catch{
        // Static JSON or the original mesh remains a valid fallback.
      }finally{
        res.off('close',stop)
      }
      if(res.destroyed)return
    }
    if(body){
      if(format)res.setHeader('Content-Type',format)
      if(gzip)res.setHeader('Content-Encoding','gzip')
      res.setHeader('Content-Length',body.length)
      res.end(req.method==='HEAD'?undefined:body)
      return
    }
    res.setHeader('ETag',rawTag)
  }
  if(gzip)res.setHeader('Content-Encoding','gzip')
  else res.setHeader('Content-Length',info.size)
  if(req.method==='HEAD'){res.end();return}
  // Closing the page or canceling a match load must close the source
  // file too, even if gzip is still waiting for the client to read.
  const streams=[fs.createReadStream(url)]
  if(gzip)streams.push(createGzip({level:2}))
  pipeline(...streams,res,()=>{})
}

if(import.meta.main??(process.argv[1]===import.meta.filename)){
  const server=createServer(serveClient)
  server.listen(Number(process.env.PORT||4180),'0.0.0.0',()=>console.log('Listening on',server.address().port))
}
