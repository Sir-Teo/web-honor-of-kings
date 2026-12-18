import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {open} from '../web/nav.js'

function duel(id){
  const g=new Match(heroes.find(h=>h.id===id)),p=g.player,e=g.heroes[5]
  g.wave=Infinity;g.bot=()=>{}
  Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:54,y:50})
  return {g,p,e}
}

test('Garuda arrows pierce nearby targets and the full volley is exactly 90 shots',()=>{
  const {g,p,e}=duel(110)
  const m=g.add(1,'minion',{x:57,y:50},2000,0,0)
  g.attack(p,e)
  assert.equal(m.hp,2000-287)
  assert.equal(e.hp,e.max-287)
  assert.ok(g.cast(p,2))
  const volley=p.volley
  assert.equal(g.canRecast(p,2),false)
  g.tick(.5)
  assert.ok(volley.left>0&&volley.left<90)
  assert.ok(g.cast(p,1))
  assert.ok(g.canRecast(p,2))
  g.tick(4.6)
  assert.equal(volley.left,0)
  assert.equal(p.volley,null)
  assert.equal(g.cast(p,2),false)
})

test('Garuda disperses remaining arrows without paying twice or restarting cooldown',()=>{
  const {g,p,e}=duel(110)
  p.mana=100
  g.cast(p,2)
  g.tick(.5)
  const volley=p.volley
  const left=volley.left,mana=p.mana
  g.fx=[]
  assert.ok(g.cast(p,2))
  assert.equal(g.fx.filter(f=>f.kind==='arrow').length,left)
  assert.equal(p.mana,mana)
  assert.equal(p.cd[2],35)
  assert.equal(e.dread,g.time+2)
  g.tick(.5)
  assert.equal(g.fx.filter(f=>f.kind==='arrow').length,0)
})

test('Devara earns an extra basic cast and keeps the original cooldown',()=>{
  const {g,p,e}=duel(537)
  e.x=52
  for(let i=0;i<6;i++){g.attack(p,e);g.tick(.6)}
  assert.equal(p.resolve,6)
  g.cast(p,0,{x:1,y:0})
  const ready=p.cd[0]
  assert.ok(g.canRecast(p,0))
  g.tick(.4)
  assert.ok(g.cast(p,0,{x:-1,y:0}))
  assert.equal(p.cd[0],ready)
  assert.equal(p.resolve,0)
  assert.equal(g.cast(p,0),false)
  assert.equal(p.shield,360)
})

test('Millennium Echo lands safely, chains ranged attacks and ends after eight seconds',()=>{
  const {g,p,e}=duel(537)
  g.cast(p,2)
  g.tick(1.51)
  assert.ok(p.legacyUntil>g.time&&open(p.x,p.y))
  assert.ok(p.shield>0&&e.hp<e.max)
  const m=g.add(1,'minion',{x:56,y:50},2000,0,0)
  g.attack(p,e)
  assert.equal(m.hp,2000-p.atk*.5)
  g.tick(8.01)
  assert.ok(p.legacyUntil<=g.time)
  g.attack(p,e)
  assert.equal(m.hp,2000-p.atk*.5)
})

test('each extra form and attack is bound to the corresponding APK skeleton',()=>{
  const asset=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  for(const id of ['537','legacy','110']){
    const {parts,nodes}=asset(id)
    for(const part of parts)assert.ok(part.bones.every(key=>nodes[key]))
    const clips=id==='110'?['spell3_2','spell3_3','spell3_4']:['atk2','atk4','idle','run','spell1','spell2','spell3']
    for(const clip of clips){
      const {tracks,rows}=asset(id+'-'+clip)
      assert.ok(tracks.length>0&&tracks.every(([key])=>nodes[key]))
      assert.ok(rows.length>1&&rows.every(r=>r.every(Number.isFinite)))
    }
  }
})
