import test from 'node:test'
import assert from 'node:assert/strict'
import {attackHint,attackHintSources} from '../web/assets/attack-hints.js'
import {attackButtons} from '../web/assets/attack-buttons.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {lastHitHint} from '../web/lane-impact.js'

test('auxiliary highlights use the shared 66-unit face and the entire structure clip',()=>{
  assert.equal(attackButtons.minion.size,66)
  assert.equal(attackButtons.tower.size,66)
  const {size,spin,rate,frames}=attackHint
  assert.deepEqual(size,[61,62])
  assert.deepEqual(spin,[67.83,67.83])
  assert.equal(rate,60)
  assert.equal(frames.length,73)
  assert.equal((frames.length-1)/rate,1.2)
  assert.deepEqual(frames[12],[.981,65.3323,66.4153,.4761,-97.5003,.4673,.9055,63.509,64.532])
  for(const frame of [frames[0],frames.at(-1)])
    for(const i of [0,3,5,6])assert.equal(frame[i],0)
  assert.ok(frames.at(-1)[4]<-579)
  for(let i=1;i<frames.length;i++){
    const step=frames[i-1][4]-frames[i][4]
    assert.ok(step>=0&&step<9)
  }
  assert.equal(Object.keys(attackHintSources).length,5)
  for(const digest of Object.values(attackHintSources))assert.match(digest,/^[0-9a-f]{64}$/)
})

const match=()=>new Match(heroes.find(h=>h.id===152))
test('a lane opens from the outside in and only a fully open lane exposes the crystal',()=>{
  for(let lane=0;lane<3;lane++){
    const g=match(),p=g.player,base=g.bases[1]
    const towers=g.defenses.filter(t=>t.team===1&&t.lane===lane)
    const inRange=t=>{
      Object.assign(p,{x:t.x-1,y:t.y})
      return g.auxiliaryTarget('tower')
    }
    assert.equal(inRange(g.bases[0]),null)
    for(const tier of [3,2,1]){
      const t=towers.find(t=>t.tier===tier)
      assert.equal(inRange(base),null)
      for(const inner of towers.filter(t=>t.tier<tier))assert.notEqual(inRange(inner),inner)
      assert.equal(inRange(t),t)
      t.untargetableUntil=2
      assert.equal(inRange(t),null)
      t.hp=0
      assert.equal(inRange(t),null)
    }
    assert.equal(inRange(base),base)
    p.x-=g.attackReach()
    assert.equal(g.auxiliaryTarget('tower'),null)
  }
})

test('drawing a health bar and selecting a last hit share one forecast without affecting live input',()=>{
  const g=match(),u=g.player
  Object.assign(u,{x:50,y:50})
  const m=g.add(1,'minion',{x:53,y:50},40,0,0)
  const other=g.add(1,'minion',{x:53,y:51},45,0,0)
  const tower=g.defenses.find(t=>!t.team&&t.kind==='tower')
  const shot={u:tower,v:m,x:52,y:50,speed:30,damage:1000,life:m.life}
  g.shots.push(shot)
  const previews=new Map()
  assert.equal(lastHitHint(g,m,previews),false)
  assert.equal(lastHitHint(g,other,previews),true)
  const attackReach=g.attackReach
  g.attackReach=()=>{throw Error('Repeated a forecast from the same draw')}
  assert.equal(g.auxiliaryTarget('minion',u.range,1,previews),other)
  assert.equal(lastHitHint(g,other,previews),true)
  g.attackReach=attackReach
  assert.deepEqual(g.shots,[shot])
  shot.damage=0
  g.input.attackMode='minion'
  assert.equal(g.attackTarget(u.range),m)
  previews.clear()
  assert.equal(lastHitHint(g,m,previews),true)
})
