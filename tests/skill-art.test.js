import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes,skillIcon} from '../web/heroes.js'
import {passiveIcon} from '../web/passives.js'

const json=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
const sources=json('web/assets/sources.json')
const originals=json('tools/skills.json'),supplements=json('tools/skill-art.json')

test('all skill slots have distinct APK images and declared source streams',()=>{
  const consumed=new Set()
  for(const hero of heroes){
    const active=hero.skills.map((_,i)=>skillIcon(hero,i))
    if(hero.id===153)active.push(skillIcon(hero,3))
    const paths=[...active,passiveIcon(hero)].map(markup=>markup.match(/src="assets\/([^"]+)"/)[1])
    assert.equal(new Set(paths).size,paths.length,hero.name)
    for(const path of paths){
      const file=readFileSync(new URL('../web/assets/'+path,import.meta.url))
      assert.equal(file.toString('ascii',1,4),'PNG')
      assert.ok(sources[path]?.sha256,hero.name+' '+path)
      if(!path.startsWith('skills/'))continue
      const id=path.slice(7,-4)
      assert.equal(sources[path].key,originals[id]??supplements[id])
      consumed.add(id)
    }
  }
  // Teleport reuses an APK beam sprite as the common skill's button.
  const teleport='skills/common-teleport.png'
  assert.equal(sources[teleport].key,supplements['common-teleport'])
  assert.equal(readFileSync(new URL('../web/assets/'+teleport,import.meta.url)).readUInt32BE(16),128)
  consumed.add('common-teleport')
  for(const id of Object.keys(supplements)){
    assert.ok(!originals[id],id+' duplicates a dedicated icon')
    assert.ok(consumed.has(id),id+' not used by any skill')
  }
})
