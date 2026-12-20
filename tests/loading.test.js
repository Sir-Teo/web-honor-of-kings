import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {loadingMotion as m} from '../web/assets/loading-motion.js'
import {heroes,matchTeams,swapBotLanes} from '../web/heroes.js'
import {heroSkills} from '../web/hero-skills.js'
import {laneMatchup,versus} from '../web/loading.js'

test('both loading teams retain the APK name shade, percentage colors and sliced player strip',()=>{
  assert.deepEqual(m.percent,{blue:'#6fa2eb',red:'#f25a5a'})
  assert.deepEqual(m.shade,{blue:'#020417',red:'#170202'})
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const [asset,w,h] of [['mine',68,22],['normal',144,109],['shade',4,42]]){
    const name='loading-'+asset+'.png'
    const data=readFileSync('web/assets/'+name)
    assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[w,h])
    assert.match(sources[name].atlas,/^loading\/(common\/)?pixels$/)
  }
})

test('both card rows start outside their slots and reach the center at frame 30',()=>{
  assert.equal(m.height,312)
  assert.equal(m.rate,60)
  assert.equal(m.blue.length,32)
  assert.equal(m.red.length,m.alpha.length)
  assert.deepEqual([m.blue[0],m.red[0],m.alpha[0]],[354,-354,0])
  assert.equal(m.alpha.findIndex(n=>n>0),16)
  assert.equal(m.alpha.findIndex(n=>n===1),30)
  assert.ok(m.blue[22]>0&&m.red[22]<0&&Math.abs(m.red[22])>m.blue[22])
  for(const track of [m.blue,m.red])assert.ok(track.slice(30).every(n=>n===0))
  assert.equal(m.vsRate,30)
  assert.deepEqual(m.vs.slice(22),[0,.49999,1])
})

test('hint controls, portrait and detail follow distinct APK samples and reference the supplied sheets',()=>{
  assert.ok(m.hint.portrait[12]>0&&m.hint.label[12]===0)
  assert.ok(m.hint.toggle[18]>m.hint.label[18])
  for(const layer of Object.values(m.detail)){
    assert.equal(layer.x[0],.2)
    assert.equal(layer.y[0],.2)
    assert.equal(layer.alpha[0],0)
    assert.equal(layer.alpha[4],1)
    assert.equal(layer.x.at(-1),1)
    assert.equal(layer.y.at(-1),1)
  }
  assert.notDeepEqual(m.detail.Bg.x,m.detail.ContentImg.x)
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const key of ['bar','frame','open','close','panel','tip']){
    const file='loading-'+key+'.png',entry=sources[file]
    assert.ok(existsSync('web/assets/'+file))
    assert.match(entry.asset,/^Global_/)
    assert.ok(['ab21189399c335fd','64e7ea83760ecd5e'].includes(sources[entry.atlas].key))
  }
})

test('every hero can read active and passive skills with the assigned lane opponent',()=>{
  for(const h of heroes){
    const [ally,enemy]=matchTeams(h,heroes)
    const units=[...ally,...enemy].map((hero,i)=>({team:Number(i>=5),hero}))
    const g={player:units[0],heroes:units}
    const [self,rival]=laneMatchup(g)
    assert.equal(self.id,h.id)
    assert.equal(rival.lane,h.lane)
    assert.ok(enemy.includes(rival))
    assert.ok(versus(g).includes('Enemy skills · '+rival.name))
    const skills=heroSkills(self)
    assert.equal(skills.length,self.id===153?5:4)
    for(const skill of skills){
      assert.ok(skill.title&&skill.text)
      const src=skill.icon.match(/src="([^"]+)"/)[1]
      assert.ok(existsSync('web/'+src),src)
    }
  }
})

test('the opponent follows swapped lane slots and a single practice opponent including mirror picks',()=>{
  const pick=heroes[0],first=matchTeams(pick,heroes)[1]
  const other=first.find(h=>h.lane!==pick.lane)
  const swapped=swapBotLanes(pick,heroes,1,pick.lane,other.lane)
  const player={hero:pick,team:0}
  const rivals=matchTeams(pick,swapped)[1].map(hero=>({hero,team:1}))
  assert.equal(laneMatchup({player,heroes:[player,...rivals]})[1].id,other.id)
  for(const hero of [pick,other]){
    assert.deepEqual(laneMatchup({player,heroes:[player,{hero,team:1}]}),[pick,hero])
  }
})
