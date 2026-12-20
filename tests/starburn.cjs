const replay=require('./dash-replay.cjs')
const assert=require('node:assert/strict')
const {rush}=require('../web/assets/spears.json')
const near=(a,b,i)=>assert.ok(Math.abs(a-b)<1e-4,`sample ${i} · ${a} vs ${b}`)
const point=t=>50+10*Math.max(0,Math.min(1,t/.16,(.85-t)/.2))

replay({row:5,clip:'Spell3_1',effect:'spear'},async(p,touch,width)=>{
  await p.evaluate(()=>{game.heroes[5].x=55})
  const cast=async()=>{
    if(touch)await p.tap('.spell.s2')
    else{
      await p.mouse.move(990,360)
      await p.keyboard.press('r')
    }
  }
  await cast()
  const sample=n=>p.evaluate(({n,name})=>{
    const u=game.player,e=game.heroes[5],frames=[]
    const start=u.yingCast.start
    for(let i=0;i<n;i++){
      drawAt(window.started?1/120:1e-7)
      window.started=true
      const trail=skillScene.children.find(m=>m.visible&&m.name===name)
      const blades=skillScene.children.filter(m=>m.visible&&m.name.startsWith('Knife_van_01'))
      const flash=skillScene.children.some(m=>m.visible&&m.name==='xd_va_01b')
      frames.push({t:game.time-start,x:u.x,actor:actor.position.x,cam:view.cameraCenter().x,clip:actor.last,
        trail:trail?.position.x,hit:e.hp<e.max,launched:e.launchedUntil>game.time,
        guard:u.starGuard>game.time,stabs:u.star?.stabs,blades:blades.length,flash})
    }
    return frames
  },{n,name:rush.name})
  const frames=[]
  for(const end of [12,42,90,109]){
    frames.push(...await sample(end-frames.length))
    if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'star-'+width+'-'+end+'.jpg'})
  }
  for(const [i,f] of frames.entries()){
    const age=i/120
    near(f.t,Math.floor(i/4)/30,i)
    near(f.x,point(f.t),i)
    near(f.actor,point(age),i)
    near(f.cam,point(age),i)
    if(age<.16||age>=.67&&age<.85)near(f.trail,point(age),i)
    if(f.t<.85){
      assert.equal(f.clip,'Spell3_1')
      assert.equal(f.stabs,[.16,.31,.46,.61].filter(t=>t<=f.t+1e-8).length)
    }
    assert.equal(f.guard,f.t<.85)
    if(i===9)assert.equal(f.blades,1)
    if(i===24||i===48)assert.equal(f.blades,3)
    if(i===24||i===78)assert.ok(f.flash)
    if(i===48||i===108)assert.ok(!f.flash)
    if(i===108)assert.equal(f.blades,0)
    assert.equal(f.hit,f.t>=.08)
    if(i===16||i===96)assert.ok(f.launched)
    if(i===68)assert.ok(!f.launched)
  }
  await cast()
  await p.evaluate(()=>drawAt(.001))
  assert.equal(await p.evaluate(()=>actor.last),'Spell3_2')
}).catch(e=>{console.error(e);process.exitCode=1})
