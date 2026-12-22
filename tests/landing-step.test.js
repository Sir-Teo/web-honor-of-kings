import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

const east={x:1,y:0,distance:6},north={x:0,y:-1}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function setup(id,slot,steer){
  const hero=heroes.find(h=>h.id===id)
  const g=new Match(hero),u=g.player,v=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],level:4})
  Object.assign(v,{x:id===166&&slot===0?70:56,y:50,revealed:10,hp:20000,max:20000})
  if(slot==='spin')assert.ok(g.cast(u,2))
  if(slot==='cleave'||slot==='charge'){
    v.x=55
    if(slot==='cleave')u.empowered=4
    else u.charge=4
    g.attack(u,v)
  }else assert.ok(g.cast(u,slot==='spin'?0:slot,east))
  if(steer)g.input.move=north
  return {g,u}
}

for(const [id,slot,contact] of [
  [117,0,.264],[117,'spin',.4],[129,2,.528],[129,'cleave',.297],
  [193,1,.6],[193,'cleave',.3],
  [166,0,.2],[166,2,.35],[166,'charge',u=>u.chargeDash.end],
  [537,0,.2],[123,2,1.8],[153,2,.54],
  [174,0,.66],[174,2,.8],[538,1,.4],[538,2,1.3],
  [109,0,.35],[109,1,.266],[112,0,.1],[112,1,.2],[118,0,.266],[118,2,.266],
  [152,0,.3],[152,1,.3],[152,2,.2],[153,1,.1],[169,1,.25],[169,2,.3],[184,1,.2],
  [537,1,.5],[142,2,3.3]
]){
  const name=heroes.find(h=>h.id===id).name
  test(name+' '+slot+' spends only the remainder of the unlock tick on steering',()=>{
    for(const remaining of [0,.009]){
      const {g,u}=setup(id,slot,true),reference=setup(id,slot,false)
      const end=typeof contact==='function'?contact(u):contact
      // Use a 30 Hz match clock and vary where the last tick straddles contact.
      const advance=dt=>{g.tick(dt);reference.g.tick(dt)}
      while(g.time+1/30<end-1e-8)advance(1/30)
      const last=end-g.time+remaining+1e-9
      if(last>1/30)advance(last-1/30)
      advance(end-g.time+remaining+1e-9)
      const distance=remaining*g.walkSpeed(u,north)
      close(u.x,reference.u.x)
      close(u.y,reference.u.y-distance)
      close(u.runDistance||0,distance)
      close(u.walkFrom,end)
      const y=u.y
      g.tick(1/30)
      close(u.y,y-g.walkSpeed(u,north)/30)
    }
  })
}

test('a queued ground route can turn on the release step without spending the draw twice',()=>{
  const {g,u}=setup(169,1,false)
  const leg=.004*g.walkSpeed(u,north)
  g.order({x:50,y:50-leg})
  g.order({x:55,y:50-leg},null,true)
  g.tick(.24)
  assert.equal(u.y,50)
  g.tick(.03)
  close(u.y,50-leg)
  close(u.x,50+.016*g.walkSpeed(u,east))
  assert.equal(g.input.order.goal.x,55)
})

test('interrupted draws yield to the actual control deadline, including overlapping stasis',()=>{
  for(const moon of [false,true]){
    const {g,u}=setup(169,2,true)
    g.tick(.04)
    u.stun=.08
    if(moon)u.moonUntil=.09
    g.tick(.03)
    assert.equal(u.shotReady,0)
    assert.equal(g.sunArrows.length,0)
    g.tick(.03)
    close(u.y,50-(moon?.01:.02)*g.walkSpeed(u,north))
    assert.ok(u.cd[2]>g.time)
  }
})

test('an interrupted draw does not leave a movement lock for a silenced hero',()=>{
  const {g,u}=setup(112,1,true)
  g.tick(.05)
  u.silence=.5
  g.tick(1/30)
  assert.equal(g.rockets.length,0)
  close(u.y,50-g.walkSpeed(u,north)/30)
})
