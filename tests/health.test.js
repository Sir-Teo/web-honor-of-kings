import {controlSymbol} from '../web/control-particles.js'
import {visibleLoss} from '../web/health-loss.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {disable} from '../web/rewards.js'
import {clearControl} from '../web/kits.js'
import {barAt,status,placeBars,barHeight,controlProgress} from '../web/health.js'
import {Match} from '../web/game.js'
import {statusList} from '../web/status-list.js'
import {heroes} from '../web/heroes.js'

test('clicking a soldier strip through another soldier’s padding picks the visible strip',()=>{
  const back={u:{team:1,kind:'minion'},left:480,right:520,top:214,bottom:222}
  const front={u:{team:1,kind:'minion'},left:476,right:516,top:210,bottom:219}
  const bars=[back,front]
  assert.equal(barAt(bars,0,490,218),back)
  assert.equal(barAt(bars,0,515.5,216),back)
  assert.equal(barAt(bars,0,490,216),front)
  assert.equal(barAt(bars,0,515.5,215),front)
  assert.equal(barAt(bars,0,510,211),front)
  assert.equal(barAt(bars,0,490,223),undefined)
  const hero={...front,u:{team:1,hero:{}}}
  assert.equal(barAt([...bars,hero],0,490,218),hero)
  hero.u.team=0
  assert.equal(barAt([...bars,hero],0,490,218),back)
})

test('unrelated units keep their own bar positions',()=>{
  const player={team:0}
  const bars=placeBars([{u:player,x:60,y:142,width:90},{u:{team:1},x:300,y:142,width:90}],player,1)
  assert.ok(bars.every(b=>b.y===142))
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
  const immunity=time=>statusList(Object.assign(Object.create(g),{player:e,time})).find(s=>s.key==='stoneUntil')
  assert.equal(immunity(0).timer,'8.0s')
  assert.equal(immunity(7.9).timer,'0.10s')
  assert.equal(immunity(8),undefined)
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

test('every bar stays over its own hero at full size, however crowded the fight',()=>{
  const heroes=Array.from({length:10},(_,i)=>({team:+(i>4)}))
  const strip={left:260,right:640,width:844,bottom:38}
  const controls=[{left:380,right:460,top:120,bottom:200}]
  for(const names of ['off','all'])for(const watched of [heroes[0],heroes[2]]){
    const anchor=i=>[400+i*4,150+i*3],boxes=[]
    const entries=heroes.map((u,i)=>({u,x:anchor(i)[0],y:anchor(i)[1],width:72,screenBottom:390,
      body:{u,left:390,right:440,top:160,bottom:210}}))
    const bars=placeBars(entries,heroes[0],1,boxes,names,strip,844,watched,controls)
    assert.equal(boxes.length,10)
    for(const b of bars){
      assert.deepEqual([b.x,b.y],anchor(heroes.indexOf(b.u)))
      assert.equal(b.width,72)
      assert.equal(b.heroScale,72/186)
    }
  }
})

test('overlapping bars paint allies, enemies, the player and the watched hero in that order',()=>{
  const player={team:0,id:3},ally={team:0,id:4},near={team:1,id:1},far={team:1,id:2}
  const entries=()=>[[player,100],[near,110],[ally,120],[far,90]].map(([u,y])=>({u,x:175,y,width:80}))
  assert.deepEqual(placeBars(entries(),player,1).map(b=>b.u),[ally,far,near,player])
  assert.deepEqual(placeBars(entries(),player,1,[],'off',null,350,ally).map(b=>b.u),[far,near,player,ally])
})

test('the selected enemy stays in front of the enemy stack without covering the player or the watched ally',()=>{
  const player={team:0,id:3},ally={team:0,id:4},near={team:1,id:1},far={team:1,id:2}
  const entries=[[player,104],[near,112],[ally,114],[far,100]].map(([u,y])=>({u,x:175,y,width:80}))
  const selected=entries[3]
  const paint=()=>placeBars(entries,player,1,[],'off',null,350,ally).map(b=>b.u)
  assert.deepEqual(paint(),[far,near,player,ally])
  selected.selection='Battle_bgHp_Select2'
  assert.deepEqual(paint(),[near,far,player,ally])
  assert.equal(selected.y,100)
  assert.equal(selected.x,175)
  assert.ok(selected.readout)
  selected.selection=null
  assert.deepEqual(paint(),[far,near,player,ally])
  assert.equal(selected.readout,null)
})

test('only the HP caption lifts above a crowd and reserves its row for other labels',()=>{
  const player={team:0},self={u:player,x:164,y:90,width:80}
  const bar={u:{team:1},x:175,y:100,width:80,selection:'lock'}
  const placed=[]
  placeBars([self,bar],player,1,placed,'all')
  assert.deepEqual([bar.x,bar.y,self.x,self.y],[175,100,164,90])
  assert.equal(bar.readout.width,80)
  const top=bar.y+bar.readout.top
  assert.ok(top+21<placed[0].top)
  assert.equal(placed[1].top,top-1)
  assert.equal(self.hideName,true)
  self.x=221
  placeBars([self,bar],player,1)
  assert.equal(bar.readout,null)
})

test('crowded HP leaves priority to the HUD, status badges and countdowns',()=>{
  const player={team:0},self={u:player,x:164,y:98,width:80}
  const bar={u:{team:1},x:175,y:100,width:80,selection:'lock'}
  const show=(strip,hud)=>placeBars([self,bar],player,1,[],'off',strip,350,player,hud)
  const obstacle={left:135,right:185,top:42,bottom:70}
  show(obstacle)
  assert.equal(bar.readout,null)
  show(null,[obstacle])
  assert.equal(bar.readout,null)
  bar.u.stun=2
  show()
  assert.ok(bar.readout)
  show(obstacle)
  assert.equal(bar.readout,null)
  show(null,[obstacle])
  assert.equal(bar.readout,null)
  bar.u.stun=0
  bar.timer={height:16}
  show()
  assert.equal(bar.readout,null)
  bar.timer=null
  show()
  assert.ok(bar.readout)
})

test('the selected HP plate clears every opening frame of a status and stays put until it ends',()=>{
  const clips=JSON.parse(readFileSync('web/assets/status-motion.json'))
  const player={team:0},self={u:player,x:173,y:130,width:80}
  for(const [key,color] of [['stun','red'],['silence','purple'],['immune','gold'],['counterUntil','gold']]){
    const bar={u:{team:1,hp:80,[key]:3},x:175,y:130,width:80,selection:'lock'}
    let offset
    for(const [i,[scale,text]] of clips[color].frames.entries()){
      const boxes=[]
      placeBars([self,bar],player,1+i/clips[color].rate,boxes)
      const {top}=bar.readout
      offset??=top
      assert.equal(top,offset)
      const rise=text?29:26*scale+(key==='counterUntil'?7:3)
      assert.ok(top+22<-rise)
      assert.equal(boxes[1].top,bar.y+top-1)
      assert.deepEqual([bar.x,bar.y,bar.width],[175,130,80])
    }
    placeBars([self,bar],player,3)
    assert.ok(bar.readout.top>offset)
    bar.selection=null
    placeBars([self,bar],player,1)
    assert.equal(bar.readout,null)
  }
})

test('crowded status HP clears a second badge and yields to timers, trace and the screen edge',()=>{
  const player={team:0,stun:2},self={u:player,x:174,y:136,width:80}
  const bar={u:{team:1,stun:2},x:175,y:140,width:80,selection:'lock'}
  const paint=()=>placeBars([self,bar],player,1)
  paint()
  assert.ok(bar.smallControl&&self.smallControl)
  assert.ok(bar.y+bar.readout.top+22<self.y-30)
  for(const key of ['timer','will','warningSize']){
    bar[key]=key==='timer'?{height:16}:key==='will'?{size:16}:16
    paint()
    assert.equal(bar.readout,null)
    delete bar[key]
  }
  bar.cover={hidden:false}
  bar.u.traceUntil=2
  paint()
  assert.equal(bar.readout,null)
  bar.u.traceUntil=0
  bar.y=self.y=55
  paint()
  assert.equal(bar.readout,null)
  assert.equal(bar.y,55)
  bar.y=140
  paint()
  assert.equal(bar.readout,null)
})

test('status, level, lock and control changes never move a bar',()=>{
  const player={team:0},base={team:0}
  for(const props of [{},{stun:3},{silence:3},{invulnerable:3},{levelAt:.5},{recall:4},{mark:{until:4,left:3}}]){
    for(const selection of [false,'Battle_bgHp_Select2']){
      const [b]=placeBars([{u:{...base,...props},x:175,y:142,width:80,selection}],player,1,[],'all',null,350)
      assert.deepEqual([b.x,b.y],[175,142])
    }
  }
})

test('only the screen edge holds back a bar, and only while its hero is in view',()=>{
  const player={team:0},u={team:1}
  const draw=(x,y,screenBottom,body)=>{
    const bounds=[]
    placeBars([{u,x,y,width:60,screenBottom,body}],player,1,bounds,'off',null,320,player)
    return bounds[0]
  }
  for(const x of [3,160,319]){
    const b=draw(x,151,260)
    assert.ok(b.left>=0&&b.right<=320)
  }
  assert.ok(draw(160,-6,260,{top:4,bottom:40}).top>=0)
  assert.ok(draw(160,258,260).bottom<=260)
  // A hero outside the view must not leave a bar behind at the edge.
  assert.ok(draw(-85,151,Infinity).right<0)
  assert.ok(draw(410,151,Infinity).left>320)
  assert.ok(draw(160,-60,Infinity,{top:-50,bottom:-10}).bottom<0)
})

test('a name gives way to another bar or a control without moving health',()=>{
  const player={team:0},enemy={team:1}
  const draw=(x,y,hud=[])=>{
    const bars=placeBars([{u:player,x:160,y:140,width:80},{u:enemy,x,y,width:80}],player,1,[],'enemy',null,600,player,hud)
    return bars.find(b=>b.u===enemy)
  }
  assert.equal(draw(420,140).hideName,false)
  assert.equal(draw(165,170).hideName,true)
  const covered=draw(420,140,[{left:380,right:460,top:105,bottom:130}])
  assert.equal(covered.hideName,true)
  assert.deepEqual([covered.x,covered.y],[420,140])
})

test('tall heroes raise their bar by a fixed amount',()=>{
  for(const {id} of heroes)assert.ok(barHeight(id)>=2.55&&barHeight(id)<=3.3)
  assert.ok(barHeight(537)>barHeight(142))
})
