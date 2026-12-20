const assert=require('node:assert/strict')
const checkRecovery=require('./check-recovery.cjs')

async function run(){
  for(const [hero,slot,standing,moving] of [
    ['Arthur',1,'Spell2_Idle','Spell2'],['Garuda',0,'Spell1','Spell1_Run']
  ])await checkRecovery(hero,async({p,width,touch,press,cast,step})=>{
    await cast(slot)
    const pose=async(n,name,frame)=>{
      await step(n)
      const state=await p.evaluate(([name,frame])=>[actor.last,matchesPose(name,frame/30)], [name,frame])
      assert.deepEqual(state,[name,true],hero+' '+frame)
    }
    await pose(6,standing,6)
    if(touch){
      // Sample eight ticks during a real contact on the right of the fixed
      // joystick. Playwright's WebKit touchscreen API only exposes taps.
      const stick=p.locator('#stick')
      await stick.evaluate(el=>el.addEventListener('pointerdown',e=>{
        if(e.pointerType==='touch'&&g.input.move.x>.9)steps(8)
      },{once:true}))
      const {x,y,width,height}=await stick.boundingBox()
      await p.touchscreen.tap(x+width*.8,y+height*.5)
      await pose(0,moving,14)
    }else{
      await p.keyboard.down('d')
      await p.waitForFunction(()=>g.input.move.x>.9)
      await pose(8,moving,14)
      await p.keyboard.up('d')
    }
    await p.waitForFunction(()=>g.input.move.x===0)
    await pose(8,standing,22)
    assert.ok(await p.evaluate(()=>g.player.x>50&&g.player.busy<g.time))
    if(hero==='Arthur'){
      await step(15)
      assert.ok(await p.evaluate(()=>actor.last==='Idle'&&g.player.whirlUntil>g.time))
      await p.evaluate(()=>{g.heroes[5].x=g.player.x+1.5;window.expectAttack=true})
      if(touch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>!window.expectAttack)
      await step(3)
      assert.ok(await p.evaluate(()=>actor.last.startsWith('Atk')&&g.player.whirlUntil>g.time))
      await step(30)
      assert.ok(await p.evaluate(()=>actor.last==='Idle'&&g.player.whirlUntil>g.time))
    }else await pose(23,standing,45)
    if(process.env.CAPTURE)await p.screenshot({path:`.work/move-${hero}-${width}.jpg`})
  })
}
run().catch(e=>{console.error(e);process.exitCode=1})
