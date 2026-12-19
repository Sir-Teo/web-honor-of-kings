// Serve only the client. Keep the APK, extraction cache and Git metadata private.
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat} from 'node:fs/promises'
import {extname} from 'node:path'
import {createGzip} from 'node:zlib'

const types={'.wav':'audio/wav','.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.bin':'application/octet-stream'}
const server=createServer(async(req,res)=>{
  const path=req.url.split('?')[0]
  if(!/^\/(?:[a-zA-Z0-9_-]+\/)*(?:[a-zA-Z0-9_.-]+)?$/.test(path)||path.includes('..')){
    res.writeHead(404).end();return
  }
  const url=new URL('./web'+(path==='/'?'/index.html':path),import.meta.url)
  const ext=extname(url.pathname),info=await stat(url).catch(()=>null)
  if(!types[ext]||!info?.isFile()){res.writeHead(404).end();return}
  res.setHeader('Content-Type',types[ext])
  // Reuse APK artwork across screens, including short connection drops.
  const media=path.startsWith('/assets/')&&['.png','.webp','.wav','.ttf'].includes(ext)
  res.setHeader('Cache-Control',media?'private, max-age=3600':'no-cache')
  res.setHeader('Vary','Accept-Encoding')
  const tag='W/"'+info.size+'-'+info.mtimeMs+'"'
  res.setHeader('ETag',tag)
  if(req.headers['if-none-match']===tag){res.writeHead(304).end();return}
  const gzip=['.js','.json','.bin','.css'].includes(ext)&&/\bgzip\b/.test(req.headers['accept-encoding']||'')
  if(gzip)res.setHeader('Content-Encoding','gzip')
  else res.setHeader('Content-Length',info.size)
  if(req.method==='HEAD'){res.end();return}
  const stream=createReadStream(url)
  stream.on('error',()=>res.destroy())
  if(gzip)stream.pipe(createGzip({level:2})).pipe(res)
  else stream.pipe(res)
})
server.listen(Number(process.env.PORT||4180),'0.0.0.0',()=>console.log('Listening on',server.address().port))
