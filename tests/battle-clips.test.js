import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {heroes,attackClips,previewClips} from '../web/heroes.js'
import {heroActions} from '../web/hero-actions.js'
import {battleClips,legacyClips} from '../web/battle-clips.js'
import {greeting,hasFollowMe,restClips} from '../web/locomotion.js'

const assignments=JSON.parse(readFileSync('tools/clips.json'))
const sources=JSON.parse(readFileSync('web/assets/sources.json'))

test('Furious Advance loads the double’s own staff and execution animations',()=>{
  const actions=battleClips(heroes.find(h=>h.id===167))
  for(const [name,frames,key] of [['DoubleStrike',38,'c4a8e6a4d6983992'],['DoubleExecute',32,'7cea6fa6ae1e4ac0']]){
    assert.ok(actions.includes(name))
    const file='167-'+name.toLowerCase()+'.json'
    assert.equal(sources[file].key,key)
    const clip=JSON.parse(readFileSync('web/assets/'+file))
    assert.equal(clip.rows.length,frames)
    assert.equal(clip.rate,30)
    for(const model of ['167','167-low']){
      const {parts}=JSON.parse(readFileSync('web/assets/'+model+'.json'))
      const tracks=new Set(clip.tracks.map(([bone])=>bone))
      assert.ok(parts.every(part=>part.bones.every(bone=>tracks.has(bone))))
    }
  }
  assert.ok(!actions.includes('Execute'))
})

test('Wukong empowered staff actions can share their entire decoded track',()=>{
  const clip=readFileSync('web/assets/167-atk4_2.json')
  for(const take of [3,4]){
    assert.ok(clip.equals(readFileSync('web/assets/167-atk4_'+take+'.json')),
      'Remove the shared motion URL if the APK exports change')
  }
})

function verify(id,required,optional,preview){
  const all=new Set([...required,...optional,...preview])
  assert.equal(new Set(required).size,required.length,'duplicate loading slots')
  assert.deepEqual([...all].sort(),Object.keys(assignments[id]).sort(),'every export has a consumer')
  for(const name of all){
    const file=id+'-'+name.toLowerCase()+'.json'
    assert.equal(sources[file]?.key,assignments[id][name],file)
    assert.ok(existsSync('web/assets/'+file),file)
  }
}

for(const hero of heroes)test(hero.name+' links all exported clips to battle, selection or gestures',()=>{
  const {id}=hero
  const optional=['Idle','Run'].flatMap(action=>restClips(id,action))
  if(hasFollowMe(id))optional.push('FollowMe',greeting(id))
  const preview=heroActions(id).map(([key])=>key).filter(key=>key!=='Attack')
  if(id===193){
    preview.push(...attackClips(id).map(key=>key+'_Suit'))
    for(const i of [0,1])preview.push(...previewClips(hero,i,true))
  }
  const required=battleClips(hero)
  verify(id,required,optional,preview)
  for(const action of optional)assert.ok(!required.includes(action),'optional clip delays entry')
  if(id===537)verify('legacy',legacyClips,[],['Idle',...attackClips(id),...previewClips(hero,0),...previewClips(hero,1)])
})
