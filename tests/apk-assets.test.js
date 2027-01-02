import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {collectSources,moduleSources} from '../tools/apk-sources.mjs'

const assets=new URL('../web/assets/',import.meta.url)
const read=name=>readFileSync(new URL(name,assets))
const manifest=JSON.parse(read('sources.json'))

test('flat and nested APK sources cannot overwrite one another',()=>{
  const key='0123456789abcdef'
  const flat={['group.'+key]:{key,sha256:'a'.repeat(64)}}
  const nested={group:{[key]:'b'.repeat(64)}}
  for(const sources of [{...flat,...nested},{...nested,...flat}])
    assert.throws(()=>collectSources({},'sample.js',{actions:{sources}}),
      /Duplicate APK source path: sample\.js#actions\.group\.0123456789abcdef/)
})

test('explicitly undefined APK source declarations cannot silently disappear',()=>{
  for(const module of [{inputSources:undefined},{actions:{sources:undefined}}])
    assert.throws(()=>collectSources({},'sample.js',module),/Invalid APK sources in sample\.js#/)
})

test('a source hash cannot hide another package or a flat source map',()=>{
  const record={key:'0123456789abcdef',sha256:'a'.repeat(64)}
  for(const sibling of [{other:{...record,package:'1'}},{[record.key]:'b'.repeat(64)}]){
    const actions={sources:[{...record,...sibling}]}
    assert.throws(()=>collectSources({},'sample.js',{actions}),
      /Unexpected APK source field .* in sample\.js#actions\.0/)
  }
})

test('APK asset links resolve to named source records',()=>{
  for(const [name,source] of Object.entries(manifest)){
    function check(field,ref){
      assert.ok(typeof ref==='string'&&manifest[ref]?.key&&manifest[ref].sha256,
        name+' has an invalid '+field+' reference to '+ref)
    }
    for(const field of ['atlas','stream','form','pixels','dye'])
      if(Object.hasOwn(source,field))check(field,source[field])
    // Keyed entries use prefab for the Unity object name.
    if(!source.key&&Object.hasOwn(source,'prefab'))check('prefab',source.prefab)
    if(Object.hasOwn(source,'forms')){
      assert.ok(Array.isArray(source.forms)&&source.forms.length,name+' has no forms')
      for(const ref of source.forms)check('forms',ref)
    }
  }
})

test('exported PNGs retain their APK crop dimensions, including rotated sprites',()=>{
  for(const [name,{rect,rotation=0}] of Object.entries(manifest)){
    if(!rect||!name.endsWith('.png'))continue
    const [left,top,right,bottom]=rect
    const size=[right-left,bottom-top]
    if(rotation%180)size.reverse()
    const png=read(name)
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],size,name)
  }
})

test('APK source keys agree across the manifest, actor clips, actions and controls',async()=>{
  const seen=new Map()
  function record(name,key,hash,group='0'){
    assert.match(group,/^(?:0|[1-9][0-9]*)$/,name)
    assert.match(key,/^[0-9a-f]{16}$/,name)
    assert.match(hash,/^[0-9a-f]{64}$/,name)
    const id=group+'/'+key,prior=seen.get(id)
    if(prior)assert.equal(hash,prior.hash,name+' and '+prior.name+' disagree about '+id)
    else seen.set(id,{name,hash})
  }
  for(const [name,source] of Object.entries(manifest)){
    if('key' in source||'sha256' in source||'package' in source)
      record(name,source.key,source.sha256,source.package)
  }
  const actors=JSON.parse(read('../../tools/clips.json'))
  for(const [actor,clips] of Object.entries(actors))for(const [name,key] of Object.entries(clips)){
    const file=actor+'-'+name.toLowerCase()+'.json'
    assert.equal(manifest[file]?.key,key,file)
  }
  for(const [name,source] of Object.entries(await moduleSources()))
    record(name,source.key,source.sha256,source.package)
})

test('the APK check includes nested actions, control sources and all references to English labels',async()=>{
  const entries=Object.entries(await moduleSources())
  assert.ok(entries.some(([name])=>name.startsWith('ranged-actions.js#')))
  assert.ok(entries.some(([name])=>name.startsWith('charge-timers.js#timerSources.')))
  const english=entries.filter(([,source])=>source.key==='3cd364534e742e9d')
  assert.deepEqual(english.map(([name])=>name.split('#')[0]).sort(),['battle-info.js','camp-actions.js','joystick.js','river-actions.js'])
  for(const [,source] of english)assert.equal(source.package,'2000000000')
})
