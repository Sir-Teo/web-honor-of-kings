import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {changePracticeHero} from '../web/practice.js'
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
