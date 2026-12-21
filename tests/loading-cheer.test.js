import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cheerMotion as m} from '../web/assets/cheer-motion.js'
import {particleFrame} from '../web/particle-frame.js'
import {openingMotion as entry} from '../web/assets/cheer-opening.js'
import {openingCheer,updateCheer} from '../web/loading-cheer.js'

test('loading cheers use both button states, all five portrait bindings and the team controller',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.deepEqual(m.slots,[20,63,106,149,192])
  for(const [name,w,h] of [['send',60,66],['sent',60,66],['banner',199,44],['light',128,128],['fist',128,128]]){
    const asset='cheer-'+name+'.png'
    const file=readFileSync('web/assets/'+asset)
    assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20)],[w,h])
    if(w===128)assert.equal(sources[asset].match,'visual')
    else assert.equal(sources[asset].atlas,'loading/pixels')
  }
  for(let i=1;i<=5;i++)assert.ok(sources['loading/cheer/portrait-'+i].key)
  assert.equal(sources['loading/cheer/celebration'].key,'f0d648326229844c')
  assert.deepEqual([m.rate,m.opacity.length,m.opacity[10],m.opacity[20]],[60,22,.50001,1])
})

test('the two light strips converge before the team banner opens and the fist fades',()=>{
  const [left,right]=m.lines
  assert.ok(left[0][0]<-450&&right[0][0]>450)
  assert.ok(left[18][0]>left[0][0]&&right[18][0]<right[0][0])
  for(const track of m.lines){
    assert.equal(track.length,m.banner.length)
    assert.equal(track.at(-1)[3],0)
    assert.equal(Math.max(...track.map(f=>f[3])),.50196)
  }
  assert.equal(m.burst,17)
  assert.equal(m.banner.findIndex(a=>a>0),25)
  assert.equal(m.banner.findIndex(a=>a===1),29)
  const peak=particleFrame(m.fist,.2)
  assert.ok(peak.alpha>.58&&peak.width>26)
  assert.equal(particleFrame(m.fist,1),undefined)
})

test('the in-battle signal uses the match clock, respects reduced motion and yields on expiry',()=>{
  assert.equal(entry.opacity.length,162)
  assert.equal(entry.burst,39)
  const g={time:0,settings:{quality:'standard'}}
  openingCheer(g)
  assert.equal(g.teamMessages.length,1)
  assert.equal(g.scoreMessage.image,'assets/cheer-punch.png')
  const styles=new Map(),classes=new Set()
  const node={style:{setProperty:(k,v)=>styles.set(k,v),removeProperty:k=>styles.delete(k)},
    classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k)}}
  const sample=(frame,steady=false)=>{
    g.time=frame/entry.rate
    node.hidden=g.time>=g.scoreMessage.until
    return updateCheer(node,g,{matches:steady})
  }
  sample(30)
  assert.equal(styles.get('--fist'),1)
  assert.equal(styles.get('--band'),0)
  assert.equal(styles.get('--glow'),0)
  sample(45)
  const paused=[...styles]
  assert.ok(styles.get('--glow')>.9)
  sample(45)
  assert.deepEqual([...styles],paused)
  sample(45,true)
  assert.equal(styles.get('--band'),1)
  assert.equal(styles.get('--glow'),0)
  assert.equal(styles.get('--fist'),0)
  g.settings.quality='eco'
  sample(25)
  assert.equal(styles.get('--band'),1)
  g.settings.quality='high'
  sample(145)
  assert.equal(styles.get('--band'),.5)
  assert.equal(sample(161),false)
  assert.equal(classes.size+styles.size,0)
})
