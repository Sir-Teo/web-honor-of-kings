import assert from 'node:assert/strict'
import test from 'node:test'
import {barContacts} from '../web/health.js'

function contactScene(){
  const player={hero:true,team:0,life:1}
  const a={hero:true,team:1,life:1},b={...a}
  const view=barContacts({
    player,heroes:[player,a,b],
    canLock:(u,source,hidden)=>source==='bar'&&u.team!==player.team&&!hidden?.has(u)&&!u.distant
  })
  const box=(u,left=20)=>({u,life:u.life,left,right:left+60,top:10,bottom:28})
  const target=(...args)=>{
    const hit=view.pick(...args)
    return hit?.valid()?hit.target:null
  }
  return {player,a,b,view,box,target}
}

test('a queued tap uses the last completed frame at contact, including empty ground and paint order',()=>{
  const {player,a,b,view,box,target}=contactScene()
  view.save([box(a),box(b,100)],null,10)
  view.save([box(b),box(a,100)],null,35)
  view.save([box(b),box(player)],null,60)
  assert.equal(target(20,10,9,90),null)
  assert.equal(target(20,10,34,90),a)
  assert.equal(target(80,28,35,90),b)
  assert.equal(target(100,12,35,90),a)
  // The player's own bar never blocks the enemy underneath.
  assert.equal(target(40,12,60,90),b)
  assert.equal(target(100,12,60,90),null)
  view.reset()
  view.save([box(b)],null,95)
  assert.equal(target(20,10,94,100),null)
})

test('a delayed bar press cannot survive lost vision, range or either hero respawning',()=>{
  for(const reason of ['fog','range','death','respawn']){
    const {player,a,b,view,box,target}=contactScene()
    view.save([box(a)],null,0)
    if(reason==='death')a.life++
    if(reason==='respawn')player.life++
    a.distant=reason==='range'
    view.save([box(b)],new Set(reason==='fog'?[a]:[]),30)
    a.distant=false
    view.save([box(a)],null,60)
    assert.equal(target(30,20,15,70),null,reason)
    assert.equal(target(30,20,65,70),a,reason)
  }
})

test('bar presses stay accurate at 120 Hz and expire across a suspension',()=>{
  const {a,b,view,box,target}=contactScene()
  for(let i=0;i<=102;i++)view.save([box(i===60?a:b)],null,i*1000/120)
  assert.equal(target(20,10,500,850),a)
  assert.equal(target(20,10,500,851),null)
  assert.equal(target(20,10,849,850),b)
  assert.equal(target(20,10,850,2000),null)
})
