import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {willArt} from '../web/assets/spear-will.js'
import {spearGuide} from '../web/spear-guide.js'
import {gainWill,spearCount,spearPower} from '../web/ying.js'
import {willFrame} from '../web/spear-will.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {placeBars} from '../web/health.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const hero=heroes.find(h=>h.id===538)

test('a new stack on the fifth second starts a fresh Spear Will chain',()=>{
  const {player:u}=new Match(hero)
  gainWill(u,26/30)
  assert.equal(spearCount(u,175/30),1)
  assert.equal(spearCount(u,176/30),0)
  assert.equal(willFrame(u,176/30,100),undefined)
  gainWill(u,176/30)
  assert.equal(u.stacks,1)
})

test('the Spear Will guide rounds up between tenths and advances on the exact tick',()=>{
  const {player:u}=new Match(hero)
  gainWill(u,0)
  assert.match(spearGuide(u,113/30),/Ready · 1\.3s/)
  assert.match(spearGuide(u,114/30),/Ready · 1\.2s/)
  assert.doesNotMatch(spearGuide(u,5),/Ready ·/)
})

test('Spear Will uses three tiles verified against both sets of APK emitters',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(sources['spear-will.png'].texture,'tubiao_van_01b')
  assert.equal(sources['spear-will.png'].match,'visual')
  assert.equal(willArt.life,5)
  assert.deepEqual(willArt.icons.map(i=>[i.frame,i.delay]),[[0,.154],[1,0],[2,0]])
  for(let i=1;i<=3;i++)for(const lod of [3,4])assert.ok(sources['ying/will/'+i+'-lod'+lod])
  for(const stacks of [1,2,3]){
    const u={hero,hp:1,stacks,willUntil:6}
    const draw=(t,reduce=false,low=false)=>willFrame(u,t,100,reduce,low)
    const start=draw(1.1)
    assert.ok(start.glow)
    assert.equal(start.side===0,stacks===1)
    assert.equal(draw(1.16).frame,stacks-1)
    assert.ok(!draw(1.17,true).glow&&!draw(1.17,false,true).glow)
    assert.equal(draw(2,true).side,36)
    assert.ok(draw(2).side<36)
    assert.equal(draw(6),undefined)
    u.hp=0
    assert.equal(draw(2),undefined)
  }
})

test('the delayed first tile reserves the same space with reduced motion and Low effects',()=>{
  const u={hero,hp:1,stacks:1,willUntil:6}
  for(const [reduced,low] of [[true,false],[false,true],[true,true]]){
    const before=willFrame(u,1.1,70,reduced,low)
    const after=willFrame(u,1.16,70,reduced,low)
    assert.ok(!before.glow&&!after.glow)
    assert.equal(before.side,0)
    assert.ok(after.side>0)
    assert.equal(before.size,after.size)
  }
})

test('will indicators clear timers, control and stealth warnings',()=>{
  const u={hero,hp:1,stacks:2,willUntil:5,stun:3}
  const will=willFrame(u,2,100)
  const p={u,x:240,y:210,width:100,will,warningSize:45,timer:{height:24}}
  placeBars([p],u,2,[],'all')
  assert.ok(p.timerTop>=54)
  assert.ok(p.willTop>=p.timerTop+will.size)
  assert.equal(p.warningTop,p.willTop+p.warningSize)
})

test('seeking restores each form from its original gain time until the enhanced strike consumes it',()=>{
  const g=new Match(hero),p=g.player,e=g.heroes[5],aim={x:1,y:0}
  Object.assign(p,{x:45,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:49,y:50,hp:20000,max:20000})
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  beginRecording(g)
  const frames=[]
  for(let i=0;i<105;i++){
    if(i%24===0&&i<=48)assert.ok(g.cast(p,i/24,aim))
    if(i===90)g.attack(p,e)
    g.tick(1/30)
    captureFrame(g)
    frames.push([g.time,willFrame(p,g.time,92)])
  }
  const track=structuredClone(finishRecording(g).field)
  const {game,seek}=fieldPlayback(g,track)
  assert.deepEqual([10,34,58,90].map(i=>frames[i][1]?.frame),[0,1,2,undefined])
  for(const [t,state] of frames.reverse()){
    seek(t,0)
    assert.deepEqual(willFrame(game.player,t,92),state,'time '+t)
  }
})

test('Ying can inspect every Spear Will attack without a selected enemy',()=>{
  const {player:u}=new Match(hero,{arcana:false})
  Object.assign(u,{level:1,atk:173,stacks:1,willUntil:6})
  const guide=spearGuide(u,1)
  assert.match(guide,/4 × 111 damage/)
  assert.match(guide,/111 \+ 111 \+ 221 damage/)
  assert.match(guide,/306 damage at full HP/)
  assert.match(guide,/Ready · 5s/)
  const enemy={hp:500,max:1000}
  const base=spearPower(u,enemy,3,0,1000)
  assert.equal(spearPower(u,enemy,3,0,750),1.5*base)
  assert.equal(spearPower(u,enemy,3,0),2*base)
  assert.equal(spearPower(u,enemy,3,0,250),2*base)
  assert.equal(spearPower(u,enemy,3,0,0),2*base)
})
