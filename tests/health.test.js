import test from 'node:test'
import assert from 'node:assert/strict'
import {placeBars} from '../web/health.js'

test('same-position enemies clear the player bar and its control badge',()=>{
  const player={team:0,indomitable:3},enemy={team:1}
  for(const width of [48,90,105]){
    const [a,b]=placeBars([enemy,player].map(u=>({u,x:175,y:142,width})),player,1)
    assert.equal(b.u,player)
    assert.equal(b.y,142)
    assert.ok(a.y+43*Math.max(.32,width/186)<b.y-29)
  }
})
test('unrelated units keep their own bar positions',()=>{
  const player={team:0}
  const bars=placeBars([{u:player,x:60,y:142,width:90},{u:{team:1},x:300,y:142,width:90}],player,1)
  assert.ok(bars.every(b=>b.y===142))
})
