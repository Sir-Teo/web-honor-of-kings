import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dashGuide} from '../web/dash.js'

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
    for(let n=0;n<15;n++)g.tick(1/30)
    assert.ok(Math.hypot(u.x-path.end.x,u.y-path.end.y)<1e-6,id+' '+i)
  }
})
