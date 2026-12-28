const assert=require('node:assert/strict')
const skillGesture=require('./skill-gesture.cjs')

// Keep the simulation paused while the player crosses the selection
// boundary, then compare both directions once the bounce is committed.
module.exports=async function checkBounce(p,step,capture,name,delay){
  const note=name==='Earworm'
  const choice=note?'Bounce risk':'Brand bounce'
  const lock=note?'Earworm locked':'Brand locked'
  const stick=await skillGesture(p,p.locator('#stick'),true)
  await p.evaluate(()=>{
    const [h,c]=match.heroes
    const x=(h.x+c.x)/2,y=(h.y+c.y)/2
    // This second soldier is a little closer than a stationary hero.
    // The first is still the only target in the projectile's lane.
    const d=Math.hypot(h.x-x,h.y-y)-.08
    window.competitor=match.add(h.team,'minion',{x:x+d/Math.SQRT2,y:y+d/Math.SQRT2},5000,0,0)
    competitor.skin='warrior'+h.team
  })
  assert.deepEqual(await step(0),[])
  await stick.down()
  await stick.move(16,-16)
  const entry=await step(0)
  assert.deepEqual(entry,[choice+' · Entering · 0.10s'])
  await capture('entering')
  await stick.move(-16,16)
  assert.deepEqual(await step(0),[])
  // Center the held thumb before stepping to avoid a one-tick flick.
  await stick.move(0,0)
  assert.deepEqual(await step(0),[])
  assert.deepEqual(await p.evaluate(()=>match.input.move),{x:0,y:0})
  await p.evaluate(()=>{competitor.hp=0})
  const locked=await step(delay)
  assert.deepEqual(locked,[lock+(note?' · 0.5s':' · 0.4s')])
  await stick.move(-16,16)
  const away=await step(0)
  await capture('running')
  await stick.move(16,-16)
  const toward=await step(0)
  await stick.up()
  for(const labels of [toward,away]){
    assert.equal(labels.length,1)
    assert.ok(labels[0].startsWith(lock+' · '),labels.join(', '))
    assert.ok(!labels[0].includes('Entering'))
  }
  const seconds=labels=>parseFloat(labels[0].split(' · ')[1])
  assert.ok(seconds(away)>seconds(locked)&&seconds(locked)>seconds(toward),[away,locked,toward].join(', '))
}
