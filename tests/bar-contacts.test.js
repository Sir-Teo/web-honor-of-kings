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

test('a brief loss between draws only invalidates the affected bar on a stack',()=>{
  const {a,b,view,box}=contactScene()
  view.save([box(a),box(b)],null,10)
  const hit=view.pick(40,16,15,20)
  view.check(new Set([b]),25)
  view.check(new Set(),30)
  assert.equal(hit.valid(),false)
  assert.equal(hit.stack[1].valid(),true)
  view.save([box(a),box(b)],null,40)
  assert.equal(hit.valid(),false)
  assert.equal(view.pick(40,16,45,50).valid(),true)
})

test('steering back into range in the same clock interval permits only fresh bar taps',()=>{
  const {a,b,view,box}=contactScene()
  view.save([box(a),box(b)],null,10)
  const held=view.pick(40,16,15,20)
  b.distant=true
  view.check(null,30)
  b.distant=false
  view.save([box(a),box(b)],null,30)
  assert.equal(held.valid(),false)
  assert.equal(held.stack[1].valid(),true)
  // A delayed press predating the repaint or tied with the loss is unsafe.
  for(const stamp of [29,30]){
    const delayed=view.pick(40,16,stamp,40)
    assert.equal(delayed.valid(),false)
    assert.equal(delayed.stack[1].valid(),true)
  }
  assert.equal(view.pick(40,16,31,40).valid(),true)
  view.save([box(b)],null,50)
  view.check(new Set([b]),50)
  assert.equal(view.pick(40,16,51,52).valid(),false,'a loss after the draw still requires a repaint')
})

test('bar presses stay accurate at 120 Hz and expire across a suspension',()=>{
  const {a,b,view,box,target}=contactScene()
  for(let i=0;i<=102;i++)view.save([box(i===60?a:b)],null,i*1000/120)
  assert.equal(target(20,10,500,850),a)
  assert.equal(target(20,10,500,851),null)
  assert.equal(target(20,10,849,850),b)
  assert.equal(target(20,10,850,2000),null)
})

test('a late press still belongs to its original bar instead of the skill beside it',()=>{
  const {a,b,view,box}=contactScene()
  view.save([box(a),box(b,40)],null,100)
  view.save([],null,120)
  for(const age of [350,351,1500]){
    const hit=view.pick(48,18,110,110+age)
    assert.equal(hit?.target,b)
    assert.deepEqual(hit.stack.map(c=>c.valid()),[age===350,age===350])
    assert.equal(view.pick(48,18,121,121+age),null)
    assert.equal(view.pick(101,18,110,110+age),null)
  }
})

test('a high-refresh screen retains the original opponent for the entire tap window',()=>{
  for(const hz of [144,165,240]){
    const {a,b,view,box,target}=contactScene()
    view.save([box(a)],null,0)
    for(let i=1;i<=hz*.35;i++)view.save([box(b)],null,i*1000/hz)
    assert.equal(target(30,19,0,350),a,hz+' Hz')
    assert.equal(target(30,19,350,350),b)
  }
})

test('overlapping bars retain only enemies at the original pixel in front-to-back order',()=>{
  const {player,a,b,view,box}=contactScene()
  view.save([box(a),box(b,45),box(player)],null,10)
  view.save([box(b),box(a,130)],null,20)
  const hit=view.pick(50,16,15,25)
  assert.equal(hit.target,b)
  assert.deepEqual(hit.stack.map(c=>c.target),[b,a])
  assert.equal(view.pick(40,16,15,25).stack,undefined)
  assert.equal(view.pick(50,16,23,25).stack,undefined)
  // Reusing old frame storage must not swap a held selection.
  for(let i=0;i<60;i++)view.save([box(b),box(a,130)],null,30+i)
  assert.deepEqual(hit.stack.map(c=>c.target),[b,a])
  assert.ok(hit.stack.every(c=>c.valid()))
})

test('a lost option never returns or invalidates the other hero under the finger',()=>{
  for(const lost of ['front','back']){
    const {player,a,b,view,box}=contactScene()
    view.save([box(a),box(b)],null,10)
    const hit=view.pick(40,16,15,20)
    const enemy=lost==='front'?b:a
    view.save([],new Set([enemy]),30)
    view.save([box(a),box(b)],null,40)
    assert.equal(hit.valid(),enemy!==b)
    for(const c of hit.stack)assert.equal(c.valid(),c.target!==enemy)
    player.life++
    assert.ok(hit.stack.every(c=>!c.valid()))
  }
})

test('the picker receives the painted HP label position without expanding its hit area',()=>{
  const {a,b,view,box}=contactScene()
  view.save([box(a),{...box(b),labelTop:2}],null,10)
  view.save([box(b),box(a)],null,20)
  assert.equal(view.pick(40,5,15,25),null)
  const hit=view.pick(40,16,15,25)
  assert.deepEqual(hit.stack.map(c=>c.labelTop),[2,undefined])
})
