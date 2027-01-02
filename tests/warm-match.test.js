import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {heroes} from '../web/heroes.js'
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

test('each quality lists existing match files for every hero',()=>{
  for(const quality of ['eco','standard','high']){
    const {shared,heroes:byHero}=JSON.parse(readFileSync('web/assets/match-files-'+quality+'.json'))
    assert.deepEqual(Object.keys(byHero).map(Number).sort(),heroes.map(h=>h.id).sort())
    for(const {files,clips} of [shared,...Object.values(byHero)]){
      assert.ok(files.length&&clips.length)
      // Bundled sites have no separate scripts.
      assert.ok(!files.some(file=>file.endsWith('.js')))
      for(const file of [...files,...clips])assert.ok(existsSync('web/assets/'+file),file+', run tools/match-files.cjs')
    }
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
  const listing={shared:{files:['bars.png','terrain/sky.webp'],clips:['tower-idle.json']},
    heroes:{105:{files:['105-body.png'],clips:['105-run.json']},106:{files:['106-body.png'],clips:[]}}}
  handle=url=>{
    if(url.endsWith('/sky.webp'))throw TypeError('offline')
    return new Response(url.endsWith('scene.json')?JSON.stringify(layout()):url.includes('match-files-')?JSON.stringify(listing):'x')
  }
  const common=terrainFiles(layout(),'standard').length+5
  const warming=warmMatch('standard',true)
  while(requests.length<common||active)await new Promise(setImmediate)
  await idle()
  assert.ok(requests.includes('app.js'))
  assert.equal(requests.length,common)
  assert.deepEqual(requests.slice(-2),['./assets/bars.png','./assets/tower-idle.json'])
  // The lineup can arrive late and change. Nothing downloads twice.
  warming.warm([105])
  await idle()
  warming.warm([105,106])
  await idle()
  assert.deepEqual(requests.slice(common),['./assets/105-body.png','./assets/105-run.json','./assets/106-body.png'])
  assert.equal(peak,3)

  // Once the match takes over, only transfers in progress continue.
  requests=[]
  const handed=warmMatch('standard',true)
  while(requests.length<6)await new Promise(setImmediate)
  handed.finish()
  const started=requests.length
  handed.warm([105])
  await idle()
  assert.equal(requests.length,started)
  assert.equal(handed.signal.aborted,false)
  requests=[]
  warmMatch('standard',true).finish()
  await idle()
  assert.ok(requests.length<=2,'finishing before the listing arrives starts nothing else')

  requests=[];scripts=''
  warmMatch('standard',false)
  await idle()
  assert.deepEqual(requests,[],'Canvas and the local server need nothing')
  const job=warmMatch('standard',true)
  job.abort()
  await idle()
  assert.ok(requests.length<=2)
  connection.saveData=true;requests=[]
  warmMatch('standard',true)
  await idle()
  assert.deepEqual(requests,[])
})
