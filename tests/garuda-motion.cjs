const assert=require('node:assert/strict')
const checkRecovery=require('./check-recovery.cjs')

checkRecovery('Garuda',async({p,width,touch,press,step})=>{
  if(touch)await press('.spell.s2')
  else await p.keyboard.press('r')
  await p.waitForFunction(()=>!!g.player.volley)
  const pose=async(n,name,frame,open)=>{
    await step(n)
    const match=await p.evaluate(([name,frame])=>[actor.last,actor.openWing.visible,
      actor.foldedWing.visible,matchesPose(name,frame/30)],[name,frame])
    assert.deepEqual(match,[name,open,!open,true])
  }
  await pose(8,'Spell3_1',8,false)
  await pose(10,'Spell3_1',18,true)
  await pose(15,'Spell3_2',7.5,true)
  await pose(74,'Spell3_2',9.5,true)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/judgment-loop-'+width+'.jpg'})
  await pose(40,'Spell3_2',13.5,true)
  await pose(19,'Spell3_3',5.5,true)
  await pose(17,'Spell3_3',22.5,false)
  await step(22)
  assert.equal(await p.evaluate(()=>actor.last),'Idle')
}).catch(e=>{console.error(e);process.exitCode=1})
