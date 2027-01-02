// Optional loopback preview. The ordinary game server never watches files
// or serves development code.
import {createServer} from 'node:http'
import {watch} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {serveClient} from '../server.js'

const web=new URL('../web/',import.meta.url)
const client=new URL('dev-client.js',import.meta.url)

export function developmentServer(watchRoot=web){
  const clients=new Set(),pending=new Set()
  let revision=Date.now(),timer
  function changed(name){
    if(!name||!/[.](?:js|html|css|json|png|webp|wav|bin|woff2)$/i.test(name))return
    pending.add('/'+name.split(sep).join('/'))
    clearTimeout(timer)
    timer=setTimeout(()=>{
      revision++
      const message='data: '+JSON.stringify({revision,files:[...pending]})+'\n\n'
      pending.clear()
      for(const peer of clients)peer.write(message)
    },90)
  }
  const server=createServer(async(req,res)=>{
    const path=req.url.split('?')[0]
    if(path==='/__dev/events'){
      res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
      res.write('data: '+JSON.stringify({revision,files:[]})+'\n\n')
      clients.add(res)
      res.on('close',()=>clients.delete(res))
      return
    }
    if(path!=='/'&&path!=='/index.html'&&path!=='/__dev/client.js'){
      return serveClient(req,res,{revalidate:true})
    }
    try{
      const script=path==='/__dev/client.js'
      const body=script?await readFile(client,'utf8'):
        (await readFile(new URL('index.html',web),'utf8')).replace('src="main.js"','src="/__dev/client.js"')
      res.writeHead(200,{'Content-Type':script?'text/javascript':'text/html','Cache-Control':'no-store'})
      res.end(req.method==='HEAD'?undefined:body)
    }catch(error){
      console.error(error)
      res.writeHead(500).end('Preview unavailable. Check the development server output.')
    }
  })
  server.once('listening',()=>{
    const files=watch(watchRoot,{recursive:true},(_,name)=>changed(name))
    const tools=watch(new URL('./',import.meta.url),(_,name)=>{
      if(name==='dev-client.js')changed(name)
    })
    server.once('close',()=>{
      clearTimeout(timer)
      files.close()
      tools.close()
    })
  })
  return server
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const server=developmentServer()
  server.on('error',error=>{console.error(error.message);process.exitCode=1})
  server.listen(Number(process.env.DEV_PORT||4181),'127.0.0.1',()=>{
    const url='http://127.0.0.1:'+server.address().port+'/'
    console.log('Lobby',url)
    console.log('Practice',url+'?hero=Angela&opponent=Arthur')
    console.log('Styles update in place. Other game edits reload the preview.')
  })
}
