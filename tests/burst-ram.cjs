const replay=require('./dash-replay.cjs')
const assert=require('node:assert/strict')
const {ram,trail}=require('../web/assets/lian-po.json')
const clip=require('../web/assets/105-spell1.json')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,`${a} vs ${b}`)

replay({row:4,clip:'Spell1',effect:'slam'},async(p,touch,width)=>{
  if(touch)await p.tap('.spell.s0')
  else{
    await p.mouse.move(990,360)
    await p.keyboard.press('q')
  }
  const sample=async(start,end)=>p.evaluate(({ram,trail,start,end})=>{
    const u=game.player,e=game.heroes[5]
    const hip=Object.values(actor.bones).find(b=>b.name==='Bip001')
    const mesh=name=>skillScene.children.find(m=>m.visible&&m.name===name)
    const frames=[]
    for(let i=start;i<=end;i++){
      drawAt(i?1/120:.0000001)
      frames.push({x:u.x,actor:actor.position.x,cam:view.cameraCenter().x,hip:hip.position.z,
        shield:mesh(ram)?.position.x,trail:mesh(trail)?.position.x,glow:mesh('glow (1)')?.position.x,
        hit:e.launchedUntil>game.time,active:!!u.sweepDash})
    }
    return frames
  },{ram:ram.name,trail:trail.name,start,end})
  const frames=await sample(0,16)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/burst-ram-'+width+'.jpg'})
  frames.push(...await sample(17,48))
  for(const [i,f] of frames.entries()){
    const tick=Math.floor(i/4),x=50+Math.min(5,14*i/120)
    near(f.x,50+Math.min(5,14*tick/30))
    near(f.actor,x)
    near(f.cam,x)
    const frame=27*i/48,n=Math.floor(frame),s=frame-n
    near(f.hip,clip.rows[n][139]*(1-s)+clip.rows[n+1][139]*s)
    assert.equal(f.hit,tick>=2)
    assert.equal(f.active,tick<12)
    if(i>0&&i<33)near(f.shield,x)
    if(i>=8)near(f.trail,(50+x)/2)
    if(i>0)near(f.glow,x)
  }
  const tail=await p.evaluate(()=>{
    const x=game.player.x
    drawAt(.14)
    const liveEffects=()=>skillScene.children.filter(m=>m.visible).map(m=>m.name)
    const after=liveEffects()
    drawAt(.14);drawAt(.14)
    return {x,after,done:liveEffects()}
  })
  near(tail.x,55)
  assert.ok(!tail.after.includes(ram.name)&&tail.after.includes(trail.name)&&tail.after.includes('glow (1)'))
  assert.ok(!tail.done.includes(trail.name)&&!tail.done.includes('glow (1)'))
}).catch(e=>{console.error(e);process.exitCode=1})
