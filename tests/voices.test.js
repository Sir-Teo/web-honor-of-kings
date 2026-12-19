import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {lines,lineFor,speaker} from '../web/voices.js'
import {variants} from '../web/assets/audio/variants.js'
import {portalTick,beginPortal} from '../web/portal.js'

const manifest=JSON.parse(readFileSync('web/assets/audio/sources.json'))
test('each selectable line is linked to voice media from the APK',()=>{
  const keys=Object.entries(lines).flatMap(([id,events])=>events.map(e=>'voice-'+id+'-'+e))
  const takes=keys.flatMap(k=>Array.from({length:variants[k]||1},(_,i)=>i?k+'-alt'+(i+1):k))
  assert.deepEqual(takes.sort(),Object.keys(manifest).filter(k=>k.startsWith('voice-')).sort())
  for(const key of keys){
    if(key.endsWith('-select')){
      const event={105:4217191742,169:394863227,142:3702511763}[key.split('-')[1]]
      assert.equal(manifest[key].event,event)
      assert.equal(variants[key],3)
    }else assert.match(manifest[key].event,/_VO_/i)
  }
  assert.equal(lineFor(537,'kill2'),'kill')
  assert.equal(lineFor(110,'kill5'),'kill5')
  assert.equal(lineFor(166,'q'),undefined)
})

test('voice priority interrupts pending downloads and lower priority lines without overlapping',async()=>{
  const settings={sound:true,voices:true},played=[]
  const say=speaker(538,settings,(key,volume,signal)=>{
    const node=new EventTarget()
    played.push({key,signal,node})
    return node
  })
  const first=say('firstmove')
  await say('q')
  await say('first')
  await first
  assert.equal(played.length,2)
  assert.ok(played[0].signal.aborted)
  played[0].node.dispatchEvent(new Event('ended'))
  await say('r')
  await say('kill2')
  assert.equal(played.length,3)
  assert.ok(played[1].signal.aborted)
  await say('death')
  assert.ok(played[2].signal.aborted)
  settings.voices=false
  await say('revive')
  settings.voices=true;settings.sound=false
  await say('revive')
  assert.equal(played.length,3)
})

function match(id){
  const g=new Match(heroes.find(h=>h.id===id)),p=g.player,heard=[]
  g.onVoice=event=>heard.push(event)
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(p,{ranks:[1,1,1],x:50,y:50})
  return {g,p,heard}
}
test('Ying speaks on first movement and each credited chain kill, excluding bot actions',()=>{
  const {g,p,heard}=match(538)
  g.walk(p,{x:1,y:0},.1)
  g.walk(p,{x:1,y:0},.1)
  g.cast(g.heroes[5],0)
  for(const e of g.heroes.filter(h=>h.team!==p.team))g.hurt(p,e,1e6,false,true)
  assert.deepEqual(heard,['firstmove','first','kill2','kill3','kill4','kill5'])
})
test('Garuda speaks on a successful burst, death and return',()=>{
  const {g,p,heard}=match(110)
  assert.ok(g.cast(p,2))
  assert.ok(!g.cast(p,2))
  g.time=.5
  assert.ok(g.cast(p,2))
  g.hurt(g.heroes[5],p,1e6,false,true)
  g.time=p.deadUntil
  g.tick(.03)
  assert.deepEqual(heard,['r','burst','death','revive'])
})
test('Devara uses legacy lines only in the alternate form and TP only on arrival',()=>{
  const {g,p,heard}=match(537)
  Object.assign(p,g.sprite.spawn)
  Object.assign(g.portal,{owner:p,open:true})
  const tower=g.defenses.find(d=>!d.team&&d.kind==='tower')
  assert.ok(beginPortal(g,p,tower))
  assert.equal(heard.length,0)
  g.time=3
  portalTick(g)
  p.legacyUntil=5
  assert.ok(g.cast(p,1))
  assert.ok(!g.cast(p,1))
  assert.deepEqual(heard,['tp','legacy-e'])
})
