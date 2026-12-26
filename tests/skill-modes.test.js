import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape,indicatorSlot} from '../web/aim.js'
import {attackControls} from '../web/assets/attack-controls.js'
import {wheelControls} from '../web/assets/wheel-controls.js'
import {restoreSettings} from '../web/settings.js'
import {movedFromPress,wheelStart} from '../web/skill-wheel.js'
import {requestSkill,advanceSkill} from '../web/skill-buffer.js'
import {castAreas} from '../web/ground-aim.js'
import {skillRing} from '../web/skill-indicators.js'
import {lockRange} from '../web/targeting.js'

const east={x:1,y:0,fraction:1}
function arena(id,settings={}){
  const g=new Match(heroes.find(h=>h.id===id),restoreSettings(settings))
  const p=g.player,[left,right,other]=g.heroes.slice(5)
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(p,{x:50,y:50,ranks:[1,1,1],face:{x:0,y:1}})
  const place=(e,x,y=0)=>Object.assign(e,{x:p.x+x,y:p.y+y,revealed:100})
  const tick=(n=1)=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,p,left,right,other,place,tick}
}

test('the APK indicator list intersects this roster at two skills and both settings preserve their own defaults',()=>{
  const {indicator}=wheelControls
  const available=heroes.filter(h=>indicator.heroes.includes(h.id)).map(h=>h.id).sort()
  assert.deepEqual(available,[109,174])
  assert.deepEqual(heroes.filter(h=>indicatorSlot(h.id)!=null).map(h=>h.id).sort(),available)
  assert.deepEqual([indicator.halfWidth,indicator.cursor],[3.2175,.645])
  assert.equal(indicator.slider.travel,120)
  assert.equal(attackControls.buffer.skillFace,78)
  const s=restoreSettings({skillIndicator:'bad',noTarget:false,skillBuffer:11,precisionBuffer:3.34})
  assert.equal(s.skillIndicator,'precise')
  assert.equal(s.noTarget,'move')
  assert.equal(s.precisionBuffer,3.3)
  assert.equal(s.skillBuffer,8)
  assert.equal(restoreSettings({skillBuffer:-3}).skillBuffer,3)
  assert.equal(restoreSettings({skillBuffer:NaN}).skillBuffer,5)
})

test('returning to the skill buffer restores smart targeting at the button center or original contact',()=>{
  const event=x=>({clientX:x,clientY:50})
  for(const origin of ['fixed','finger']){
    const start=wheelStart(event(75),{left:20,top:20,width:60,height:60},origin)
    assert.equal(movedFromPress(event(200),start,8),true)
    assert.equal(movedFromPress(event(85),start,8),false)
    assert.equal(movedFromPress(event(85),start,3),true)
    assert.equal(movedFromPress(event(50),start,5),origin==='finger')
    assert.equal(movedFromPress(event(75),start,3),false)
  }
})

for(const id of [105,123]){
  test(id+' placement ultimate obeys empty tap policy, with no queued cast or payment on cancel',()=>{
    const {g,p,right,place}=arena(id,{noTarget:'cancel'})
    const start=p.mana
    assert.equal(requestSkill(g,2),false)
    assert.equal(p.mana,start)
    assert.equal(p.cd[2],0)
    p.stun=.2
    assert.equal(requestSkill(g,2),false)
    assert.equal(g.input.bufferedSkill,null)
    p.stun=0
    g.input.move={x:-3,y:-4}
    g.settings.noTarget='move'
    const action=g.resolveCast(p,2)
    assert.deepEqual(action.v,{x:-.6,y:-.8})
    assert.equal(action.range,shape(p.hero,2).reach)
    g.input.move={x:0,y:0}
    assert.deepEqual(g.resolveCast(p,2).v,p.face)
    g.settings.noTarget='cancel'
    place(right,4)
    assert.ok(g.resolveCast(p,2).target===right)
    right.hp=0
    assert.ok(requestSkill(g,2,east))
    assert.ok(p.cd[2]>0)
  })
}
for(const [id,slot] of [[109,1],[174,2]]){
  test(id+' fan ranks by center line, filters invalid units and preserves explicit portrait selection',()=>{
    const {g,p,left,right,other,place}=arena(id,{skillIndicator:'fan'})
    const reach=shape(p.hero,slot).reach
    place(left,3,1)
    place(right,reach-.5,.2)
    place(other,-1)
    const pick=()=>g.resolveCast(p,slot,east)
    const preview=pick()
    assert.ok(preview.target===right)
    assert.ok(g.resolveCast(p,slot).target===other)
    assert.ok(g.resolveCast(p,slot,east,left).target===left)
    Object.assign(g.input,{preview:east,shape:shape(p.hero,slot),skillIndicator:preview.indicator})
    const [mark]=castAreas(g)
    assert.deepEqual([mark.name,mark.radius,mark.angle],['sector90',reach,0])
    right.invulnerable=2
    place(left,3,3)
    assert.ok(pick().target===left)
    left.y+=.01
    assert.ok(pick().error)
    g.input.castError=pick().error
    assert.equal(skillRing(g).kind,'error')
    assert.equal(castAreas(g)[0].name,'sector90')
    g.input.cancel=true
    assert.equal(castAreas(g),undefined)
    right.invulnerable=0
    place(right,reach+.01)
    assert.ok(pick().error)
    assert.equal(g.cast(p,slot,east),false)
    assert.ok(!g.input.order)
  })

  test(id+' crosshair chooses by cursor distance inside the strip, matching touch and mouse',()=>{
    const {g,p,left,right,other,place}=arena(id)
    const pick=d=>g.resolveCast(p,slot,{x:1,y:0,distance:d})
    place(left,2)
    place(right,7,1)
    place(other,8,3.3)
    assert.ok(pick(2).target===left)
    assert.ok(pick(8).target===right)
    assert.ok(g.resolveCast(p,slot,{...east,fraction:.5}).target===right)
    assert.equal(pick(100).indicator.distance,lockRange)
    place(left,-2)
    place(right,lockRange+.01)
    assert.ok(pick(8).error)
    const minion=g.add(1,'minion',{x:58,y:50},1000,5,1)
    if(id===109)assert.ok(pick(8).target===minion)
    else assert.ok(pick(8).error)
  })

  for(const mode of ['fan','precise']){
    test(id+' '+mode+' retains one highlighted enemy through a short stun',()=>{
      const {g,p,left,right,place}=arena(id,{skillIndicator:mode})
      place(left,5,.2)
      const gesture={x:1,y:0,distance:5}
      p.stun=.1
      const before=p.mana
      assert.ok(requestSkill(g,slot,gesture))
      assert.ok(g.input.bufferedSkill?.selection.target===left)
      place(right,5)
      assert.ok(g.resolveCast(p,slot,gesture).target===right)
      g.time=.1
      advanceSkill(g)
      assert.ok((p.vault?.target??g.dajiShots[0]?.target)===left)
      assert.equal(p.mana,before-p.hero.cost[slot])
      assert.ok(!g.input.order&&!g.input.bufferedSkill)
    })
    test(id+' '+mode+' cancels a queued drag on a missing, hidden or respawned target',()=>{
      for(const cause of ['empty','life','hidden','behind','immune']){
        const {g,p,left,right,place}=arena(id,{skillIndicator:mode})
        const mana=p.mana
        const gesture={x:1,y:0,distance:4}
        p.stun=.1
        if(cause!=='empty')place(left,4)
        assert.equal(requestSkill(g,slot,gesture),cause!=='empty')
        if(cause==='life')left.life++
        if(cause==='hidden'){left.revealed=0;left.hiddenUntil=5}
        if(cause==='behind')place(left,-4)
        if(cause==='immune')left.invulnerable=5
        place(right,4)
        g.time=.1
        advanceSkill(g)
        assert.equal(p.cd[slot],0,cause)
        assert.equal(p.mana,mana,cause)
        assert.ok(!g.input.order&&!g.input.bufferedSkill,cause)
      }
    })
  }

  test(id+' pursuit spends once on arrival and never switches to a closer enemy',()=>{
    const {g,p,left,right,place,tick}=arena(id)
    const reach=shape(p.hero,slot).reach
    place(right,reach+2)
    place(left,2)
    const mana=p.mana
    assert.ok(g.cast(p,slot,east))
    assert.ok(g.input.order?.target===right)
    assert.equal(p.cd[slot],0)
    assert.equal(p.mana,mana)
    place(left,reach)
    for(let i=0;i<60&&g.input.order;i++)tick()
    assert.ok(p.x>51)
    assert.ok(p.cd[slot]>g.time)
    assert.equal(p.mana,mana-p.hero.cost[slot])
    assert.ok(!g.input.order)
    assert.ok((id===109?g.dajiShots[0]?.target:p.vault?.target)===right)
  })

  test(id+' pursuit cancels on lost vision, new life, range, control or an overriding command',()=>{
    for(const cancel of ['hidden','life','far','move','attack','stun','stop','skill']){
      const {g,p,right,place,tick}=arena(id)
      place(right,15)
      assert.ok(requestSkill(g,slot,east))
      if(cancel==='hidden'){right.revealed=0;right.hiddenUntil=5}
      if(cancel==='life')right.life++
      if(cancel==='far')place(right,17)
      if(cancel==='move')g.input.move.x=-1
      if(cancel==='attack')g.input.attack=true
      if(cancel==='stun')p.stun=.9
      if(cancel==='stop')g.stopAttacks()
      if(cancel==='skill')requestSkill(g,0,east)
      tick(cancel==='stun'?18:1)
      assert.ok(!g.input.order,cancel)
      assert.equal(p.cd[slot],0)
    }
  })
}

test('Move to cast drops a temporarily lost target during control without revealing it or spending resources',()=>{
  for(const [id,slot] of [[109,1],[174,2]])for(const event of ['hidden','range','immune','life']){
    const {g,p,right,place,tick}=arena(id)
    place(right,15)
    const mana=p.mana
    assert.ok(requestSkill(g,slot,east))
    assert.equal(g.input.order.target,right)
    p.stun=.3
    if(event==='range')place(right,17)
    if(event==='immune')right.invulnerable=.1
    if(event==='life')right.life++
    if(event==='hidden'){
      place(right,19)
      Object.assign(right,{revealed:0,hiddenUntil:.1,invulnerable:.1})
    }
    tick()
    assert.equal(g.input.order,null)
    const expected={hidden:'Target lost',range:'Out of range',immune:'Target immune'}[event]
    if(expected)assert.equal(g.pursuitHint.text,expected+' · Cast canceled')
    else assert.ok(!g.pursuitHint)
    place(right,4)
    tick(16)
    assert.equal(p.cd[slot],0)
    assert.equal(p.mana,mana)
    assert.equal(p.x,50)
  }
})
