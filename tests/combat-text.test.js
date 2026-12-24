import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {restore} from '../web/kits.js'
import {placeNumber,numberIcon} from '../web/combat-text.js'

test('the APK contains the glyphs and all damage, healing and payout curves',()=>{
  const read=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  const {glyphs,curves}=read('float-text'),sources=read('sources')
  for(const c of '0123456789+gImmune'){
    const [x,y,w,h]=glyphs[c]
    assert.ok(x>=4&&y>=4&&x+w+4<=512&&y+h+4<=512)
  }
  for(const key of ['tower','plate','immune']){
    assert.ok(curves[key+'Right'].frames[12][0]>0)
    assert.ok(curves[key+'Left'].frames[12][0]<0)
  }
  for(const key of ['physical','magic','true']){
    for(const variant of ['','Crit']){
      assert.ok(curves[key+variant+'Right'].frames[12][0]>0)
      assert.ok(curves[key+variant+'Left'].frames[12][0]<0)
    }
  }
  for(const key of ['gold','kill','assist','heal'])assert.ok(curves[key])
  for(const [key,{frames,color,rate}] of Object.entries(curves)){
    assert.ok(sources['float-text/'+key].key)
    assert.match(color,/^#[0-9a-f]{6}$/)
    assert.equal(rate,60)
    assert.ok(frames.every(row=>row.length===5&&row.every(Number.isFinite)))
    assert.ok(frames.at(-1)[4]<.01)
  }
})

test('FloatTextperformance has separate glyph, activation and tint keys for its child icons',()=>{
  const {glyphs,curves}=JSON.parse(readFileSync('web/assets/float-text.json'))
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(sources['float-text/prefab'].key,'ab89686d19cf9067')
  const icons=Object.values(curves).filter(c=>c.icon)
  assert.equal(icons.length,15)
  for(const {frames,icon} of icons){
    assert.equal(icon.frames.length,frames.length)
    const [x,y,w,h]=glyphs[icon.glyph]
    assert.ok(x>=4&&y>=4&&x+w+4<=512&&y+h+4<=512)
    assert.ok(icon.frames.every(f=>f.length===5&&f.every(Number.isFinite)))
    assert.equal(icon.colors.length,4)
    assert.ok(icon.colors.every(rgb=>rgb.length===3&&rgb.every(n=>n>=0&&n<=255)))
  }
  for(const [key,start,end] of [['physicalCritLeft',7,46],['magicCritRight',7,46],
    ['trueCritLeft',4,51],['trueCritRight',5,51],['towerLeft',0,51],['plateRight',0,34],
    ['kill',7,93],['assist',5,67],['gold',6,39],['roamLastHit',0,44]]){
    const active=curves[key].icon.frames.map(row=>row[4]>.05)
    assert.equal(active.indexOf(true),start,key)
    assert.equal(active.lastIndexOf(true),end,key)
  }
  assert.equal(curves.sharedGold.icon,undefined)
  assert.equal(curves.physicalHeavyRight.icon,undefined)
  assert.deepEqual(curves.physicalCritLeft.icon.colors[3],[255,207,84])
  assert.deepEqual(curves.magicCritRight.icon.colors[3],[255,227,255])
  assert.ok(curves.roamLastHit.icon.frames[12][2]>1.5)
})

test('long amounts keep their symbol outside the digits and the combined box inside the screen',()=>{
  assert.equal(numberIcon([-1,0,1,1,0],[0,0,36,36],.5,90),undefined)
  for(const width of [15,90]){
    const icon=numberIcon([-1.5,0,1,1,1],[0,0,36,36],.5,width)
    assert.ok(icon.x+icon.w/2<-width/2)
    const occupied=[]
    const box=placeNumber({x:2,y:2,width:width+icon.extra,height:icon.h},occupied,320,568)
    const amount=box.x+icon.extra/2
    assert.ok(amount+icon.x-icon.w/2>=0)
    assert.equal(occupied[0].x-occupied[0].width/2,amount+icon.x-icon.w/2)
    assert.equal(occupied[0].x+occupied[0].width/2,amount+width/2)
  }
})

test('rapid hits add once per target, life, type and crit state without changing damage',()=>{
  const g=new Match(heroes[0]),p=g.player,v=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(v,{x:53,y:50})
  Object.assign(g.heroes[6],{x:54,y:50})
  const hp=v.hp
  for(let i=0;i<4;i++)g.hurt(p,v,12.5,false,true)
  assert.equal(v.hp,hp-50)
  assert.deepEqual(g.fx.filter(f=>f.kind==='number').map(f=>f.text),['50'])
  g.hurt(p,v,41,true)
  g.hurt(p,v,41,false,false,false,'Basic attack',true)
  g.hurt(p,g.heroes[6],50,false,true)
  g.time=.19
  g.hurt(p,v,15,false,true)
  v.life++
  g.hurt(p,v,20,false,true)
  assert.deepEqual(g.fx.filter(f=>f.kind==='number').map(f=>f.key),['true','magic','physicalCrit','true','true','true'])
})

test('a real critical projectile uses the critical curve, shields hide zeros and heals cap at missing HP',()=>{
  const g=new Match(heroes.find(h=>h.id===169)),p=g.player,v=g.heroes[5]
  g.bot=()=>{}
  Object.assign(p,{x:50,y:50,bonus:{crit:100}})
  Object.assign(v,{x:54,y:50})
  g.attack(p,v)
  g.tick(.31)
  assert.ok(g.fx.some(f=>f.key==='physicalCrit'))
  g.fx=[]
  p.shield=1000
  g.hurt(v,p,100)
  const labels=()=>g.fx.filter(f=>f.kind==='number').map(f=>[f.key,f.text])
  assert.deepEqual(labels(),[['absorb',String(Math.round(1000-p.shield))]])
  p.hp=p.max-32
  restore(g,p,500)
  assert.equal(g.fx.find(f=>f.curve==='heal').text,'+32')
  g.settings.numbers=false
  g.hurt(p,v,200,true)
  assert.deepEqual(labels().map(([key])=>key),['absorb','heal'])
})

test('clear hits reserve their anchor and simultaneous hits retain their placement priority',()=>{
  const hit={x:160,y:130,width:36,height:16}
  const occupied=[]
  const place=flags=>placeNumber({...hit,...flags},occupied,320,280)
  assert.deepEqual(place(),hit)
  assert.deepEqual(place({below:true}),{...hit,y:149})
  assert.deepEqual(place({overhead:true}),{...hit,y:111})
  // A team report blocks the next row. Use the side of the hit instead.
  occupied.push({x:160,y:168,width:160,height:16})
  assert.deepEqual(place({below:true,side:-1}),{...hit,x:120})
  assert.equal(occupied.length,5)
  assert.equal(place({width:330}),undefined)
  assert.equal(occupied.length,5)
})

test('labels stay on screen and clear the health bar and other labels',()=>{
  const occupied=[{x:140,y:65,width:130,height:58}]
  for(let i=0;i<6;i++){
    const box=placeNumber({x:140,y:65,width:40,height:18},occupied,320,300)
    assert.ok(box&&box.x>=20&&box.x<=300&&box.y>=9&&box.y<=291)
    for(const b of occupied.slice(0,-1))
      assert.ok(Math.abs(box.x-b.x)>=(40+b.width)/2||Math.abs(box.y-b.y)>=(18+b.height)/2)
  }
})

test('blind damage lands without a position label or updates to a visible hit',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:46,y:46})
  Object.assign(e,{x:43,y:43})
  const hp=e.hp
  const numbers=()=>g.fx.filter(f=>f.kind==='number').map(f=>f.text)
  g.hurt(p,e,100,false,true)
  assert.deepEqual(numbers(),[])
  g.scout(p,e,3,.08)
  g.hurt(p,e,80,false,true)
  g.time=.1
  g.hurt(p,e,70,false,true)
  assert.deepEqual(numbers(),['80'])
  assert.equal(e.hp,hp-250)
})

test('Shattered Ice reveals a stealth target in time for its own damage label',()=>{
  const g=new Match(heroes.find(h=>h.id===152)),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:54,y:50,hiddenUntil:10})
  assert.ok(g.concealed(e,p.team))
  g.bot=()=>{}
  assert.ok(g.cast(p,0,{x:1,y:0,distance:4}))
  for(let i=0;i<9;i++)g.tick(1/30)
  assert.ok(g.fx.some(f=>f.kind==='number'&&f.target===e&&f.key==='magic'))
  assert.equal(g.concealed(e,p.team),false)
  e.revealed=6
  p.cd[0]=0
  assert.ok(g.cast(p,0,{x:1,y:0,distance:4}))
  for(let i=0;i<9;i++)g.tick(1/30)
  assert.equal(e.revealed,6)
})

test('immune labels respect visibility, damage type, rapid hits and the numbers switch',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:54,y:50,immune:3,hiddenUntil:.2})
  const labels=()=>g.fx.filter(f=>f.kind==='number')
  g.hurt(p,e,300)
  assert.equal(labels().length,0)
  g.time=.3
  g.hurt(p,e,300)
  g.time=.6
  g.hurt(p,e,300)
  assert.equal(e.hp,e.max)
  assert.deepEqual(labels().map(f=>[f.text,f.curve,f.amount]),[['Immune','immuneRight',0]])
  g.hurt(p,e,200,true)
  assert.ok(e.hp<e.max)
  e.invulnerable=3
  g.time=1
  g.hurt(p,e,300,false,true)
  assert.deepEqual(labels().map(f=>f.key),['immune','magic','immune'])
  g.time=2
  g.settings.numbers=false
  g.hurt(p,e,300)
  assert.equal(labels().length,3)
})

test('tower hits split plate absorption from HP loss without zero or duplicate numbers',()=>{
  const g=new Match(heroes[0]),p=g.player
  const v=g.defenses.find(d=>d.team!==p.team&&d.tier===3)
  Object.assign(p,{x:v.x+3,y:v.y})
  v.shield=110
  const hp=v.hp
  g.hurt(p,v,100)
  assert.equal(v.hp,hp)
  assert.ok(v.shield>0&&v.shield<110)
  g.hurt(p,v,1000,false,false,false,'Basic attack',true)
  assert.equal(v.shield,0)
  assert.ok(v.hp<hp)
  assert.deepEqual(g.fx.filter(f=>f.kind==='number').map(f=>[f.curve,f.text]),
    [['plateRight','110'],['towerLeft',String(Math.round(hp-v.hp))]])
})

test('incoming hits use the red and purple damage clips below the player',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  const {curves}=JSON.parse(readFileSync('web/assets/float-text.json'))
  const hp=p.hp
  g.hurt(e,p,100)
  g.hurt(e,p,200,true)
  g.hurt(e,p,50)
  g.hurt(e,p,50,false,true)
  g.hurt(e,p,70,false,false,false,'Basic attack',true)
  const labels=g.fx.filter(f=>f.kind==='number')
  assert.deepEqual(labels.map(f=>f.curve),['incomingPhysical','incomingMagic','trueLeft','physicalCritRight'])
  assert.ok(Math.abs(labels.reduce((sum,f)=>sum+f.amount,0)-(hp-p.hp))<1e-6)
  for(const [i,color] of ['#ff0303','#9933cc'].entries()){
    const {frames,rate,color:tint}=curves[labels[i].curve]
    assert.equal(tint,color)
    assert.equal(labels[i].duration,frames.length/rate)
    assert.ok(frames.every(([x,y])=>x===0&&y<0))
  }
})

test('a single large outgoing hit promotes only its own label and retains the original side',()=>{
  const {curves}=JSON.parse(readFileSync('web/assets/float-text.json'))
  for(const [type,magic,pure] of [['physical',false,false],['magic',true,false],['true',false,true]]){
    const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
    Object.assign(p,{x:50,y:50})
    Object.assign(e,{x:52,y:50})
    const labels=()=>g.fx.filter(f=>f.kind==='number')
    for(let i=0;i<4;i++)g.hurt(p,e,e.max*.09,magic,pure)
    assert.ok(labels()[0].amount>=.2*e.max)
    assert.equal(labels()[0].curve,type+'Right')
    g.hurt(p,e,e.max*.32,magic,pure)
    assert.equal(labels().length,1)
    g.time=.19
    g.hurt(p,e,e.max*.32,magic,pure)
    assert.equal(labels().length,2)
    for(const [i,side] of ['Right','Left'].entries()){
      const f=labels()[i]
      assert.equal(f.curve,type+'Heavy'+side)
      const {frames,rate}=curves[f.curve]
      assert.equal(f.duration,frames.length/rate)
      assert.ok(Math.max(...frames.map(row=>row[2]))>=3)
      assert.equal(Math.sign(frames[12][0]),i?-1:1)
    }
  }
})

test('compact tower hits fit between the shop and health bar with their icon',()=>{
  const occupied=[
    {x:211,y:29,width:116,height:36},
    {x:154,y:200.5,width:99,height:49},{x:217,y:156,width:101,height:34},
    {x:94,y:122,width:85,height:38},{x:212,y:118,width:132,height:36},
    {x:25,y:125,width:44,height:44},{x:72,y:206,width:59,height:14},
    {x:166,y:69,width:132,height:35},{x:47.5,y:47.5,width:95,height:95},
    {x:155,y:263,width:92,height:28},{x:298,y:151,width:32,height:161}
  ]
  const hit=placeNumber({x:186,y:155,side:-1,width:86.52,height:30.14},occupied,320,568)
  assert.ok(hit&&hit.y-hit.height/2>=143&&hit.y+hit.height/2<=174)
  assert.ok(hit.x+hit.width/2<166)
})

test('hero shields show one post-mitigation total and a separate number for damage that gets through',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:53,y:50,shield:200,stormUntil:3,stormShield:50,veil:300,veilReady:10,defenseItems:new Set([1335])})
  const labels=()=>g.fx.filter(f=>f.kind==='number')
  const hp=e.hp
  g.hurt(p,e,100,false,true)
  assert.equal(e.veil,300)
  assert.equal(e.hp,hp)
  assert.deepEqual(labels().map(f=>[f.curve,f.text]),[['absorbRight','100']])
  g.time=.1
  g.hurt(p,e,800,true,false,false,'Spell',true)
  assert.equal(e.veil+e.shield+e.stormShield,0)
  assert.equal(labels().length,2)
  assert.deepEqual(labels().map(f=>[f.curve,f.text]),[
    ['absorbRight','550'],['magicCritLeft',String(Math.round(hp-e.hp))]])
  assert.equal(g.player.damage,hp-e.hp)
  assert.ok(e.hp<hp)
})

test('absorption numbers honor visibility, the 180 ms window, player ownership and the numbers switch',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:53,y:50,shield:600})
  const labels=()=>g.fx.filter(f=>f.kind==='number').map(f=>[f.curve,f.text])
  g.hurt(p,e,45,false,true)
  e.hiddenUntil=.1
  assert.ok(g.concealed(e,p.team))
  g.hurt(p,e,90,false,true)
  g.time=.18
  g.hurt(p,e,52,false,true)
  g.hurt(g.heroes[1],e,15,false,true)
  g.settings.numbers=false
  g.hurt(p,e,101,false,true)
  assert.equal(e.shield,297)
  assert.deepEqual(labels(),[['absorbRight','45'],['absorbLeft','52']])
})
