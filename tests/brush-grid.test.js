import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {brush,brushEdge} from '../web/vision.js'
import {width,step,origin,spans,edges} from '../web/assets/terrain/brush.js'

test('the 36 PVP_16 patches use four triangular sectors per cell, including the two small bushes',()=>{
  assert.deepEqual([width,step,origin],[113,1000,-56475])
  const directions=[[0,1],[1,0],[0,-1],[-1,0]]
  const counts=new Map()
  for(const [id,first,last] of spans){
    counts.set(id,(counts.get(id)||0)+last-first)
    for(let i=first;i<last;i++){
      const [x,z]=directions[i%4],index=Math.floor(i/4)
      const point={
        x:50+((index%width+.5+x/3)*step+origin)/1110,
        y:50-((Math.floor(index/width)+.5+z/3)*step+origin)/1110
      }
      assert.equal(brush(point),id,JSON.stringify({id,i,point}))
    }
  }
  assert.equal(counts.size,36)
  assert.equal([...counts.values()].reduce((a,b)=>a+b,0),1911)
  assert.equal(counts.get(210),18)
  assert.equal(counts.get(211),18)
  assert.deepEqual(new Set(Object.keys(edges).map(Number)),new Set(counts.keys()))
  for(const p of [{x:NaN,y:45},{x:50,y:Infinity},{x:100,y:99},{x:3,y:97},{x:97,y:3}]){
    assert.equal(brush(p),0)
    assert.equal(brushEdge(p),false)
  }
})

test('opposite brush patches stay separate even where the foliage meshes touched',()=>{
  for(const [near,far,a,b] of [
    [{x:26,y:16},{x:24,y:19},222,234],
    [{x:74,y:84},{x:74,y:81},239,251]
  ]){
    const g=new Match(heroes[0]),[p,ally,,,,e]=g.heroes
    for(const d of g.defenses)d.hp=0
    Object.assign(p,near)
    Object.assign(e,far)
    assert.equal(brush(p),a)
    assert.equal(brush(e),b)
    assert.ok(g.concealed(e,p.team))
    assert.ok(g.concealed(p,e.team))
    Object.assign(ally,far)
    assert.ok(!g.concealed(e,p.team))
    assert.ok(g.concealed(p,e.team))
    Object.assign(ally,near)
    assert.ok(g.concealed(e,p.team))
    g.scout(p,far,2,.3)
    assert.ok(!g.concealed(e,p.team))
    g.time=.3
    assert.ok(g.concealed(e,p.team))
  }
})

test('the warning uses perpendicular distance to a diagonal river bank',()=>{
  // At the upper edge of 226, x+z in screen axes is constant.
  const edge=100+(-2975-11025)/1110
  for(const [distance,inside,warn] of [[.46,true,false],[.44,true,true],[.01,true,true],[-.01,false,false]]){
    const x=(edge-distance*Math.SQRT2)/2,p={x,y:x}
    assert.equal(brush(p),inside?226:0)
    assert.equal(brushEdge(p),warn)
  }
})
