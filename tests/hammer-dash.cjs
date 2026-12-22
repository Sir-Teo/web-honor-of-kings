const replay=require('./dash-replay.cjs')
const assert=require('node:assert/strict')
const {dash,sweep}=require('../web/assets/wuyan.json')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,`${a} vs ${b}`)

replay({row:14,clip:'Spell3_1',effect:'hammer'},async(p,touch,width)=>{
  if(touch)await p.tap('.spell.s0')
  else{
    await p.mouse.move(990,360)
    await p.keyboard.press('q')
  }
  const sample=(count,reset=false)=>p.evaluate(({count,reset,dash,sweep})=>{
    const u=game.player,e=game.heroes[5]
    if(reset){
      Object.assign(u,{x:50,y:48})
      u.cd[0]=0
      game.cast(u,2,{x:1,y:0})
      game.cast(u,0,{x:1,y:0})
      align()
    }
    const mesh=name=>skillScene.children.find(m=>m.visible&&m.name===name)
    const frames=[]
    for(let i=0;i<=count;i++){
      drawAt(i?1/120:.0000001)
      const trail=mesh(dash),ring=mesh(sweep)
      frames.push({x:u.x,actor:actor.position.x,cam:view.cameraCenter().x,clip:actor.last,
        trail:trail?.position.x,alpha:trail?.material.opacity,phase:ring?.rotation.y,
        blue:trail?.material.color.b,size:trail?.scale.x,
        spin:ring?.position.x,hit:e.hp<e.max,pulses:u.hurricane?.count})
    }
    return frames
  },{count,reset,dash:dash.name,sweep:sweep.name})
  for(const spinning of [false,true]){
    const span=120*(spinning?.4:.264),count=Math.ceil(span)
    const frames=await sample(count,spinning)
    for(const [i,f] of frames.entries()){
      const x=50+3.5*Math.min(1,i/span)
      near(f.x,50+3.5*Math.min(1,Math.floor(i/4)*4/span))
      near(f.actor,x)
      near(f.cam,x)
      if(i<count){
        near(f.trail,x)
        near(f.alpha,46/255*(1-i/span))
        near(f.size,33)
        if(i===0)near(f.blue,227/255)
        if(i/count>.53)near(f.blue,31/255)
        assert.equal(f.clip,spinning?'Spell3_1':'Spell1')
      }
      if(spinning){
        near(f.phase,Math.PI/2+Math.PI*2*i/count)
        near(f.spin,x)
        assert.equal(f.pulses,i===count?1:0)
      }
      assert.equal(f.hit,spinning&&i===count)
    }
    if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'dash'+Number(spinning)+'-'+width+'.jpg'})
  }
}).catch(e=>{console.error(e);process.exitCode=1})
