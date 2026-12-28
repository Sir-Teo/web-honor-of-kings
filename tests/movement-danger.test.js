import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {requestSkill} from '../web/skill-buffer.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {skillPath} from '../web/movement-preview.js'
import {towerDanger} from '../web/tower-danger.js'
import {fountains} from '../web/assets/terrain/fountain.js'
import {open} from '../web/nav.js'

const toward={x:Math.SQRT1_2,y:-Math.SQRT1_2,distance:6}
const away={x:-toward.x,y:-toward.y,distance:6}
function scene(id,slot,lane=1,tier=3){
  const g=new Match(heroes.find(h=>h.id===id))
  const u=g.player,e=g.heroes[5]
  const tower=g.defenses.find(t=>t.lane===lane&&t.tier===tier&&t.team===1)
  g.wave=Infinity
  g.bot=()=>{}
  const at=r=>({x:tower.x-r*toward.x,y:tower.y-r*toward.y})
  Object.assign(u,at(10),{ranks:[1,1,1]})
  Object.assign(e,at(slot===2?6:20),{revealed:10,stun:30})
  if(id===538&&slot===1)u.chargingAt=-1
  function preview(aim){
    const result=g.resolveCast(u,slot,aim)
    assert.ok(!result.error,result.error)
    Object.assign(g.input,{shape:shape(u.hero,slot),preview:result.aim||result.v,
      castTarget:result.target,skillIndicator:result.indicator,
      dashPath:dashGuide(g,u,slot,result.v,!!result.aim)})
    return towerDanger(g)?.move
  }
  function cast(aim){
    const start={x:u.x,y:u.y},path=skillPath(g)
    assert.ok(path&&g.cast(u,slot,aim))
    let closest=Infinity,locked=false
    for(let n=0;n<70;n++){
      g.tick(1/30)
      closest=Math.min(closest,dist(u,path.end))
      if(tower.focus===u)locked=true
    }
    assert.ok(closest<1e-7,u.hero.name+' misses the preview by '+closest)
    assert.ok(dist(u,path.returns?start:path.end)<1e-7)
    return locked
  }
  return {g,u,e,tower,preview,cast,at}
}

test('movement hints agree with the actual landing and tower acquisition for all 14 aimed moves',()=>{
  for(const [id,slot] of [[166,0],[105,0],[117,0],[537,0],[153,2],[167,1],[538,1],[538,2],
      [193,1],[105,2],[123,2],[166,2],[129,2],[174,2]]){
    const {g,u,tower,preview,cast}=scene(id,slot)
    const start={x:u.x,y:u.y}
    const hint=preview(toward)
    assert.equal(hint.label,(id===174||id===538&&slot===2)?'Enters tower range':'In tower range')
    assert.ok(!hint.clear&&dist(hint.point,tower)<=tower.range)
    assert.equal(dist(start,u),0)
    assert.equal(u.cd[slot],0)
    assert.equal(g.shots.length,0)
    assert.equal(cast(toward),true)
  }
})

// Angles here sample the real outer Mid Lane tower where the bank
// redirects a dash and the same trajectory can be safe in flight.
function edge(id,slot,n,k,lane,tier){
  const s=scene(id,slot,lane,tier),{tower:d,u,e}=s
  const a=n*Math.PI/120,r=d.range+.22,b=k*Math.PI/24
  Object.assign(u,{x:d.x+r*Math.cos(a),y:d.y+r*Math.sin(a)})
  assert.ok(open(u.x,u.y))
  const aim={x:Math.cos(b),y:Math.sin(b),distance:6}
  Object.assign(e,{x:u.x+aim.x*4,y:u.y+aim.y*4})
  return {...s,aim}
}

test('a dash can cross a tower and leave it again, including on the pullback before the strike',()=>{
  for(const [id,slot,n,k] of [[105,0,0,14],[117,0,1,14],[153,2,0,0],[129,2,0,0],
      [193,1,0,14],[538,2,0,14],[105,2,0,14],[167,1,0,14]]){
    const {g,tower,preview,cast,aim}=edge(id,slot,n,k)
    const hint=preview(aim)
    assert.equal(hint.label,'Crosses tower range')
    assert.ok(hint.crossing&&!hint.clear&&dist(hint.point,tower)<=tower.range)
    assert.ok(dist(skillPath(g).end,tower)>tower.range)
    assert.equal(cast(aim),true)
  }
  const {preview,cast,aim}=edge(123,2,0,14)
  assert.equal(preview(aim),undefined)
  assert.equal(cast(aim),false)
})

test('a wall can expose a vault mid-approach or let a sweep skip the exposed ground entirely',()=>{
  for(const [id,slot,lane,n,k,danger] of [[167,1,1,160,46,true],[167,1,2,100,34,true],
      [105,0,1,0,14,false],[538,1,1,0,14,false],[105,2,1,160,46,false]]){
    const {g,u,tower,preview,cast,aim}=edge(id,slot,n,k,lane,2)
    const hint=preview(aim),path=skillPath(g)
    assert.ok(dist(u,tower)>tower.range&&dist(path.end,tower)>tower.range)
    assert.equal(path.steps.some(p=>dist(p,tower)<=tower.range),danger)
    if(danger){
      assert.ok(hint.crossing&&dist(hint.point,tower)<=tower.range)
      assert.ok(dist(g.input.dashPath.contact,tower)>tower.range)
    }else assert.equal(hint,undefined)
    assert.equal(cast(aim),danger)
  }
})

test('a wall can shorten a move out of range or turn a ram into the tower',()=>{
  for(const [id,slot,n,k,danger] of [[123,2,139,43,false],[105,2,139,43,false],[105,0,47,23,true]]){
    const {u,g,tower,preview,cast,aim}=edge(id,slot,n,k)
    assert.equal(!!preview(aim),danger)
    const reach=g.input.dashPath?.distance??aim.distance
    const nominal={x:u.x+aim.x*reach,y:u.y+aim.y*reach}
    assert.notEqual(dist(nominal,tower)<=tower.range,danger)
    assert.equal(cast(aim),danger)
  }
})

test('returning moves never advertise an escape when they come back inside the ring',()=>{
  for(const [id,slot] of [[105,0],[538,2],[174,2]]){
    const {u,e,at,preview}=scene(id,slot)
    Object.assign(u,at(8))
    Object.assign(e,at(12))
    const hint=preview(away)
    assert.equal(hint.clear,id===105)
    assert.equal(hint.label,id===105?'Leaves tower range':'Returns to tower range')
  }
})

test('only a valid visible cast can expose a movement hint',()=>{
  const {g,u,e,preview}=scene(174,2)
  assert.ok(preview(toward))
  for(const [o,k,v] of [[g.input,'cancel',true],[g.input,'castError','No target'],[g.input,'skillIndicator',{approach:2}],
      [u.cd,2,4],[u.ranks,2,0],[u,'mana',0],[e,'hp',0],[g,'replay',true],[g.settings,'shotWarnings',false]]){
    const before=o[k]
    o[k]=v
    assert.equal(towerDanger(g)?.move,undefined,k)
    o[k]=before
  }
  g.concealed=()=>true
  assert.equal(towerDanger(g)?.move,undefined)
})

test('a visible vault victim changes the landing, a concealed victim cannot change the hint',()=>{
  const {g,u,e,at,preview}=scene(167,1)
  Object.assign(u,at(14))
  Object.assign(e,at(11))
  assert.equal(preview(toward).label,'In tower range')
  g.concealed=t=>t===e
  assert.equal(preview(toward),undefined)
  assert.ok(!g.input.dashPath.victim)
})

test('the spring remains dangerous with the crystal destroyed, including for Flash',()=>{
  const {g,u,preview}=scene(105,0)
  for(const d of g.defenses)d.hp=0
  Object.assign(u,{x:94,y:6})
  assert.equal(preview(toward).label,'Enemy fountain')
  assert.deepEqual(towerDanger(g,fountains[1]).flash,{clear:false,label:'Enemy fountain'})
})

test('chaining Thunderblaze back out of tower range still exposes the turn for one tick',()=>{
  for(const elapsed of [0,3,5]){
    const {g,u,tower,preview,at}=scene(537,0)
    Object.assign(u,at(tower.range+3.45),{resolve:6})
    assert.ok(g.cast(u,0,toward))
    for(let n=0;n<elapsed;n++)g.tick(1/30)
    assert.equal(preview(away)?.label,'Crosses tower range')
    const path=skillPath(g)
    assert.equal(path.steps.length,11-elapsed)
    assert.equal(path.steps.filter(p=>dist(p,tower)<=tower.range).length,1)
    assert.ok(requestSkill(g,0,away))
    g.input.preview=null
    assert.deepEqual(skillPath(g),path)
    assert.equal(towerDanger(g)?.move?.label,'Crosses tower range')
    let locked=false
    for(const point of [...path.steps,path.end]){
      g.tick(1/30)
      assert.ok(dist(u,point)<1e-7)
      if(tower.focus===u)locked=true
    }
    assert.ok(locked&&dist(u,tower)>tower.range)
  }
})
