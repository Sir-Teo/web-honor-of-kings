import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {openingGank,trackGank,jungleThreat} from '../web/bot-combat.js'
import {sendSignal,gankPing} from '../web/signals.js'

function situation(team=0){
  const g=new Match(heroes[0])
  g.time=80
  const jungler=g.heroes.find(h=>h.team===team&&h.hero.lane==='Jungle')
  const friend=g.heroes.find(h=>h.team===team&&h.lane===(team?0:2)&&h!==jungler)
  const enemy=g.heroes.find(h=>h.team!==team)
  const place=(x,y)=>team?{x:100-x,y:100-y}:{x,y}
  Object.assign(jungler,place(62,82),{level:4,ranks:[2,1,1]})
  Object.assign(friend,place(76,92))
  Object.assign(enemy,place(85,92))
  return {g,jungler,friend,enemy}
}

test('junglers on both sides can join the side lane, only allies signal, and commands take priority',()=>{
  for(const team of [0,1]){
    const {g,jungler:j,enemy}=situation(team)
    g.bot(j,.05)
    assert.equal(j.gank?.heroTarget,enemy)
    assert.ok(j.moving)
    assert.equal(g.call,undefined)
    assert.equal(gankPing(g)?.heroTarget,team?undefined:enemy)
    if(team)continue
    assert.ok(sendSignal(g,'retreat',j))
    assert.equal(gankPing(g),undefined)
    g.bot(j,.05)
    assert.equal(j.gank,null)
    assert.equal(openingGank(g,j),undefined)
  }
})

test('after a gank expires both junglers can defend the return trip without chasing the laner again',()=>{
  for(const side of [0,1]){
    const {g,jungler:j,enemy:e}=situation(side)
    assert.equal(openingGank(g,j),e)
    g.time+=9
    trackGank(g,j)
    assert.equal(j.gank,null)
    Object.assign(j,{x:50,y:50})
    Object.assign(e,{x:55,y:50,revealed:g.time+1})
    const camp=j.camp=Object.assign(g.camps[0],{x:36,y:50,hp:1000,max:1000,aggro:null})
    assert.equal(jungleThreat(g,j),undefined)
    e.x=51
    assert.equal(jungleThreat(g,j),e)
    e.x=55
    camp.x=60
    assert.equal(jungleThreat(g,j),e)
    camp.x=36
    assert.equal(jungleThreat(g,j),undefined)
    camp.aggro=j
    assert.equal(jungleThreat(g,j),e)
    camp.aggro=null
    assert.equal(jungleThreat(g,j),e)
  }
})

test('an ultimate, enough health, a free camp and a nearby teammate are required',()=>{
  for(const modify of [
    ({jungler:j})=>j.hp=j.max*.2,
    ({jungler:j})=>j.ranks[2]=0,
    ({jungler:j})=>j.cd[2]=90,
    ({g,jungler:j})=>Object.assign(g.camps[0],{hp:200,aggro:j}),
    ({enemy:e})=>e.hiddenUntil=90,
    ({friend:a})=>a.recall=86,
    ({g})=>g.time=120
  ]){
    const s=situation()
    modify(s)
    assert.equal(openingGank(s.g,s.jungler),undefined)
    assert.ok(!s.jungler.ganked)
  }
})

test('the signal follows a visible target, expires before pursuit and stops at lost vision or tower protection',()=>{
  for(const end of [
    ({enemy:e})=>e.hiddenUntil=100,
    ({enemy:e})=>e.life++,
    ({enemy:e})=>e.hp=0,
    ({g})=>g.time+=6,
    ({friend:a,enemy:e})=>{Object.assign(a,{x:93,y:77});Object.assign(e,{x:95,y:72})}
  ]){
    const s=situation(),{g,jungler:j,enemy:e}=s
    assert.equal(openingGank(g,j),e)
    assert.equal(g.teamMessages.at(-1).sender,j.hero.name)
    assert.equal(g.teamMessages.at(-1).text,'Attack '+e.hero.name)
    e.x++
    trackGank(g,j)
    assert.equal(gankPing(g).x,e.x)
    g.time+=3
    assert.equal(gankPing(g),undefined)
    assert.equal(openingGank(g,j),e)
    end(s)
    trackGank(g,j)
    assert.equal(j.gank,null)
    e.hiddenUntil=0
    assert.equal(openingGank(g,j),undefined)
  }
})

test('a jungler budgets travel time before signaling and can join after the slow ends',()=>{
  const {g,jungler:j,enemy}=situation()
  j.slow=g.time+10
  assert.equal(openingGank(g,j),undefined)
  assert.ok(!j.ganked)
  assert.equal(gankPing(g),undefined)
  j.slow=g.time
  assert.equal(openingGank(g,j),enemy)
  assert.equal(gankPing(g)?.heroTarget,enemy)
})

test('the river bank can put an apparently close target beyond the seven-second approach budget',()=>{
  const {g,jungler:j,enemy,friend}=situation()
  Object.assign(j,{x:53.509,y:78.379,speed:3.6})
  Object.assign(enemy,{x:79.159,y:85.342})
  Object.assign(friend,{x:75,y:88})
  const budget=7*g.walkSpeed(j)
  assert.ok(Math.hypot(j.x-enemy.x,j.y-enemy.y)-j.range<budget)
  assert.equal(openingGank(g,j),undefined)
  assert.ok(!j.ganked)
  assert.equal(gankPing(g),undefined)
  // Crossing the bank reduces the walk. The bot still has its signal.
  Object.assign(j,{x:55.9,y:82.5})
  assert.equal(openingGank(g,j),enemy)
  assert.equal(gankPing(g).heroTarget,enemy)
})

test('a new side-lane opportunity during a long crossing can redirect either jungler',()=>{
  for(const team of [0,1]){
    const {g,jungler:j,enemy}=situation(team)
    const camp=g.camps.find(c=>c.side===team&&c.buff==='bear')
    g.golem(camp,0)
    j.camp=camp
    enemy.hiddenUntil=80.1
    g.bot(j,1/30)
    assert.ok(!j.ganked&&j.camp===camp)
    g.time=80.15
    g.bot(j,1/30)
    assert.ok(!j.ganked)
    g.time=80.2
    g.bot(j,1/30)
    assert.ok(j.gank?.heroTarget===enemy)
    assert.equal(j.camp,null)
    assert.equal(!!gankPing(g),!team)
  }
})

test('an opening rotation keeps a nearby camp, an active pull or a boss commitment',()=>{
  for(const kind of ['close','pull','boss']){
    const {g,jungler:j}=situation()
    const c=g.camps.find(m=>m.side===j.team&&m.buff==='bear')
    g.golem(c,0)
    j.camp=c
    if(kind==='close')Object.assign(c,{x:j.x+2,y:j.y})
    if(kind==='pull')c.aggro=j
    if(kind==='boss')c.boss=true
    g.bot(j,1/30)
    assert.ok(!j.ganked&&j.camp===c,kind)
  }
})

test('past the first 90 seconds recheck at the next clear without doubling back mid-route',()=>{
  const {g,jungler:j,enemy}=situation()
  g.time=90
  const c=g.camps.find(m=>m.side===j.team&&m.buff==='bear')
  g.golem(c,0)
  j.camp=c
  g.bot(j,1/30)
  assert.ok(!j.ganked&&j.camp===c)
  c.hp=0
  g.bot(j,1/30)
  assert.ok(j.gank?.heroTarget===enemy)
})
