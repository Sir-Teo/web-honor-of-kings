import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {changePracticeHero} from '../web/practice.js'
import {timingRule} from '../web/combo-timing.js'
import {comboTiers,skillCombos,startCombo,stepWindow} from '../web/skill-combos.js'

function setup(h=heroes[1]){
  const g=new Match(h,{auto:false},null,heroes,null,'Standard',null,heroes[0])
  const [p,e]=g.heroes
  const tick=(seconds=1/30)=>{for(let n=0;n<seconds*30;n++)g.tick(1/30)}
  tick()
  return {g,p,e,tick}
}

test('every drill can be performed at level four with normal cooldowns and real attack targeting',()=>{
  const failures=[]
  for(const h of heroes){
    assert.equal(skillCombos[h.id].length,comboTiers.length)
    for(const [tier,[steps,hint]] of skillCombos[h.id].entries()){
      assert.ok(hint)
      const {g,p,e,tick}=setup(h)
      assert.ok(startCombo(g,tier))
      const d=g.practice.drill
      for(const step of steps){
        const before=d.index
        for(let n=0;n<100&&before===d.index;n++){
          if(step==='A'){
            g.input.attack=true
            const dist=Math.hypot(e.x-p.x,e.y-p.y)
            if(n>2&&dist>p.range)g.input.move={x:(e.x-p.x)/dist,y:(e.y-p.y)/dist}
          }
          else if(step==='4')g.shadow(p)
          else g.cast(p,Number(step)-1)
          tick()
          g.input.attack=false
          g.input.move={x:0,y:0}
        }
        if(d.index!==before+1){
          failures.push(`${h.name} ${steps} at step ${before+1} (${step})`)
          break
        }
        tick(step==='4'?1.6:.55)
      }
      if(d.index===steps.length){
        assert.ok(g.practice.completedCombos.has(h.id+'-'+tier))
        tick(2)
        if(!g.practice.combo)failures.push(h.name+' '+steps+' dealt no damage')
      }
    }
  }
  assert.deepEqual(failures,[])
})

test('rejected spells, opponent actions and damage ticks cannot advance a chain',()=>{
  const {g,p,e,tick}=setup()
  assert.ok(startCombo(g,2))
  const d=g.practice.drill
  assert.ok(g.cast(e,1))
  assert.equal(d.index,0)
  assert.ok(g.cast(p,1))
  assert.equal(d.index,1)
  tick(1.2)
  assert.ok(e.hp<e.max)
  assert.equal(g.cast(p,1),false)
  assert.equal(d.index,1)
  assert.ok(g.cast(p,2))
  assert.equal(d.index,0)
  assert.equal(g.practice.completedCombos,undefined)
})

test('repeat, expiration and switching heroes preserve practice commands and separate completions',()=>{
  const {g,p,tick}=setup()
  assert.equal(startCombo(g,3),false)
  p.commonReady=60
  p.recoveryReady=45
  p.cd[1]=20
  p.mana=0
  startCombo(g,0,true)
  assert.equal(p.mana,p.maxMana)
  assert.equal(p.cd[1],0)
  const d=g.practice.drill
  g.cast(p,1)
  tick(.6)
  g.cast(p,0)
  assert.equal(d.index,2)
  assert.ok(p.cd[1]>g.time)
  tick(stepWindow+.1)
  assert.equal(d.index,0)
  assert.equal(p.cd[1],0)
  assert.equal(p.commonReady,60)
  assert.equal(p.recoveryReady,45)
  assert.equal(p.mana,p.maxMana)
  g.cast(p,0)
  tick(stepWindow+.1)
  g.cast(p,1)
  assert.equal(d.index,1)
  tick(stepWindow+.1)
  assert.equal(d.index,0)
  assert.ok(changePracticeHero(g,heroes[0],p.common))
  assert.equal(g.practice.drill,null)
  assert.deepEqual([...g.practice.completedCombos],['142-0'])
  assert.equal(startCombo(new Match(heroes[0]),0),false)
})

test('a one-off drill keeps normal cooldowns and its completion until stopped',()=>{
  const {g,p,tick}=setup()
  startCombo(g,0)
  g.cast(p,1)
  tick(.6)
  g.cast(p,0)
  tick(stepWindow+.1)
  assert.equal(g.practice.drill.index,2)
  assert.ok(p.cd[1]>g.time)
})

const byId=id=>heroes.find(h=>h.id===id)

function chain(id,tier,delays=[],walk=false,prepare=()=>{}){
  const s=setup(byId(id)),{g,p,tick}=s
  prepare(s)
  if(walk)g.input.move={x:Math.SQRT1_2,y:-Math.SQRT1_2}
  assert.ok(startCombo(g,tier))
  const d=g.practice.drill
  for(const [index,step] of [...d.steps].entries()){
    tick((delays[index]||0)/30)
    for(let i=0;i<120&&d.index===index;i++){
      if(step==='A')g.input.attack=true
      else g.cast(p,Number(step)-1)
      tick()
      g.input.attack=false
    }
    assert.equal(d.index,index+1)
  }
  assert.ok(g.practice.completedCombos.has(id+'-'+tier))
  return {...s,d}
}

test('all 14 timing goals are achievable with ordinary level-four inputs and no purchases',()=>{
  const timed=[]
  for(const h of heroes)for(const [i,[steps]] of skillCombos[h.id].entries()){
    const rule=timingRule(h.id,i)
    if(!rule)continue
    const {g,d,tick}=chain(h.id,i,h.id===152&&i===1?[0,0,22]:[],h.id===184)
    tick(2)
    const label=h.name+' '+steps
    assert.equal(d.timing.report.status,'Timed',label)
    assert.ok(d.timing.report.seconds>0,label)
    assert.equal(g.practice.timingResults.get(h.id+'-'+i),d.timing.report)
    timed.push(label)
  }
  assert.equal(timed.length,14)
})

test('frozen bonus coaching measures the impact, including early, late and multi-icicle attacks',()=>{
  for(const [delay,status] of [[0,'Early'],[22,'Timed'],[95,'Late']]){
    const {g,d,e,tick}=chain(152,1,[0,0,delay])
    assert.equal(d.timing.report.status,'Wait')
    assert.ok(!g.practice.timingResults?.has('152-1'),'a pending shot must not leave a permanent Wait')
    tick(1.4)
    const attack=g.practice.recentHits.find(h=>h.cause==='Basic attack')
    assert.equal(d.timing.report.status,status)
    const delta=status==='Early'?e.prisonAt-attack.at:Math.abs(e.prisonUntil-attack.at)
    assert.ok(Math.abs(d.timing.report.seconds-delta)<1e-7)
    const report=d.timing.report
    tick(1.2)
    g.attack(g.player,e)
    tick(1)
    assert.deepEqual(d.timing.report,report,'an incidental attack cannot repair the drill')
  }
  const {d,tick}=chain(152,1,[0,0,20],false,({p})=>{p.hits=2})
  tick(1)
  assert.equal(d.timing.report.status,'Timed')
})

test('a shield hit or lethal attack counts, but the expiry tick is already too late',()=>{
  const shielded=chain(152,1,[0,0,28],false,({e})=>{e.shield=8000;e.shieldUntil=10})
  shielded.tick(1)
  assert.equal(shielded.e.hp,shielded.e.max)
  assert.ok(shielded.e.shield<8000)
  assert.equal(shielded.d.timing.report.status,'Timed')
  const lethal=chain(152,1,[0,0,28])
  lethal.tick(.3)
  lethal.e.hp=1
  lethal.tick(.5)
  assert.equal(lethal.e.hp,0)
  assert.equal(lethal.d.timing.report.status,'Timed')
  const boundary=chain(152,1,[0,0,94])
  boundary.tick(1)
  assert.deepEqual(boundary.d.timing.report,{status:'Late',seconds:0})
})

test('reduced control, cleanses and guards change timing without revoking input completion',()=>{
  const normal=chain(152,1,[0,0,28])
  const boots=chain(152,1,[0,0,28],false,({e})=>{e.boots=1422})
  for(const {tick} of [normal,boots])tick(1)
  assert.ok(Math.abs(normal.d.timing.report.seconds-boots.d.timing.report.seconds-.625)<1e-7)
  const {g,e,d,tick}=chain(152,1,[0,0,28])
  tick(.3)
  assert.ok(e.prisonUntil>g.time)
  e.common='cleanse'
  g.useCommon(e)
  tick(1)
  assert.equal(d.timing.report.status,'Clear')
  for(const [field,status] of [['guard','Block'],['indomitable','Resist'],['shroud','Block']]){
    const {d,tick}=chain(109,0,[],false,({g,e})=>{
      if(field==='guard')g.practice.guard.add(e)
      else e[field]=5
    })
    tick(2)
    assert.equal(d.timing.report.status,status,field)
  }
})

test('the opening must belong to this attempt, the same hero and the same life',()=>{
  for(const [kind,expected] of Object.entries({split:'Split',restart:'Miss',miss:'Miss',life:'Reset',hidden:'Miss'})){
    const {g,p,e,tick}=setup(byId(152))
    startCombo(g,1)
    assert.ok(g.cast(p,0))
    tick(.4)
    assert.ok(g.cast(p,1,kind==='miss'?{x:-1,y:0,distance:6}:null))
    tick(.6)
    if(kind==='restart'){
      assert.ok(startCombo(g,1,true))
      assert.ok(g.cast(p,0))
      tick(.4)
      assert.ok(g.cast(p,1,{x:-1,y:0,distance:6}))
    }
    tick(1)
    if(kind==='life')e.life++
    if(kind==='hidden')g.concealed=v=>v===e
    const target=kind==='split'?g.makeHero(byId(109),1,1):e
    if(target!==e){
      Object.assign(target,{x:e.x,y:e.y,puppet:true})
      g.heroes.push(target)
      g.units.push(target)
    }
    g.attack(p,target)
    const d=g.practice.drill
    assert.equal(d.index,3)
    tick(2)
    assert.equal(d.timing.report.status,expected,kind)
  }
})

test('the countdown follows a real hit and a later attack can still succeed after an early beam pulse',()=>{
  const {g,p,tick}=setup(byId(109))
  startCombo(g,0,true)
  const d=g.practice.drill
  assert.ok(g.cast(p,1))
  tick(.2)
  assert.equal(d.timing.until,0)
  tick(.6)
  assert.equal(d.timing.until,g.heroes[1].charmEnd)
  assert.ok(d.timing.until>g.time)
  assert.ok(g.cast(p,0))
  tick(.8)
  const report=d.timing.report
  assert.equal(report.status,'Timed')
  tick(stepWindow)
  assert.equal(d.index,0)
  assert.ok(!d.timing)
  assert.deepEqual(g.practice.timingResults.get('109-0'),report)
  const beam=chain(142,1)
  beam.tick(.5)
  assert.equal(beam.d.timing.report.status,'Early')
  beam.tick()
  assert.equal(beam.d.timing.report.status,'Timed')
})
