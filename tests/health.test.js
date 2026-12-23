import {controlSymbol} from '../web/control-particles.js'
import {visibleLoss} from '../web/health-loss.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {disable} from '../web/rewards.js'
import {clearControl} from '../web/kits.js'
import {status,placeBars,controlProgress,barHistory} from '../web/health.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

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

test('touch layout forgets hidden, respawned and distant heroes and resets on a new view',()=>{
  const view=barHistory(),player={team:0},enemy={team:1,life:3}
  function render(t,x=150){
    const bars=[player,enemy].map(u=>({u,x,y:200,width:80}))
    view.begin(bars,[],player,t)
    assert.equal(bars[0].previous,undefined)
    const [other]=placeBars(bars,player,t)
    assert.ok(other.y<200)
    return other
  }
  assert.equal(render(1).previous,undefined)
  assert.ok(render(1.03,151).tryY<200)
  view.begin([],[],player,1.06)
  assert.equal(render(1.09).previous,undefined)
  enemy.life++
  assert.equal(render(1.12).previous,undefined)
  assert.equal(render(1.15,240).previous,undefined)
  assert.equal(render(1,240).previous,undefined)
  view.reset()
  assert.equal(render(1.03,240).previous,undefined)
  assert.equal(render(2,240).previous,undefined)
})

test('a neighboring level badge slides clear of the player during a spin stun',()=>{
  const player={team:0,stun:2},enemy={team:1}
  for(const direction of [-1,1]){
    const occupied=[],x=370+99*direction
    const [other,self]=placeBars([{u:enemy,x,y:110,width:84},{u:player,x:370,y:110,width:84}],
      player,1,occupied,'off',null,740)
    assert.equal(self.x,370)
    assert.equal(other.y,self.y)
    assert.ok((other.x-x)*direction>0&&Math.abs(other.x-x)<20)
    assert.ok(direction===1?occupied[1].left>occupied[0].right:occupied[1].right<occupied[0].left)
  }
})

test('an edge or effect strip blocks side placement without covering the player',()=>{
  const player={team:0,stun:2},enemy={team:1}
  for(const strip of [null,{left:265,right:320,bottom:120,width:320}]){
    const bounds=[]
    placeBars([{u:player,x:116,y:110,width:84},{u:enemy,x:215,y:110,width:84}],
      player,1,bounds,'off',strip,strip?320:260)
    assert.ok(bounds[1].bottom<=bounds[0].top)
  }
})

test('knock-ups and petrification have distinct APK badges, separate from the eight-second cooldown',()=>{
  const badges=JSON.parse(readFileSync('web/assets/status.json'))
  const g=new Match(heroes.find(h=>h.id===117)),u=g.player,e=g.heroes[5]
  g.sample=options=>options[0]
  g.hurt(u,e,1)
  assert.deepEqual(status(e,0),['petrify','Petrified'])
  assert.ok(badges[status(e,0)[0]])
  assert.equal(status(e,.75),undefined)
  e.launchedUntil=.5
  assert.deepEqual(status(e,0),['knock_up','Airborne'])
  assert.ok(badges[status(e,0)[0]])
  e.common='cleanse'
  assert.equal(g.useCommon(e),true)
  assert.equal(e.launchedUntil,0)
  assert.equal(e.petrifiedUntil,0)
  assert.equal(e.stun,0)
  assert.equal(e.stoneUntil,8)
  assert.equal(status(e,0)[0],'controlled_immunity')
  g.time=2
  g.hurt(u,e,1)
  assert.equal(status(e,g.time),undefined)
})

test('Dian Wei breaks airborne control with a skill and still gets Rage',()=>{
  const g=new Match(heroes.find(h=>h.id===129)),u=g.player
  u.stun=u.launchedUntil=1
  assert.equal(g.cast(u,1),true)
  assert.equal(u.rage,2)
  assert.equal(status(u,0),undefined)
  assert.equal(u.launchedUntil,0)
})

test('loss follows actual health through shield absorption, rapid hits, healing and respawn',()=>{
  const g=new Match(heroes[0]),u=g.player,e=g.heroes[5]
  u.shield=150
  g.hurt(e,u,100,false,true)
  assert.equal(visibleLoss(u,0),0)
  g.hurt(e,u,250,false,true)
  assert.equal(visibleLoss(u,0),200)
  g.time=.32
  assert.ok(Math.abs(visibleLoss(u,g.time)-100)<.001)
  g.hurt(e,u,80,false,true)
  assert.ok(Math.abs(visibleLoss(u,g.time)-180)<.001)
  assert.ok(Math.abs(visibleLoss(u,.52)-64)<.001)
  u.hp=u.max-220
  assert.equal(visibleLoss(u,.52),20)
  assert.equal(visibleLoss(u,.85),0)
  u.life++
  assert.equal(visibleLoss(u,.52),0)
})

test('Shroud yields to stronger control states and the immune badge after blocking',()=>{
  const u={shroud:2}
  assert.equal(status(u,1)[1],'Shroud')
  u.stun=1.3
  assert.equal(status(u,1)[1],'Stunned')
  u.invulnerable=1.8
  assert.equal(status(u,1.4)[1],'Immune')
  assert.equal(status(u,2),undefined)
})

test('a selected target reserves space for its HP readout',()=>{
  const player={team:0},e={team:1},other={team:1}
  const [b,a]=placeBars([{u:e,x:140,y:100,width:65,selection:true},{u:other,x:140,y:80,width:65}],player,1)
  assert.ok(b.y+16<=a.y-26)
})

test('control bar follows extensions, overlapping silence and early cleanses',()=>{
  const g=new Match(heroes[0]),u=g.player,e=g.heroes[5]
  disable(g,e,u,2)
  assert.equal(controlProgress(u,0),1)
  g.time=1
  disable(g,e,u,1.5)
  assert.equal(controlProgress(u,1),.5)
  disable(g,e,u,3)
  disable(g,e,u,5,'silence')
  assert.equal(controlProgress(u,1),1)
  assert.equal(controlProgress(u,2),.5)
  assert.deepEqual(status(u,3),['silence','Silenced'])
  assert.equal(controlProgress(u,3),.5)
  assert.equal(controlProgress(u,5),0)
  clearControl(u)
  assert.equal(controlProgress(u,3),0)
})

test('Only ordinary stuns and silences show overhead particles, respecting control priority',()=>{
  const u={hp:5,stun:5,silence:7}
  assert.equal(controlSymbol(u,3),'stun')
  for(const field of ['frozen','petrifiedUntil','launchedUntil','fearUntil','moonUntil']){
    assert.equal(controlSymbol({...u,[field]:4},3),undefined)
  }
  assert.equal(controlSymbol({...u,charmEnd:4,captivated:5},3),undefined)
  assert.equal(controlSymbol({...u,hp:0},3),undefined)
  assert.equal(controlSymbol(u,5),'silence')
  assert.equal(controlSymbol(u,7),undefined)
  clearControl(u)
  assert.equal(controlSymbol(u,3),undefined)
})

test('hero names reserve space only for the selected teams, with status badges taking priority',()=>{
  const player={team:0},enemy={team:1}
  function layout(mode){
    const bounds=[]
    placeBars([player,enemy].map((u,i)=>({u,x:100+i*200,y:120,width:80})),player,1,bounds,mode)
    return bounds.map(b=>b.top)
  }
  const off=layout('off'),all=layout('all')
  assert.ok(all[0]<off[0]&&all[1]<off[1])
  assert.deepEqual(layout('enemy'),[off[0],all[1]])
  enemy.stun=2
  assert.equal(layout('off')[1],layout('all')[1])
})

test('stacked leap bars keep both immunity badges clear of the landscape effect strip',()=>{
  const player={team:0,invulnerable:3},enemy={team:1,invulnerable:3}
  for(const width of [48,90,105]){
    const strip={left:260,right:640,width:844,bottom:38},occupied=[]
    const [a,b]=placeBars([{u:player,x:422,y:62,width},{u:enemy,x:447,y:64,width}],
      player,1,occupied,'all',strip)
    assert.equal(b.x,422)
    assert.ok(a.x>b.x)
    for(const r of occupied){
      assert.ok(r.top>=strip.bottom)
      assert.ok(r.left>=0&&r.right<=strip.width)
    }
    assert.ok(occupied[0].right<occupied[1].left)
    assert.equal(occupied[1].x,a.x)
  }
})

test('a ten-hero fight keeps all level badges clickable beside the portrait controls',()=>{
  // Projected head and body positions in a 320 × 568 match, after the
  // minion wave has shifted the label anchors.
  const rect=([left,top,right,bottom])=>({left,top,right,bottom})
  const labels=[
    [160,185,151,227,168,249],[74,239,66,251,83,275],[117,229,110,243,128,266],
    [160,235,149,253,169,275],[203,229,194,243,212,265],[246,239,236,251,254,274],
    [119,195,113,210,130,232],[92,187,84,205,101,225],[201,188,192,213,209,233],[241,187,232,211,250,231]
  ].map(([x,y,...body],i)=>({u:{team:+(i>0&&i<=5)},x,y,width:320/23*5,body:rect(body)}))
  const hud=[
    [100,51,232,86],[146,100,278,135],[3,103,47,147],[0,0,95,95],[52,103,92,141],
    [282,54,314,162],[282,168,314,200],[281,209,314,242],[281,248,314,280],[281,286,314,318],
    [118,371,163,416],[64,371,109,416],[10,371,54,416]
  ].map(rect)
  const occupied=[],centers=labels.map(({x,y})=>[x,y])
  const bars=placeBars(labels,labels[0].u,90,occupied,'all',null,320,labels[0].u,hud).reverse()
  assert.equal(occupied.length,10)
  for(const [i,b] of occupied.entries()){
    const [x,y]=centers[i]
    assert.ok(b.left>=0&&b.right<=320&&Math.hypot(b.x-x,bars[i].y-y)<100)
    for(const a of hud.concat(occupied.slice(0,i))){
      assert.ok(Math.min(a.right,b.right)-Math.max(a.left,b.left)<=1||
        Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<=2)
    }
  }
})

test('a watched level badge clears the Vanguard selector and the objective announcement together',()=>{
  const player={team:0,levelAt:10}
  const hud=[
    {left:171,right:314,top:108,bottom:172},
    {left:8,right:312,top:182,bottom:217},
    {left:5,right:132,top:103,bottom:148}
  ]
  const draw=panels=>{
    const placed=[]
    placeBars([{u:player,x:160,y:205,width:69,body:{left:144,right:176,top:221,bottom:258}}],
      player,10.5,placed,'off',null,320,player,panels)
    return placed[0]
  }
  const b=draw(hud)
  assert.ok(hud.every(r=>b.left>=r.right||b.right<=r.left||b.bottom<=r.top||b.top>=r.bottom))
  assert.ok(b.left>=0&&b.right<=320&&Math.abs(b.x-160)<=69)
  assert.equal(draw([]).x,160)
})
