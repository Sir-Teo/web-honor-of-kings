import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {instantiate,animate} from '../web/models.js'
import {splitArrow} from '../web/archer.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {laneAction,laneAttackFraction} from '../web/waves.js'

const file=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
const faces=indices=>{
  const list=[]
  for(let i=0;i<indices.length;i+=3)list.push(indices.slice(i,i+3).join(','))
  return list.sort()
}

for(const team of [0,1]){
  const skin='archer'+team
  test(skin+' separates the entire arrow without changing any triangle or leaking a pose into the next attack',()=>{
    const {nodes,parts}=file(skin),model=instantiate(nodes,parts)
    const mesh=model.children.find(m=>m.isSkinnedMesh)
    const geometry=mesh.geometry,arrow=splitArrow(model)
    const indices=Array.from(geometry.index.array)
    assert.deepEqual(faces(indices),faces(parts[0].index))
    const bone=model.getObjectByName('Bone06'),rest=bone.position.clone()
    const clip=file(skin+'-atk2')
    animate(model,clip,6.85/30,false,true)
    assert.ok(bone.position.distanceTo(rest)>1)
    arrow(true,6.85)
    assert.ok(bone.position.equals(rest))
    assert.equal(geometry.drawRange.count,indices.length)
    for(const frame of [7,10,15,23.5]){
      animate(model,clip,frame/30,false,true)
      arrow(false,frame)
      const split=geometry.drawRange.count
      assert.equal(indices.length-split,team?45:39)
      const removed=new Set(indices.slice(split))
      assert.equal(removed.size,team?21:15)
      assert.ok(indices.slice(0,split).every(j=>!removed.has(j)))
    }
    animate(model,clip,24/30,false,true)
    arrow(false,24)
    assert.equal(geometry.drawRange.count,indices.length)
    assert.ok(bone.position.distanceTo(rest)<.01)
    arrow(false,10)
    arrow()
    assert.equal(geometry.drawRange.count,indices.length)
  })

  test(skin+' alternates two poses on the same release clock and each projectile deals exactly one hit',()=>{
    const g=new Match(heroes[0])
    g.wave=Infinity;g.bot=g.defend=()=>{}
    const a=Object.assign(g.add(team,'minion',{x:50,y:50},500,80,6),{skin,interval:1.3})
    const b=Object.assign(g.add(1-team,'minion',{x:56,y:50},500,80,2),{skin:'warrior'+(1-team)})
    const clips={Atk1:file(skin+'-atk1'),Atk2:file(skin+'-atk2')}
    for(const [i,frame] of [9,7,9,7].entries()){
      g.attack(a,b)
      const name=laneAction(a,g.time,clips)
      assert.equal(name,i%2?'Atk2':'Atk1')
      const wait=.233
      assert.ok(Math.abs(a.windup.release-g.time-wait)<1e-8)
      const pose=laneAttackFraction(a,a.windup.release)*(clips[name].rows.length-2)
      assert.ok(Math.abs(pose-frame)<1e-8)
      g.tick(wait-.001)
      assert.ok(a.windup)
      g.tick(.002)
      assert.equal(a.windup,null)
      assert.equal(g.shots.length,1)
      assert.equal(b.hp,b.max-96*i)
      if(i===3)g.hurt(g.player,a,1e6)
      assert.equal(g.shots[0].speed,8)
      g.tick(.623)
      assert.equal(b.hp,b.max-96*i)
      g.tick(.002)
      assert.equal(b.hp,b.max-96*(i+1))
      assert.equal(g.shots.length,0)
      g.tick(a.next-g.time)
    }
  })
}
