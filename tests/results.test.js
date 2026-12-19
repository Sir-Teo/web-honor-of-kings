import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {mvp,wealth,time} from '../web/match-ui.js'

test('both localized titles and five scoreboard layers retain their APK dimensions',()=>{
  const read=file=>readFileSync(new URL('../web/assets/'+file,import.meta.url))
  const sources=JSON.parse(read('sources.json'))
  for(const [name,w,h] of [
    ['victory',222,46],['defeat',222,46],['score-center',360,112],
    ['score-blue',304,72],['score-red',304,72],['board-blue',344,32],['board-red',344,32]
  ]){
    const file=name+'.png',image=read(file)
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[w,h])
    const pkg=w===222?'2000000000':'0'
    for(const ref of [file,'settlement/'+name+'/texture']){
      assert.equal(sources[ref].package??'0',pkg)
      assert.match(sources[ref].sha256,/^[a-f0-9]{64}$/)
    }
    assert.equal(sources[file].match,'visual')
  }
})

test('combat statistics exclude absorbed damage, overkill and minion hits',()=>{
  const g=new Match(heroes[0]),u=g.player,v=g.heroes[5]
  v.shield=150
  g.hurt(u,v,200)
  assert.equal(v.taken,50)
  assert.equal(u.damage,50)
  g.hurt(g.add(0,'minion',v,100,10,2),v,20)
  assert.equal(v.taken,50)
  g.hurt(u,v,1e6)
  assert.equal(u.damage,v.max-20)
  assert.equal(u.damage,v.taken)
  assert.equal(mvp(g.heroes.slice(0,5)),u)
  const before=wealth(u)
  assert.ok(g.buy(u,1))
  assert.equal(wealth(u),before)
})

test('objectives record structures and river kills with the credited side and time',()=>{
  const g=new Match(heroes[0]),u=g.player
  g.time=240;g.tick(.01)
  g.hurt(u,g.bosses[0],1e6)
  const lane=g.defenses.filter(d=>d.team&&d.lane===2).reverse()
  for(const target of [...lane,g.bases[1]])g.hurt(u,target,1e6)
  assert.deepEqual(g.objectives.map(o=>o.name),['Overlord','Outer tower','Inner tower','High ground tower','Crystal'])
  assert.ok(g.objectives.every(o=>o.team===0&&o.by==='Arthur'&&time(o.time)==='04:00'))
  assert.equal(u.structureDamage,lane.reduce((s,d)=>s+d.max,0)+g.bases[1].max)
})
