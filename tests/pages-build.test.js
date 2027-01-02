import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,webcrypto} from 'node:crypto'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import vm from 'node:vm'
import {build,chunkGraph,copyAssets,fileHashes,packAssets,verifyGameEntries} from '../tools/build.mjs'
import {loadMotion} from '../web/motion-data.js'
import {loadTerrain} from '../web/terrain-data.js'

function folder(t){
  const path=mkdtempSync(join(tmpdir(),'hok-pages-'))
  t.after(()=>rmSync(path,{recursive:true,force:true}))
  return path
}
// A static host sends both formats with the type of the original file.
const hosted=(file,type)=>'data:'+type+';base64,'+readFileSync(file).toString('base64')

test('packed Pages assets load without a custom content type and keep every value',async t=>{
  const out=folder(t),assets=join(out,'assets')
  mkdirSync(join(assets,'terrain'),{recursive:true})
  for(const name of ['166-idle.json','166.json','terrain/scene.bin','terrain/scene.json'])
    copyFileSync('web/assets/'+name,join(assets,name))
  assert.equal(packAssets(out),1)
  const source=JSON.parse(readFileSync('web/assets/166-idle.json'))
  for(const file of ['web/assets/166-idle.json',join(assets,'166-idle.json')]){
    const clip=await loadMotion(hosted(file,'application/json'))
    assert.deepEqual(clip.tracks,source.tracks)
    assert.deepEqual(clip.rows.map(row=>[...row]),source.rows)
  }
  assert.ok(readFileSync('web/assets/166.json').equals(readFileSync(join(assets,'166.json'))))
  const layout=JSON.parse(readFileSync('web/assets/terrain/scene.json'))
  const scene=await loadTerrain(hosted(join(assets,'terrain/scene.bin'),'application/octet-stream'),layout)
  assert.ok(readFileSync('web/assets/terrain/scene.bin').equals(Buffer.from(scene)))
})

test('static assets exclude local reference APKs and unbundled scripts',t=>{
  const source=folder(t),out=folder(t)
  mkdirSync(join(source,'nested'))
  for(const file of ['nested/reference.APK','game.apk','ui.js','nested/icon.png'])
    writeFileSync(join(source,file),file)
  copyAssets(source,out)
  assert.deepEqual(Object.keys(fileHashes(out)),['nested/icon.png'])
})

test('the build refuses to replace a folder it did not create',t=>{
  const out=folder(t)
  writeFileSync(join(out,'notes.txt'),'keep')
  assert.throws(()=>build(out),/not created by this tool/)
  assert.equal(readFileSync(join(out,'notes.txt'),'utf8'),'keep')
})

test('the built draft and match must both initialize in a fresh module graph',t=>{
  const out=folder(t),client=join(out,'client.mjs'),battle=join(out,'battle.mjs')
  writeFileSync(client,'export function draft(){}')
  writeFileSync(battle,'export function start(){}')
  verifyGameEntries(client,battle)
  writeFileSync(battle,'throw Error("battle startup failed")')
  assert.throws(()=>verifyGameEntries(client,battle),/battle startup failed/)
  writeFileSync(client,'var range=shapes[0],shapes=[3];export function draft(){}')
  assert.throws(()=>verifyGameEntries(client,battle),/TypeError/)
})

test('the asset list skips the page, the worker and the repository, and chunks include shared imports',t=>{
  const out=folder(t)
  mkdirSync(join(out,'.git'))
  mkdirSync(join(out,'assets'))
  for(const name of ['index.html','sw.js','deployment.json','manifest.json','.nojekyll','.git/HEAD','app.js','assets/a.png'])
    writeFileSync(join(out,name),name)
  const files=fileHashes(out)
  assert.deepEqual(Object.keys(files),['app.js','assets/a.png'])
  assert.match(files['app.js'],/^[0-9a-f]{16}$/)
  const link=(path,kind='import-statement')=>({path,kind})
  const outputs={a:{imports:[link('b'),link('lazy','dynamic-import')]},b:{imports:[link('c'),link('a')]},c:{imports:[]},lazy:{imports:[]}}
  assert.deepEqual(chunkGraph(outputs,'a'),['a','b','c'])
})

// Run the worker against an in-memory network and cache.
const pageFor=(listing,body='page')=>'<head data-manifest="'+
  createHash('sha256').update(listing).digest('hex').slice(0,16)+'"></head>'+body
const lobbyPage=(listing,startup)=>pageFor(listing).replace('<head ', '<head data-startup="'+startup+'" ')
function worker(files,entries=new Map()){
  if(files['manifest.json'])files['index.html']=pageFor(files['manifest.json'])
  const origin='https://play.test/game/',listeners={},requests=[]
  const cache={
    match:async url=>entries.get(url)?.clone(),
    put:async(url,response)=>{
      if(new URL(url).pathname==='/game/'+net.failWrite)throw new DOMException('Full','QuotaExceededError')
      entries.set(url,response)
    },
    delete:async url=>entries.delete(url),
    keys:async()=>[...entries.keys()].map(url=>({url}))
  }
  const net={online:true}
  const self={location:origin+'sw.js',navigator:{get onLine(){return net.online}},
    clients:{claim(){}},skipWaiting(){},addEventListener:(name,run)=>{listeners[name]=run},
    AbortSignal:{timeout:ms=>net.deadline?.(ms)}}
  vm.runInNewContext(readFileSync('tools/pages-worker.js','utf8'),{self,URL,Response,Uint8Array,crypto:webcrypto,
    setTimeout:resolve=>{net.onRetry?.();resolve()},
    caches:{open:async()=>cache},
    fetch:async (input,options)=>{
      const path=(input.url||input).slice(origin.length)
      requests.push(path)
      if(!net.online)throw TypeError('offline')
      const body=files[path.split('?')[0]||'index.html']
      if(typeof body==='function')return body(options)
      if(body instanceof Response)return body.clone()
      const type=path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':
        !path.split('?')[0]||path.startsWith('index.html')?'text/html':'text/plain'
      return body==null?new Response('',{status:404}):new Response(body,{headers:{'Content-Type':type}})
    }})
  async function request(path,{mode='cors',method='GET',headers={},signal}={}){
    const waits=[];let answer
    listeners.fetch({request:{url:origin+path,mode,method,headers:new Headers(headers),signal},
      respondWith:value=>{answer=value},waitUntil:value=>waits.push(value)})
    const response=await answer
    const text=await response?.clone().text()
    await Promise.all(waits)
    return {text,response}
  }
  async function activate(){
    let done
    listeners.activate({waitUntil:value=>{done=value}})
    await done
  }
  async function warm(paths){
    let done
    listeners.message({data:{lobby:paths.map(path=>origin+path)},waitUntil:value=>{done=value}})
    await done
  }
  return {request,requests,entries,net,activate,warm,visit:()=>request('',{mode:'navigate'})}
}
const listed=async files=>{
  const list={}
  for(const [path,body] of Object.entries(files)){
    const hash=new Uint8Array(await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(body)))
    list[path]=Buffer.from(hash.subarray(0,8)).toString('hex')
  }
  return JSON.stringify(list)
}

test('returning visits reuse verified assets, new deployments replace them and offline play still opens',async()=>{
  const files={'index.html':'page','assets/a.png':'one','assets/b.png':'same'}
  files['manifest.json']=await listed({'assets/a.png':'one','assets/b.png':'same'})
  const {request,requests,entries,net,visit}=worker(files)
  await visit()
  for(const path of ['assets/a.png','assets/b.png'])await request(path)
  requests.length=0
  files['index.html']=pageFor(files['manifest.json'],'new markup')
  await visit()
  assert.equal((await request('assets/a.png')).text,'one')
  assert.equal((await request('assets/a.png')).response.headers.get('Content-Type'),'text/plain')
  assert.deepEqual(requests,[''])
  assert.equal(await entries.get('https://play.test/game/index.html').clone().text(),files['index.html'])

  // The network can lag behind a new manifest. Never keep the wrong bytes.
  files['manifest.json']=await listed({'assets/a.png':'two','assets/b.png':'same'})
  files['index.html']=pageFor(files['manifest.json'])
  await visit()
  assert.equal((await request('assets/a.png')).text,'one')
  files['assets/a.png']='two'
  assert.equal((await request('assets/a.png')).text,'two')
  requests.length=0
  assert.equal((await request('assets/a.png')).text,'two')
  assert.equal((await request('assets/b.png')).text,'same')
  assert.deepEqual(requests,[])
  assert.equal([...entries.keys()].filter(url=>url.includes('a.png')).length,1)

  net.online=false
  assert.equal((await visit()).text,files['index.html'])
  assert.equal((await request('assets/a.png')).text,'two')
  await assert.rejects(request('assets/missing.png'),/offline/)
})

test('a listed match asset retries one dropped connection and caches only the verified response',async()=>{
  const path='assets/run.json',files={'manifest.json':await listed({[path]:'clip'})}
  const {request,requests,visit}=worker(files)
  await visit()
  requests.length=0
  files[path]=()=>{
    files[path]='clip'
    throw TypeError('connection reset')
  }
  assert.equal((await request(path)).text,'clip')
  assert.equal((await request(path)).text,'clip')
  assert.deepEqual(requests,[path,path])
})

test('asset retries stop on cancellation, HTTP errors and a second failure',async()=>{
  const path='assets/run.json',files={'manifest.json':await listed({[path]:'clip'})}
  const {request,requests,net,visit}=worker(files)
  await visit()
  requests.length=0
  files[path]=()=>{throw TypeError('connection reset')}
  await assert.rejects(request(path),/connection reset/)
  assert.deepEqual(requests,[path,path])
  requests.length=0
  const controller=new AbortController()
  net.onRetry=()=>controller.abort()
  await assert.rejects(request(path,{signal:controller.signal}),/connection reset/)
  assert.deepEqual(requests,[path])
  requests.length=0
  net.online=false
  await assert.rejects(request(path),/offline/)
  assert.deepEqual(requests,[path])
  net.online=true
  requests.length=0
  files[path]=new Response('Unavailable',{status:503})
  assert.equal((await request(path)).response.status,503)
  assert.deepEqual(requests,[path])
})

test('the session that installs the worker already fills the cache',async()=>{
  const files={'index.html':'page','assets/a.png':'one'}
  files['manifest.json']=await listed({'assets/a.png':'one'})
  const {request,requests,net,activate,visit}=worker(files)
  await activate()
  await request('assets/a.png')
  requests.length=0
  assert.equal((await request('assets/a.png')).text,'one')
  assert.deepEqual(requests,[])
  net.online=false
  assert.equal((await visit()).text,files['index.html'])
})

test('requests the worker cannot verify go straight to the network',async()=>{
  const {request,entries}=worker({'index.html':'page','assets/a.png':'one'})
  assert.equal((await request('assets/a.png')).text,'one')
  assert.equal((await request('assets/a.png?x=1')).response,undefined)
  assert.equal((await request('assets/a.png',{headers:{Range:'bytes=0-1'}})).response,undefined)
  assert.equal((await request('assets/a.png',{method:'HEAD'})).response,undefined)
  assert.equal(entries.size,0)
})

test('a malformed manifest cannot evict the last verified offline files',async()=>{
  const files={'index.html':'lobby','app.js':'start'}
  files['manifest.json']=await listed({'app.js':'start'})
  const {visit,request,net}=worker(files)
  await visit()
  await request('app.js')
  for(const bad of ['[]','{}','null','{"app.js":null}','{"error":"try later"}']){
    files['manifest.json']=bad
    files['index.html']=pageFor(bad)
    await visit()
    net.online=false
    assert.equal((await request('app.js')).text,'start')
    net.online=true
  }
})

test('another Pages deployment on the same origin keeps its own cache',async()=>{
  const files={'index.html':'lobby','manifest.json':await listed({'app.js':'start'})}
  const {entries,activate}=worker(files)
  const other='https://play.test/game/beta/index.html'
  entries.set(other,new Response('other game'))
  await activate()
  await new Promise(resolve=>setImmediate(resolve))
  assert.ok(entries.has(other))
})

test('first-visit caching keeps only loaded resources with the expected bytes',async()=>{
  const files={'index.html':'lobby','app.js':'start','logo.png':'old','battle.js':'battle'}
  files['manifest.json']=await listed({'app.js':'start','logo.png':'new','battle.js':'battle'})
  const {activate,warm,requests,net,request}=worker(files)
  await activate()
  requests.length=0
  await warm(['app.js','logo.png','app.js','missing.png'])
  assert.deepEqual(requests.sort(),['app.js','logo.png'])
  net.online=false
  assert.equal((await request('app.js')).text,'start')
  await assert.rejects(request('logo.png'),/offline/)
  await assert.rejects(request('battle.js'),/offline/)
})

test('a staggered deployment cannot replace only half of the offline lobby',async()=>{
  const files={'app-old.js':'start','manifest.json':await listed({'app-old.js':'start'})}
  const {visit,request,net}=worker(files)
  const original=files['index.html'],old=files['manifest.json']
  await visit()
  await request('app-old.js')
  const current=await listed({'app-new.js':'new'})
  for(const [html,listing] of [[pageFor(current,'new'),old],[original,current],[pageFor(current,'new'),'{}']]){
    files['index.html']=html
    files['manifest.json']=listing
    assert.equal((await visit()).text,html)
    net.online=false
    assert.equal((await visit()).text,original)
    assert.equal((await request('app-old.js')).text,'start')
    net.online=true
  }
})

test('transient host errors use a saved lobby and leave other HTTP responses alone',async()=>{
  const files={'manifest.json':await listed({'app.js':'start'}),'app.js':'start'}
  const {visit,request}=worker(files)
  const original=files['index.html']
  files['index.html']=new Response('unavailable',{status:503})
  assert.equal((await visit()).response.status,503)
  files['index.html']=original
  await visit()
  await request('app.js')
  for(const status of [500,502,503,504]){
    files['index.html']=new Response('temporary error',{status})
    assert.equal((await visit()).text,original)
    assert.equal((await request('app.js')).text,'start')
  }
  files['index.html']=new Response('missing',{status:404})
  assert.equal((await visit()).response.status,404)
})

test('a missing, stale or unwritable startup file cannot strand an offline update',async()=>{
  const files={'app-old.js':'start','manifest.json':await listed({'app-old.js':'start'})}
  const {visit,request,net,entries,requests}=worker(files)
  const original=files['index.html']
  await visit()
  await request('app-old.js')
  const next={'app-new.js':'next','shared.js':'new import','style.css':'styles','battle.js':'later'}
  const listing=await listed(next)
  const html=lobbyPage(listing,'app-new.js shared.js style.css')
  Object.assign(files,next,{'index.html':html,'manifest.json':listing})
  for(const failure of ['missing','stale','full']){
    files['shared.js']=failure==='missing'?null:failure==='stale'?'old import':next['shared.js']
    net.failWrite=failure==='full'?'shared.js':null
    assert.equal((await visit()).text,html)
    const restarted=worker({},entries)
    restarted.net.online=false
    assert.equal((await restarted.visit()).text,original)
    assert.equal((await restarted.request('app-old.js')).text,'start')
  }
  delete net.failWrite
  await visit()
  assert.equal(requests.filter(path=>path==='app-new.js').length,1)
  assert.ok(!requests.includes('battle.js'))
  net.online=false
  assert.equal((await visit()).text,html)
  for(const path of ['app-new.js','shared.js','style.css'])assert.equal((await request(path)).text,next[path])
  await assert.rejects(request('app-old.js'),/offline/)
})

test('a stalled manifest cannot delay a navigation error or its cached lobby',{timeout:2000},async()=>{
  const files={'manifest.json':await listed({'app.js':'start'}),'app.js':'start'}
  const {visit,request}=worker(files)
  const initial=files['index.html']
  await visit()
  await request('app.js')
  files['manifest.json']=()=>new Promise(()=>{})
  files['index.html']=new Response('unavailable',{status:503})
  assert.equal((await visit()).text,initial)
  assert.equal((await request('app.js')).text,'start')
  files['index.html']=new Response('missing',{status:404})
  assert.equal((await visit()).response.status,404)
})

test('a stalled update falls back during navigation, manifest and startup downloads',{timeout:2000},async()=>{
  const files={'manifest.json':await listed({'first.js':'first'}),'first.js':'first'}
  const {net,visit,request}=worker(files)
  const old=files['index.html']=lobbyPage(files['manifest.json'],'first.js')
  await visit()
  await request('first.js')
  const next=await listed({'next.js':'next'})
  files['index.html']=lobbyPage(next,'next.js')
  net.deadline=()=>AbortSignal.timeout(10)
  let aborted=0
  const stall=({signal})=>new Promise((_,reject)=>{
    const stop=()=>{aborted++;reject(signal.reason)}
    if(signal.aborted)stop()
    else signal.addEventListener('abort',stop,{once:true})
  })
  const updated=files['index.html']
  files['index.html']=stall
  assert.equal((await visit()).text,old)
  files['index.html']=updated
  files['manifest.json']=stall
  assert.equal((await visit()).text,old)
  files['manifest.json']=next
  files['next.js']=stall
  assert.equal((await visit()).text,old)
  assert.equal(aborted,3)
  files['next.js']='next'
  assert.equal((await visit()).text,updated)
})

test('a cleanly truncated 200 response cannot replace a complete lobby',async()=>{
  const listing=await listed({'app.js':'start'})
  const files={'manifest.json':listing,'app.js':'start'}
  const {visit,request,entries}=worker(files)
  const page=list=>'<html>'+lobbyPage(list,'app.js')+'<body><script type="module" src="app.js"></script></body></html>'
  const original=files['index.html']=page(listing)
  await visit()
  await request('app.js')
  const next=await listed({'app.js':'update'})
  for(const revision of [listing,next]){
    files['manifest.json']=revision
    files['app.js']=revision===listing?'start':'update'
    const complete=page(revision)
    for(const cut of [complete.indexOf('<body>'),complete.indexOf('</script>'),1,0]){
      files['index.html']=complete.slice(0,cut)
      assert.equal((await visit()).text,original)
      const restarted=worker({},entries)
      restarted.net.online=false
      assert.equal((await restarted.visit()).text,original)
      assert.equal((await restarted.request('app.js')).text,'start')
    }
  }
  files['index.html']=page(next)
  assert.equal((await visit()).text,page(next))
  assert.equal((await request('app.js')).text,'update')
})

test('an interrupted HTML response after the headers reopens the saved page',async()=>{
  const files={'manifest.json':await listed({'first.js':'first'}),'first.js':'first'}
  const {visit,request,net}=worker(files)
  const old=files['index.html']=lobbyPage(files['manifest.json'],'first.js')
  await visit()
  await request('first.js')
  files['index.html']=()=>new Response(new ReadableStream({
    start(stream){
      stream.enqueue(new TextEncoder().encode('<head>'))
      setImmediate(()=>stream.error(new TypeError('connection lost')))
    }
  }))
  assert.equal((await visit()).text,old)
  net.online=false
  assert.equal((await visit()).text,old)
  assert.equal((await request('first.js')).text,'first')
})

test('concurrent lobby URLs use the working version during a broken update and recover on retry',async()=>{
  const initial={'app-old.js':'start','style.css':'old style'}
  const files={...initial,'manifest.json':await listed(initial)}
  const {visit,request,net,requests}=worker(files)
  const old=files['index.html']=lobbyPage(files['manifest.json'],'app-old.js style.css')
  await visit()
  await Promise.all(Object.keys(initial).map(path=>request(path)))
  const next={'app-new.js':'next','style.css':'new style'}
  files['manifest.json']=await listed(next)
  const current=files['index.html']=lobbyPage(files['manifest.json'],'app-new.js style.css')
  files['style.css']=next['style.css']
  for(const bad of [null,new Response('unavailable',{status:503}),'stale bytes']){
    files['app-new.js']=bad
    requests.length=0
    const go=path=>request(path,{mode:'navigate'})
    const tabs=await Promise.all([visit(),visit(),go('index.html'),go('?hero=Angela')])
    assert.deepEqual(tabs.map(tab=>tab.text),[old,old,old,old])
    assert.equal(requests.filter(path=>path==='app-new.js').length,1)
    net.online=false
    for(const [path,bytes] of Object.entries(initial))assert.equal((await request(path)).text,bytes)
    net.online=true
  }
  files['app-new.js']=next['app-new.js']
  net.failWrite='app-new.js'
  assert.equal((await visit()).text,current,'A full disk must allow online play')
  delete net.failWrite
  assert.equal((await visit()).text,current)
  net.online=false
  assert.equal((await visit()).text,current)
  for(const [path,bytes] of Object.entries(next))assert.equal((await request(path)).text,bytes)
})

for(const [file,type] of [['index.html','text/plain'],['app.js','application/json'],['style.css','text/html']])
test('correct bytes for '+file+' served as '+type+' cannot replace the saved lobby',async()=>{
  const files={'old.js':'start','manifest.json':await listed({'old.js':'start'})}
  const {visit,request,entries}=worker(files)
  const old=files['index.html']=lobbyPage(files['manifest.json'],'old.js')
  await visit()
  await request('old.js')
  const next={'app.js':'new','style.css':'styles'}
  const listing=files['manifest.json']=await listed(next)
  const page=lobbyPage(listing,'app.js style.css')
  const response=(body,type)=>new Response(body,{headers:{'Content-Type':type}})
  Object.assign(files,next,{'index.html':page})
  const good=files[file]
  files[file]=response(good,type)
  assert.equal((await visit()).text,old)
  const restarted=worker({},entries)
  restarted.net.online=false
  assert.equal((await restarted.visit()).text,old)
  assert.equal((await restarted.request('old.js')).text,'start')
  files[file]=good
  files['app.js']=response(next['app.js'],'Application/JavaScript; charset=utf-8')
  assert.equal((await visit()).text,page)
  const offline=worker({},entries)
  offline.net.online=false
  assert.equal((await offline.visit()).text,page)
  assert.equal((await offline.request('app.js')).text,'new')
})

test('a rollback to a page without data-startup still verifies its script, imports and CSS',async()=>{
  const files={'old.js':'start','manifest.json':await listed({'old.js':'start'})}
  const {visit,request,entries,requests}=worker(files)
  const old=files['index.html']=lobbyPage(files['manifest.json'],'old.js')
  await visit()
  await request('old.js')
  const next={'legacy.js':'entry','shared.js':'import','legacy.css':'style','draft.js':'later'}
  const listing=files['manifest.json']=await listed(next)
  const legacy=files['index.html']=pageFor(listing,
    '<link rel="stylesheet" href="legacy.css"><link rel="modulepreload" href="shared.js">'+
    '<link rel="prefetch" href="draft.js"><script type="module" src="legacy.js"></script>')
  Object.assign(files,next,{'shared.js':'stale'})
  assert.equal((await visit()).text,old)
  const restarted=worker({},entries)
  restarted.net.online=false
  assert.equal((await restarted.visit()).text,old)
  assert.equal((await restarted.request('old.js')).text,'start')
  files['shared.js']=next['shared.js']
  assert.equal((await visit()).text,legacy)
  assert.ok(!requests.includes('draft.js'))
  const offline=worker({},entries)
  offline.net.online=false
  assert.equal((await offline.visit()).text,legacy)
  for(const path of ['legacy.js','shared.js','legacy.css'])assert.equal((await offline.request(path)).text,next[path])
})

test('a cached script served as plain text is replaced on the next online load',async()=>{
  const files={'app.js':'start','manifest.json':await listed({'app.js':'start'})}
  const {visit,request,net,entries}=worker(files)
  await visit()
  const hash=JSON.parse(files['manifest.json'])['app.js']
  entries.set('https://play.test/game/app.js?v='+hash,new Response('start'))
  const type=async()=>(await request('app.js')).response.headers.get('Content-Type')
  assert.equal(await type(),'text/javascript')
  net.online=false
  assert.equal(await type(),'text/javascript')
})

test('the worker does not roll back to a lobby whose required files were evicted',async()=>{
  const files={'manifest.json':await listed({'old.js':'old','style.css':'old'})}
  const {visit}=worker(files)
  files['index.html']=lobbyPage(files['manifest.json'],'old.js style.css')
  await visit()
  files['manifest.json']=await listed({'new.js':'new'})
  files['index.html']=lobbyPage(files['manifest.json'],'new.js')
  assert.equal((await visit()).text,files['index.html'])
})

test('a delayed manifest cannot send a warm tab to an unavailable new lobby',async()=>{
  const initial={'first.js':'first'}
  const files={...initial,'manifest.json':await listed(initial)}
  const {visit,request,requests}=worker(files)
  const old=files['index.html']=lobbyPage(files['manifest.json'],'first.js')
  await visit()
  await request('first.js')
  const next=await listed({'next.js':'next'})
  const current=files['index.html']=lobbyPage(next,'next.js')
  for(const delayed of [files['manifest.json'],null,'{']){
    files['manifest.json']=delayed
    assert.equal((await visit()).text,old)
  }
  assert.ok(!requests.includes('next.js'))
  files['manifest.json']=next
  files['next.js']='next'
  assert.equal((await visit()).text,current)
})

for(const failed of ['manifest.json','index.html']){
  test('a failed '+failed+' write keeps the warm lobby playable after the worker restarts',async()=>{
    const files={'app-old.js':'start','manifest.json':await listed({'app-old.js':'start'})}
    const {visit,request,net,entries}=worker(files)
    const original=files['index.html']
    await visit()
    await request('app-old.js')
    files['manifest.json']=await listed({'app-new.js':'new'})
    files['index.html']=pageFor(files['manifest.json'],'new lobby')
    net.failWrite=failed
    assert.equal((await visit()).text,files['index.html'])
    const restarted=worker({},entries)
    restarted.net.online=false
    assert.equal((await restarted.visit()).text,original)
    assert.equal((await restarted.request('app-old.js')).text,'start')
    assert.equal([...entries.keys()].filter(url=>url.includes('manifest.json')).length,1)
  })
}

test('a lobby cached by an older worker survives a failed upgrade and migrates on retry',async()=>{
  const listing=await listed({'app.js':'start'}),html=pageFor(listing)
  const files={'app.js':'start','manifest.json':listing}
  const {visit,request,net,entries,requests}=worker(files)
  const scope='https://play.test/game/'
  entries.set(scope+'index.html',new Response(html,{headers:{'Content-Type':'text/html'}}))
  entries.set(scope+'manifest.json',new Response(listing))
  entries.set(scope+'app.js?v='+JSON.parse(listing)['app.js'],new Response('start',{headers:{'Content-Type':'text/javascript'}}))
  net.failWrite='index.html'
  await visit()
  net.online=false
  assert.equal((await visit()).text,html)
  assert.equal((await request('app.js')).text,'start')
  assert.ok(entries.has(scope+'manifest.json'))
  net.online=true
  delete net.failWrite
  requests.length=0
  await visit()
  assert.equal((await request('app.js')).text,'start')
  assert.deepEqual(requests.sort(),['','manifest.json'])
  assert.ok(!entries.has(scope+'manifest.json'))
})

test('a first visit retries a broken or out-of-sync manifest when the lobby is ready',async()=>{
  const listing=await listed({'app.js':'start'})
  for(const bad of ['{"app.js":',null,await listed({'app.js':'older'})]){
    const files={'app.js':'start','manifest.json':listing}
    const {activate,warm,visit,request,requests,net}=worker(files)
    files['manifest.json']=()=>{
      files['manifest.json']=listing
      return bad==null?new Response('',{status:404}):new Response(bad)
    }
    // The page may request its lobby assets before activation finishes.
    const installing=activate()
    await Promise.all([installing,warm(['app.js'])])
    assert.equal(requests.filter(path=>path==='manifest.json').length,2)
    net.online=false
    assert.equal((await visit()).text,files['index.html'])
    assert.equal((await request('app.js')).text,'start')
  }
})

test('an unavailable first manifest does not trigger a new retry per asset',async()=>{
  const files={'manifest.json':'{}','app.js':'start','hero.png':'art'}
  const {activate,warm,request,requests}=worker(files)
  await activate()
  await warm(['app.js'])
  assert.equal((await request('app.js')).text,'start')
  assert.equal((await request('hero.png')).text,'art')
  assert.equal(requests.filter(path=>path==='manifest.json').length,2)
})
