// Replay the same skill inputs on the real HUD. Advance the actual simulation
// at 30 Hz, independent of the browser's rendering frequency or loading times.
const checkRecovery=require('./check-recovery.cjs')
const assert=require('node:assert/strict')
const {mkdirSync,writeFileSync}=require('node:fs')

let reference
async function fixedDraft(p){
  await p.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[114,110,118,129,153],[123,152,174,184,142]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
}

checkRecovery('Liu Shan',async({p,cast,step,touch,width,press})=>{
  await p.evaluate(async()=>{
    const {refreshGear}=await import('./equipment.js')
    const u=g.player,v=g.heroes[5],begin=g.time
    refreshGear(u)
    Object.assign(v,{x:53,y:50})
    const tick=()=>Math.round((g.time-begin)*30)
    const left=end=>Math.max(0,Math.round((end-g.time)*30)||0)
    const at=u=>[u.x,u.y].map(x=>+x.toFixed(4))
    window.trace={heroes:[u.hero.id,v.hero.id],sounds:[],frames:[]}
    const sound=g.onSound
    g.onSound=(key,...args)=>{
      trace.sounds.push({tick:tick(),key})
      sound?.(key,...args)
    }
    window.recordTick=()=>trace.frames.push({
      tick:tick(),player:at(u),target:at(v),action:u.action,lock:left(u.busy),
      cooldowns:u.cd.map(left),mana:u.mana,shield:u.shield,
      targetHp:+v.hp.toFixed(3),stun:left(v.stun),launch:left(v.launchedUntil),
      slow:left(v.mechSlow),spin:u.mechSpin?.count??0
    })
    recordTick()
  })
  await cast(1)
  await step(8)
  assert.equal(await p.evaluate(()=>g.heroes[5].hp),12000)
  await step(1)
  assert.ok(await p.evaluate(()=>matchesPose('Spell2',14/30)&&g.heroes[5].stun>g.time))
  const capture=async label=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/replay-'+width+'-'+label+'.jpg'})
  }
  await capture('claw')
  await step(16)
  await cast(0,'Spell1_start')
  await step(21)
  await p.evaluate(()=>window.expectAttack=true)
  if(touch)await press('#attack')
  else await p.keyboard.press('Space')
  await p.waitForFunction(()=>g.player.mechJump)
  await step(14)
  assert.ok(await p.evaluate(()=>g.player.mechJump&&!g.heroes[5].launchedUntil))
  await step(1)
  assert.ok(await p.evaluate(()=>matchesPose('Spell1_atk',20/30)&&g.heroes[5].launchedUntil>g.time))
  await capture('slam')
  await step(18)
  if(touch)await press('.spell.s2')
  else await p.keyboard.press('r')
  await p.waitForFunction(()=>g.player.mechSpin)
  for(let i=0;i<6;i++){
    await step(i?15:18)
    if(i===1)await capture('spin')
  }
  await step(15)
  assert.ok(await p.evaluate(()=>!g.player.mechSpin))
  const trace=await p.evaluate(()=>window.trace)
  const hits=trace.frames.filter((f,i)=>i&&f.targetHp<trace.frames[i-1].targetHp).map(f=>f.tick)
  const engine=p.context().browser().browserType().name()
  mkdirSync('.work',{recursive:true})
  writeFileSync('.work/combat-'+engine+'-'+width+'.json',JSON.stringify(trace,null,2)+'\n')
  assert.deepEqual(trace.heroes,[114,123])
  assert.deepEqual(hits,[9,62,98,113,128,143,158,173])
  assert.deepEqual(trace.frames.filter(f=>f.slow===15).map(f=>f.tick),[98,128,158])
  assert.ok(trace.sounds.some(s=>s.key==='114-attack'&&s.tick===47))
  if(reference){
    assert.deepEqual(trace.sounds,reference.sounds)
    for(const f of trace.frames)assert.deepEqual(f,reference.frames[f.tick],'diverged at tick '+f.tick)
  }else reference=trace
  console.log(engine,width,trace.frames.length,'ticks, impacts',hits.join(','))
},fixedDraft).catch(e=>{console.error(e);process.exitCode=1})
