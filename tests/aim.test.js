import {test} from 'node:test'
import assert from 'node:assert/strict'
import {shape,reach} from '../web/aim.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

test('all hero skills have a preview, and directional skillshots retain reach',()=>{
  for(const h of heroes)for(let i=0;i<3;i++){
    const spec=shape(h,i)
    assert.ok(spec.reach>0)
    if(spec.kind!=='area')assert.equal(reach(spec,{fraction:.25}),spec.reach)
  }
})
test('drag strength, cursor distance and maximum range place the same area as the preview',()=>{
  for(const aim of [{fraction:.3},{distance:5},{distance:17},{fraction:1}]){
    const h=heroes.find(h=>h.id===152),g=new Match(h),p=g.player
    Object.assign(p,{x:50,y:50})
    const x=50+reach(shape(h,0),aim)
    const hit=g.add(1,'minion',{x,y:50},900,0,2)
    const miss=g.add(1,'minion',{x:x+3.01,y:50},900,0,2)
    assert.ok(g.cast(p,0,{x:1,y:0,...aim}))
    g.bot=g.defend=()=>{}
    for(let i=0;i<9;i++)g.tick(1/30)
    assert.equal(g.scouts[0].x,x)
    assert.equal(g.scouts[0].range,5)
    assert.ok(hit.hp<900)
    assert.equal(miss.hp,900)
  }
})

test('direct skill previews respect locks, portrait overrides and unavailable targets',()=>{
  for(const [id,slot] of [[166,2],[129,2],[109,1],[174,2]]){
    const g=new Match(heroes.find(h=>h.id===id),{portraits:true})
    const p=g.player,[left,right]=g.heroes.slice(5)
    Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
    Object.assign(left,{x:44,y:50,revealed:100})
    Object.assign(right,{x:54,y:50,revealed:100})
    g.lockHero(left)
    const drag={x:1,y:0,distance:4}
    assert.equal(g.resolveCast(p,slot).target,left)
    assert.equal(g.resolveCast(p,slot,drag).target,[166,129].includes(id)?right:left)
    assert.equal(g.resolveCast(p,slot,drag,right).target,right)
    left.invulnerable=5
    const mana=p.mana
    for(const reason of ['Target immune','Out of range']){
      if(reason==='Out of range')left.x=p.x-shape(p.hero,slot).reach-.1
      assert.equal(g.resolveCast(p,slot).error,reason)
      assert.equal(g.resolveCast(p,slot,drag,left).error,reason)
      assert.equal(g.cast(p,slot),false)
      assert.equal(g.message,reason)
      assert.equal(p.cd[slot],0)
      assert.equal(p.mana,mana)
      assert.equal(g.lockedHero(),left)
    }
    left.invulnerable=0
    left.x=p.x-shape(p.hero,slot).reach
    assert.equal(g.resolveCast(p,slot).target,left)
    Object.assign(left,{revealed:0,hiddenUntil:10,invulnerable:10,x:64})
    assert.equal(g.resolveCast(p,slot,drag,left).error,'Target unavailable')
  }
})

test('quick cast aims past a nearby tower and ignores unreachable and invulnerable heroes',()=>{
  const g=new Match(heroes.find(h=>h.id===152),{target:'absolute'})
  const p=g.player,[right,far,immune]=g.heroes.slice(5)
  Object.assign(p,{x:50,y:50})
  const tower=g.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
  Object.assign(tower,{x:49,y:50})
  Object.assign(right,{x:56,y:50,revealed:100})
  Object.assign(far,{x:36,y:50,revealed:100,hp:5})
  Object.assign(immune,{x:47,y:50,revealed:100,hp:1,invulnerable:10})
  assert.ok(g.resolveCast(p,0).target===right)
  assert.ok(g.cast(p,0))
  g.bot=g.defend=()=>{}
  for(let i=0;i<9;i++)g.tick(1/30)
  assert.equal(g.scouts[0].x,56)
  assert.ok(right.hp<right.max)
  assert.ok(g.attackTarget(2)===tower)
  right.x=61.51
  assert.ok(!g.resolveCast(p,0).target)
  right.x=61.5
  assert.equal(g.resolveCast(p,0).range,8.5)
  assert.ok(g.resolveCast(p,0).target===right)
  g.settings.target='near'
  const m=g.add(1,'minion',{x:48,y:50},500,0,1)
  assert.ok(g.resolveCast(p,0).target===m)
  g.settings.target='default'
  assert.ok(g.resolveCast(p,0).target===right)
})

test('targeted taps follow current HP preference while manual aim and lock take priority',()=>{
  for(const [id,slot] of [[166,2],[129,2],[109,1],[174,2]]){
    const g=new Match(heroes.find(h=>h.id===id),{target:'absolute'})
    const p=g.player,[left,right]=g.heroes.slice(5)
    Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
    Object.assign(left,{x:47,y:50,hp:300,max:1000,revealed:100})
    Object.assign(right,{x:56,y:50,hp:500,max:5000,revealed:100})
    assert.ok(g.resolveCast(p,slot).target===left,id)
    g.settings.target='weak'
    assert.ok(g.resolveCast(p,slot).target===right,id)
    assert.ok(g.resolveCast(p,slot,{x:-1,y:0,distance:3}).target===left,id)
    right.invulnerable=1
    assert.ok(g.resolveCast(p,slot).target===left,id)
    right.invulnerable=0
    left.hp=75
    assert.ok(g.resolveCast(p,slot).target===left,id)
    g.lockHero(right)
    assert.ok(g.resolveCast(p,slot).target===right,id)
  }
})

test('direct skills keep their own minion fallback and Liu Shan can aim at an exposed tower',()=>{
  for(const [id,slot] of [[166,2],[129,2],[109,1],[174,2],[114,1]]){
    const g=new Match(heroes.find(h=>h.id===id)),p=g.player
    Object.assign(p,{x:50,y:50})
    const tower=g.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
    Object.assign(tower,{x:49,y:50})
    const m=g.add(1,'minion',{x:53,y:50},500,0,1)
    const result=g.resolveCast(p,slot)
    if(id===114)assert.ok(result.target===tower)
    else if(id===129||id===109)assert.ok(result.target===m)
    else assert.ok(result.error)
  }
})
