import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes,attackClips} from '../web/heroes.js'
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
  for(const [id,expected] of [[142,[1,2,3,1]],[166,[1,2,1,2]],[112,[1,2,1,2,3]],[169,[1,1,1,1]]]){
    const g=new Match(heroes.find(h=>h.id===id)),u=g.player
    for(const [i,n] of expected.entries()){
      g.time=i
      g.attack(u,g.heroes[5])
      assert.equal(u.action,'Atk'+n)
    }
    g.time+=3
    g.attack(u,g.heroes[5])
    assert.equal(u.action,'Atk1')
  }
})
