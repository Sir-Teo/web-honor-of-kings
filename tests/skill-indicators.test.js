import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape,burst} from '../web/aim.js'
import {skillRing,pulseFrame,personalRadius} from '../web/skill-indicators.js'
import {dashGuide} from '../web/dash.js'
import {paintLayer} from '../web/range-layer.js'

const {mesh,layers,red,blue}=JSON.parse(readFileSync(new URL('../web/assets/skill-indicators.json',import.meta.url)))
const {full,front}=JSON.parse(readFileSync(new URL('../web/assets/attack-range.json',import.meta.url)))

test('Canvas matches each APK pass for source light and destination coverage',()=>{
  for(const [mix,gain,cover] of [[blue,.7,.35],[red,1.4,0],[full.material,.766,.4596],[front.material,1,.52]]){
    for(const opacity of [1,.65,.1,0]){
      let light=0,occlusion=0
      const ctx={drawImage(){
        assert.ok(this.globalAlpha>0&&this.globalAlpha<=1)
        if(this.globalCompositeOperation==='source-over'){
          assert.equal(light,0)
          occlusion=this.globalAlpha
        }else assert.equal(this.globalCompositeOperation,'lighter')
        light+=this.globalAlpha
      }}
      paintLayer(ctx,{mix},12,opacity)
      assert.ok(Math.abs(light-gain*opacity)<1e-6)
      assert.ok(Math.abs(occlusion-cover*opacity)<1e-6)
    }
  }
})

function hold(id,slot,common='flash'){
  const hero=heroes.find(h=>h.id===id)
  const g=new Match(hero,{},null,heroes,null,'Standard',null,heroes[0])
  g.player.common=common
  g.time=42
  Object.assign(g.input,{shape:shape(hero,slot,common),preview:{x:1,y:0},previewAt:41})
  return g
}

test('self effects have a shared activation cue and the extracted two-second pulse',()=>{
  const layer=layers.pulse
  assert.equal(mesh.name,'xuanzeyuanhuan_van_01m')
  assert.equal(mesh.index.length/3,176)
  assert.equal(mesh.rgba.filter((v,i)=>i%4===3&&v<.11).length,50)
  for(const args of [[166,0],[169,0],[114,0],[129,0],[167,0],[174,1],
    [142,3,'sprint'],[142,3,'frenzy'],[142,3,'cleanse']]){
    const g=hold(...args),pose=skillRing(g)
    assert.deepEqual(pose,{kind:'filled',radius:personalRadius,age:1})
    const half=pulseFrame(pose,layer,false)
    assert.ok(Math.abs(half.width-10.1)<.001)
    assert.deepEqual(half.rgb,[170,227,255])
    assert.ok(half.alpha>.6&&half.alpha<.65)
    assert.equal(pulseFrame(pose,layer,true),undefined)
    g.time=43
    assert.equal(pulseFrame(skillRing(g),layer,false),undefined)
    g.time=44
    assert.deepEqual(pulseFrame(skillRing(g),layer,false),half)
    for(const flag of ['cancel','dashPath']){
      g.input[flag]=true
      assert.equal(skillRing(g),undefined)
      g.input[flag]=null
    }
    g.input.preview=null
    assert.equal(skillRing(g),undefined)
  }
})

test('directional overlays keep their paths and filled areas keep their original radii',()=>{
  for(const h of heroes)for(const slot of [0,1,2]){
    const g=hold(h.id,slot),spec=g.input.shape
    const ring=skillRing(g)
    if(spec.kind==='area')assert.deepEqual(ring,{kind:'range',radius:spec.reach})
    else if(spec.kind==='self'){
      assert.ok(ring)
      if(ring.age==null)assert.equal(ring.radius,spec.reach)
    }else if(h.id!==166||slot!==0)assert.equal(ring,undefined)
  }
  for(const [id,slot,expected,spell] of [[114,2,'filled'],[117,2,'filled'],[109,1,'range'],
    [174,2,'range'],[169,3,'range','smite'],[169,3,'range','disrupt'],
    [169,3,'filled','execute'],[169,3,'filled','heal']]){
    const g=hold(id,slot,spell)
    assert.equal(skillRing(g).kind,expected)
  }
  const g=hold(110,2)
  g.input.shape=burst
  assert.equal(skillRing(g),undefined)
})

test('Arthur changes to the real dash path once the last target leaves charge range',()=>{
  const g=hold(166,0)
  const guide=()=>g.input.dashPath=dashGuide(g,g.player,0,g.input.preview,true)
  guide()
  assert.equal(skillRing(g).age,1)
  Object.assign(g.heroes[1],{x:80,y:80})
  assert.equal(guide().distance,4.05)
  assert.equal(skillRing(g),undefined)
})

test('an unavailable target changes the range cue without losing the cast distance',()=>{
  for(const [id,slot] of [[166,2],[109,1],[109,2],[129,2],[174,2]]){
    const g=hold(id,slot)
    assert.equal(g.resolveCast(g.player,slot).error,undefined)
    g.heroes[1].hiddenUntil=50
    g.input.castError=g.resolveCast(g.player,slot).error
    assert.ok(g.input.castError)
    assert.deepEqual(skillRing(g),{kind:'error',radius:g.input.shape.reach})
    g.input.cancel=true
    assert.equal(skillRing(g),undefined)
  }
})
