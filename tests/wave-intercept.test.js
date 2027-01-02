import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {tickRate} from '../web/match-clock.js'
import {arrivalAt} from '../web/travel-time.js'
import {waveIntercept,wavePaths} from '../web/wave-intercept.js'
import {deployWave} from '../web/waves.js'

const dt=1/tickRate

// Let actual lane movement reach the bend in front of an outer tower.
// Only the selected defender walks, using the live path to the soldier.
function scene(team=1,lane=1){
  const g=new Match(heroes.find(h=>h.id===166)),reach=4
  g.time=300
  g.wave=Infinity
  g.defend=g.playerActions=()=>{}
  const u=g.heroes.find(h=>h.team!==team&&h!==g.player)
  const d=g.defenses.find(v=>v.team!==team&&v.lane===lane&&v.tier===3)
  g.scout(u,d,100,60)
  deployWave(g,team,lane)
  const troops=g.units.filter(v=>v.kind==='minion'),m=troops[0]
  let walk=false
  g.bot=(v,dt)=>{
    if(v.kind==='minion')Match.prototype.bot.call(g,v,dt)
    else if(v===u&&walk&&dist(u,m)>reach)g.walkTo(u,m,dt,false,reach)
  }
  for(let i=0;i<900&&dist(m,d)>d.range+14;i++)g.tick(dt)
  assert.ok(m.moving&&dist(m,d)>d.range)
  Object.assign(u,{x:d.x,y:d.y,speed:3.8,range:reach})
  const until=g.time+7
  const estimate=()=>waveIntercept(g,u,m,reach,until,wavePaths(g,troops,u.team,until))
  function catchUp(){
    walk=true
    while(g.time<until&&(dist(u,m)>reach+1e-8||u.stun>g.time))g.tick(dt)
    return g.time<until?g.time:Infinity
  }
  return {g,u,m,troops,reach,until,estimate,catchUp}
}

test('approaching waves meet defenders on all three lanes on either team',()=>{
  for(const team of [0,1])for(const lane of [0,1,2]){
    const {g,u,m,reach,estimate,catchUp}=scene(team,lane)
    const at=estimate()
    assert.ok(at<arrivalAt(g,u,m,reach)-1)
    assert.ok(Math.abs(at-catchUp())<=dt+1e-8)
  }
})

test('a responder behind the wave cannot catch up before expiry',()=>{
  const {g,u,m,reach,until,estimate,catchUp}=scene()
  Object.assign(u,{x:m.x+12/Math.SQRT2,y:m.y-12/Math.SQRT2})
  assert.ok(arrivalAt(g,u,m,reach)<until)
  assert.equal(estimate(),Infinity)
  assert.equal(catchUp(),Infinity)
})

test('a moving intercept includes the detour around the river bank',()=>{
  const {g,u,m,reach,until,troops,catchUp}=scene()
  Object.assign(u,{x:47,y:67})
  const paths=wavePaths(g,troops,u.team,until)
  const at=waveIntercept(g,u,m,reach,until,paths)
  const tick=Math.round((at-g.time)*tickRate),point=paths(m,tick)
  assert.ok(at>g.time+(dist(u,point)-reach)/u.speed+1)
  assert.ok(arrivalAt(g,u,point,reach)<=at)
  assert.ok(arrivalAt(g,u,paths(m,tick-1),reach)>at-dt)
  // The live walker can cut a different corner as the target moves.
  assert.ok(Math.abs(at-catchUp())<.25)
})

test('the first reachable tick must precede expiry, including after movement locks and temporary speed changes',()=>{
  for(const sprint of [false,true]){
    const {g,u,m,troops,reach,estimate,catchUp}=scene()
    const normal=estimate()
    if(sprint)u.sprintUntil=g.time+2
    else{
      u.stun=g.time+1.2
      for(const v of troops)Object.assign(v,{siegeSlow:g.time+3,siegeSpeed:.2})
    }
    const at=estimate()
    assert.ok(sprint?at<normal:at>normal)
    assert.equal(waveIntercept(g,u,m,reach,at),Infinity)
    assert.equal(waveIntercept(g,u,m,reach,at+dt),at)
    assert.ok(Math.abs(at-catchUp())<=dt+1e-8)
  }
})

test('the first visible engagement stops the march estimate, without consulting opposing vision',()=>{
  const {g,u,m,estimate,catchUp}=scene()
  const normal=estimate(),h=g.heroes[2]
  Object.assign(h,{x:m.x-4,y:m.y+4,hiddenUntil:g.time+10,revealed:0})
  const concealed=g.concealed.bind(g)
  g.concealed=(v,team)=>{
    assert.equal(team,u.team)
    return concealed(v,team)
  }
  assert.equal(estimate(),normal)
  h.hiddenUntil=0
  h.revealed=g.time+10
  const at=estimate()
  assert.ok(at>normal+1)
  g.concealed=concealed
  assert.ok(Math.abs(at-catchUp())<=dt+1e-8)
})

test('a nearby marked enemy changes the movement estimate only while visible',()=>{
  const {g,u,estimate}=scene()
  u.x+=8
  u.y-=7
  const h=g.heroes[5],normal=estimate()
  Object.assign(h,{x:u.x+3,y:u.y-3,hiddenUntil:g.time+10,revealed:0,holyMark:{owner:u,until:g.time+7}})
  assert.equal(g.concealed(h,u.team),true)
  assert.equal(estimate(),normal)
  h.hiddenUntil=0
  assert.equal(g.concealed(h,u.team),false)
  assert.ok(estimate()<normal)
})

test('idle and fighting troops use stationary travel time, illegal or hidden troops cannot be selected',()=>{
  const {g,u,m,reach,until,estimate}=scene()
  m.moving=false
  const at=arrivalAt(g,u,m,reach)
  assert.equal(estimate(),at)
  assert.equal(waveIntercept(g,u,m,reach,at),Infinity)
  Object.assign(m,{moving:true,windup:{}})
  assert.equal(estimate(),at)
  m.windup=null
  for(const [key,value] of Object.entries({hp:0,flight:{},team:u.team,untargetableUntil:until,invulnerable:until})){
    const saved=m[key]
    m[key]=value
    assert.equal(estimate(),Infinity,key)
    m[key]=saved
  }
  g.concealed=v=>v===m
  assert.equal(estimate(),Infinity)
  const paths=wavePaths(g,[m],u.team,until)
  assert.equal(paths(m,1),undefined)
})

test('responders share one lazy march without moving live actors or advancing the match',()=>{
  const {g,u,m,troops,reach,until}=scene(),other=g.heroes[2]
  Object.assign(other,{x:u.x,y:u.y,speed:u.speed})
  const before=troops.map(v=>({...v,route:v.route&&v.route.slice()}))
  const {time,seed,walk}=g
  let walks=0
  g.walk=function(...args){walks++;return walk.apply(this,args)}
  const paths=wavePaths(g,troops,u.team,until)
  assert.equal(walks,0)
  const at=waveIntercept(g,u,m,reach,until,paths)
  const count=walks
  assert.ok(count>0)
  assert.ok(waveIntercept(g,other,m,reach+2,until,paths)<at)
  assert.equal(walks,count)
  assert.equal(g.time,time)
  assert.equal(g.seed,seed)
  assert.deepEqual(troops.map(u=>({...u})),before)
})
