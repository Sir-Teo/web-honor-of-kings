import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes,attackClips,basicAttacks,nextSwing} from '../web/heroes.js'
import {Match} from '../web/game.js'

test('Every basic attack track resolves against its selected APK skeleton',()=>{
  const asset=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
  let extras=0
  for(const h of heroes){
    const {nodes}=asset(h.id)
    const clips=attackClips(h.id)
    if(h.id===193)clips.push(...clips.map(name=>name+'_Suit'))
    for(const action of clips){
      const clip=asset(h.id+'-'+action.toLowerCase())
      if(action!=='Atk1')extras++
      for(const [key] of clip.tracks)assert.ok(nodes[key])
      const length=clip.tracks.reduce((n,[,p])=>n+(p==='quaternion'?4:3),0)
      assert.ok(clip.rows.length>1&&clip.rows.every(r=>r.length===length&&r.every(Number.isFinite)))
    }
  }
  assert.deepEqual(attackClips(169),['Atk1','Atk2'])
  assert.equal(extras,58)
})

test('Repeated attacks chain, reset after a break and leave special shots available',()=>{
  for(const [id,expected] of [[142,[1,2,3,1]],[166,[1,2,1,2]],[112,[1,2,1,2,3]],[169,[1,1,1,2]]]){
    const g=new Match(heroes.find(h=>h.id===id)),u=g.player
    // Play the release events too. Advancing the clock by assignment
    // skips Luban's shot counter and leaves the previous shot in hand.
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    Object.assign(u,{x:50,y:50})
    const enemy=Object.assign(g.heroes[5],{x:52,y:50,hp:30000,max:30000})
    const advance=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
    for(const n of expected){
      g.attack(u,enemy)
      assert.equal(u.action,'Atk'+n,u.hero.name)
      advance(30)
    }
    // Angela retains the next hand at four seconds. Arthur's first
    // swipe lasts ten seconds, independent of his current cooldown.
    if(id===142){
      advance(90)
      g.attack(u,enemy)
      assert.equal(u.action,'Atk2')
      advance(150)
    }else advance(id===166?270:90)
    g.attack(u,enemy)
    assert.equal(u.action,'Atk1')
  }
})

test('named previews point at the same powered attacks as the battlefield',async()=>{
  const {heroActions,previewsPassive}=await import('../web/hero-actions.js')
  for(const [id,label] of [[117,'Empowered hammer'],[152,'Triple icicles']]){
    const [action]=heroActions(id).find(([,name])=>name===label)
    const g=new Match(heroes.find(h=>h.id===id)),u=g.player
    Object.assign(u,{hits:2,hammer:id===117?2:0,ranks:[1,1,1]})
    g.attack(u,g.heroes[5])
    assert.equal(action,'Atk3')
    assert.equal(u.action,action)
  }
  assert.equal(previewsPassive(152,'Atk3',true),true)
  assert.equal(previewsPassive(152,'Atk4',true),false)
})

test('each ordinary hero attack retains its next pose until the APK replacement expires',()=>{
  for(const h of heroes){
    if([112,152,537].includes(h.id))continue
    const g=new Match(h),u=g.player
    const window=[117,123,166,174,193,538].includes(h.id)?10:5
    g.attack(u,g.heroes[5])
    assert.equal(u.comboUntil,window,h.name)
    assert.equal(nextSwing(u,window-.001),1%basicAttacks(h.id).length,h.name)
    assert.equal(nextSwing(u,window),0,h.name)
  }
})

test('the hammer slam and enchanted third strike have their own replacement timers',()=>{
  for(const id of [117,123]){
    const g=new Match(heroes.find(h=>h.id===id)),u=g.player
    if(id===117)u.hammer=1
    else Object.assign(u,{attackAt:-1,swing:1,comboUntil:9,enchant:2})
    g.attack(u,g.heroes[5])
    assert.equal(u.action,'Atk3')
    assert.equal(u.comboUntil,id===117?5:8)
  }
})
