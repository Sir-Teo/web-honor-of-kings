import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sampleOrigins,sampleMuzzles,sampleStrikes,sampleSun,sampleCannon,sampleGrenade} from '../tools/shot-origins.mjs'
import {strikes} from '../web/assets/strike-origins.js'
import {launches,thunderHands,rightHand,icicleHand,muzzles,sunOrigin,cannonOrigin,grenadeOrigin} from '../web/assets/shot-origins.js'
import {rightBolt} from '../web/ranged.js'
import {previewShots} from '../web/shot-stage.js'
import {animate,instantiate} from '../web/models.js'
import {Vector3} from '../web/lib/three.module.min.js'

test('Blowfish Grenade follows the right hand to its highest throwing pose',()=>{
  assert.deepEqual(sampleGrenade(),grenadeOrigin)
  assert.deepEqual(grenadeOrigin.slice(0,2),[9,28])
})

test('Shark Cannon lines up with the shoulder launcher before recoil',()=>{
  assert.deepEqual(sampleCannon(),cannonOrigin)
  assert.deepEqual(cannonOrigin.slice(0,2),[18,40])
})

test('Burning Sun Arrow starts at the APK bow recoil on frame nine',()=>{
  assert.deepEqual(sampleSun(),sunOrigin)
  assert.deepEqual(sunOrigin.slice(0,2),[9,48])
})

test('all 23 melee preview anchors follow the APK weapon surface at the combat frame',()=>{
  assert.deepEqual(sampleStrikes(),strikes)
  assert.equal(Object.values(strikes).flat().length,23)
  for(const [id,clips] of Object.entries(strikes))for(const [i,[frame,x,y,z]] of clips.entries()){
    const calls=[]
    const sample=t=>previewShots(+id,i,t,1,null,null,null,false,{draw(...args){calls.push(args)}})
    sample(frame/30-.001)
    assert.equal(calls.length,0)
    sample(frame/30)
    assert.deepEqual(calls[0].slice(0,5),[+id,0,x,y,z])
  }
})

test('all 48 ranged clips reproduce the checked-in hand and weapon measurements',()=>{
  assert.deepEqual(sampleOrigins(),{launches,thunderHands,rightHand,icicleHand})
  const motions=[...Object.values(launches),...thunderHands].flat()
  assert.equal(motions.length,48)
  for(const [frame,last,z,x,y] of motions){
    assert.ok(frame>0&&last>frame&&z>0&&y>0&&Number.isFinite(x))
  }
})

test('barrage rounds track each recoil while flashes mark the three combat poses',()=>{
  assert.deepEqual(sampleMuzzles(),muzzles)
  assert.deepEqual(muzzles.map(m=>m[0]),[6,9,12,15,18,21,24,27,30,33,36,39,43,47,51])
  for(const reduced of [false,true])for(const [frame,,forward,side,h] of muzzles){
    const lights=[],shots=[]
    previewShots(112,2,frame/30,1,(key,x,y,z)=>{
      if(key==='muzzle')lights.push([x,y+.375,z])
      if(key==='basic')shots.push([x,y,z])
      return {scale:new Vector3()}
    },null,null,reduced)
    const target=new Vector3(-side,h,forward).divideScalar(1.25)
    const cues=[6,24,43],hit=cues.includes(frame)
    assert.equal(lights.length,Number(!reduced&&cues.some(f=>frame>=f&&frame-f<.12*30)))
    assert.ok(shots.length<=(reduced?1:3))
    if(reduced&&!hit)continue
    if(hit&&!reduced)assert.ok(target.distanceTo(new Vector3(...lights[0]))<1e-7)
    assert.ok(target.distanceTo(new Vector3(...shots.at(-1)))<1e-7)
  }
})

test('the delayed bolt leaves the right hand at the playback rate of the attack',()=>{
  const load=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  const {nodes}=load(174),clip=load('174-atk4')
  const model=instantiate(nodes,[],null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const hand=model.getObjectByName('Bip001 R Hand')
  for(const duration of [.5,.475,.425,.35,.29,.22,46/30]){
    const [frame,last,z,x,y]=rightBolt(duration-4/46*duration)
    const at=frame/last*duration+.132
    animate(model,clip,at/duration*last/clip.rate,false,true)
    const position=hand.getWorldPosition(new Vector3())
    assert.ok(position.distanceTo(new Vector3(x,y,z))<.01,'attack duration '+duration)
    if(duration===46/30){
      const bolts=[]
      previewShots(174,3,at+1e-9,1,null,null,{
        bolt(x,y,z){bolts.push(new Vector3(-x,y,z).multiplyScalar(1.25))}
      })
      assert.equal(bolts.length,2)
      assert.ok(position.distanceTo(bolts[1])<.01)
    }
  }
})
