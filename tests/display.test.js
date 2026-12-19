import {test} from 'node:test'
import assert from 'node:assert/strict'
import {matchWakeLock} from '../web/display.js'

function sentinel(){
  const lock=new EventTarget()
  lock.releases=0
  lock.release=async()=>{
    lock.releases++
    lock.dispatchEvent(new Event('release'))
  }
  return lock
}

test('a late wake lock grant cannot survive pausing or displace a resumed match',async()=>{
  const requests=[]
  const screen=matchWakeLock({request:()=>new Promise(resolve=>requests.push(resolve))})
  const old=sentinel(),current=sentinel()
  const first=screen.start()
  screen.stop()
  const second=screen.start()
  requests[1](current)
  await second
  requests[0](old)
  await first
  assert.equal(old.releases,1)
  assert.equal(current.releases,0)
  await screen.start()
  assert.equal(requests.length,2)
  screen.stop()
  screen.stop()
  assert.equal(current.releases,1)
})

test('a denied or externally released wake lock can be retried on resume',async()=>{
  let attempts=0
  const screen=matchWakeLock({request:async type=>{
    attempts++
    if(attempts===1)throw Error('Power saver')
    return locks[attempts-2]
  }})
  const locks=[sentinel(),sentinel()]
  await screen.start()
  assert.equal(attempts,1)
  await screen.start()
  await locks[0].release()
  await screen.start()
  assert.equal(attempts,3)
  screen.stop()
  assert.deepEqual(locks.map(l=>l.releases),[1,1])
  await matchWakeLock(undefined).start()
})
