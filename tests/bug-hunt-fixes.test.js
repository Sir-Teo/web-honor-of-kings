import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {webcrypto} from 'node:crypto'
import vm from 'node:vm'
import * as T from '../web/lib/three.module.min.js'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {riverTick,lightning} from '../web/river.js'
import {considerSurrender,propose} from '../web/surrender.js'
import {purchase,indexOf} from '../web/equipment.js'
import {canTeleport} from '../web/common.js'
import {canMoonguard} from '../web/moonguard.js'
import {beginPractice,changePracticeHero} from '../web/practice.js'
import {interruptStar} from '../web/starburn.js'
import {open} from '../web/nav.js'
import {crimsonHit} from '../web/crimson.js'
import {maim} from '../web/active-items.js'
import {magicHit} from '../web/magic-items.js'
import {defenseHit} from '../web/defense-items.js'
import {gearHit} from '../web/item-effects.js'
import {weaponHit} from '../web/weapons.js'
import {soundRecorder} from '../web/sound-recording.js'
import {beginRecording,captureFrame,finishRecording,frameAt} from '../web/map-recording.js'
import {fadeBody} from '../web/models.js'
import {clips} from '../web/sound-clips.js'
import {watchGame} from '../web/watch-game.js'

function duel(id,enemyId=166){
  const g=new Match(heroes.find(h=>h.id===id))
  g.wave=Infinity;g.bot=g.defend=()=>{}
  const u=g.player,v=g.heroes[5]
  if(enemyId&&v.hero.id!==enemyId)v.hero=heroes.find(h=>h.id===enemyId)
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],mana:2000,maxMana:2000})
  Object.assign(v,{x:53,y:50,hp:50000,max:50000,ranks:[1,1,1],mana:2000,maxMana:2000})
  const run=s=>{for(let i=0;i<Math.round(s*30);i++)g.tick(1/30)}
  return {g,u,v,run}
}

test('respawned river bosses keep indomitable CC immunity',()=>{
  const g=new Match(heroes.find(h=>h.id===112))
  g.wave=Infinity;g.bot=g.defend=()=>{}
  g.time=240
  for(const b of g.bosses)riverTick(g,b,0)
  const overlord=g.bosses[0]
  assert.equal(overlord.indomitable,Infinity)
  g.hurt(g.player,overlord,1e6)
  assert.equal(overlord.hp,0)
  g.time=overlord.deadUntil
  riverTick(g,overlord,0)
  assert.equal(overlord.hp,overlord.max)
  assert.equal(overlord.indomitable,Infinity)
  // Shark Cannon point-blank knockback must not displace a respawned Overlord.
  const start={x:overlord.x,y:overlord.y}
  Object.assign(g.player,{x:overlord.x-1.5,y:overlord.y,ranks:[1,1,1]})
  assert.ok(g.cast(g.player,1,{x:1,y:0}))
  for(let i=0;i<15;i++)g.tick(1/30)
  assert.deepEqual({x:overlord.x,y:overlord.y},start)

  // Tempest Dragon also keeps indomitable after respawning.
  g.time=1200
  g.tick(.05)
  g.hurt(g.player,g.storm,1e6)
  g.time=g.storm.deadUntil
  riverTick(g,g.storm,0)
  assert.equal(g.storm.indomitable,Infinity)
})

test('Tyrant lightning is secondary damage and does not proc attack equipment',()=>{
  const g=new Match(heroes[0])
  g.wave=Infinity;g.bot=g.defend=()=>{}
  const p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50,reign:100,boltReady:0,weapons:new Set([1159,1128,11210])})
  Object.assign(e,{x:52,y:50,hp:5000,max:5000})
  lightning(g,p,e)
  assert.ok(e.hp<5000)
  assert.ok(!p.tempestCount&&!p.frostbiteReady&&!e.freezeCount&&!e.imperil)
})

test('Frozen Breath respects indomitable and all remaining item/buff/mech slows honor Resistance Boots',()=>{
  // Frozen Breath must not slow indomitable targets.
  {
    const {g,u,v}=duel(142)
    u.magicItems=new Set([1234])
    v.indomitable=g.time+5
    magicHit(g,u,v,'Basic attack')
    assert.ok(!(v.freezeSlow>g.time))
  }
  const cases=[
    ['Frozen Breath',(g,u,v)=>{u.magicItems=new Set([1234]);magicHit(g,u,v,'Basic attack')},'freezeSlow'],
    ['Frostspear',(g,u,v)=>{u.weapons=new Set([1128]);gearHit(g,u,v,'Basic attack')},'freezeSlow'],
    ['Ominous Premonition',(g,u,v)=>{v.defenseItems=new Set([1333]);defenseHit(g,v,u,50)},'coldUntil',true],
    ['Glacial Buckler',(g,u,v)=>{u.defenseItems=new Set([1336]);defenseHit(g,u,v,u.max*.2);for(let i=0;i<3;i++)g.tick(1/30)},'shockUntil'],
    ['Maim',(g,u,v)=>{u.weapons=new Set([11311]);maim(u,v,g.time,u.hero.skills[0][0])},'maimSlow'],
    ['Frostscar',(g,u,v)=>{u.defenseItems=new Set([13310]);u.master={until:g.time+5,scar:true};weaponHit(g,u,v,{used:false,life:u.life,master:u.master})},'scarSlow'],
    ['Crimson buff',(g,u,v)=>{u.crimson=g.time+10;crimsonHit(u,v,g.time)},'chill'],
    ['Liu Shan S3',(g,u,v)=>{g.cast(u,2,{x:1,y:0});for(let i=0;i<60&&!(v.mechSlow>g.time);i++)g.tick(1/30)},'mechSlow']
  ]
  for(const [label,apply,field,onAttacker] of cases){
    const spans=[1411,1422].map(boots=>{
      const {g,u,v}=duel(label==='Liu Shan S3'?114:166)
      const victim=onAttacker?u:v
      v.x=51.5
      victim.boots=boots
      apply(g,u,v)
      return victim[field]-g.time
    })
    assert.ok(spans[0]>0,label)
    assert.ok(Math.abs(spans[1]/spans[0]-.75)<.03,label+': '+spans)
  }
})

test('Watch 5v5 (botPlayer) never starts surrender votes',()=>{
  const g=watchGame({pick:heroes[0],settings:{difficulty:'Normal'}})
  g.time=400
  g.score=[0,20]
  assert.equal(propose(g),false)
  assert.equal(considerSurrender(g,0),false)
  assert.ok(!g.vote)
})

test('Arthur silence interrupts Angela beam once her shield breaks',()=>{
  const {g,u,v,run}=duel(142,166)
  v.x=52
  assert.ok(g.cast(u,2,{x:1,y:0}))
  run(.6)
  // Break Angela's shield so she loses CC immunity.
  g.hurt(v,u,u.shield+50,false,true)
  assert.ok(g.cast(v,0))
  run(.25)
  g.attack(v,u)
  run(.5)
  assert.ok(u.silence>g.time)
  assert.equal(u.beam>g.time,false)
})

test('Dian Wei skill cleanse removes Garuda Dread and restores equipment attack',()=>{
  const {g,u,v,run}=duel(129,110)
  u.gold=10000
  assert.ok(purchase(u,indexOf(1133))) // Eternity Blade (+AD)
  u.hp=u.max=50000
  const fullAtk=u.atk
  v.x=51.5
  assert.ok(g.cast(v,2,{x:0,y:1}))
  run(1.0)
  assert.ok(g.cast(v,2,{x:0,y:1})) // trigger Dread burst
  run(.6)
  assert.ok(u.dread>g.time)
  assert.ok(u.atk<fullAtk)
  assert.ok(g.cast(u,0))
  assert.equal(u.dread,0)
  assert.equal(u.atk,fullAtk)
})

test('Consort Yu immune and Ying starGuard clear on death, and interruptStar keeps Purify immunity',()=>{
  // Consort Yu immune cleared on death
  {
    const {g,u,v}=duel(174)
    assert.ok(g.cast(u,1))
    assert.ok(u.immune>g.time)
    g.hurt(v,u,1e6,true)
    assert.equal(u.hp,0)
    assert.equal(u.immune,0)
  }
  // Ying starGuard cleared on death & Purify preserved on interruptStar
  {
    const {g,u,v}=duel(538)
    assert.ok(g.cast(u,2,{x:1,y:0}))
    assert.ok(u.starGuard>g.time)
    u.purifyUntil=g.time+1.5
    interruptStar(u,g.time)
    assert.ok(u.indomitable>=u.purifyUntil)
    u.cd[2]=0
    assert.ok(g.cast(u,2,{x:1,y:0}))
    assert.ok(u.starGuard>g.time)
    g.hurt(v,u,1e6,true)
    assert.equal(u.hp,0)
    assert.equal(u.starGuard,0)
  }
})

test('Lu Bu sweep does not enchant halberd when blocked by Wukong Shroud',()=>{
  const {g,u,v,run}=duel(123,167)
  v.x=52.5
  assert.ok(g.cast(v,0))
  assert.ok(v.shroud>g.time)
  assert.ok(g.cast(u,0,{x:1,y:0}))
  run(.7)
  assert.equal(u.enchant,0)
  assert.ok(v.shield>0)
})

test('Kaizer S3 recast while armored does not double-count armorAttack',()=>{
  const runOnce=recast=>{
    const {g,u,v,run}=duel(193,169)
    u.ranks=[1,1,3]
    v.x=51.5
    v.baseDefense={armor:0,resist:0}
    assert.ok(g.cast(u,2))
    run(1.1) // armor active
    assert.ok(u.armorUntil>g.time)
    if(recast){
      u.cd[2]=0
      assert.ok(g.cast(u,2))
      run(1.1)
    }
    const before=v.hp
    run(1.0)
    return before-v.hp
  }
  assert.equal(runOnce(true),runOnce(false))
})

test('stuns interrupt Wuyan S1, Devara S1, Gao S3, and Dian Wei S1 Cleave',()=>{
  // Wuyan S1 hammerDash
  {
    const {g,u,run}=duel(117)
    assert.ok(g.cast(u,0,{x:1,y:0}))
    assert.ok(u.hammerDash)
    const x=u.x
    u.stun=g.time+2
    run(.3)
    assert.equal(u.hammerDash,null)
    assert.equal(u.x,x)
  }
  // Devara S1 lightningDash
  {
    const {g,u,v,run}=duel(537)
    assert.ok(g.cast(u,0,{x:1,y:0}))
    assert.ok(u.lightningDash)
    const x=u.x,hp=v.hp
    u.stun=g.time+2
    run(.3)
    assert.equal(u.lightningDash,null)
    assert.equal(u.x,x)
    assert.equal(v.hp,hp)
    assert.ok(open(u.x,u.y))
  }
  // Gao S3 strike
  {
    const {g,u,v,run}=duel(153)
    assert.ok(g.cast(u,2,{x:1,y:0}))
    assert.ok(u.strike)
    const x=u.x,hp=v.hp
    u.stun=g.time+2
    run(.5)
    assert.equal(u.strike,null)
    assert.equal(u.x,x)
    assert.equal(v.hp,hp)
    assert.ok(open(u.x,u.y))
  }
  // Dian Wei S1 empowered cleave
  {
    const {g,u,v,run}=duel(129)
    v.x=54.5
    assert.ok(g.cast(u,0))
    g.attack(u,v)
    assert.ok(u.dianMotion)
    const x=u.x,hp=v.hp
    u.stun=g.time+2
    run(.4)
    assert.equal(u.dianMotion,null)
    assert.equal(u.x,x)
    assert.equal(v.hp,hp)
  }
})

test('canTeleport blocks Garuda volley and canMoonguard blocks Liu Shan claw',()=>{
  {
    const {g,u,run}=duel(110)
    assert.ok(g.cast(u,2,{x:1,y:0}))
    run(.5) // past busy, still firing volley
    assert.ok(u.volley)
    assert.equal(canTeleport(g,u),false)
  }
  {
    const {g,u}=duel(114)
    u.magicItems=new Set([1239])
    assert.ok(g.cast(u,1,{x:1,y:0}))
    assert.ok(u.claw)
    assert.equal(canMoonguard(g,u),false)
  }
})

test('Arthur Excalibur seal clears on death and Practice hero switch, and Practice hero switch never traps in walls',()=>{
  // Death cleanup
  {
    const {g,u,v,run}=duel(166)
    v.x=52
    assert.ok(g.cast(u,2,{x:1,y:0}))
    run(.5)
    const seal=g.fx.find(f=>f.arthur==='seal')
    assert.ok(seal&&seal.owner===u&&seal.duration>0)
    g.hurt(v,u,1e6,true)
    assert.equal(seal.duration,0)
  }
  // Practice switch cleanup + wall safety
  {
    const g=new Match(heroes.find(h=>h.id===537),{},null,heroes,null,'Standard',null,heroes.find(h=>h.id===169))
    g.wave=Infinity;g.bot=g.defend=()=>{}
    // Place Devara inside a non-open wall coordinate.
    Object.assign(g.player,{x:23.5,y:57})
    assert.equal(open(g.player.x,g.player.y),false)
    assert.ok(changePracticeHero(g,heroes.find(h=>h.id===166),'flash',0))
    assert.ok(open(g.player.x,g.player.y))
    // Arthur seal removed when switching away from Arthur
    const enemy=g.heroes[1]
    Object.assign(g.player,{x:50,y:50,ranks:[1,1,1]})
    Object.assign(enemy,{x:52,y:50,hp:50000,max:50000})
    assert.ok(g.cast(g.player,2,{x:1,y:0}))
    for(let i=0;i<15;i++)g.tick(1/30)
    assert.ok(g.fx.some(f=>f.arthur==='seal'))
    assert.ok(changePracticeHero(g,heroes.find(h=>h.id===142),'flash',0))
    assert.equal(g.fx.some(f=>f.arthur==='seal'),false)
  }
})

test('soundRecorder omits recall audio during Wukong Nimbus Cloud flight',()=>{
  const g=new Match(heroes.find(h=>h.id===167))
  g.wave=Infinity;g.bot=g.defend=()=>{}
  const rec=soundRecorder(g)
  const u=g.player
  Object.assign(u,{x:50,y:50})
  u.recall=g.time+8
  rec.capture()
  g.tick(1/30)
  // Enter Nimbus Cloud mid-recall
  u.nimbus={start:g.time,end:g.time+2}
  u.recall=g.time+2
  rec.capture()
  const cues=rec.finish().filter(c=>c.key==='recall')
  assert.equal(cues.length,1)
  assert.ok(cues[0].until<=g.time+1e-8)
})

test('minimap replay keeps hero dash interpolation right before a death frame',()=>{
  const g=new Match(heroes.find(h=>h.id===117))
  g.wave=Infinity;g.bot=g.defend=()=>{}
  const u=g.player,v=g.heroes[5]
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:60,y:50,hp:50000,max:50000})
  beginRecording(g)
  g.tick(1/30);captureFrame(g,true)
  // Start a dash on the player and kill them within the next 0.1s so the death frame has hp=0.
  assert.ok(g.cast(u,0,{x:1,y:0}))
  const startX=u.x
  g.tick(1/30);captureFrame(g)
  g.tick(1/30);captureFrame(g)
  const midTime=g.time,midX=u.x
  assert.ok(midX>startX+.2)
  g.hurt(v,u,1e6,true)
  captureFrame(g)
  const track=finishRecording(g)
  const frame=frameAt(track,midTime)
  assert.ok(Math.abs(frame.heroes[0].x-midX)<.15)
})

test('fadeBody fades both base and transformed skinned meshes for Hero 537 (Devara)',()=>{
  const makeMesh=()=>{
    const mesh=new T.SkinnedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial())
    mesh.outline={visible:true}
    return mesh
  }
  const base=new T.Group(),transformed=new T.Group(),group=new T.Group()
  const m1=makeMesh(),m2=makeMesh()
  base.add(m1);transformed.add(m2)
  group.add(base,transformed)
  group.base=base;group.transformed=transformed
  fadeBody(group,.36)
  assert.equal(m1.material.opacity,.36)
  assert.equal(m2.material.opacity,.36)
  assert.equal(m1.outline.visible,false)
  assert.equal(m2.outline.visible,false)
  fadeBody(group,1)
  assert.equal(m1.material.opacity,1)
  assert.equal(m2.material.opacity,1)
  assert.equal(m1.outline.visible,true)
  assert.equal(m2.outline.visible,true)
})

test('audio playClip scales packed clip duration by playback rate and survives start() failures',async t=>{
  const nativeFetch=globalThis.fetch,starts=[]
  let failNext=false
  globalThis.document={hidden:false}
  globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)})
  globalThis.AudioContext=class{
    state='running'
    currentTime=0
    async decodeAudioData(){return {length:48000,numberOfChannels:1,duration:2}}
    createBufferSource(){
      return {
        playbackRate:{value:1},
        connect(){},disconnect(){},
        start(when,offset,duration){
          if(failNext){failNext=false;throw Error('boom')}
          starts.push({when,offset,duration,rate:this.playbackRate.value})
        },
        stop(){if(!starts.length)throw Error('not started')}
      }
    }
    createGain(){return {gain:{},connect(){},disconnect(){}}}
  }
  t.after(()=>{
    delete globalThis.document
    delete globalThis.AudioContext
    globalThis.fetch=nativeFetch
  })
  const audio=await import('../web/audio.js?bug-hunt-rate')
  audio.configureAudio({sound:true})
  audio.unlock()
  const clip=clips['166-attack'],rawDur=clip[2]/24000
  await audio.playClip('166-attack',.3,undefined,0,false,0,.5)
  await audio.playClip('166-attack',.3,undefined,0,false,0,2)
  assert.ok(Math.abs(starts[0].duration-rawDur/.5)<1e-9)
  assert.ok(Math.abs(starts[1].duration-rawDur/2)<1e-9)
  // Failing start() must not poison playing or throw in stopSounds().
  failNext=true
  assert.equal(await audio.playClip('166-attack',.3,undefined,0,false,0,1),undefined)
  assert.doesNotThrow(()=>audio.stopSounds())
})

test('pages-worker revalidates index.html with no-cache and retries manifest after transient network failure',async()=>{
  const origin='https://example.test/hok/'
  const files={'index.html':'page-v1','assets/a.png':'one'}
  const hash=new Uint8Array(await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode('one')))
  const manifestBody=JSON.stringify({'assets/a.png':Buffer.from(hash.subarray(0,8)).toString('hex')})
  const calls=[],entries=new Map(),listeners={}
  let failManifest=true
  const store={
    match:async key=>entries.get(key)?.clone(),
    put:async(key,response)=>{entries.set(key,response.clone())},
    keys:async()=>[...entries.keys()].map(url=>({url})),
    delete:async key=>entries.delete(key)
  }
  vm.runInNewContext(readFileSync('tools/pages-worker.js','utf8'),{
    self:{location:new URL(origin+'sw.js'),skipWaiting:()=>{},clients:{claim:async()=>{}},
      addEventListener:(type,fn)=>{listeners[type]=fn}},
    caches:{open:async()=>store},
    crypto:webcrypto,URL,Response,Headers,
    fetch:async(input,init)=>{
      const url=typeof input==='string'?input:input.url
      const path=url.slice(origin.length)
      calls.push({path,cache:init?.cache})
      if(path==='manifest.json'){
        if(failManifest)throw TypeError('transient')
        return new Response(manifestBody,{headers:{'Content-Type':'application/json'}})
      }
      return new Response(files[path||'index.html']||'',{headers:{'Content-Type':'text/plain'}})
    }
  })
  let done
  listeners.activate({waitUntil:p=>{done=p}})
  await done
  assert.ok(calls.some(c=>c.path==='index.html'&&c.cache==='no-cache'))
  // Network recovers before asset request: worker must retry manifest.json and cache assets/a.png.
  failManifest=false
  const waits=[];let answer
  listeners.fetch({request:{url:origin+'assets/a.png',mode:'cors',method:'GET',headers:new Headers()},
    respondWith:v=>{answer=v},waitUntil:v=>waits.push(v)})
  await answer
  await Promise.all(waits)
  assert.ok([...entries.keys()].some(url=>url.includes('assets/a.png?v=')))
  // Navigation request also passes cache:'no-cache'.
  calls.length=0
  listeners.fetch({request:{url:origin,mode:'navigate',method:'GET',headers:new Headers()},
    respondWith:v=>{answer=v},waitUntil:v=>waits.push(v)})
  await answer
  assert.ok(calls.some(c=>c.path===''&&c.cache==='no-cache'))
})
