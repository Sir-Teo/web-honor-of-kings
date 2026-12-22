import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {packTerrain} from '../server-terrain.js'
import {serveClient} from '../server.js'
import {loadTerrain,terrainType,unpackTerrain} from '../web/terrain-data.js'

test('vertex channels and index deltas wrap through both signed boundaries',()=>{
  const batches=[{count:2,indices:4},{count:1,indices:0}]
  const values=Uint16Array.of(65535,0,32768,0,123,0,65535,0,32768,123,65535,0,32768,4,42,0,0,0,65535)
  const bytes=new Uint8Array(values.buffer)
  const packed=packTerrain(bytes,batches)
  const input=Uint8Array.from(packed).buffer
  assert.equal(unpackTerrain(input,batches),input)
  assert.deepEqual(new Uint16Array(input),values)
  for(const length of [0,bytes.length-1,bytes.length+2]){
    assert.throws(()=>unpackTerrain(new ArrayBuffer(length),batches),/terrain/)
  }
  assert.throws(()=>packTerrain(bytes,[{count:-1,indices:2}]),/terrain/)
})

test('compressed map restores every byte, shares the cached response and keeps ordinary downloads independent',async t=>{
  const server=createServer(serveClient)
  t.after(()=>server.close())
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port+'/assets/terrain/'
  const url=origin+'scene.bin'
  const batches=JSON.parse(readFileSync('web/assets/terrain/scene.json'))
  const original=readFileSync('web/assets/terrain/scene.bin')
  const headers={Accept:terrainType,'Accept-Encoding':'gzip'}
  const packed=await fetch(url,{headers})
  assert.equal(packed.headers.get('content-type'),terrainType)
  assert.equal(packed.headers.get('content-encoding'),'gzip')
  assert.match(packed.headers.get('vary'),/\bAccept\b/)
  assert.ok(+packed.headers.get('content-length')<original.length/2)
  const result=unpackTerrain(await packed.arrayBuffer(),batches)
  assert.ok(original.equals(Buffer.from(result)))
  const tag=packed.headers.get('etag')
  const head=await fetch(url,{method:'HEAD',headers})
  assert.equal(head.headers.get('content-length'),packed.headers.get('content-length'))
  const cached=await fetch(url,{headers:{...headers,'If-None-Match':tag}})
  assert.equal(cached.status,304)
  const raw=await fetch(url,{headers:{'If-None-Match':tag,Accept:terrainType+';q=0'}})
  assert.equal(raw.status,200)
  assert.equal(raw.headers.get('content-type'),'application/octet-stream')
  assert.notEqual(raw.headers.get('etag'),tag)
  assert.ok(original.equals(Buffer.from(await raw.arrayBuffer())))
  assert.ok(original.equals(Buffer.from(await loadTerrain(url,Promise.resolve(batches)))))
})

test('static hosts can return the original terrain bytes without a custom content type',async()=>{
  const bytes=await loadTerrain('data:application/octet-stream;base64,AwAAAQ==',[])
  assert.deepEqual([...new Uint8Array(bytes)],[3,0,0,1])
})
