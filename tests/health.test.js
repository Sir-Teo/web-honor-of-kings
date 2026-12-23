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

test('extra paints of a stationary hero cannot advance its bar between ticks',()=>{
  const view=barHistory(),player={team:0},enemy={team:1}
  function draw(t,x,hud=[]){
    const bar={u:enemy,x,y:150,width:80}
    view.begin([bar],[],player,t)
    const occupied=[]
    placeBars([bar],player,t,occupied,'off',null,740,player,hud)
    return occupied[0]
  }
  draw(1,300)
  const t=1+1/30,first=draw(t,325)
  assert.ok(Math.abs(first.x-311)<1e-6)
  for(let i=0;i<10;i++)assert.deepEqual(draw(t,325),first)
  // Interpolated movement still counts, and a new obstacle takes priority.
  const moved=draw(t,327)
  assert.ok(moved.x>first.x&&moved.x<=first.x+2)
  const hud={left:280,right:355,top:145,bottom:155}
  const clear=draw(t,327,[hud])
  assert.ok(clear.top>=hud.bottom||clear.bottom<=hud.top||clear.left>=hud.right||clear.right<=hud.left)
})

test('a horizontal pass carries the enemy bar across the player even with names enabled',()=>{
  for(const direction of [-1,1]){
    const view=barHistory(),player={team:0},enemy={team:1}
    const strip={left:258,right:560,bottom:34,width:740}
    let last
    for(let i=0;i<=56;i++){
      const x=370+(140-i*5)*direction,t=1+i/30
      const bars=[{u:player,x:370,y:110,width:82},{u:enemy,x,y:110,width:82}]
      view.begin(bars,[],player,t)
      const boxes=[]
      const [other,self]=placeBars(bars,player,t,boxes,'all',strip)
      assert.equal(self.x,370)
      assert.ok(Math.abs(other.x-x)<82)
      const [a,b]=boxes
      assert.ok(b.right<=a.left||b.left>=a.right||b.bottom<=a.top)
      if(last)assert.ok(Math.hypot(other.x-last.x,other.y-last.y)<=16)
      last=other
    }
  }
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

test('holding a teammate portrait anchors their bar when the player crosses them',()=>{
  const player={team:0},ally={team:0}
  const entries=[player,ally].map(u=>({u,x:175,y:142,width:80}))
  placeBars(entries,player,1,[],'off',null,350,ally)
  const held=entries.find(b=>b.u===ally)
  assert.equal(held.x,175)
  assert.equal(held.y,142)
  assert.notEqual(entries.find(b=>b.u===player).y,142)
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

test('staggered jumps clear both heads without following an old badge below the fight',()=>{
  const player={team:0,invulnerable:3},enemy={team:1,invulnerable:3}
  const strip={left:282,right:660,width:844,bottom:38}
  const obstacle={left:282,right:660,top:4,bottom:35}
  const row=(u,x,y,left,right,top)=>({u,x,y,width:94,body:{u,left,right,top,bottom:top+34}})
  for(const direction of [-1,1]){
    const mirror=x=>422+direction*(x-422)
    const body=(u,x,y,center,top)=>row(u,mirror(x),y,mirror(center)-13,mirror(center)+13,top)
    const frames=[
      [body(player,422,57,419,79),body(enemy,386,124,389,139)],
      [body(player,422,42,418,64),body(enemy,378,57,383,75)],
      [body(player,422,28,416,51),body(enemy,377,35,384,55)]
    ]
    for(const [a,b] of frames){
      const boxes=[]
      b.previous={x:mirror(510),y:135}
      b.slide=6
      placeBars([a,b],player,1,boxes,'off',strip,844,player,[obstacle])
      const [mine,other]=boxes
      assert.ok(direction*(mine.x-422)>0)
      if(b.body.top>100)continue
      assert.ok(direction*(other.x-422)<0)
      assert.equal(mine.top,strip.bottom)
      assert.equal(other.top,strip.bottom)
      for(const {body} of [a,b])for(const box of boxes)
        assert.ok(box.right<=body.left||box.left>=body.right)
    }
  }
})

test('a sliding bar can pass a moving teammate but must clear towers and controls',()=>{
  const player={team:0},enemy={team:1}
  const crossing={left:138,right:162,top:94,bottom:116}
  function draw(kind){
    const moving={u:enemy,x:240,y:100,width:60,body:{left:232,right:248,top:130,bottom:154}}
    const entries=[
      {u:player,x:360,y:210,width:60,body:{left:350,right:370,top:240,bottom:266}},moving,
      ...[70,160,250,340].map((x,i)=>({u:{team:0},x,y:55,width:60,body:i===1?crossing:null}))
    ]
    barHistory().begin(entries,[],player,1)
    moving.previous={x:140,y:100}
    moving.slide=8
    const hud=kind==='control'?[crossing]:[]
    const units=kind==='tower'?[{core:crossing}]:[]
    placeBars(entries,player,1,[],'off',null,440,player,hud,null,units)
    return moving.x
  }
  assert.equal(draw('hero'),148)
  assert.equal(draw('control'),240)
  assert.equal(draw('tower'),240)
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

test('a spread-out team fight gives health bars priority over names near touch controls',()=>{
  const player={team:0},enemy={team:1}
  const button={left:210,right:260,top:155,bottom:167}
  function draw(hud){
    const entries=[{u:player,x:80,y:80},{u:enemy,x:240,y:180},
      {u:{team:0},x:80,y:285},{u:{team:1},x:240,y:385}]
    for(const b of entries)b.width=70
    barHistory().begin(entries,[],player,1)
    const occupied=[]
    placeBars(entries,player,1,occupied,'all',null,320,player,hud)
    const bar=entries.find(b=>b.u===enemy)
    assert.equal(bar.y,180)
    assert.equal(bar.x,240)
    assert.equal(entries.find(b=>b.u===player).hideName,false)
    return bar.hideName
  }
  assert.equal(draw([button]),true)
  assert.equal(draw([]),false)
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

test('the level badge and resource strip stay on screen when a touch target reaches the camera edge',()=>{
  const player={team:0},u={team:1}
  const draw=(x,y,screenBottom,hud=[])=>{
    const bounds=[]
    placeBars([{u,x,y,width:60,screenBottom}],player,1,bounds,'off',null,320,player,hud)
    return bounds[0]
  }
  for(const x of [-4,3,319,326]){
    const b=draw(x,151,260)
    assert.ok(b.left>=0&&b.right<=320)
  }
  // A ground position outside the view must not acquire a new target
  // at the edge just because the bar itself would have been clipped.
  assert.ok(draw(-85,151,Infinity).right<0)
  assert.ok(draw(410,151,Infinity).left>320)
  const camera={left:215,top:0,right:320,bottom:78}
  const high=draw(280,15,260,[camera])
  assert.ok(high.top>=0&&high.right<=320&&(high.top>=camera.bottom||high.right<=camera.left))
  const card={left:4,top:163,right:121,bottom:257}
  const low=draw(22,234,260,[card])
  assert.ok(low.bottom<=card.top&&low.left>=0)
  assert.ok(draw(205,258,260).bottom<=260)
})

test('small touch fights make room gradually and preserve the watched health bar',()=>{
  const player={team:0},ally={team:0},enemy={team:1}
  function layout(count,watch=player,height=300){
    const heroes=[watch,enemy,...Array.from({length:count-2},()=>({team:0}))]
    const entries=heroes.map((u,i)=>({u,width:55,x:72+i%3*102,y:90+Math.floor(i/3)*64,screenBottom:height}))
    barHistory().begin(entries,[],watch,1)
    const boxes=[]
    placeBars(entries,player,1,boxes,'off',null,360,watch)
    const bar=entries.find(b=>b.u===enemy)
    assert.equal(entries.find(b=>b.u===watch).heroScale,.32)
    // The reserved width includes the level badge on every row.
    assert.ok(Math.abs(boxes[1].right-boxes[1].left-246*bar.heroScale)<1e-6)
    return bar.heroScale
  }
  const sizes=[3,4,5,6].map(n=>layout(n))
  assert.equal(sizes[0],.32)
  for(let i=1;i<sizes.length;i++)assert.ok(sizes[i]<sizes[i-1]&&sizes[i-1]-sizes[i]<.025)
  assert.equal(sizes[3],.25)
  assert.equal(layout(6,ally),.28)
  assert.equal(layout(6,player,640),.32)
  assert.equal(layout(6,player,Infinity),.32)
})

test('a direct camera drag keeps up and switching the watched hero clears the old offset',()=>{
  const view=barHistory(),player={team:0},ally={team:0}
  function frame(t,x,watch){
    const hero={u:player,x,y:135,width:80,screenBottom:320}
    const teammate={u:ally,x:470,y:135,width:80,screenBottom:320}
    const bars=[hero,teammate]
    view.begin(bars,[],watch,t)
    placeBars(bars,player,t,[],'off',null,740,watch)
    return hero
  }
  assert.equal(frame(1,260,player).x,260)
  // Drag between ticks faster than the label's ordinary slide speed.
  assert.equal(frame(1,284,player).x,284)
  assert.equal(frame(1.01,303,player).x,303)
  assert.equal(frame(1.02,304,ally).previous,undefined)
  assert.equal(frame(1.03,305,player).previous,undefined)
})

test('a control clipping one bar does not push the next hero across a panel',()=>{
  const player={team:0},history=barHistory()
  const points=[[60,65],[160,130],[160,145],[60,240],[160,240],[260,240]]
  const heroes=points.map((_,i)=>i?{team:1}:player)
  const panel={left:70,right:250,top:156,bottom:200}
  const control={left:60,right:130,top:50,bottom:130}
  for(const t of [1,1.04,1.08]){
    const bars=points.map(([x,y],i)=>({u:heroes[i],x,y,width:48,screenBottom:300}))
    const boxes=[],hud=t===1?[panel]:[panel,control]
    history.begin(bars,[],player,t)
    placeBars(bars,player,t,boxes,'off',null,320,player,hud)
    bars.reverse()
    // Moving the upper bar down four pixels would force the lower one
    // to jump nearly 60 pixels. A short sideways step clears both.
    assert.equal(bars[1].y,130)
    assert.ok(Math.abs(bars[1].x-160)<12)
    if(t>1)assert.ok(boxes[1].left>=control.right)
    assert.deepEqual([bars[2].x,bars[2].y],points[2])
    assert.ok(boxes[1].bottom<=boxes[2].top)
    assert.ok(boxes[2].bottom<=panel.top)
  }
})

test('a crowded touch view borrows a few pixels from an earlier row and remembers the new targets',()=>{
  const player={team:0},history=barHistory()
  const hud=[
    {left:0,right:320,top:0,bottom:100},{left:0,right:320,top:154,bottom:260},
    {left:0,right:90,top:100,bottom:154},{left:240,right:320,top:100,bottom:154}
  ]
  const points=[[140,106],[210,106],[140,131],[210,131],[140,148],[210,148]]
  const heroes=points.map((_,i)=>i?{team:1}:player)
  for(const t of [1,1+1/30]){
    const bars=points.map(([x,y],i)=>({u:heroes[i],x,y,width:48,screenBottom:260}))
    const boxes=[]
    history.begin(bars,[],player,t)
    placeBars(bars,player,t,boxes,'off',null,320,player,hud)
    bars.reverse()
    assert.equal(bars[0].x,140)
    assert.equal(bars[0].y,106)
    for(const [i,b] of boxes.entries()){
      const bar=bars[i]
      assert.equal(b.x,bar.x)
      if(i){
        assert.equal(bar.layout.x,bar.x)
        assert.equal(bar.layout.y,bar.y)
      }
      for(const r of hud.concat(boxes.slice(0,i)))
        assert.ok(b.left>=r.right||b.right<=r.left||b.top>=r.bottom||b.bottom<=r.top)
    }
  }
})

test('matching compact bars exchange distant slots without moving a stun icon or the player',()=>{
  const player={team:0},history=barHistory()
  const hud=[
    {left:0,right:320,top:0,bottom:100},{left:0,right:320,top:178,bottom:260},
    {left:0,right:75,top:100,bottom:178},{left:245,right:320,top:100,bottom:178}
  ]
  const points=[[125,108],[200,132],[200,157],[170,133],[140,117],[215,93]]
  const heroes=points.map((_,i)=>i?{team:1,stun:i===1?2:0}:player)
  let previous
  for(const t of [1,1,1+1/30]){
    const bars=points.map(([x,y],i)=>({u:heroes[i],x,y,width:48,screenBottom:260}))
    const boxes=[]
    history.begin(bars,[],player,t)
    placeBars(bars,player,t,boxes,'off',null,320,player,hud)
    bars.reverse()
    assert.deepEqual(bars.slice(0,2).map(b=>[b.x,b.y]),points.slice(0,2))
    for(const [i,box] of boxes.entries()){
      const b=bars[i]
      assert.equal(b.sideIcon,i===1)
      assert.equal(box.x,b.x)
      if(i){
        assert.equal(b.layout.x,b.x)
        assert.equal(b.layout.y,b.y)
        assert.equal(box.right-box.left,i===1?76.5:61.5)
      }
      assert.ok(Math.hypot(b.x-points[i][0],b.y-points[i][1])<40)
      for(const r of hud.concat(boxes.slice(0,i)))
        assert.ok(box.left>=r.right||box.right<=r.left||box.top>=r.bottom||box.bottom<=r.top)
    }
    if(previous)assert.deepEqual(boxes,previous)
    previous=boxes
  }
})

test('a lock adds no extra row to the smallest bars and leaves control effects visible',()=>{
  const player={team:0,levelAt:1},enemy={team:1},ally={team:0,levelAt:1}
  function draw(height,selection,stun=0){
    enemy.stun=stun
    const bars=[player,enemy,ally,{team:1},{team:1},{team:0}].map((u,i)=>({
      u,selection:u===enemy&&selection,x:64+i%3*96,y:94+Math.floor(i/3)*84,width:48,screenBottom:height
    }))
    const boxes=[]
    barHistory().begin(bars,[],player,1)
    placeBars(bars,player,1,boxes,'off',null,320,player)
    assert.ok(bars.find(b=>b.u===player).levelBanner)
    const other=bars.find(b=>b.u===ally)
    assert.equal(other.sideIcon,height===260)
    assert.equal(other.levelBanner,height!==260)
    return {target:bars.find(b=>b.u===enemy),box:boxes[1]}
  }
  const free=draw(260,false),locked=draw(260,true)
  assert.ok(locked.target.compactValue)
  assert.deepEqual(locked.box,free.box)
  const controlled=draw(260,true,2)
  assert.ok(controlled.target.sideIcon)
  assert.equal(controlled.target.compactValue,false)
  assert.deepEqual(controlled.box,draw(260,false,2).box)
  const tall=draw(320,true)
  assert.equal(tall.target.compactValue,false)
  assert.ok(tall.box.top<draw(320,false).box.top)
})

test('the watched hero fits a level or control badge into the space above HP without changing rows',()=>{
  const player={team:0},view=barHistory()
  let t=1
  function frame(ceiling,head=132){
    const strip={left:106,right:311,bottom:ceiling,width:568}
    const body={left:276,right:291,top:head,bottom:153}
    const self={u:player,x:284,y:118,width:64,body,screenBottom:320}
    const boxes=[]
    view.begin([self],[],player,t)
    placeBars([self],player,t,boxes,'off',strip,568)
    t+=1/30
    assert.deepEqual([self.x,self.y],[284,115])
    assert.ok(boxes[0].top>=ceiling&&boxes[0].bottom<=head)
    return self
  }
  frame(81)
  player.levelAt=t
  assert.equal(frame(81).levelHeight,30)
  // Keep the shorter version as the available gap hovers around 38px.
  assert.equal(frame(77).levelHeight,30)
  assert.equal(frame(73).levelHeight,38)
  assert.equal(frame(77).levelHeight,38)
  assert.ok(frame(89).sideIcon)
  player.stun=t+.25
  assert.ok(frame(89,139).sideIcon)
  const controlled=frame(81,139)
  assert.ok(!controlled.sideIcon&&!controlled.levelBanner)
  player.stun=0
  assert.ok(frame(81).levelBanner)
})

test('a lowered pose preserves the offset during a pan and yields to a new obstruction',()=>{
  const player={team:0},view=barHistory()
  function frame(t,x,y,head,hud=[]){
    const body={left:x-10,right:x+10,top:head,bottom:head+30}
    const self={u:player,x,y,width:80,body,screenBottom:390}
    const boxes=[]
    view.begin([self],[],player,t)
    placeBars([self],player,t,boxes,'off',null,844,player,hud)
    assert.equal(self.x,x)
    assert.ok(boxes[0].bottom<=head)
    return self.y
  }
  assert.equal(frame(1,422,136,150),129)
  assert.equal(frame(1.04,432,147,171),140)
  const panel={left:370,right:470,top:80,bottom:135}
  assert.equal(frame(1.08,432,147,171,[panel]),147)
})

test('an airborne control badge keeps its footprint while crossing the effects row',()=>{
  const player={team:0,invulnerable:2}
  const strip={left:354,right:660,bottom:39,width:844}
  function frame(y,airborne){
    const self={u:player,x:422,y,width:94,screenBottom:390,airborne}
    const boxes=[]
    barHistory().begin([self],[],player,1)
    placeBars([self],player,1,boxes,'off',strip,844)
    assert.ok(boxes[0].top>=strip.bottom)
    return self
  }
  assert.ok(frame(57,false).sideIcon)
  for(const y of [75,57,50,45,38,28])assert.equal(frame(y,true).sideIcon,false)
  assert.equal(frame(45,false).sideIcon,false)
})

test('crowded bars can follow a clear axis around a HUD corner',()=>{
  const history=barHistory(),heroes=Array.from({length:6},(_,i)=>({team:+(i>0)}))
  const hud={left:120,right:166,top:136,bottom:149}
  let last
  for(let i=0;i<4;i++){
    const points=[[86,216],i?[224,138]:[200,120],[78,70],[380,60],[280,240],[390,230]]
    const bars=points.map(([x,y],j)=>({u:heroes[j],x,y,width:62,screenBottom:320}))
    const t=1+i/30,boxes=[],target=bars[1]
    history.begin(bars,[],heroes[0],t)
    placeBars(bars,heroes[0],t,boxes,'off',null,460,heroes[0],[hud])
    const box=boxes[1]
    assert.ok(box.left>=hud.right||box.bottom<=hud.top)
    if(last)assert.ok(Math.hypot(target.x-last.x,target.y-last.y)<17)
    if(i===1)assert.ok(target.x>200&&target.y===120)
    last=target
  }
  assert.deepEqual([last.x,last.y],[224,138])
})

test('a stack of aligned controls only needs one search of the adjacent column',()=>{
  const player={team:0}
  function draw(count){
    const stack=Array.from({length:count},(_,i)=>({
      left:140,right:180,top:300*i/count,bottom:300*(i+1)/count
    }))
    // The hero has to shift left and then up over this button. Count
    // horizontal checks against a separate control outside both columns.
    const button={left:25,right:85,top:90,bottom:175}
    let reads=0
    const edge={left:8,get right(){reads++;return 17},top:8,bottom:270}
    const bar={u:player,x:160,y:125,width:84,screenBottom:300}
    const boxes=[]
    placeBars([bar],player,0,boxes,'off',null,320,player,[edge,...stack,button])
    assert.ok(boxes[0].right<stack[0].left&&boxes[0].left>button.left)
    assert.equal(boxes[0].bottom,button.top)
    return {boxes,reads}
  }
  assert.deepEqual(draw(12),draw(1))
})

test('equal-sized bars keep their new rows while a group is still, then separate',()=>{
  const history=barHistory(),heroes=Array.from({length:6},(_,i)=>({team:+(i>0)}))
  const points=[[85,225],[200,150],[195,115],[200,130],[300,70],[390,230]]
  let rows
  for(let i=0;i<16;i++){
    if(i===10)points[3]=[305,165]
    const bars=points.map(([x,y],j)=>({u:heroes[j],x,y,width:59,screenBottom:320}))
    const t=1+i/30,boxes=[]
    history.begin(bars,[],heroes[0],t)
    placeBars(bars,heroes[0],t,boxes,'off',null,460,heroes[0])
    bars.reverse()
    for(const [j,bar] of bars.entries()){
      const [x,y]=points[j]
      assert.ok(Math.hypot(bar.x-x,bar.y-y)<22)
      assert.equal(boxes[j].x,bar.x)
      if(j)assert.deepEqual([bar.layout.x,bar.layout.y],[bar.x,bar.y])
    }
    if(i<10){
      rows??=bars.map(b=>b.y)
      assert.deepEqual(bars.map(b=>b.y),rows)
      assert.ok(boxes[2].bottom<=boxes[3].top&&boxes[3].bottom<=boxes[1].top)
    }
    if(i===15)assert.deepEqual(bars.map(b=>[b.x,b.y]),points)
  }
})

test('a portrait clipping only the banner keeps the side icon and HP in their original column',()=>{
  const view=barHistory(),player={team:0}
  const strip={left:106,right:311,bottom:81,width:568}
  const portrait={left:324,right:359,top:51.4,bottom:86.4}
  function frame(t){
    const body={left:276,right:292,top:108,bottom:142}
    const self={u:player,x:284,y:95,width:568/9,body,screenBottom:270}
    const boxes=[]
    view.begin([self],[],player,t)
    placeBars([self],player,t,boxes,'all',strip,568,player,[portrait])
    assert.equal(self.x,284)
    assert.equal(self.y,91)
    assert.ok(boxes[0].right<=portrait.left)
    assert.ok(boxes[0].top>=strip.bottom&&boxes[0].bottom<=body.top)
    return self
  }
  assert.equal(frame(45).hideName,true)
  player.stun=45.06
  assert.equal(frame(45.03).sideIcon,true)
  player.levelAt=45.05
  assert.equal(frame(45.08).sideIcon,true)
  player.levelAt=0
  assert.equal(frame(45.11).hideName,true)
})

test('a second portrait row leaves HP and mana above the head on a short split screen',()=>{
  const player={team:0},view=barHistory()
  const hud=[{left:111,right:267,top:68,bottom:96},{left:98,right:218,top:146,bottom:166}]
  const strip={left:99,right:191,bottom:67,width:320}
  for(let i=0;i<3;i++){
    const t=45+i/30
    if(i===1)player.levelAt=t
    const body={left:153,right:167,top:109,bottom:136}
    const self={u:player,x:160,y:97,width:48,body,screenBottom:260}
    const boxes=[]
    view.begin([self],[],player,t)
    placeBars([self],player,t,boxes,'all',strip,320,player,i?hud:[])
    assert.equal(self.x,160)
    assert.ok(self.y+32*self.heroScale<=body.top+6)
    if(i){
      assert.equal(self.sideIcon,true)
      assert.ok(boxes[0].top>=96&&boxes[0].bottom<=146)
    }
  }
})

test('the watched bar holds its row until the last portrait leaves, then settles above the head',()=>{
  const player={team:0},view=barHistory()
  const body={left:153,right:167,top:108.2,bottom:136}
  const strip={left:99,right:191,bottom:67,width:320}
  function frame(i,count){
    const t=45+i/30,hud=[]
    for(let j=0;j<count;j++)hud.push({left:239-32*j,right:267-32*j,top:68,bottom:96})
    const self={u:player,x:160,y:96,width:48,body,screenBottom:260,portraitBottom:count?96:0}
    view.begin([self],[],player,t)
    placeBars([self],player,t,[],'off',strip,320,player,hud)
    assert.equal(self.x,160)
    return self.y
  }
  const anchor=frame(0,0)
  let row=frame(1,1)
  for(let i=2;i<=6;i++)row=frame(i,1)
  assert.ok(row>anchor+8)
  assert.equal(frame(7,5),row)
  assert.equal(frame(8,1),row)
  for(let i=9;i<=14;i++){
    const next=frame(i,0)
    assert.ok(next<=row&&row-next<=2.001)
    row=next
  }
  assert.equal(row,anchor)
})

test('short-screen HUD pruning preserves every target when controls cross the 32-bit mask boundary',()=>{
  const heroes=Array.from({length:10},(_,i)=>({team:+(i>4)}))
  const strip={left:99,right:191,bottom:67,width:320}
  const controls=[
    [128,1,212,25],[215,1,277,35],[3,146,94,184],[239,68,267,96],[207,68,235,96],
    [175,68,203,96],[143,68,171,96],[111,68,139,96],[3,99,47,143],[99,36,191,64],
    [0,0,95,95],[52,99,92,137],[278,3,314,39],[95,0,126,31],[295,48,319,122],
    [295,123,319,147],[98,174,217,198],[98,146,217,166],[4,187,74,257],[235,220,260,245],
    [291,172,316,197],[260,196,307,244],[194,208,230,244],[220,163,256,199],
    [265,136,301,172],[155,211,191,247],[116,211,152,247],[77,211,113,247]
  ].map(([left,top,right,bottom])=>({left,top,right,bottom}))
  function fight(prefix){
    // Offscreen controls move real buttons out of the mask without
    // supplying additional rows or columns within the visible area.
    const hud=Array.from({length:prefix},()=>({left:-900,top:-900,right:-890,bottom:-890})).concat(controls)
    let checks=0
    hud.includes=target=>{checks++;return Array.prototype.includes.call(hud,target)}
    const history=barHistory(),frames=[]
    for(let tick=0;tick<12;tick++){
      const bars=heroes.map((u,i)=>{
        const angle=i*2*Math.PI/9+tick*.12
        const x=i?160+39*Math.cos(angle):160,y=i?97+26*Math.sin(angle):97
        return {u,x,y,width:48,screenBottom:260,body:{left:x-6,right:x+6,top:y+12,bottom:y+33}}
      })
      const t=45+tick/30
      history.begin(bars,[],heroes[0],t)
      const boxes=[{left:45,top:150,right:73,bottom:172}]
      placeBars(bars,heroes[0],t,boxes,'all',strip,320,heroes[0],hud)
      frames.push({boxes,targets:bars.map(b=>[b.x,b.y,b.heroScale,b.hideName])})
    }
    return {frames,checks}
  }
  const full=fight(32),fast=fight(0)
  assert.deepEqual(fast.frames,full.frames)
  assert.deepEqual(fight(15).frames,full.frames)
  assert.ok(fast.checks<full.checks)
})
