const replay=require('./dash-replay.cjs')
const assert=require('node:assert/strict')
const {name}=require('../web/assets/spears.json').rush
const clip=require('../web/assets/538-spell2_2.json')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,`${a} vs ${b}`)

replay({row:5,clip:'Spell2_2',effect:'spear'},async(p,touch,width)=>{
  if(touch)await p.tap('.spell.s1')
  else{
    await p.mouse.move(990,360)
    await p.keyboard.down('e')
    await p.evaluate(()=>{
      if(game.player.chargingAt==null)throw Error('charge not started')
      for(let i=0;i<16;i++)drawAt(.1)
      align()
    })
    await p.keyboard.up('e')
  }
  const {cloudchaser}=await import('../web/assets/cloudchaser.js')
  const result=await p.evaluate(name=>{
    const u=game.player,dash=u.sweepDash
    if(!dash)throw Error('no dash '+u.action)
    const frames=[]
    for(let j=0;j<=24;j++){
      drawAt(j?1/120:.0000001)
      const hip=Object.values(actor.bones).find(b=>b.name==='Bip001')
      const flame=skillScene.children.find(m=>m.visible&&m.name===name)
      frames.push({x:u.x,y:u.y,hip:hip.position.z,actor:actor.position.x,cam:view.cameraCenter().x,
        fire:flame?.position.x,hp:game.heroes[5].hp})
    }
    return {frames,goal:dash.to.x,done:u.sweepDash===null}
  },name)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/cloudchaser-'+width+'.jpg'})
  const length=touch?4:7
  near(result.goal,50+length)
  assert.ok(result.done)
  for(const [j,f] of result.frames.entries()){
    const tick=Math.floor(j/4),phase=j*42/120,i=Math.floor(phase),s=phase-i
    const at=frame=>{
      if(frame>=5)return 50+length
      const n=Math.floor(frame)
      return 50+length*(cloudchaser[n]+(frame-n)*(cloudchaser[n+1]-cloudchaser[n]))
    }
    const x=at(phase)
    near(f.x,at(tick*1.4))
    near(f.y,48)
    near(f.actor,x)
    near(f.cam,x)
    near(f.hip,clip.rows[i][6]*(1-s)+clip.rows[i+1][6]*s)
    if(phase>1)near(f.fire,x)
    assert.equal(f.hp<20000,tick>=(touch?3:2))
  }
}).catch(e=>{console.error(e);process.exitCode=1})
