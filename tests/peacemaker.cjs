const assert=require('node:assert/strict')
const checkRecovery=require('./check-recovery.cjs')

checkRecovery('Ying',async({p,width,touch,press})=>{
  await p.evaluate(()=>{
    Object.assign(g.player,{stacks:1,willUntil:g.time+5})
    Object.assign(g.heroes[5],{x:52,y:50})
    window.expectAttack=true
  })
  if(touch)await press('#attack')
  else await p.keyboard.press('Space')
  await p.waitForFunction(()=>g.player.action==='Spell4_Run')
  for(const [x,y,side,base] of [[1,-1,'Left','Run'],[-1,-1,'Left','Back'],[-1,1,'Right','Back'],[1,1,'Right','Run']]){
    // Keep the target bearing fixed and change movement between successive pulses.
    await p.evaluate(([x,y])=>{
      g.input.move={x:x*Math.SQRT1_2,y:y*Math.SQRT1_2}
      steps(3)
    },[x,y])
    await p.waitForFunction(()=>frameTime===g.time)
    const result=await p.evaluate(async([side,base])=>{
      const {animate}=await import('./models.js')
      const u=g.player
      const at=(((g.time-u.attackAt)/(u.busy-u.attackAt))*2%1)*24/30
      function sample(name){
        const clip=actor.clips['Spell4_'+name],bones={}
        for(const [key,prop] of clip.tracks){
          bones[key]??={}
          bones[key][prop]=actor.bones[key][prop].clone()
        }
        animate({bones},clip,at,false,true)
        return bones
      }
      const a=sample(side),b=sample(base)
      let error=0
      for(const [key,bone] of Object.entries(a)){
        for(const [prop,v] of Object.entries(bone)){
          const actual=actor.bones[key][prop]
          const diff=prop==='quaternion'?actual.angleTo(v.slerp(b[key][prop],.5)):actual.distanceTo(v.lerp(b[key][prop],.5))
          error=Math.max(error,diff)
        }
      }
      return {name:actor.last,yaw:actor.rotation.y,error}
    },[side,base])
    assert.equal(result.name,'Spell4_'+side)
    assert.ok(Math.abs(result.yaw-Math.PI/2)<1e-6)
    assert.ok(result.error<1e-5,JSON.stringify(result))
    if(process.env.CAPTURE&&side==='Left'&&base==='Run')
      await p.screenshot({path:'.work/peacemaker-'+width+'.jpg'})
  }
}).catch(e=>{console.error(e);process.exitCode=1})
