import test from 'node:test'
import assert from 'node:assert/strict'
import {finishGuide} from '../web/counter-risk.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {executeMarker,executePreview,executeTargets,hitOutcome,shieldTotal,smitePreview} from '../web/common.js'
import {combatSpell,secureObjective,stealSpeed} from '../web/bot-common.js'
import {practiceCommand} from '../web/practice.js'
import {indexOf,refreshGear} from '../web/equipment.js'

const hero=id=>heroes.find(h=>h.id===id)
function duel(common='execute',caster=166){
  const g=new Match(hero(caster)),p=g.player,v=g.heroes[5]
  g.time=60
  Object.assign(p,{x:50,y:50,common,level:1,magic:0,ranks:[1,1,1]})
  if(common==='smite'){
    p.bag=[indexOf(1511)]
    refreshGear(p)
  }
  Object.assign(v,{x:53,y:50,hp:200,max:2000,shield:0,enlightenment:0})
  const aim={smiteUnit:v}
  const preview=()=>common==='execute'?executePreview(g,v):smitePreview(g,p,aim)
  return {g,p,v,preview,cast:()=>g.useCommon(p,aim)}
}

for(const key of ['execute','smite']){
  test(key+' previews shield consumption, HP and killing blows exactly without spending protections',()=>{
    for(const hp of [1,85,200,280,450,999])for(const shield of [0,14,88,150,450]){
      const {g,p,v,preview,cast}=duel(key)
      Object.assign(v,{hp,shield:shield/2,shieldUntil:62,rescue:shield/2,rescueUntil:62,veil:900,
        lightShield:400,lightUntil:60,immune:62})
      const hit=preview()
      assert.deepEqual(preview(),hit)
      assert.equal(v.hp,hp)
      assert.equal(shieldTotal(v,g.time),shield)
      assert.equal(hit.absorbed,Math.min(hit.damage,shield))
      assert.ok(cast())
      assert.ok(Math.abs(hit.remaining-v.hp)<1e-7)
      assert.equal(hit.lethal,!!p.kills)
      if(v.hp){
        assert.equal(v.veil,900)
        assert.ok(Math.abs(shieldTotal(v,g.time)-(shield-hit.absorbed))<1e-7)
      }
      if(shield>=hit.damage)assert.equal(hitOutcome(hit),'Shielded')
      if(hit.lethal)assert.equal(hitOutcome(hit),'KO')
      if(key==='execute')assert.equal(p.commonDuration,hit.lethal?6:60)
    }
  })

  test(key+' distinguishes Destiny, a revive and exhausted protection in actual resolution order',()=>{
    for(const [ready,revives,expected] of [[0,0,'Destiny'],[90,0,'Revive'],[90,2,'KO']]){
      const {p,v,preview,cast}=duel(key)
      v.bag=[indexOf(1337),indexOf(1127)]
      refreshGear(v)
      Object.assign(v,{curtainReady:ready,revives,hp:55})
      const hit=preview()
      assert.equal(hitOutcome(hit),expected)
      assert.equal(v.curtainReady,ready)
      assert.equal(v.revives,revives)
      assert.ok(cast())
      assert.equal(v.hp,hit.remaining)
      assert.equal(!!v.sanctuary,expected==='Revive')
      assert.equal(hit.lethal,!!p.kills)
      if(key==='execute')assert.equal(p.commonDuration,expected==='KO'?6:60)
    }
  })

  test(key+' includes a frozen target bonus once and rounds surviving fractional HP up',()=>{
    const {g,v,preview,cast}=duel(key,152)
    Object.assign(v,{frozen:61,hp:420.25})
    const hit=preview()
    assert.equal(hit.damage,(key==='smite'?200:.16*(2000-v.hp))+150)
    assert.equal(hitOutcome(hit),Math.ceil(v.hp-hit.damage)+' HP left')
    assert.ok(cast())
    assert.equal(v.hp,hit.remaining)
    assert.equal(g.time,60)
  })
}

test('a guarded practice target cannot trigger an Execute glow or a bot cast',()=>{
  const g=new Match(hero(166),{},null,heroes,null,'Standard',null,hero(169))
  const [p,v]=g.heroes
  Object.assign(p,{x:50,y:50,common:'execute'})
  Object.assign(v,{x:53,y:50,hp:100})
  practiceCommand(g,v,'guard')
  assert.equal(executeMarker(g,v),null)
  assert.equal(hitOutcome(executeTargets(g)[0]),'Guarded')
  assert.equal(combatSpell(g,p),false)
  assert.equal(p.commonReady,0)
  assert.ok(g.useCommon(p))
  assert.equal(v.hp,100)
  assert.equal(p.commonDuration,60)
  assert.equal(g.practice.recentHits.at(-1).result,'guard')
  practiceCommand(g,v,'guard')
  p.commonReady=0
  assert.ok(executeMarker(g,v).lethal)
})

test('Execute distinguishes the bar breakpoint from an available target, including a fully shielding hit',()=>{
  const {g,p,v}=duel()
  v.x=55.001
  assert.ok(executeMarker(g,v).limit>0)
  assert.equal(executeMarker(g,v).lethal,false)
  assert.deepEqual(executeTargets(g),[])
  v.x=55
  v.shield=400
  assert.equal(executeMarker(g,v),null)
  assert.equal(hitOutcome(executeTargets(g)[0]),'Shielded')
  v.shield=0
  v.untargetableUntil=61
  assert.equal(executeMarker(g,v),null)
  assert.deepEqual(executeTargets(g),[])
  assert.equal(combatSpell(g,p),false)
  assert.equal(g.useCommon(p),false)
  g.time=61
  assert.equal(executeTargets(g)[0].lethal,true)
  assert.ok(combatSpell(g,p))
  assert.equal(v.hp,0)
})

test('only visible injured enemies enter the Execute readout, while blind damage and refunds still resolve',()=>{
  const {g,p,v}=duel()
  const [other,hidden,immune,healthy]=g.heroes.slice(6)
  for(const h of [other,hidden,immune,healthy])Object.assign(h,{x:53,y:50,max:2000,hp:10,shield:0})
  other.defenseItems=new Set([1337])
  hidden.hiddenUntil=62
  immune.invulnerable=62
  healthy.hp=healthy.max
  v.hp=500
  Object.assign(p,{boots:1423,level:15})
  const hits=executeTargets(g)
  assert.deepEqual(hits.map(h=>h.target.hero.id),[v.hero.id,other.hero.id])
  assert.deepEqual(hits.map(hitOutcome),['260 HP left','Revive'])
  assert.ok(g.useCommon(p))
  assert.equal(v.hp,260)
  assert.ok(other.sanctuary)
  assert.equal(hidden.hp,0)
  assert.equal(immune.hp,10)
  assert.equal(healthy.hp,healthy.max)
  assert.ok(Math.abs(p.commonDuration-4.8)<1e-7)
  assert.deepEqual(executeTargets(g),[])
})

function reflectScene(key,caster=166){
  const scene=duel(key,caster),{g,p,v}=scene
  g.wave=Infinity
  g.bot=g.playerActions=g.defend=()=>{}
  g.sample=()=>assert.fail('a preview rolled a passive')
  Object.assign(v,{hp:160,counterUntil:63,iceArmor:true})
  const guide=()=>finishGuide(g,key==='execute'?executeTargets(g):[scene.preview()])
  const returns=[]
  const hurt=g.hurt
  g.hurt=function(...args){
    const hp=p.hp
    const dealt=hurt.apply(this,args)
    if(args[6]==='Countersiege')returns.push(hp-p.hp)
    return dealt
  }
  function resolve(roll=false){
    g.sample=()=>roll
    assert.ok(scene.cast())
    g.tick(1/30)
    return returns.reduce((sum,n)=>sum+n,0)
  }
  return {...scene,guide,resolve,returns}
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)

for(const key of ['execute','smite']){
  test(key+' leaves Sling available and does not trigger Ice Armor through the mark',()=>{
    for(const condition of ['active','immunity','expired','spent','old life','cooldown','survive']){
      const {p,v,preview,guide,resolve}=reflectScene(key,153)
      if(condition==='survive')v.hp=1500
      v.dagger={owner:p,life:p.life,until:63,heal:100,triggered:false}
      if(condition==='immunity')v.indomitable=61
      if(condition==='expired')v.dagger.until=60
      if(condition==='spent')v.dagger.triggered=true
      if(condition==='old life')v.dagger.life--
      v.iceReady=condition==='cooldown'?61:60
      const hit=preview(),{risk}=guide()
      const mark=v.dagger
      assert.equal(hit.lethal,condition!=='survive',condition)
      assert.equal(hit.iceGrant,undefined)
      if(key==='execute')near(hit.limit,320/1.16)
      assert.equal(mark.triggered,condition==='spent')
      near(resolve(),risk?.loss??0)
      near(v.hp,hit.remaining)
      assert.equal(mark.triggered,condition==='spent')
      if(v.hp){
        assert.equal(v.dagger,mark)
        assert.ok(!v.iceBarrier&&!v.stun)
      }
    }
  })

  test(key+' forecasts both petrification outcomes and their reflected damage without a roll',()=>{
    for(const roll of [true,false]){
      const {v,p,guide,resolve}=reflectScene(key,117)
      p.hp=35
      const {hits:[hit],risk,warning,danger}=guide()
      assert.ok(danger&&risk.possibleKO&&!risk.lethal)
      assert.equal(warning,'Reflect · KO risk')
      assert.equal(hitOutcome(hit),'KO possible')
      assert.ok(!hit.lethal&&hit.withoutIce.lethal)
      assert.equal(v.hp,160)
      assert.equal(v.iceBarrier||0,0)
      near(resolve(roll),roll?risk.loss:risk.maxLoss)
      near(v.hp,roll?hit.remaining:0)
      assert.equal(!!p.hp,roll)
    }
  })

  test(key+' spends visible shields in layer order around the new barrier',()=>{
    const {preview,v,resolve}=reflectScene(key,117)
    Object.assign(v,{rescue:40,rescueUntil:61,shield:100,shieldUntil:65})
    const hit=preview()
    near(hit.visibleAbsorbed,key==='execute'?94.4:40)
    assert.equal(hitOutcome(hit),(key==='execute'?'6':'100')+' HP left / Shielded')
    resolve(true)
    near(v.shield,140-hit.visibleAbsorbed)
  })
}

test('multiple Execute returns spend one pool and bots avoid trading their life or protection',()=>{
  for(const protection of ['Self KO','Uses Destiny','Uses Revive']){
    const {g,v,p,guide,returns,resolve}=reflectScene('execute')
    const w=g.heroes[6]
    Object.assign(w,{x:47,y:50,hp:160,max:2000,shield:0,counterUntil:61})
    Object.assign(p,{hp:45,shield:40,shieldUntil:61})
    if(protection==='Uses Destiny')p.weapons=new Set([1127])
    if(protection==='Uses Revive')p.defenseItems=new Set([1337])
    const result=guide()
    assert.ok(result.danger)
    assert.equal(result.warning,'Reflect · '+protection)
    assert.equal(combatSpell(g,p),false)
    assert.equal(p.shield,40)
    w.hiddenUntil=61
    assert.equal(guide().danger,false)
    near(guide().risk.loss,7.6)
    w.hiddenUntil=0
    g.settings.shotWarnings=false
    assert.equal(guide().warning,undefined)
    assert.equal(combatSpell(g,p),false)
    resolve()
    assert.equal(returns.length,2)
    assert.equal(v.hp+w.hp,0)
    assert.equal(!!p.curtainReady,protection==='Uses Destiny')
    assert.equal(!!p.sanctuary,protection==='Uses Revive')
  }
})

test('Execute respects the petrification cooldown and holds an uncertain finish',()=>{
  const {g,p,v,guide}=reflectScene('execute',117)
  assert.equal(combatSpell(g,p),false)
  v.stoneUntil=61
  assert.equal(hitOutcome(guide().hits[0]),'KO')
  assert.equal(combatSpell(g,p),true)
})

test('a conditional reflection warns about Destiny without treating it as a guaranteed use',()=>{
  for(const roll of [true,false]){
    const {guide,p,resolve}=reflectScene('execute',117)
    p.weapons=new Set([1127])
    p.hp=35
    const {warning,danger,risk}=guide()
    assert.equal(warning,'Reflect · May use Destiny')
    assert.ok(danger&&!risk.protection&&!risk.lethal)
    resolve(roll)
    assert.equal(!!p.curtainReady,!roll)
  }
})

test('Ice Armor on the caster can stop Wuyan’s return even on a finishing hit',()=>{
  for(const roll of [true,false]){
    const {guide,p,v,resolve}=reflectScene('execute')
    v.hero=hero(117)
    Object.assign(p,{iceArmor:true,hp:35})
    const {warning,risk}=guide()
    assert.equal(warning,'Reflect · KO risk')
    assert.equal(risk.loss,0)
    near(resolve(roll),roll?0:35)
    assert.equal(v.hp,0)
  }
})

test('Smite Aura bots check reflected damage before either a finish or a speed steal',()=>{
  for(const act of [secureObjective,stealSpeed]){
    const {g,p,v}=reflectScene('smite')
    p.hp=35
    p.heroCombat=g.time
    p.retreat=true
    if(act===stealSpeed)v.hp=1000
    assert.equal(act(g,p),false)
    assert.equal(p.commonReady,0)
    v.counterUntil=g.time
    assert.ok(act(g,p))
  }
})
