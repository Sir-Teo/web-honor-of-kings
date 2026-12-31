import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {contactFrame,contactLayers,strikeContact} from '../web/contact.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const ids=[105,106,110,112,114,117,129,152,153,166,167,174,184]
const read=file=>readFileSync(new URL('../web/assets/'+file,import.meta.url))
const sources=JSON.parse(read('sources.json'))

test('both APK tiers verify their prefab, color, size tracks and decoded sprite',()=>{
  for(const [quality,lod] of [['eco',4],['standard',3],['high',3]]){
    const profile=contactLayers(quality)
    assert.deepEqual(Object.keys(profile),[...ids.map(String),'valiant','lane2','lane3','lizard','boar','piglet','venom'])
    for(const [key,group] of Object.entries(profile)){
      const source=sources['contact/'+key+'/LOD'+lod]
      assert.ok(source.prefab.endsWith('_LOD'+lod))
      for(const layer of group){
        assert.equal(sources[layer.map+'.png'].match,'visual')
        const file=read(layer.map+'.png')
        assert.ok([64,128,256].includes(file.readUInt32BE(16)))
        assert.equal(file.readUInt32BE(16),file.readUInt32BE(20))
        const age=layer.delay+.05
        const a=contactFrame(layer,age,.8,0,false)
        assert.ok(a.width>0&&a.height>0&&a.alpha>0,layer.map)
        assert.deepEqual(a,contactFrame(layer,age,.8,0,false))
        assert.ok(contactFrame(layer,age,.8,0,true).alpha<a.alpha)
        assert.equal(contactFrame(layer,layer.delay+layer.life+.001,.8,0,false),undefined)
      }
    }
  }
})

test('contact curves inherit prefab scale on both tiers, except shape-only emitters',()=>{
  const near=(value,target)=>assert.ok(Math.abs(value-target)<1e-6,`${value} != ${target}`)
  for(const quality of ['eco','high']){
    const layers=contactLayers(quality)
    // BaoDian01 inherits 0.5 two levels up from yingzheng_skill03_hurt.
    const [feather]=layers[110]
    near(feather.width[0][1],5*.5)
    near(feather.width[1][3],-5.210264325*.5)
    for(const [key,scale] of [['boar',.6],['piglet',.55]]){
      const [burst]=layers[key]
      near(burst.width.at(-1)[1],3.5*scale)
      near(burst.width[1][2],7*scale)
      near(burst.width[1][3],7*scale)
    }
    // Wukong's glow1 also has a 0.6 transform, but uses Shape scaling.
    near(layers[167][0].width.at(-1)[1],3.6)
  }
})

function duel(id,quality){
  const g=new Match(heroes.find(h=>h.id===id),{quality})
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  const u=g.player,v=g.heroes[5]
  Object.assign(u,{x:50,y:50})
  Object.assign(v,{x:53,y:50,max:5000,hp:5000,shield:1000,shieldUntil:10})
  const effects=()=>g.fx.filter(f=>f.kind==='contact')
  const finish=()=>{
    for(let i=0;i<60&&!effects().length;i++)g.tick(1/60)
    return effects()
  }
  return {g,u,v,finish,effects}
}

test('basic attacks emit on contact with a shield and keep their original position',()=>{
  for(const id of ids)for(const quality of ['eco','high']){
    const {g,u,v,finish,effects}=duel(id,quality)
    g.attack(u,v)
    assert.equal(effects().length,0)
    const [hit]=finish()
    assert.equal(hit?.contact,id,id+' '+quality)
    assert.equal(hit.start,g.time)
    assert.ok(v.shield<1000)
    v.x+=2
    assert.deepEqual(hit.p,{x:53,y:50})
    for(let i=0;i<23;i++)g.tick(1/60)
    assert.equal(effects().length,0)
  }
})

test('Valiant Charge consumes its attack boost before the longer hit flash starts',()=>{
  for(const quality of ['eco','high']){
    const {g,u,v,finish}=duel(166,quality)
    u.charge=g.time+3
    g.attack(u,v)
    assert.equal(u.charge,0)
    const [hit]=finish()
    assert.equal(hit.contact,'valiant')
    assert.equal(hit.duration,.3)
    assert.equal(g.fx.find(f=>f.kind==='melee').contactKey,'valiant')
    assert.equal(contactLayers(quality)[166][0].life,.1)
  }
})

test('Arthur’s flash and charge streak keep their impact point and lifetime through 3D replay seeks',()=>{
  for(const charge of [false,true]){
    const {g,u,v,effects}=duel(166,'standard')
    if(charge)u.charge=3
    beginRecording(g)
    g.attack(u,v)
    for(let tick=0;tick<25&&!effects().length;tick++){
      g.tick(1/30)
      captureFrame(g)
    }
    const [hit]=effects()
    assert.ok(hit)
    v.y+=2
    g.tick(.4)
    captureFrame(g)
    const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
    const sample=offset=>{
      seek(hit.start+offset,0)
      return game.fx.find(f=>f.kind==='contact')
    }
    assert.equal(sample(hit.duration+.01),undefined)
    const copy=sample(hit.duration-.01)
    assert.equal(copy.contact,charge?'valiant':166)
    assert.deepEqual(copy.p,hit.p)
    assert.equal(copy.height,hit.height)
    assert.equal(sample(-.001),undefined)
    assert.equal(sample(0).contact,copy.contact)
  }
})

test('an interrupted windup, a missed punch and a concealed target produce no flash',()=>{
  for(const id of ids){
    const {g,u,v,finish}=duel(id)
    if(id===174)g.sample=()=>false // Ordinary arrows have a windup.
    g.attack(u,v)
    u.stun=1.1
    assert.deepEqual(finish(),[],String(id))
    v.hiddenUntil=5
    assert.equal(strikeContact(g,v,id),undefined)
  }
  const {g,u,v,finish}=duel(105)
  g.attack(u,v)
  v.x+=4
  assert.deepEqual(finish(),[])
})

test('delays, lifetime ranges, repeat bursts and reduced motion use the prefab clocks',()=>{
  const high=contactLayers('high')
  for(const layer of high[105]){
    assert.equal(layer.delay,.1)
    assert.equal(contactFrame(layer,.09,1,0,false),undefined)
  }
  assert.deepEqual(high[184].filter(l=>l.map==='contact-song').map(l=>l.delay),[0,.07])
  assert.equal(high[112][0].minLife,.1)
  assert.equal(high[112][0].life,.13)
  assert.ok(contactFrame(high[152][0],.05,2,1,false))
  assert.equal(contactFrame(high[152][0],.05,2,1,true),undefined)
})

test('Garuda can flash on each pierced target, and archers and wizards use their own streams',()=>{
  const {g,u,v,effects}=duel(110)
  const second=g.add(1,'minion',{x:56,y:50},2000,0,0)
  g.attack(u,v)
  for(let i=0;i<60&&second.hp===2000;i++)g.tick(1/60)
  assert.deepEqual(effects().map(f=>[f.contact,f.p.x]),[[110,53],[110,56]])
  for(const [skin,key] of [['archer0','lane2'],['wizard0','lane3']]){
    const {g,u,v,finish}=duel(106)
    const minion=Object.assign(g.add(0,'minion',u,2000,30,7),{skin})
    g.attack(minion,v)
    assert.equal(finish()[0]?.contact,key)
  }
})
