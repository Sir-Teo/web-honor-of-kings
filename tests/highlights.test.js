import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {highlight,matchAwards} from '../web/awards.js'
import {highlightMotion as motion} from '../web/assets/highlight.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {time} from '../web/match-ui.js'
import {snapshot,restoreReport} from '../web/history.js'

test('the two settlement icons rise and converge before the label finishes fading in',()=>{
  const read=file=>readFileSync(new URL('../web/assets/'+file,import.meta.url))
  const sources=JSON.parse(read('sources.json'))
  assert.equal(sources['settlement/highlight'].key,'4de539593f086b73')
  assert.equal(sources['settlement/history-highlight'].key,'194978366bc9d28e')
  assert.equal(sources['settlement/history-ribbon'].sha256,sources['highlight.png'].sha256)
  assert.equal(sources['settlement/form'].key,'800cdc45921fb6f5')
  assert.equal(sources['highlight.png'].sprite,'HighlightBg_2')
  const image=read('highlight.png')
  assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[351,35])
  const {size,rate,x,y,scale,alpha,bg,text}=motion
  assert.deepEqual([size,rate,x.length],[34,60,2])
  for(const samples of [...x,y,scale,alpha,bg,text])assert.equal(samples.length,18)
  assert.deepEqual(x.map(xs=>Math.round(xs.at(-1))),[24,61])
  assert.ok(x[0][0]<x[0].at(-1)&&x[1][0]>x[1].at(-1)&&y[0]<y.at(-1))
  assert.equal(scale[0],1.71588)
  assert.deepEqual(alpha,bg)
  assert.deepEqual([alpha.indexOf(1),text.indexOf(1)],[11,16])
  assert.deepEqual([motion.history.x[0],motion.history.x.at(-1)],[-1.60001,17.99993])
  assert.deepEqual([motion.history.scale[0],motion.history.scale.at(-1)],[1.3977,1])
})

test('two timed medals take priority over MVP and team leads, including in History',()=>{
  const g=new Match(heroes[0]),u=g.player
  g.winner=0
  g.time=156
  u.kills=8
  for(const [title,at] of [['Legendary',120],['Triple Kill',121],['Quadra Kill',125]]){
    g.combatLog.push({team:0,by:u.hero.name,killer:u.hero,victim:g.heroes[5].hero,title,at,assists:[]})
  }
  const before=matchAwards(g).get(u)
  const ribbon=highlight(before,time)
  assert.deepEqual([...ribbon.matchAll(/alt="([^"]+)"/g)].map(m=>m[1]),['Quadra Kill','Legendary'])
  assert.match(ribbon,/02:05/)
  assert.deepEqual(before,matchAwards(g).get(u))
  const saved=restoreReport(JSON.parse(JSON.stringify(snapshot(g))))
  assert.equal(highlight(matchAwards(saved).get(saved.player),time),ribbon)
})

test('shared leads count for both heroes and an empty row never borrows an icon',()=>{
  const g=new Match(heroes[0]),[a,b,c,d]=g.heroes
  g.winner=1
  a.kills=7
  b.taken=c.taken=2450
  const awards=matchAwards(g)
  assert.match(highlight(awards.get(a),time),/award-defeat.png.*award-kills.png/)
  for(const hero of [b,c])assert.match(highlight(awards.get(hero),time),/Damage taken <small>2,450/)
  assert.doesNotMatch(highlight(awards.get(d),time),/img|medalHighlight/)
})
