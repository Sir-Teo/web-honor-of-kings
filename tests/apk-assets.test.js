import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'

const assets=new URL('../web/assets/',import.meta.url)
const read=name=>readFileSync(new URL(name,assets))
const manifest=JSON.parse(read('sources.json'))

test('exported PNGs retain their APK crop dimensions, including rotated sprites',()=>{
  for(const [name,{atlas,stream,rect,rotation=0}] of Object.entries(manifest)){
    for(const ref of [atlas,stream])if(ref)assert.ok(manifest[ref]?.sha256,name+' references '+ref)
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
  // Action exports nest {key,sha256} pairs. Control exports also use flat key-to-hash maps.
  function visit(file,entry){
    if('key' in entry||'sha256' in entry||'package' in entry)return record(file,entry.key,entry.sha256,entry.package)
    for(const [key,value] of Object.entries(entry)){
      if(typeof value==='string')record(file,key,value)
      else visit(file,value)
    }
  }
  for(const file of readdirSync(assets).filter(name=>name.endsWith('.js'))){
    const module=await import(new URL(file,assets))
    for(const [name,data] of Object.entries(module)){
      const sources=name.endsWith('Sources')?data:data?.sources
      if(sources)visit(file,sources)
    }
  }
})
