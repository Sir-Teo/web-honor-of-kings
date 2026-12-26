import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {defenseFlight} from '../web/structures.js'
import {towerDanger} from '../web/tower-danger.js'
import {incomingHits} from '../web/team-aid.js'
import {fireSlot} from '../web/defense-alert.js'
import {impactCountdown} from '../web/match-clock.js'

function scene(){
  const g=new Match(heroes[0]),u=g.player
  const d=g.defenses.find(d=>d.team===1&&d.tier===3&&d.lane===1)
  g.bot=()=>{}
  g.wave=Infinity
  g.time=60
  g.settings.autoAttack=false
  Object.assign(u,{x:d.x-6,y:d.y})
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const flight=()=>defenseFlight(g.shots,u,g.time)
  step()
  return {g,d,u,step,flight}
}

test('stationary tower estimate matches the live impact tick throughout charge and flight',()=>{
  const {g,u,step,flight}=scene()
  const at=flight().at,hp=u.hp
  assert.equal(impactCountdown(at,g.time),'0.7s')
  assert.equal(impactCountdown(towerDanger(g).at,g.time),'1.0s')
  for(let i=0;i<21;i++){
    assert.equal(flight().at,at)
    assert.equal(incomingHits(g,u).find(hit=>hit.structure).at,at)
    assert.equal(u.hp,hp)
    step()
  }
  assert.equal(g.time,at)
  assert.ok(u.hp<hp)
  assert.equal(flight(),undefined)
  assert.equal(impactCountdown(towerDanger(g).at,g.time),'0.3s')
})

test('leaving the ring and losing the tower change the chain but keep the committed shot',()=>{
  const {g,d,u,step,flight}=scene()
  step(12)
  const initial=flight().at,hp=u.hp
  u.x=d.x-d.range-1
  step()
  assert.equal(towerDanger(g),undefined)
  assert.equal(d.focus,null)
  assert.ok(flight().at>initial)
  const at=flight().at
  d.hp=0
  while(g.time<at){
    assert.equal(flight().at,at)
    assert.equal(u.hp,hp)
    step()
  }
  assert.equal(flight(),undefined)
  assert.ok(u.hp<hp)
})

test('the earliest bolt sets the countdown regardless of registration order or source',()=>{
  const {g,u,flight}=scene()
  const shot=g.shots.find(s=>s.v===u)
  const extra=(kind,gap)=>({u:{kind,team:1},life:u.life,v:u,x:u.x+gap,y:u.y,speed:30})
  const crystal=extra('base',6),spring=extra('fountain',1)
  g.shots.push(crystal,spring,extra('hero',1),{...shot,done:true},{...shot,life:0},
    {...shot,v:g.heroes[1]},{...shot,u:g.bases[0]})
  assert.deepEqual(flight(),{at:1802/30,name:'Fountain',label:'3 shots incoming'})
  g.shots.reverse()
  assert.equal(flight().name,'Fountain')
  spring.done=true
  assert.deepEqual(flight(),{at:1807/30,name:'Crystal',label:'2 shots incoming'})
  crystal.done=true
  assert.equal(flight().label,'Tower shot incoming')
  u.life++
  assert.equal(flight(),undefined)
})

test('an alert points back from a free part of the safe area even on short phones',()=>{
  const safe={left:35,right:720,top:8,bottom:301}
  const map={left:35,right:165,top:8,bottom:138}
  const dock={left:350,right:720,top:192,bottom:301}
  const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
  for(const [px,py] of [[-500,120],[950,500],[400,-200],[400,600]]){
    const box=fireSlot(px,py,safe,[map,dock],[])
    assert.ok(box.left>=safe.left&&box.right<=safe.right&&box.top>=safe.top&&box.bottom<=safe.bottom)
    assert.ok(!overlaps(box,map)&&!overlaps(box,dock))
  }
  const next=fireSlot(450,-200,safe,[],[])
  assert.ok(!overlaps(next,fireSlot(450,-200,safe,[],[next])))
  assert.equal(fireSlot(0,0,safe,[safe],[]),undefined)
})
