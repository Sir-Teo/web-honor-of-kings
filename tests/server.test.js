import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import fs from 'node:fs'
import {createServer,get} from 'node:http'
import {serveClient} from '../server.js'
import {motionType,loadMotion} from '../web/motion-data.js'

test('canceling terrain downloads closes the file with and without gzip',{timeout:8000},async t=>{
  const server=createServer(serveClient)
  t.after(()=>server.close())
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const {port}=server.address()
  const read=fs.createReadStream,files=[]
  t.mock.method(fs,'createReadStream',url=>{
    const stream=read(url)
    files.push({stream,closed:new Promise(resolve=>stream.once('close',resolve))})
    return stream
  })
  for(const encoding of ['identity','gzip']){
    const req=get({host:'127.0.0.1',port,path:'/assets/terrain/scene.bin',agent:false,
      headers:{'Accept-Encoding':encoding}})
    const [response]=await once(req,'response')
    assert.equal(response.statusCode,200)
    assert.equal(response.headers['content-encoding']||'identity',encoding)
    await once(response,'data')
    response.destroy()
    const {stream,closed}=files.shift()
    await closed
    assert.ok(stream.closed)
    assert.ok(stream.bytesRead<fs.statSync(stream.path).size,'the source should stop before EOF')
  }
})

test('one animation URL serves packed, compressed and JSON clients with separate validators',async t=>{
  const server=createServer(serveClient)
  t.after(()=>server.close())
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  const url=origin+'/assets/166-idle.json'
  const raw=await fetch(url)
  assert.equal(raw.headers.get('content-type'),'application/json')
  const source=await raw.json()
  const motion=await loadMotion(url)
  assert.deepEqual(motion.tracks,source.tracks)
  assert.deepEqual(motion.rows.map(r=>[...r]),source.rows)
  for(const encoding of ['gzip','identity']){
    const headers={Accept:motionType,'Accept-Encoding':encoding,'If-None-Match':raw.headers.get('etag')}
    const packed=await fetch(url,{headers})
    assert.equal(packed.status,200)
    assert.equal(packed.headers.get('content-type'),motionType)
    assert.equal(packed.headers.get('content-encoding')||'identity',encoding)
    assert.ok(packed.headers.get('vary').split(/, */).includes('Accept'))
    const buffer=await packed.arrayBuffer()
    headers['If-None-Match']=packed.headers.get('etag')
    assert.equal((await fetch(url,{headers})).status,304)
    const head=await fetch(url,{method:'HEAD',headers:{Accept:motionType,'Accept-Encoding':encoding}})
    assert.equal(head.headers.get('content-length'),packed.headers.get('content-length'))
    if(encoding==='identity')assert.equal(buffer.byteLength,+head.headers.get('content-length'))
  }
  for(const [accept,expected] of [
    [motionType+';q=0','application/json'],
    [motionType+';q=0.8, application/json','application/json'],
    [motionType+';q=1, application/json;q=0.8',motionType]
  ]){
    const head=await fetch(url,{method:'HEAD',headers:{Accept:accept,'Accept-Encoding':'br, gzip;q=0'}})
    assert.equal(head.headers.get('content-type'),expected)
    assert.equal(head.headers.get('content-encoding'),null)
  }
  // Non-clip data stays in its original format even if the loader asks.
  const model=await fetch(origin+'/assets/166.json',{headers:{Accept:motionType}})
  assert.equal(model.headers.get('content-type'),'application/json')
  assert.ok((await model.json()).parts.length)
  await assert.rejects(loadMotion(origin+'/assets/no-such-motion.json'),/Missing animation/)
})
