import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {blastGuide,blastPreview} from '../web/blast-aim.js'
import {dist} from '../web/kits.js'
import {tickRate} from '../web/match-clock.js'
import {travel} from '../web/nav.js'

// Replay movement after the damage queue on every tick. The runner has
// no patrol order or future path available to the targeting code.
export function blastSweep(id,slot,spec,frames,cast,rate){
  const hero=heroes.find(h=>h.id===id)
  test(hero.name+' open ground, clipped casts and bank slides match the visible runner forecast',()=>{
    const cases=spec.fixed?[[50,50,[2.8,4.5,5.6]],[52,48,[3.5,5.7,7.1,8.7]]]:
      [[52,48,[2.8,4.5,5.6]],[55,50,[3.5,5.7,7.1,8.7]]]
    const outcomes=new Set()
    for(const [x,y,speeds] of cases)for(const speed of speeds)for(let j=0;j<24;j++)for(const offset of [-2,2]){
      const g=new Match(hero,{groupAim:true,leadAim:true,target:'absolute'})
      g.time=30
      g.wave=Infinity
      g.bot=g.defend=()=>{}
      const u=Object.assign(g.player,{x:48,y:52,ranks:[1,2,1],mana:500})
      const [a,b]=g.heroes.slice(5)
      const theta=j*Math.PI/12,dx=Math.cos(theta),dy=Math.sin(theta)
      Object.assign(a,{x,y,hp:5000,max:5000,exposed:60})
      Object.assign(b,{x:x+dx*3-dy*offset,y:y+dy*3+dx*offset,hp:6000,max:6000,exposed:60})
      a.observed={life:a.life,at:g.time,x,y,speed,dx,dy}
      const show=()=>{
        const r=g.resolveCast(u,slot)
        assert.ok(r.target===a)
        Object.assign(g.input,{preview:{...r.v,distance:r.range},shape:spec,castTarget:a})
        return blastGuide(g,new Set(),blastPreview(g))
      }
      const shown=show()
      g.settings.groupAim=false
      const solo=show()
      if(solo.contacts.has(a))assert.ok(shown.contacts.has(a))
      if(dist(solo.plan.center,a)<=spec.width)assert.ok(dist(shown.plan.center,a)<=spec.width)
      g.settings.groupAim=true
      g.input.preview=null
      assert.ok(g.cast(u,slot))
      assert.deepEqual(shown.plan.center,u[cast].center)
      for(let n=1;n<=frames;n++){
        g.tick(1/tickRate)
        if(n<frames)travel(a,{x:dx,y:dy},speed/tickRate)
      }
      if(dist(a,{x,y})<speed*(frames-1)/tickRate-1e-6)outcomes.add('wall')
      const forecast=shown.contacts.get(a)
      if(forecast)assert.ok(dist(a,forecast.point)<1e-8)
      assert.equal(a.hp,forecast?.remaining??5000)
      if(rate)assert.equal(a[rate],forecast?.slow)
      assert.equal(b.hp,shown.contacts.get(b)?.remaining??6000)
      outcomes.add(!forecast?'miss':!spec.inner?'hit':dist(a,shown.plan.center)<=spec.inner?'center':'rim')
    }
    assert.deepEqual(outcomes,new Set(spec.inner?['wall','center','rim','miss']:['wall','hit','miss']))
  })
}
