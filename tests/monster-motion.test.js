import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {animate,instantiate,playableClip} from '../web/models.js'
import {Vector3} from '../web/lib/three.module.min.js'
import {monsterClips,arriving,monsterPose,monsterContact,burrowPose} from '../web/monster-motion.js'
import {riverPhase,riverTick} from '../web/river.js'
import {sideTick} from '../web/portal.js'

const asset=k=>JSON.parse(readFileSync(new URL('../web/assets/'+k+'.json',import.meta.url)))
function clips(u){
  return Object.fromEntries(monsterClips(u).map(k=>[k,playableClip(u.buff,k,asset(u.buff+'-'+k.toLowerCase()))]))
}

test('Mountain Bear alternates swipes and stretches both contact times with its attack interval',()=>{
  const u={buff:'bear',hp:1,action:'Atk1',attackAt:32,next:33.35}
  const motions=clips(u)
  for(const swing of [0,1,2,3]){
    u.swing=swing
    const [name,age,once]=monsterPose(u,monsterContact(u),motions,false)
    assert.equal(name,swing%2?'Atk2':'Atk1')
    assert.ok(once)
    assert.ok(Math.abs(age-(swing%2?.368:.256))<1e-8)
  }
})

test('the stationary Lizard uses the 5v5 entrance and warns for one interruptible Look action',()=>{
  const g=new Match(heroes[0]),p=g.player
  const u=g.camps.find(c=>c.buff==='lizard'),c=clips(u)
  assert.equal(c.Born.rows.length,91)
  assert.equal(c.Look.rows.length,91)
  assert.equal(monsterClips({buff:'hatchling'}).includes('Look'),false)
  g.time=30
  g.golem(u,0)
  Object.assign(p,u.spawn,{x:u.x+6})
  const hit=t=>{g.time=t;g.hurt(p,u,10,false,true);g.golem(u,0)}
  hit(30)
  hit(30.5)
  assert.deepEqual(monsterPose(u,31,c,false),['Look',1,true])
  assert.equal(monsterPose(u,31.5,c,false)[0],'Idle')
  hit(31.75)
  assert.deepEqual(monsterPose(u,32,c,false),['Look',.25,true])
  p.x=u.x+4
  hit(32)
  assert.equal(monsterPose(u,32,c,false)[0],'Atk1')
})

test('a displaced Lizard walks to the marker, dives into its own den and resets safely',()=>{
  for(const side of [0,1]){
    const g=new Match(heroes[0]),p=g.player
    const u=g.camps.find(c=>c.buff==='lizard'&&c.side===side),c=clips(u)
    g.time=30
    g.golem(u,0)
    Object.assign(p,u.spawn)
    g.hurt(p,u,80,false,true)
    g.golem(u,0)
    assert.ok(u.monsterStrike)
    u.x+=side?-1.2:1.2
    p.x+=20
    g.golem(u,1/30)
    assert.ok(u.search&&!u.monsterStrike&&!u.moving)
    g.time+=1/30
    g.golem(u,1/30)
    assert.ok(u.returning&&!u.monsterStrike&&u.moving)
    for(let i=0;i<12&&u.action!=='Burrow';i++){
      g.time+=1/30
      g.golem(u,1/30)
    }
    assert.equal(u.action,'Burrow')
    const t=g.time
    assert.deepEqual([u.x,u.y],[u.spawn.x,u.spawn.y])
    assert.equal(monsterPose(u,t+.2,c,false)[0],'Run')
    const low=burrowPose(u,t+.5)
    assert.ok(Math.hypot(low.x-u.den.x,low.y-u.den.y)<1e-6&&low.height< -1)
    assert.equal(monsterPose(u,t+.6,c,false)[0],'Born')
    const up=burrowPose(u,t+1.3)
    assert.ok(Math.hypot(up.x-u.x,up.y-u.y,up.height)<1e-6)
    Object.assign(p,u.spawn)
    g.time=t+1.59
    g.golem(u,.1)
    const hp=u.hp
    g.hurt(p,u,1e5,false,true)
    assert.ok(u.returning&&!g.canFocus(u)&&!u.aggro&&u.hp===hp)
    g.time=t+1.6
    g.golem(u,.01)
    assert.ok(!u.returning&&u.hp===u.max&&u.action==='Idle')
    assert.deepEqual(u.face,u.homeFace)
    g.hurt(p,u,10,false,true)
    p.x+=20
    g.golem(u,0)
    assert.ok(u.search&&!u.returning)
    g.time+=1/30
    g.golem(u,0)
    assert.ok(!u.search&&!u.returning&&u.action==='Idle')
  }
})

test('every monster action has finite samples bound to the matching skeleton',()=>{
  const g=new Match(heroes[0])
  const checked=new Set()
  for(const u of g.units){
    if(!u.buff||checked.has(u.buff))continue
    checked.add(u.buff)
    const {nodes}=asset(u.buff)
    for(const [action,{rows,tracks,rate}] of Object.entries(clips(u))){
      assert.ok(rows.length>1&&rate>0&&tracks.length,u.buff+action)
      let width=0
      for(const [id,prop] of tracks){
        assert.ok(nodes[id],u.buff+action)
        width+=prop==='quaternion'?4:3
      }
      assert.ok(rows.every(r=>r.length===width&&r.every(Number.isFinite)))
    }
  }
  assert.equal(checked.size,15)
})

test('the sprite emerges before becoming targetable and leaves without a kill at ten minutes',()=>{
  const g=new Match(heroes[0]),u=g.sprite,c=clips(u)
  const pose=t=>monsterPose(u,t,c,arriving(u,t,c))
  assert.equal(pose(59.33),null)
  assert.deepEqual(pose(60-20/30),['Rise',0,true])
  assert.equal(u.hp,0)
  g.time=60
  sideTick(g,u,0)
  assert.ok(u.hp)
  assert.deepEqual(pose(60),['Rise_idle',0,false])
  Object.assign(g.player,u.spawn)
  g.hurt(g.player,u,9999,false,true)
  assert.equal(pose(60.1)[0],'Dead')
  assert.ok(g.portal.open)
  assert.equal(pose(119.5)[0],'Rise')
  g.time=120
  sideTick(g,u,0)
  assert.equal(g.portal.open,false)
  assert.deepEqual(pose(120),['Rise_idle',0,false])
  g.time=600
  sideTick(g,u,0)
  assert.equal(u.hp,0)
  assert.deepEqual(pose(600),['Rise_Out',0,true])
  assert.equal(pose(600.37),null)
  assert.equal(g.objectives.length,1)
  u.deadUntil=600
  assert.equal(arriving(u,599.9,c),false)
})

test('all twenty camp actors fit their opening and repeat display windows without becoming targets',()=>{
  const g=new Match(heroes[0])
  const windows={
    azure:[27.001,3],crimson:[27.132,3],bear:[27,3],lizard:[27,3],firebeak:[27.5,2],
    boar:[28.132,2],piglet:[28.132,2],cheetah:[27.8,2],cub:[27.8,2],spiketail:[26,4]
  }
  for(const u of g.camps){
    const [start,seconds]=windows[u.buff],c=clips(u)
    const opening=u.side===1&&u.buff==='azure'?27.066:start
    for(const [a,b] of [[opening,30],[122-seconds,122]]){
      u.deadUntil=b
      assert.ok(!arriving(u,a-.0001,c))
      assert.ok(arriving(u,a,c))
      assert.deepEqual(monsterPose(u,a,c,true),['Born',0,true])
      const mid=(a+b)/2
      const [name,time,once]=monsterPose(u,mid,c,arriving(u,mid,c))
      assert.equal(name,'Born')
      assert.ok(once&&Math.abs(time*c.Born.rate-(c.Born.rows.length-1)/2)<1e-6)
      assert.ok(!arriving(u,b,c))
      assert.equal(u.hp,0)
    }
  }
})

test('a cleared pack arrives together at spawn without restoring health early',()=>{
  const g=new Match(heroes[0]),p=g.player
  const pack=g.camps.find(c=>c.buff==='boar').wild.pack
  g.time=30
  for(const c of pack)g.golem(c,0)
  const c=pack[0],motions=clips(c)
  Object.assign(p,c.spawn)
  c.x++
  g.hurt(p,c,1e6)
  assert.equal(arriving(c,31,motions),false)
  assert.equal(monsterPose(c,31,motions,false)[0],'Dead')
  assert.equal(monsterPose(c,37,motions,false),null)
  g.time=40
  for(const other of pack.slice(1))g.hurt(p,other,1e6)
  assert.ok(pack.every(u=>arriving(u,109,clips(u))&&!u.hp))
  assert.equal(c.deadUntil,110)
  assert.notEqual(c.x,c.spawn.x)
  g.time=110;g.golem(c,0)
  assert.equal(c.x,c.spawn.x)
  assert.equal(c.defeat,null)
  assert.equal(arriving(c,110,motions),false)
})

test('river transitions suppress obsolete arrivals and use the chosen Tempest pit',()=>{
  const g=new Match(heroes[0]),b=g.bosses[0],storm=g.storm
  const boss=clips(b),dragon=clips(storm)
  b.deadUntil=601
  assert.equal(arriving(b,599,boss),false)
  b.dark=true;b.deadUntil=1201
  assert.equal(arriving(b,1199,boss),false)
  assert.equal(arriving(storm,1199,dragon),false)
  g.time=1200.3;riverPhase(g);riverTick(g,storm,0)
  assert.equal(monsterPose(storm,g.time,dragon,false)[0],'Idle')
  Object.assign(g.player,storm.spawn)
  g.hurt(g.player,storm,1e6)
  assert.equal(storm.defeat.visible,true)
  assert.equal(monsterPose(storm,g.time+1,dragon,false)[0],'Dead')
  assert.equal(monsterPose(storm,g.time+5,dragon,false),null)
  g.time=storm.deadUntil;riverTick(g,storm,0)
  assert.equal(storm.defeat,null)
})

test('every camp attack deals one point blank hit on its own action clock',()=>{
  // [action duration, contact or launch time, animation span] in ms.
  const golem=[[1500,300],[1500,300],[2310,660]],cat=[[1500,256],[1700,429]]
  const boar=[[1600,460,1500]]
  const clocks={azure:golem,crimson:golem,cheetah:cat,cub:cat,bear:[[1500,256],[1500,368]],
    boar,piglet:boar,firebeak:[[1500,256]],spiketail:[[1500,256,1000]],lizard:[[1500,300]]}
  const g=new Match(heroes[0]),p=g.player
  let count=0
  for(const c of new Map(g.camps.map(u=>[u.buff,u])).values()){
    g.time=30;g.golem(c,0)
    Object.assign(p,c.spawn,{hp:p.max})
    c.aggro=p
    const motions=clips(c)
    for(const name of monsterClips(c).filter(k=>k.startsWith('Atk'))){
      const before=p.hp
      g.golem(c,0)
      const {at}=c.monsterStrike
      const [action,elapsed]=monsterPose(c,at,motions,false)
      assert.equal(action,name)
      const frame=elapsed*motions[name].rate
      const [period,contact,span=period]=clocks[c.buff][c.swing]
      assert.ok(Math.abs((c.next-g.time)*1000-period)<1e-6,c.buff)
      assert.ok(Math.abs((at-g.time)*1000-contact)<1e-6,c.buff)
      const expected=contact/span*(motions[name].rows.length-1)
      assert.ok(Math.abs(frame-expected)<1e-6,c.buff+' '+name+' '+frame)
      assert.equal(g.shots.length,0)
      g.time=at-.001;g.golem(c,0)
      assert.equal(p.hp,before)
      g.time=at;g.golem(c,0)
      assert.ok(p.hp<before)
      const after=p.hp
      g.golem(c,0)
      assert.equal(p.hp,after)
      g.time=c.next
      count++
    }
  }
  assert.equal(count,17)
})

test('escaping, interruption, leash resets and death prevent delayed camp damage',()=>{
  for(const interrupt of [
    (g,c,p)=>p.x+=c.range+.1,
    (g,c)=>c.stun=g.time+1,
    (g,c,p)=>p.x+=14,
    (g,c,p)=>p.life++,
    (g,c,p)=>g.hurt(p,c,1e6)
  ]){
    const g=new Match(heroes[0]),c=g.camps[0],p=g.player
    g.time=30;g.golem(c,0)
    Object.assign(p,c.spawn)
    c.aggro=p;g.golem(c,0)
    const {at}=c.monsterStrike
    interrupt(g,c,p)
    const hp=p.hp
    g.time=at;g.golem(c,.03)
    assert.equal(c.monsterStrike,null)
    assert.equal(p.hp,hp)
  }
})

test('river boss attacks wait for contact, respect reach and alternate clips',()=>{
  for(const [id,frames] of Object.entries({overlord:[366,349],tyrant:[296,361],storm:[505,451]})){
    const g=new Match(heroes[0]),p=g.player,b=g.units.find(u=>u.buff===id)
    g.time=b.deadUntil
    riverTick(g,b,0)
    g.time+=4
    const motions=clips(b)
    for(const [i,frame] of frames.entries()){
      Object.assign(p,b.spawn,{x:b.x+2})
      b.aggro=p
      riverTick(g,b,0)
      const {at}=b.monsterStrike
      const [action,age]=monsterPose(b,at,motions,false)
      assert.equal(action,i===0?'Atk1':id==='overlord'?'Atk3':'Atk2')
      if(id==='storm'){
        assert.equal(at,g.time+frame/1000)
        assert.ok(Math.abs(age*motions[action].rate-(i?13:12))<1e-6)
      }
      else{
        const span=id==='tyrant'?1600:i?1800:1500
        const clip=motions[action]
        assert.equal(at,g.time+frame/1000)
        assert.ok(Math.abs(age*clip.rate-(clip.rows.length-1)*frame/span)<1e-6)
        assert.equal(monsterPose(b,g.time+span/1000+.01,motions,false)[0],'Idle')
      }
      assert.equal(g.shots.length,0)
      const before=p.hp
      g.time=at-.01;riverTick(g,b,0)
      assert.equal(p.hp,before)
      if(i)p.x+=b.range+.1
      g.time=at;riverTick(g,b,0)
      assert.equal(p.hp<before,!i)
      assert.equal(b.monsterStrike,null)
      g.time=b.next
    }
  }
})

test('slam warnings lock the ground and align damage with each boss strike',()=>{
  for(const [id,action,frame] of [['overlord','Spell2',30],['tyrant','Spell1',44],['storm','Spell1',23]]){
    const g=new Match(heroes[0]),p=g.player,b=g.units.find(u=>u.buff===id)
    g.time=b.deadUntil;riverTick(g,b,0);g.time+=4
    Object.assign(p,b.spawn);p.x+=3
    Object.assign(b,{aggro:p,slam:g.time})
    riverTick(g,b,0)
    assert.equal(b.action,action)
    assert.deepEqual(b.face,{x:1,y:0})
    const z=b.impact,motions=clips(b),before=p.hp
    assert.equal(z.at,g.time+(id==='tyrant'?1.5:id==='storm'?26/30:1))
    assert.equal(z.radius,id==='overlord'?6.5:5)
    assert.equal(z.x,b.x+(id==='tyrant'?1.67:id==='storm'?0:3))
    const age=t=>monsterPose(b,t,motions,false)[1]
    assert.ok(age(z.at-.01)<age(z.at)&&age(z.at)<age(z.at+.01))
    assert.ok(Math.abs(age(z.at)*motions[action].rate-frame)<1e-6)
    p.x=z.x+z.radius
    const other=g.heroes[1]
    Object.assign(other,{x:p.x+.01,y:p.y})
    g.time=z.at-.01;riverTick(g,b,0)
    assert.equal(p.hp,before)
    g.time=z.at;riverTick(g,b,0)
    assert.ok(z.hit&&p.hp<before&&p.stun>g.time)
    assert.equal(p.launchedUntil,p.stun)
    assert.equal(other.stun,0)
    const after=p.hp
    riverTick(g,b,0)
    assert.equal(p.hp,after)
  }
})

test('Dark Tyrant keeps four separately textured armor meshes on its animated skeleton',()=>{
  const {parts,nodes}=asset('tyrant'),sources=asset('sources')
  const normal=parts.filter(p=>!p.dark),armor=parts.filter(p=>p.dark)
  assert.equal(normal.length,1)
  assert.equal(normal[0].index.length,960*3)
  assert.equal(armor.length,4)
  assert.equal(new Set(armor.map(p=>p.diffuse)).size,4)
  for(const p of armor){
    assert.match(p.name,/^PVPMonster_Darkoppressor_New_/)
    assert.ok(p.bones.every(id=>nodes[id]))
    const source=sources[p.diffuse]
    assert.equal(source.match,'visual')
    assert.ok(sources[p.diffuse+'/material'].sha256)
    assert.ok(sources[p.diffuse+'/texture'].sha256)
    const png=readFileSync(new URL('../web/assets/'+p.diffuse,import.meta.url))
    const size=p.name.includes('TouBu')?512:128
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[size,size])
  }
})

test('Overlord keeps the active torso on a separate APK texture',()=>{
  const {parts,nodes}=asset('overlord'),sources=asset('sources')
  const torso=parts.find(p=>p.name==='PVPMonster_OverLord_ShenTi_Mid')
  assert.equal(torso.index.length,3630)
  assert.ok(torso.bones.every(id=>nodes[id]))
  assert.equal(torso.diffuse,'overlord-shenti.png')
  assert.ok(!torso.dark)
  assert.equal(sources[torso.diffuse+'/material'].key,'4708044bb51b13e6')
  assert.equal(sources[torso.diffuse+'/texture'].key,'4999507c7b354dc2')
  assert.equal(sources[torso.diffuse].key,'febab63aac635c9c')
  const png=readFileSync(new URL('../web/assets/'+torso.diffuse,import.meta.url))
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[256,256])
})

test('buff crystals use opposing APK rotations, separate materials and ground planes',()=>{
  const buffs=asset('golem-buffs'),sources=asset('sources')
  for(const [key,rate,count] of [['crimson',-9,252],['azure',9,324]]){
    const part=buffs[key]
    assert.equal(part.degreesPerSecond,rate)
    assert.equal(part.index.length,count)
    assert.equal(part.ground.name,'MS_longbuff_002_Plane001')
    assert.ok(sources[key+'-crystals/AnimationClip'].sha256)
    for(const [suffix,match] of [['crystals','visual'],['ground','substitute']]){
      const prefix=key+'-'+suffix
      for(const type of ['Mesh','Material','Texture2D','prefab'])assert.ok(sources[prefix+'/'+type].sha256)
      assert.equal(sources[prefix+'.png'].match,match)
      const png=readFileSync(new URL('../web/assets/'+prefix+'.png',import.meta.url))
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[256,256])
    }
  }
})

test('crystal highlights retain the APK material settings and identify substitute masks',()=>{
  const buffs=asset('golem-buffs'),sources=asset('sources')
  for(const [key,velocity,offset,gain,threshold] of [
    ['azure',[-1,2.5,-1,-5],[.7,.2],1.2,.1],
    ['crimson',[1,-2,-1,-5],[.7,0],2,.27]
  ]){
    const {highlight:h,index,name}=buffs[key]
    assert.equal(h.name,name.replace(/001$/,'002'))
    assert.equal(h.index.length,index.length)
    assert.deepEqual(h.speed,velocity)
    assert.deepEqual(h.offset,offset)
    assert.ok(Math.abs(h.gain-gain)<1e-6)
    assert.ok(Math.abs(h.threshold-threshold)<1e-6)
    assert.equal(h.width,1.5)
    for(const type of ['Mesh','Material','Texture2D','DissolveTex','prefab'])assert.ok(sources[key+'-highlight/'+type].sha256)
  }
  for(const [name,size] of [['noise',128],['line',64]]){
    const file='golem-'+name+'.png'
    assert.equal(sources[file].match,'substitute')
    const png=readFileSync(new URL('../web/assets/'+file,import.meta.url))
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[size,size])
  }
})

test('Tempest Dragon glow and smoke retain their APK bindings, transparency and material references',()=>{
  const {nodes,parts}=asset('storm'),sources=asset('sources')
  const layers=parts.filter(p=>p.stormEffect)
  assert.equal(layers.length,2)
  for(const [i,part] of layers.entries()){
    assert.equal(part.name,'PVPMonster_FengBaoLongWang_Vfx0'+(i+1))
    const effect=part.stormEffect
    assert.deepEqual(part.bones.map(k=>nodes[k].name),i?['Bone_016','Bone_016_L']:['Bone_005','Bone_016_L','Bone_016'])
    assert.equal(effect.alpha.length,i?522:316)
    assert.equal(effect.alpha.length*3,part.position.length)
    assert.equal(part.weights.length,effect.alpha.length*4)
    assert.equal(Math.min(...effect.alpha),0)
    assert.equal(Math.max(...effect.alpha),255)
    assert.equal(effect.gain,2)
    const prefix=i?'storm-smoke/':'storm-glow/'
    for(const id of i?['Material','_MainTex1','_MainTex2']:['Material','_MainTex'])assert.ok(sources[prefix+id].sha256)
    for(const layer of [effect.map,effect.mask].filter(Boolean))assert.ok(sources[layer.substitute].sha256)
  }
  assert.deepEqual(layers[1].stormEffect.speed,[7,0,3,0])
})

test('both golem defeat skins follow the battle rig and retain separate material curves',()=>{
  const sources=asset('sources')
  for(const [id,bones,end,speed] of [['azure',37,1.13,[-3,1]],['crimson',39,.86,[3,0]]]){
    const layer=asset(id+'-defeat'),clip=asset(id+'-dead')
    assert.equal(layer.bones.length,bones)
    for(const suffix of ['', '-detail']){
      const {nodes}=asset(id+suffix)
      assert.ok(layer.bones.every(key=>nodes[key]))
    }
    for(const key of ['prefab','Mesh','Material'])assert.ok(sources[id+'-defeat/'+key].sha256)
    const effect=layer.defeat
    assert.equal(effect.rate,clip.rate)
    assert.equal(effect.fade.length,clip.rows.length)
    assert.equal(effect.threshold.length,clip.rows.length)
    assert.equal(effect.threshold[0],-.31)
    assert.ok(Math.abs(effect.threshold.at(-1)-end)<.001)
    assert.equal(effect.fade[0],1)
    assert.equal(effect.fade.at(-1),0)
    assert.deepEqual(effect.speed,speed)
  }
})

test('both golems sample all Float channels once over the resolved knock-up, then resume stun',()=>{
  for(const buff of ['azure','crimson']){
    const u={buff,hp:500,stunStart:2,stun:3,launchDuration:.75,launchedUntil:2.75}
    const motions=clips(u)
    const keys=clip=>new Set(clip.tracks.map(track=>track.join()))
    assert.equal(motions.Float.tracks.length,122)
    assert.deepEqual(keys(motions.Float),keys(motions.Idle))
    assert.deepEqual(monsterPose(u,2,motions),['Float',0,true])
    assert.deepEqual(monsterPose(u,2.375,motions),['Float',10/30,true])
    assert.deepEqual(monsterPose(u,2.75,motions),['Stun',.75,false])
    assert.deepEqual(monsterPose(u,3,motions),['Idle',3,false])
  }
})

test('Tempest attack events coincide with the two claw poses on the rendered rig',()=>{
  const {nodes,parts}=asset('storm')
  const model=instantiate(nodes,parts,null,null,null,true)
  const u={buff:'storm',boss:true,action:'Atk1',hp:1,attackAt:1204,next:1205.7}
  const motions=clips(u)
  for(const [swing,bone,axis,extreme] of [[0,'Bone_015','z',Math.max],[1,'Bone_015_L','y',Math.min]]){
    u.swing=swing
    const [action,age]=monsterPose(u,monsterContact(u),motions,false)
    const clip=motions[action],joint=model.getObjectByName(bone)
    const samples=clip.rows.map((_,i)=>{
      animate(model,clip,i/clip.rate,false,true)
      model.updateMatrixWorld(true)
      return joint.getWorldPosition(new Vector3())[axis]
    })
    assert.equal(Math.round(age*clip.rate),samples.indexOf(extreme(...samples)))
  }
})
