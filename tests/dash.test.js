import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape,areaLanding} from '../web/aim.js'
import {flashLanding} from '../web/common.js'
import {dashGuide,landingWarning} from '../web/dash.js'

const skills=[[166,0],[105,0],[117,0],[537,0],[153,2],[167,1],[538,1],[538,2]]
function scene(id){
  const g=new Match(heroes.find(h=>h.id===id))
  const u=g.player,v=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:48,ranks:[1,1,1]})
  Object.assign(v,{x:54,y:48,revealed:10})
  g.input.move={x:-1,y:0}
  return {g,u,v}
}
test('movement dash direction yields to deliberate aim and portrait drags, including while locked',()=>{
  for(const [id,i] of skills){
    const {g,u,v}=scene(id)
    g.lockHero(v)
    assert.equal(g.resolveCast(u,i).v.x,1)
    g.settings.dashAim='move'
    assert.equal(g.resolveCast(u,i).v.x,-1)
    assert.equal(g.resolveCast(u,i,null,v).v.x,1)
    assert.equal(g.resolveCast(u,i,{x:0,y:1}).v.y,1)
    g.input.move={x:0,y:0}
    assert.equal(g.resolveCast(u,i).v.x,1)
  }
})
test('movement direction leaves targeted leaps, ground spells, projectiles and Ying recasts alone',()=>{
  for(const [id,i] of [[166,2],[129,2],[152,1],[142,0],[538,2]]){
    const {g,u,v}=scene(id)
    if(id===538)u.star={start:-2,returnAt:-1,until:1}
    g.settings.dashAim='move'
    g.lockHero(v)
    const result=g.resolveCast(u,i)
    assert.equal(result.v.x,1)
    assert.equal(dashGuide(g,u,i,result.v,true),undefined)
  }
})
test('landing markers match casts across all eight directional moves',()=>{
  for(const [id,i] of skills){
    const {g,u,v}=scene(id)
    if(id===166){
      assert.equal(dashGuide(g,u,i,{x:-1,y:0},true),undefined)
      v.x=65
    }
    if(id===538&&i===1)u.chargingAt=-1
    g.settings.dashAim='move'
    const result=g.resolveCast(u,i)
    const path=dashGuide(g,u,i,result.v,!!result.aim)
    assert.ok(path.end.x<50,id)
    assert.equal(g.cast(u,i),true,id)
    g.input.move={x:0,y:0}
    for(let n=0;n<(id===538&&i===2?20:17);n++)g.tick(1/30)
    assert.ok(Math.hypot(u.x-path.end.x,u.y-path.end.y)<1e-6,id+' '+i)
  }
})

test('collision markers compare all eight directional endpoints with the actual wall landing',()=>{
  const preview={x:1,y:0}
  for(const [id,i,x,distance] of [[166,0,44,4.05],[105,0,43,5],[117,0,44,3.5],[537,0,43.48,3.52],
      [153,2,43,5],[167,1,43,4],[538,1,42,5],[538,2,41,7]]){
    const {g,u,v}=scene(id)
    Object.assign(u,{x,y:41})
    Object.assign(v,{x:80,y:80})
    if(id===538&&i===1)u.chargingAt=-2
    const dashPath=dashGuide(g,u,i,preview,true)
    const input={dashPath,preview,shape:{}}
    assert.equal(landingWarning(u,i,input,false),undefined)
    const {point,text}=landingWarning(u,i,input,true)
    const length=Math.round(Math.hypot(dashPath.end.x-x,dashPath.end.y-41)*100)
    assert.equal(text,length<distance*100?'Short landing · '+length+'/'+Math.round(distance*100):'Landing shifted')
    assert.deepEqual(point,{x:x+distance,y:41},id+' '+i)
    assert.ok(g.cast(u,i,preview),id)
    g.input.move={x:0,y:0}
    for(let n=0;n<(id===538&&i===2?20:17);n++)g.tick(1/30)
    assert.ok(Math.hypot(u.x-dashPath.end.x,u.y-dashPath.end.y)<1e-6,id+' '+i)
  }
})

test('successful wall crossings and a visible Furious Advance vault avoid false warnings',()=>{
  const preview={x:1,y:0}
  for(const id of [105,167]){
    const {g,u}=scene(id)
    if(id===105)Object.assign(u,{x:46,y:41})
    const slot=id===105?0:1,dashPath=dashGuide(g,u,slot,preview,true)
    if(id===105)assert.equal(dashPath.end.x,51)
    else assert.ok(dashPath.victim)
    assert.equal(landingWarning(u,slot,{preview,dashPath,shape:{}},true)?.point,undefined)
  }
})

test('Flash and Lu Bu show the missed destination only when the landing snaps back',()=>{
  for(const slot of [2,3]){
    const {g,u}=scene(123)
    Object.assign(u,{x:slot===2?42:43,y:41,common:'flash'})
    const spec=shape(u.hero,slot,u.common)
    const preview={x:1,y:0,distance:5}
    assert.deepEqual(landingWarning(u,slot,{shape:spec,preview},true)?.point,{x:47,y:41})
    assert.equal(landingWarning(u,slot,{shape:spec,preview:{...preview,x:-1}},true)?.point,undefined)
    const predicted=slot===2?areaLanding(u,spec,preview):flashLanding(u,preview)
    assert.ok(predicted.x<47)
    if(slot===2){
      assert.ok(g.cast(u,slot,preview))
      assert.deepEqual(u.halberd.to,predicted)
    }else{
      assert.ok(g.useCommon(u,preview))
      assert.deepEqual([u.x,u.y],[predicted.x,predicted.y])
    }
  }
})

test('a blocked Flash warns before release even when optional collision markers are off',()=>{
  const {u}=scene(166)
  Object.assign(u,{x:49.5,y:36,common:'flash'})
  const input={preview:{x:1,y:0},shape:shape(u.hero,3,u.common)}
  for(const enabled of [false,true]){
    const cue=landingWarning(u,3,input,enabled)
    assert.equal(cue.text,'No room to Flash')
    assert.equal(cue.blocked,true)
    assert.deepEqual(cue.point,enabled?{x:53.5,y:36}:undefined)
  }
  Object.assign(u,{x:45.25,y:35})
  assert.equal(landingWarning(u,3,input,false),undefined)
  assert.equal(landingWarning(u,3,input,true).text,'Short landing · 375/400')
})
