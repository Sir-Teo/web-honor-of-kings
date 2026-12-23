import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {terrainFiles,warmMatch} from '../web/warm-match.js'

const layout=()=>JSON.parse(readFileSync('web/assets/terrain/scene.json'))

test('each quality warms existing map files once and never the textures of another quality',()=>{
  for(const quality of ['eco','standard','high']){
    const files=terrainFiles(layout(),quality)
    assert.equal(new Set(files).size,files.length)
    for(const file of files)assert.ok(existsSync('web/assets/terrain/'+file),file)
    assert.equal(files.includes('ground-hd.webp'),quality==='high')
    assert.equal(files.includes('ground.webp'),quality!=='high')
    assert.equal(files.includes('canopy.bin'),quality==='high')
    assert.equal(files.includes('water-normal.webp'),quality!=='eco')
    for(const {key,low} of layout().filter(b=>b.low))
      assert.ok(files.includes((quality==='eco'?low:key)+'.webp')&&!files.includes((quality==='eco'?key:low)+'.webp'))
  }
})

test('warming limits its connections, survives failures, stops on abort and honors Data Saver',async t=>{
  const connection={saveData:false}
  let scripts='["app.js"]',requests=[],active=0,peak=0,handle
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    requests.push(url)
    peak=Math.max(peak,++active)
    await new Promise(setImmediate)
    active--
    return handle(url,options)
  })
  const document=globalThis.document
  globalThis.document={querySelector:()=>scripts&&{textContent:scripts}}
  Object.defineProperty(navigator,'connection',{configurable:true,value:connection})
  t.after(()=>{globalThis.document=document;delete navigator.connection})
  const idle=async()=>{for(let i=0,seen=-1;i<20;i++){
    if(seen===requests.length&&!active)return
    seen=requests.length
    for(let j=0;j<20;j++)await new Promise(setImmediate)
  }}
  handle=url=>{
    if(url.endsWith('/sky.webp'))throw TypeError('offline')
    return new Response(url.endsWith('scene.json')?JSON.stringify(layout()):'x')
  }
  warmMatch('standard',true)
  while(requests.length<terrainFiles(layout(),'standard').length+2||active)await new Promise(setImmediate)
  assert.ok(requests.includes('app.js'))
  assert.equal(requests.length,terrainFiles(layout(),'standard').length+2)
  assert.equal(peak,3)

  requests=[];scripts=''
  warmMatch('standard',false)
  await idle()
  assert.deepEqual(requests,[],'Canvas and the local server need nothing')
  const job=warmMatch('standard',true)
  job.abort()
  await idle()
  assert.ok(requests.length<=1)
  connection.saveData=true;requests=[]
  warmMatch('standard',true)
  await idle()
  assert.deepEqual(requests,[])
})
