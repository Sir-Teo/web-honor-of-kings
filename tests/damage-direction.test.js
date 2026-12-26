import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {snapshot,restoreReport} from '../web/history.js'
import {breakdown} from '../web/recap-ui.js'
import {damageDirections,hitBearing,validBearing,recentDirections,bearingIcon} from '../web/damage-direction.js'

function setup(){
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  g.time=10
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:55,y:50,revealed:11})
  return {g,p,e}
}

test('bearings run clockwise from map north, wrapping at the top',()=>{
  const {g,p,e}=setup()
  for(let i=0;i<16;i++){
    for(const offset of [-.49,.49]){
      const angle=(i+offset)*Math.PI/8
      Object.assign(e,{x:p.x+5*Math.sin(angle),y:p.y-5*Math.cos(angle)})
      assert.equal(hitBearing(g,e),i)
    }
  }
  assert.match(bearingIcon(0),/Attacker to the north at impact/)
  assert.match(bearingIcon(12),/270deg/)
})

test('only living, visible hostile heroes, bosses and defenses have directions',()=>{
  const {g,p,e}=setup()
  const enemy={team:1,hp:1,x:50,y:55}
  for(const kind of ['tower','base'])assert.equal(hitBearing(g,{...enemy,kind}),8)
  assert.equal(hitBearing(g,{...enemy,boss:true,team:2,revealed:12}),8)
  for(const u of [p,{...enemy,kind:'minion'},{...e,x:50},{...e,hp:0},{...e,team:p.team}])
    assert.equal(hitBearing(g,u),undefined)
  g.replay=true
  assert.equal(hitBearing(g,e),undefined)
  g.replay=false
  g.botPlayer=true
  assert.equal(hitBearing(g,e),undefined)
})

test('a hidden hit never acquires a bearing and visible hits do not follow their source',()=>{
  const {g,p,e}=setup(),sectors=new Map()
  Object.assign(e,{revealed:0,hiddenUntil:99})
  assert.equal(g.concealed(e,p.team),true)
  g.hurt(e,p,100,false,true)
  assert.equal('bearing' in g.incoming[0],false)
  e.revealed=12
  recentDirections(g,sectors)
  assert.equal(sectors.size,0)
  g.hurt(e,p,100,false,true)
  Object.assign(e,{x:45,revealed:0})
  recentDirections(g,sectors)
  assert.deepEqual([...sectors.keys()],[4])
  assert.equal(sectors.get(4).amount,100)
})

test('only HP loss counts and each contribution expires independently',()=>{
  const {g,p,e}=setup(),sectors=new Map()
  p.shield=150
  g.hurt(e,p,100,false,true)
  recentDirections(g,sectors)
  assert.equal(sectors.size,0)
  g.hurt(e,p,100,false,true)
  g.time+=.25
  g.hurt(e,p,20,true)
  e.x=45
  g.hurt(e,p,100,false,true)
  recentDirections(g,sectors)
  assert.equal(sectors.size,2)
  assert.equal(sectors.get(4).amount,50+g.incoming[1].amount)
  assert.equal(sectors.get(4).strongest.type,'true')
  g.time=10.75
  recentDirections(g,sectors)
  assert.equal(sectors.get(4).strongest.type,'magic')
  assert.equal(sectors.get(4).amount,g.incoming[1].amount)
  g.time=11
  recentDirections(g,sectors)
  assert.equal(sectors.size,0)
})

test('live arrows clear on defeat, respawn, spectator mode and match end',()=>{
  const {g,p,e}=setup(),sectors=new Map()
  g.hurt(e,p,100,false,true)
  for(const [obj,key,value] of [[p,'hp',0],[p,'sanctuary',true],[p,'spawnedAt',10.1],
      [g,'replay',true],[g,'botPlayer',true],[g,'winner',0],[g.settings,'damageDirections',false]]){
    const prev=obj[key]
    recentDirections(g,sectors)
    assert.equal(sectors.size,1)
    obj[key]=value
    recentDirections(g,sectors)
    assert.equal(sectors.size,0,key)
    obj[key]=prev
  }
})

test('saved directions survive the live opt-out and legacy or malformed values stay blank',()=>{
  const {g,p,e}=setup()
  g.settings.damageDirections=false
  Object.assign(e,{x:50,y:45})
  g.hurt(e,p,1e6)
  g.winner=1
  const saved=JSON.parse(JSON.stringify(snapshot(g)))
  const read=()=>restoreReport(saved).combatLog[0].recap
  assert.equal(read().hits[0].bearing,0)
  assert.match(breakdown(read()),/Attacker to the north at impact/)
  const hit=saved.combatLog[0].recap.hits[0]
  delete hit.bearing
  assert.doesNotMatch(breakdown(read()),/bearingKey|hitBearing/)
  for(const value of [null,'0',16,-1,.5,'"><script>']){
    assert.equal(validBearing(value),false)
    assert.equal(bearingIcon(value),'')
    hit.bearing=value
    assert.equal('bearing' in read().hits[0],false)
  }
})

test('floating numbers reserve the projected marker area once per direction',()=>{
  const {g,p,e}=setup(),draw=damageDirections(g)
  const occupied=[]
  const ctx=new Proxy({},{get:()=>()=>{}})
  g.hurt(e,p,100,false,true)
  g.hurt(e,p,100,false,true)
  Object.assign(e,{x:50,y:55})
  g.hurt(e,p,100,false,true)
  draw(ctx,()=>[200,150],20,.7,false,occupied)
  assert.equal(occupied.length,2)
  const covered=(x,y)=>occupied.some(b=>b.left<x&&x<b.right&&b.top<y&&y<b.bottom)
  assert.ok(covered(246,150))
  assert.ok(covered(200,182))
  assert.equal(covered(200,150),false)
  g.time++
  const expired=[]
  draw(ctx,()=>[200,150],20,.7,false,expired)
  assert.deepEqual(expired,[])
})
