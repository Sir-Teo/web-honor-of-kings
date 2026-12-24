import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {observeMovement} from '../web/bot-combat.js'
import {observeScouting,recentScout,reportScout} from '../web/scout-reports.js'
import {sendSignal,signalIcon} from '../web/signals.js'
import {signalRecorder,signalsAt} from '../web/signal-recording.js'
import {advanceTime} from '../web/match-clock.js'

function scene(team=0){
  const g=new Match(heroes[0])
  g.player=g.heroes[team*5]
  g.wave=Infinity
  g.bot=g.defend=g.playerActions=()=>{}
  g.time=80
  const u=g.heroes[(1-team)*5]
  Object.assign(g.player,{x:48,y:50})
  const show=(x=50,y=50)=>Object.assign(u,{x,y,hiddenUntil:0,revealed:0})
  const hide=()=>Object.assign(u,{x:80,y:10,hiddenUntil:1000,revealed:0})
  show()
  function step(n){
    for(let i=0;i<n;i++){
      g.time=advanceTime(g.time,1/30)
      observeMovement(g,1/30)
      observeScouting(g)
    }
  }
  return {g,u,step,show,hide}
}

test('5v5 ticks create a last-seen lane report without replacing a bot order or tracking a target',()=>{
  const {g,u,hide}=scene(),rec=signalRecorder(g)
  assert.ok(sendSignal(g,'gather',{x:45,y:53}))
  const order=g.call
  for(let i=0;i<26;i++)g.tick(1/30)
  hide()
  for(let i=0;i<14;i++)g.tick(1/30)
  assert.equal(recentScout(g),undefined)
  g.tick(1/30)
  const hint=recentScout(g)
  assert.equal(hint.text,u.hero.name+' missing from Mid Lane')
  assert.equal(g.signalReport,null)
  assert.ok(reportScout(g,hint))
  const sent=g.time
  assert.equal(g.call,order)
  assert.equal(signalIcon(g.signalReport),'missing')
  assert.equal(g.signalReport.heroTarget,undefined)
  assert.equal(g.signalReport.label,hint.text)
  assert.equal(reportScout(g,hint),false)
  assert.equal(sendSignal(g,'attack',g.player),false)
  u.x=65
  g.time+=1.2
  rec.capture()
  assert.equal(reportScout(g,hint),false)
  const track=structuredClone(rec.finish())
  for(const time of [sent+1.2,sent,sent+2.99]){
    const [call,report]=signalsAt(track,time,g.heroes)
    assert.equal(call.type,'gather')
    assert.deepEqual([report.icon,report.x,report.y,report.heroTarget],['missing',50,50,undefined])
  }
  assert.equal(signalsAt(track,sent+3,g.heroes).length,1)
})

test('a brush message only uses the observed patch, even if the enemy moves elsewhere under fog',()=>{
  const {g,u,step,show,hide}=scene()
  show(44,43)
  u.revealed=100
  step(25)
  hide()
  u.observed=null
  g.concealed=()=>true
  for(const key of ['x','y'])Object.defineProperty(u,key,{get(){throw Error('hidden position read')}})
  g.time+=.5
  observeScouting(g)
  const hint=recentScout(g)
  assert.equal(hint.text,u.hero.name+' last seen in brush')
  assert.ok(reportScout(g,hint))
  const c=g.signalReport
  assert.deepEqual([c.x,c.y,c.type,signalIcon(c)],[44,43,'caution','brush'])
})

test('short sightings, brief losses, repeated disappearances and distant lane sightings stay quiet',()=>{
  const {g,u,step,show,hide}=scene()
  hide();step(24)
  assert.equal(recentScout(g),undefined)
  show();step(12);hide();step(18)
  assert.equal(recentScout(g),undefined)
  show();step(25);hide();step(12);show();step(25)
  assert.equal(recentScout(g),undefined)
  hide();step(16)
  const first=recentScout(g)
  assert.ok(first)
  show()
  assert.equal(reportScout(g,first),false)
  step(26);hide();step(18)
  assert.equal(recentScout(g),undefined)
  step(450);show();step(26);hide();step(18)
  assert.ok(recentScout(g))
  step(120)
  assert.equal(recentScout(g),undefined)
  step(450)
  g.player.x=20
  show();u.revealed=1000;step(24);hide();step(18)
  assert.equal(recentScout(g),undefined)
})

test('visible invaders in either allied jungle can be reported from across the map, even late',()=>{
  for(const [team,x,y,area] of [[0,27.91,47.63,'Azure'],[0,53.51,78.29,'Crimson'],
    [1,72.09,52.37,'Azure'],[1,46.49,21.71,'Crimson']]){
    const {g,u,step,show,hide}=scene(team)
    g.time=400
    const rec=signalRecorder(g)
    hide();step(20)
    show(x,y)
    Object.assign(g.heroes[team*5+1],{x,y})
    step(12)
    assert.equal(recentScout(g),undefined)
    step(2)
    const hint=recentScout(g)
    assert.equal(hint.text,u.hero.name+' in our '+area+' jungle')
    u.x+=.25
    step(1)
    assert.ok(reportScout(g,hint))
    const sent=g.time
    hide();step(33)
    rec.capture()
    const [saved]=signalsAt(rec.finish(),sent+1,g.heroes)
    assert.deepEqual([saved.icon,saved.x,saved.y,saved.heroTarget],['invade',x+.25,y,undefined])
    show(x,y);step(24)
    assert.equal(recentScout(g),undefined)
  }
})

test('an invasion cannot be sent once the enemy leaves sight or exits the zone',()=>{
  for(const lost of [true,false]){
    const {g,u,step,show,hide}=scene()
    show(27.91,47.63);u.revealed=1000;step(20)
    const hint=recentScout(g)
    assert.equal(hint.icon,'invade')
    if(lost)hide()
    else show()
    assert.equal(reportScout(g,hint),false)
    step(1)
    assert.equal(recentScout(g),undefined)
  }
})

test('death, respawn, Practice, replay and match end invalidate pending reports',()=>{
  for(const change of [(g,u)=>u.hp=0,(g,u)=>u.life++,g=>g.player.hp=0,g=>g.player.life++,
    g=>g.practice=true,g=>g.replay=true,g=>g.winner=1]){
    const {g,u,step,hide}=scene()
    step(25);hide();step(16)
    const hint=recentScout(g)
    assert.ok(hint)
    change(g,u)
    assert.equal(reportScout(g,hint),false)
    step(1)
    assert.equal(recentScout(g),undefined)
  }
})
