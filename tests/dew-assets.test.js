import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dewProgress} from '../web/dew-visuals.js'
import {dewOffsets} from '../web/assets/terrain/dew.js'
import {lanes} from '../web/shadow.js'
import {open,clearLine} from '../web/nav.js'

const asset=file=>JSON.parse(readFileSync(new URL('../web/assets/'+file+'.json',import.meta.url)))
test('all six PVP_16 flowers can be reached from their outer tower',()=>{
  assert.deepEqual(dewOffsets.map(row=>row.length),[3,3])
  for(const [team,row] of dewOffsets.entries())for(const [lane,{dx,dy,yaw}] of row.entries()){
    const tower=lanes[lane][team?5:3],x=tower.x+dx,y=tower.y+dy
    assert.ok(open(x,y)&&clearLine(tower,{x,y}))
    assert.ok(Math.hypot(dx,dy)>2.8&&Math.hypot(dx,dy)<3.1)
    assert.ok(Number.isFinite(yaw))
  }
})

test('flower rig, opening and idle poses use the tracked APK skeleton',()=>{
  const {nodes,parts:[part]}=asset('dew'),sources=asset('sources')
  assert.equal(part.name,'PGD_M_MYHD_Fish_01')
  assert.equal(part.bones.length,44)
  assert.equal(sources['dew-body.png'].texture,'object:8190406717148242065')
  for(const key of part.bones)assert.ok(nodes[key])
  for(const [file,frames] of [['dew-open',72],['dew-idle',42]]){
    const {rows,tracks,rate}=asset(file)
    assert.equal(rate,30)
    assert.equal(rows.length,frames)
    const width=tracks.reduce((n,[id,prop])=>{
      assert.ok(nodes[id])
      return n+(prop==='quaternion'?4:3)
    },0)
    assert.ok(rows.every(row=>row.length===width&&row.every(Number.isFinite)))
  }
})

test('the four countdown strips reveal together from the top, clockwise',()=>{
  const {index,position,sectors}=asset('dew-countdown')
  assert.equal(sectors,64)
  assert.equal(index.length,24*sectors)
  for(let i=0;i<index.length;i+=6){
    const vertices=new Set(index.slice(i,i+6))
    const sum=axis=>[...vertices].reduce((s,j)=>s+position[3*j+axis],0)
    const turn=(Math.atan2(sum(0),sum(1))/(Math.PI*2)+1)%1
    assert.equal(Math.floor(turn*sectors),Math.floor(i/24))
  }
  assert.deepEqual([0,30,60,70].map(t=>dewProgress(60,t)),[0,.5,1,1])
  assert.deepEqual([81,82,119.5,157].map(t=>dewProgress(157,t)),[0,0,.5,1])
})
