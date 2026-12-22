const assert=require('node:assert/strict')
const checkRecovery=require('./check-recovery.cjs')

async function run(){
  for(const [hero,slot,delay] of [['Hou Yi',2,.3],['Daji',1,.266]]){
    await checkRecovery(hero,async({p,touch,cast,step,width})=>{
      await cast(slot)
      await p.evaluate(delay=>{
        const u=g.player,start=g.time
        window.samples=[]
        window.recordTick=()=>samples.push({
          ready:u.shotReady>g.time,moving:u.moving,
          // Both axes matter when the browser rounds touch coordinates.
          walked:Math.hypot(u.x-50,u.y-50)/g.walkSpeed(u),elapsed:g.time-start-delay
        })
      },delay)
      const ticks=Math.ceil(delay*30)+1
      if(touch){
        const stick=p.locator('#stick')
        await stick.evaluate((el,n)=>el.addEventListener('pointerdown',e=>{
          if(e.pointerType==='touch'&&g.input.move.x>.9)steps(n)
        },{once:true}),ticks)
        const {x,y,width,height}=await stick.boundingBox()
        await p.touchscreen.tap(x+width*.8,y+height*.5)
        await step(0)
      }else{
        await p.keyboard.down('d')
        await p.waitForFunction(()=>g.input.move.x>.9)
        await step(ticks)
        await p.keyboard.up('d')
      }
      const samples=await p.evaluate(()=>window.samples)
      assert.equal(samples.length,ticks)
      for(const s of samples){
        const label=hero+' '+width+' '+JSON.stringify(s)
        assert.equal(s.ready,s.elapsed< -1e-8,label)
        assert.ok(Math.abs(s.walked-Math.max(0,s.elapsed))<1e-7,label)
        assert.equal(s.moving,s.elapsed>1e-8,label)
      }
      if(process.env.CAPTURE)await p.screenshot({path:'.work/release-'+hero+'-'+width+'.jpg'})
    })
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
