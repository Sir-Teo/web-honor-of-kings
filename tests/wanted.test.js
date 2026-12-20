import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes,draftPool} from '../web/heroes.js'
import {BanPick} from '../web/ban-pick.js'
import {wantedHeroes,frequentHeroes,replaceWanted} from '../web/wanted.js'

const ids=list=>list.map(h=>h.id)
test('invalid or duplicate saved IDs cannot steal one of the three slots',()=>{
  for(const invalid of [null,123,'123',{},[null,999,'166']])assert.deepEqual(wantedHeroes(invalid),[])
  assert.deepEqual(ids(wantedHeroes([null,123,166,123,99,110,114])),[123,166,110])
  const initial=wantedHeroes([123,166,110])
  assert.deepEqual(ids(replaceWanted(initial,0,initial[2])),[110,166,123])
  assert.deepEqual(ids(replaceWanted(initial,1,heroes[1])),[123,142,110])
  assert.deepEqual(ids(initial),[123,166,110])
  const partial=initial.slice(0,1)
  assert.deepEqual(ids(replaceWanted(partial,1,initial[0])),[123])
  assert.equal(replaceWanted(partial,3,heroes[0]),partial)
})

test('automatic portraits count personal matches and break ties by recency using canonical heroes',()=>{
  const history=[109,117,123,166,123,117,123].map(id=>({
    player:{hero:{id,lane:'Jungle'}},winner:1,heroes:[{hero:heroes[0]}]
  }))
  assert.deepEqual(frequentHeroes([]),[])
  const list=frequentHeroes(history)
  assert.deepEqual(ids(list),[123,117,109])
  assert.equal(list[0].lane,'Clash Lane')
  assert.ok(list.every(h=>heroes.includes(h)))
})

test('allies avoid banning backups when possible and enemies remain free to take them',()=>{
  const wanted=wantedHeroes([166,123,117])
  const d=new BanPick({pick:wanted[0],pool:heroes,opposition:heroes,wanted})
  d.plan(wanted[0],0)
  d.start()
  assert.ok(d.ban(heroes[2]))
  assert.ok(!d.bans[0].some(h=>wanted.includes(h)))
  assert.ok(d.bans[1].includes(wanted[0]))
  assert.equal(d.suggestion(),wanted[1])
  assert.ok(d.pick(wanted[2]))
  assert.equal(d.player.id,117)
})

test('manual intent beats a saved list and automatic substitutions respect a fixed lane',()=>{
  const wanted=wantedHeroes([166,105,153])
  const d=new BanPick({pick:heroes[0],pool:heroes,opposition:heroes,wanted,fixedLane:'Jungle'})
  d.plan(heroes[0],0)
  d.start()
  d.ban(heroes[2])
  assert.ok(!d.remaining.includes(heroes[0]))
  assert.equal(d.suggestion(),wanted[2])
  const other=new BanPick({pick:heroes[20],pool:heroes,opposition:heroes,wanted})
  other.plan(heroes[20],0)
  other.start()
  other.ban(heroes[2])
  assert.equal(other.suggestion(),heroes[20])
})

test('backup preferences keep all ten seats and six bans distinct on either first-pick side',()=>{
  let seed=432
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
  for(let i=0;i<400;i++){
    const pool=draftPool(rand),opposition=draftPool(rand)
    const wanted=pool.slice(0,3),pick=pool[i%4]
    const d=new BanPick({pick,pool,opposition,wanted})
    d.plan(pick,i%5,i%2)
    d.start()
    d.ban()
    d.advance(true)
    const next=d.suggestion()
    assert.ok(d.pick(next))
    d.advance(true)
    assert.equal(d.phase,'ready')
    assert.equal(new Set(ids([...d.bans.flat(),...d.lineup().pool])).size,16)
  }
})

test('timeout bans are opt-in and skip shown heroes and preferences in order',()=>{
  const [pick,backup,other,last]=heroes
  const d=new BanPick({pick,wanted:[backup],banPresets:[pick,backup,other]})
  d.start()
  assert.equal(d.timeoutBan,undefined)
  d.autoBan=true
  assert.equal(d.timeoutBan,other)
  d.wanted.push(other)
  assert.equal(d.timeoutBan,undefined)
  d.banPresets=[last,other,pick]
  assert.equal(d.timeoutBan,last)
  assert.ok(d.ban(backup))
  assert.equal(d.bans[0][0],backup)
  assert.equal(d.timeoutBan,undefined)
})
