import test from 'node:test'
import assert from 'node:assert/strict'
import {webcrypto} from 'node:crypto'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import vm from 'node:vm'
import {build,chunkGraph,fileHashes,packAssets,verifyGameEntries} from '../tools/build.mjs'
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
function worker(files){
  const origin='https://play.test/game/',entries=new Map(),listeners={},requests=[]
  const cache={
    match:async url=>entries.get(url)?.clone(),
    put:async(url,response)=>{entries.set(url,response)},
    delete:async url=>entries.delete(url),
    keys:async()=>[...entries.keys()].map(url=>({url}))
  }
  const net={online:true}
  const self={location:origin+'sw.js',clients:{claim(){}},skipWaiting(){},addEventListener:(name,run)=>{listeners[name]=run}}
  vm.runInNewContext(readFileSync('tools/pages-worker.js','utf8'),{self,URL,Response,Uint8Array,crypto:webcrypto,
    caches:{open:async()=>cache},
    fetch:async input=>{
      const path=(input.url||input).slice(origin.length)
      requests.push(path)
      if(!net.online)throw TypeError('offline')
      const body=files[path||'index.html']
      return body==null?new Response('',{status:404}):new Response(body,{headers:{'Content-Type':'text/plain'}})
    }})
  async function request(path,{mode='cors',method='GET',headers={}}={}){
    const waits=[];let answer
    listeners.fetch({request:{url:origin+path,mode,method,headers:new Headers(headers)},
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
  return {request,requests,entries,net,activate,visit:()=>request('',{mode:'navigate'})}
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
  await visit()
  assert.equal((await request('assets/a.png')).text,'one')
  assert.equal((await request('assets/a.png')).response.headers.get('Content-Type'),'text/plain')
  assert.deepEqual(requests.sort(),['','manifest.json'])

  // The network can lag behind a new manifest. Never keep the wrong bytes.
  files['manifest.json']=await listed({'assets/a.png':'two','assets/b.png':'same'})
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
  assert.equal((await visit()).text,'page')
  assert.equal((await request('assets/a.png')).text,'two')
  await assert.rejects(request('assets/missing.png'),/offline/)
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
  assert.equal((await visit()).text,'page')
})

test('requests the worker cannot verify go straight to the network',async()=>{
  const {request,entries}=worker({'index.html':'page','assets/a.png':'one'})
  assert.equal((await request('assets/a.png')).text,'one')
  assert.equal((await request('assets/a.png?x=1')).response,undefined)
  assert.equal((await request('assets/a.png',{headers:{Range:'bytes=0-1'}})).response,undefined)
  assert.equal((await request('assets/a.png',{method:'HEAD'})).response,undefined)
  assert.equal(entries.size,0)
})
