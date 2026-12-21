import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {voiced} from '../web/audio.js'

const manifest=JSON.parse(readFileSync('web/assets/audio/sources.json'))
test('every sound is a nonempty PCM clip linked to an APK event',()=>{
  const events=JSON.parse(readFileSync('tools/events.json'))
  assert.deepEqual(Object.keys(manifest),Object.keys(events))
  for(const [name,info] of Object.entries(manifest)){
    assert.deepEqual([info.bank,info.event,info.media],events[name])
    const file=readFileSync('web/assets/audio/'+name+'.wav')
    assert.equal(file.toString('ascii',8,12),'WAVE')
    assert.equal(file.readUInt32LE(24),24000)
    assert.equal(file.length,44+2*info.samples)
    assert.ok(file.subarray(44).some(n=>n!==0))
  }
})

test('a cue decoded before audio resumes waits for the gesture and respects cancellation',async t=>{
  let context,resume,plays=0
  const nativeFetch=globalThis.fetch
  globalThis.document={hidden:false}
  globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)})
  globalThis.AudioContext=class{
    constructor(){context=this;this.state='suspended'}
    resume(){return new Promise(resolve=>{resume=()=>{this.state='running';resolve()}})}
    async decodeAudioData(){return {duration:2}}
    createBufferSource(){return {connect(){},start(){plays++},stop(){}}}
    createGain(){return {gain:{},connect(){}}}
  }
  t.after(()=>{
    delete globalThis.document
    delete globalThis.AudioContext
    globalThis.fetch=nativeFetch
  })
  const audio=await import('../web/audio.js?gesture')
  for(const action of ['play','cancel','mute','leave','hide']){
    audio.configureAudio({sound:true})
    audio.unlock()
    const controller=new AbortController()
    const pending=audio.sound('start',.35,controller.signal)
    await new Promise(resolve=>setImmediate(resolve))
    if(action==='cancel')controller.abort()
    if(action==='mute')audio.configureAudio({sound:false})
    if(action==='leave')audio.stopSounds()
    if(action==='hide')document.hidden=true
    resume()
    assert.equal(Boolean(await pending),action==='play',action)
    assert.equal(plays,1)
    audio.stopSounds()
    context.state='suspended'
  }
})

test('hero reward sounds distinguish local bonus kills, ordinary kills and assists',()=>{
  assert.equal(manifest['kill-bonus'].event,'Play_ingame_gold_hero_bonus')
  assert.notEqual(manifest.kill.media,manifest['kill-bonus'].media)
  function reward({first=false,step=0,assist=false,allyHit=false,remote=false,tower=false}={}){
    const heard=[]
    const g=new Match(heroes[0],{},key=>heard.push(key))
    g.firstBlood=!first
    const [p,ally,,,,v]=g.heroes
    v.shield=0
    v.bountyStep=step
    const kill=assist||remote?ally:p
    if(allyHit)g.hurt(ally,v,100)
    if(assist)g.hurt(p,v,100)
    if(tower)g.hurt(p,v,200)
    g.hurt(tower?g.defenses.find(u=>u.team===0&&u.kind==='tower'):kill,v,1e6)
    return heard.filter(k=>['kill','kill-bonus','gold'].includes(k))
  }
  assert.deepEqual(reward(),['kill'])
  assert.deepEqual(reward({step:-2}),['kill'])
  assert.deepEqual(reward({first:true}),['kill-bonus'])
  assert.deepEqual(reward({step:3,tower:true}),['kill-bonus'])
  assert.deepEqual(reward({allyHit:true}),['kill-bonus'])
  assert.deepEqual(reward({assist:true,step:3}),['gold'])
  assert.deepEqual(reward({remote:true,first:true}),[])
})

test('skill cues fire only on a successful cast and stay local',()=>{
  for(const id of voiced){
    const cues=[]
    const g=new Match(heroes.find(h=>h.id===id),{},(key,volume)=>cues.push([key,volume]))
    const p=g.player
    p.ranks=[1,0,0] // Exercise the first skill clip across the whole roster.
    g.cue(g.heroes[5],'remote')
    assert.equal(cues.length,0)
    assert.ok(g.cast(p,0))
    assert.equal(g.cast(p,0),false)
    assert.deepEqual(cues,[[id+'-0',1]])
    for(const suffix of ['attack',0,1,2])assert.ok(manifest[id+'-'+suffix])
  }
})

test('the nine matched summoner casts play their own clips once, even on a cooldown retry',()=>{
  const spells={execute:'blow',sprint:'wind_run',stun:'stun',frenzy:'fury',intimidate:'exhaust',
    heal:'heal',smite:'smite',flash:'flash',cleanse:'cleanse'}
  for(const [key,event] of Object.entries(spells)){
    const cues=[],g=new Match(heroes[0],{},key=>cues.push(key)),p=g.player
    p.common=key
    Object.assign(g.heroes[5],{x:p.x+1,y:p.y,hp:1700})
    g.add(1,'minion',p,2000,1,1)
    assert.ok(g.useCommon(p))
    assert.equal(g.useCommon(p),false)
    assert.deepEqual(cues,[key])
    assert.equal(manifest[key].event,'Play_summoner_spells_'+event)
  }
})

test('tower shots, colored shield transitions and destruction use local APK events',()=>{
  for(const team of [0,1]){
    const cues=[],g=new Match(heroes[0],{},key=>cues.push(key))
    const d=g.defenses.find(v=>v.tier===3&&v.team===team)
    const m=g.add(1-team,'minion',d,3000,1,1)
    Object.assign(g.player,{x:d.x+2,y:d.y})
    g.wave=Infinity;g.bot=()=>{}
    g.defend(d)
    g.tick(.04)
    assert.ok(cues.includes('tower-attack')&&!cues.includes('tower-hit'))
    g.tick(.27)
    assert.ok(cues.includes('tower-attack')&&cues.includes('tower-hit'))
    g.hurt(m,d,1700)
    g.hurt(m,d,1700)
    g.hurt(m,d,1e5)
    const color=team?'red':'blue'
    for(const key of ['tower-damage','tower-generate-'+color,'tower-break-'+color,'tower-dead']){
      assert.ok(cues.includes(key)&&manifest[key],key)
    }
  }
})

function encounter(id,d=3){
  const cues=[]
  const g=new Match(heroes.find(h=>h.id===id),{},key=>cues.push(key))
  const u=g.player,e=g.heroes[5]
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:50+d,y:50,hp:50000,max:50000,hero:heroes[0]})
  g.wave=Infinity;g.bot=g.defend=()=>{}
  function advance(frames){
    for(let i=0;i<frames;i++)g.tick(1/30)
    for(const key of cues)assert.ok(manifest[key],key)
  }
  return {g,u,e,cues,advance}
}

test('Moonslash plays each impact once across a group and stays silent on a miss',()=>{
  const {g,u,cues,advance}=encounter(538)
  g.add(1,'minion',{x:53,y:50},2000,0,1)
  g.cast(u,0,{x:1,y:0})
  advance(12)
  assert.deepEqual(cues,['538-0','538-cut','538-return'])
  u.cd[0]=0
  g.cast(u,0,{x:-1,y:0})
  advance(12)
  assert.equal(cues.length,4)
})

test('a blocked skill only plays the cast, and a sustained beam limits repeat hits',()=>{
  const {g,u,e,cues,advance}=encounter(142)
  e.invulnerable=1
  g.cast(u,0,{x:1,y:0})
  advance(33)
  assert.deepEqual(cues,['142-0'])
  g.cast(u,2,{x:1,y:0})
  // The 450 ms sound cooldown permits every other 250 ms strike.
  advance(70)
  assert.equal(cues.filter(key=>key==='142-beam').length,5)
  advance(30)
  assert.equal(cues.filter(key=>key==='142-beam').length,6)
})

test('Devara uses separate close and ranged attacks and misses a retreating target',()=>{
  for(const d of [2,7]){
    const {g,u,e,cues,advance}=encounter(537,d)
    g.attack(u,e)
    assert.deepEqual(cues,[d===2?'537-close':'537-attack'])
    advance(21)
    assert.equal(cues[1],d===2?'537-close-hit':'537-hit')
  }
  const {g,u,e,cues,advance}=encounter(537,2)
  g.attack(u,e)
  e.x+=6
  advance(21)
  assert.deepEqual(cues,['537-close'])
})

test('pit and buff impacts require contact and respect vision',()=>{
  const {g,u,e,cues}=encounter(166)
  e.hiddenUntil=5
  for(const monster of [...g.bosses,...g.camps.filter(m=>['azure','crimson'].includes(m.buff))]){
    monster.hp=monster.max
    g.time+=.3
    const n=cues.length
    g.monsterHit(monster,e,50)
    assert.equal(cues.length,n)
    g.monsterHit(monster,u,50)
    assert.equal(cues.at(-1),monster.buff+'-impact')
    if(monster.boss){
      g.monsterHit(monster,u,50,'Slam')
      assert.equal(cues.at(-1),monster.buff+'-smash')
    }
  }
  for(const key of cues)assert.ok(manifest[key],key)
})

test('a shielded contact plays an impact even when no HP is lost',()=>{
  const {g,u,e,cues,advance}=encounter(538)
  const hp=e.hp
  e.shield=5000
  e.shieldUntil=5
  g.cast(u,0,{x:1,y:0})
  advance(12)
  assert.equal(e.hp,hp)
  assert.ok(e.shield<5000)
  assert.deepEqual(cues,['538-0','538-cut','538-return'])
})

test('enemy sounds respect brush, active scouting, stealth and fog even under the camera',()=>{
  const {g,u,e,cues}=encounter(166)
  Object.assign(u,{x:46,y:46})
  Object.assign(e,{x:43,y:43})
  g.cue(e,'in grass')
  g.scout(u,e,2,1)
  g.cue(e,'scouted')
  e.hiddenUntil=1
  g.cue(e,'stealth')
  g.time=1
  g.cue(e,'expired')
  g.audioView={x:50,y:50,halfWidth:12}
  Object.assign(u,{x:5,y:95})
  Object.assign(e,{x:50,y:50})
  g.cue(e,'fog')
  g.cue({x:50,y:50},'blind blast')
  assert.deepEqual(cues,['scouted'])
})

test('panning to a teammate moves the listener while personal cues remain centered',()=>{
  const cues=[]
  const g=new Match(heroes[0],{},(...cue)=>cues.push(cue))
  const ally=g.heroes[1]
  Object.assign(ally,{x:45,y:50})
  g.cue(ally,'distant')
  g.audioView={x:50,y:50,halfWidth:10}
  g.cue(ally,'left')
  ally.x=55
  g.cue(ally,'right')
  g.cue(g.player,'self')
  assert.deepEqual(cues.map(([key,,pan])=>[key,pan]),[['left',-.5],['right',.5],['self',0]])
  assert.equal(cues[0][1],cues[1][1])
  assert.equal(cues[2][1],1)
})

test('alternate takes share an event and have distinct APK source recordings',async()=>{
  const {variants}=await import('../web/assets/audio/variants.js')
  let total=0
  for(const [key,n] of Object.entries(variants)){
    const {bank,event,sha256}=manifest[key],seen=new Set([sha256])
    for(let i=2;i<=n;i++){
      const clip=manifest[key+'-alt'+i]
      assert.equal(clip.event,event)
      assert.equal(clip.bank,bank)
      seen.add(clip.sha256)
      total++
    }
    assert.equal(seen.size,n,key)
  }
  assert.equal(total,Object.keys(manifest).filter(k=>/-alt\d+$/.test(k)).length)
})

test('Devara keeps the attack stance through contact when Legacy expires',()=>{
  for(const [d,enhanced,start,hit] of [
    [2,false,'close','legacy-close-hit'],[7,false,'attack','legacy-hit'],
    [2,true,'close-enhanced','close-enhanced-hit'],[7,true,'enhanced','legacy-hit']
  ]){
    const {g,u,e,cues,advance}=encounter(537,d)
    u.legacyUntil=g.time+.01
    u.thunderHit=enhanced?g.time+2:0
    g.attack(u,e)
    advance(21)
    assert.deepEqual(cues.slice(0,2),['537-legacy-'+start,'537-'+hit])
  }
})

test('Devara’s delayed blast retains the form used to launch it',()=>{
  for(const slot of [0,1]){
    const {g,u,cues,advance}=encounter(537,3)
    u.legacyUntil=g.time+.01
    assert.ok(g.cast(u,slot,{x:1,y:0}))
    assert.equal(cues[0],'537-legacy-'+slot)
    advance(32)
    if(slot===1)assert.ok(cues.includes('537-legacy-blast'))
  }
})
