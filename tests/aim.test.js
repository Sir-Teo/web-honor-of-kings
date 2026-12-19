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
    const miss=g.add(1,'minion',{x:x+3.7,y:50},900,0,2)
    assert.ok(g.cast(p,0,{x:1,y:0,...aim}))
    assert.equal(g.scouts[0].x,x)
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
    assert.equal(g.resolveCast(p,slot).error,'Target unavailable')
    assert.equal(g.cast(p,slot),false)
    assert.equal(p.cd[slot],0)
    assert.equal(g.lockedHero(),left)
  }
})
