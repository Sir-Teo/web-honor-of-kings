const assert=require('node:assert/strict')
const checkRecovery=require('./check-recovery.cjs')

checkRecovery('Wuyan',async({p,width,touch,press,step})=>{
  await p.evaluate(()=>{
    const key=Object.keys(actor.bones).find(k=>actor.bones[k].name==='Bone001')
    window.spinRoot=actor.bones[key]
    window.rest=spinRoot.quaternion.clone().fromArray(actor.bindNodes[key].rotation)
  })
  if(touch)await press('.spell.s2')
  else await p.keyboard.press('r')
  await p.waitForFunction(()=>!!g.player.hurricane)
  await step(6)
  assert.ok(await p.evaluate(()=>actor.last==='Spell3'&&spinRoot.quaternion.angleTo(rest)>3))
  // Advance before the browser can render the stun at the previous tick.
  await p.evaluate(()=>{g.player.stun=g.time+.3;steps(1)})
  await p.waitForFunction(()=>frameTime===g.time)
  assert.ok(await p.evaluate(()=>matchesPose('Stun',0)&&spinRoot.quaternion.equals(rest)))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/wuyan-stun-'+width+'.jpg'})
  await step(10)
  assert.ok(await p.evaluate(()=>matchesPose('Spell3',17/30)))
}).catch(e=>{console.error(e);process.exitCode=1})
