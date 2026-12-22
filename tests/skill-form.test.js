import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {skillForm,skillTitle} from '../web/skill-form.js'
import {skillSummary} from '../web/skill-details.js'
import {skillReport} from '../web/skill-report.js'
import {castInstructions} from '../web/match-keys.js'

function cast(id,slot=2){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false}),u=g.player
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],level:4})
  assert.ok(g.cast(u,slot,{x:1,y:0}))
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  const form=()=>skillForm(u,slot,g.time)
  const summary=()=>skillSummary(g,slot)
  const report=()=>skillReport(g,'qer'[slot])
  return {g,u,step,form,summary,report}
}

test('Starburn switches both its report and damage at the start of the return',()=>{
  const {u,step,form,summary,report}=cast(538)
  assert.equal(form(),undefined)
  step(18)
  u.mana=0
  assert.equal(form().mode,'circle')
  assert.equal(report().name,'Roaring Sun · Spin')
  assert.equal(report().image,'assets/skills/538-2-circle.png')
  assert.match(summary(),/Recast · 0 MP · 0.5s left · 120 damage · 50 per burn tick/)
  step(24)
  assert.equal(form().mode,'sweep')
  assert.equal(report().name,'Roaring Sun · Sweep')
  assert.equal(report().image,'assets/skills/538-2-sweep.png')
  assert.match(summary(),/Recast · 0 MP · 2.6s left · 180 damage/)
  step(78)
  assert.equal(form(),undefined)
  assert.match(summary(),/80 MP/)
  assert.equal(report().name,'Starburn')
  assert.equal(report().image,'assets/skills/538-2.png')
  assert.match(report().state,/s$/)
})

test('Burst reports the remaining arrows and their original damage after a build change',()=>{
  const {g,u,step,summary,report}=cast(110)
  step(42)
  u.mana=0
  assert.equal(report().name,'Wings of Judgment · Burst')
  assert.equal(report().state,'Active')
  const left=u.volley.left
  u.magic=500
  assert.match(summary(),/Recast · 0 MP · 4.0s left · 78 arrows left · 54 per arrow/)
  step(9)
  assert.ok(u.volley.left<left)
  assert.ok(summary().includes(u.volley.left+' arrows left · 54 per arrow'))
  assert.ok(g.cast(u,2))
  assert.equal(report().name,'Wings of Judgment')
  assert.match(summary(),/100 MP/)
})

test('Angela can stop the beam without repaying its mana cost or restarting the shield',()=>{
  const {g,u,form,step,summary,report}=cast(142)
  assert.equal(form(),undefined)
  step(21)
  const prompt=settings=>castInstructions(settings,142,2,'C',form().action)
  assert.equal(prompt({quickCast:true}),'Press C to stop the beam')
  assert.equal(prompt({clickCast:true}),'Press C · Left-click to stop the beam')
  assert.equal(prompt({}),'Release C to stop the beam')
  const shield=u.shieldUntil
  u.mana=0
  assert.equal(skillTitle(u.hero,2,form()),'Stop Blazing Brilliance')
  assert.match(summary(),/Recast · 0 MP · 2.6s left/)
  assert.equal(report().name,'Blazing Brilliance')
  assert.equal(report().state,'Active')
  assert.ok(g.cast(u,2))
  assert.equal(u.shieldUntil,shield)
  assert.equal(form(),undefined)
  assert.match(summary(),/90 MP/)
})

test('Legacy artwork and Resolve eligibility change independently of the base cooldown',()=>{
  const {g,u,form,step,summary,report}=cast(537,0)
  step(9)
  const cooldown=u.cd[0]
  u.legacyUntil=5
  assert.equal(report().name,'Thunderblaze · Legacy')
  assert.equal(report().image,'assets/skills/537-0-legacy.png')
  assert.equal(form().mode,undefined)
  u.resolve=6
  assert.equal(report().state,'Free cast')
  assert.match(summary(),/Free cast · 6 Resolve .*Original cooldown/)
  assert.equal(report().image,'assets/skills/537-0-legacy.png')
  u.legacyUntil=g.time
  assert.equal(report().name,'Thunderblaze')
  assert.equal(report().image,'assets/skills/537-0.png')
  assert.equal(report().state,'Free cast')
  assert.ok(g.cast(u,0,{x:1,y:0}))
  assert.equal(u.resolve,0)
  assert.equal(u.cd[0],cooldown)
  assert.equal(form(),undefined)
})
