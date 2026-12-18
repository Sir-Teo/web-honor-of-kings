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

test('skill cues fire only on a successful cast and stay local',()=>{
  for(const id of voiced){
    const cues=[]
    const g=new Match(heroes.find(h=>h.id===id),{},(key,volume)=>cues.push([key,volume]))
    const p=g.player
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
