import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {castTimer,timerHeight} from '../web/charge-timer.js'
import {attributeRenderer} from '../web/attribute-hud.js'
import {placeBars} from '../web/health.js'
import {unitBar,markSmiteBar,placeUnitBars} from '../web/unit-bars.js'
import {captionShift,fitCombatBars,leapPortrait,bombClockShift} from '../web/crowd-bars.js'

const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
test('the ground fuse clears Sun Bin and his level dial while an empty or blocked rim stays centered',()=>{
  for(const [w,width,x,y,box,body,reach] of [
    [320,69.57,118.26,245.18,{left:91,right:144.59,top:253,bottom:277},
      {left:110.69,right:127.89,top:260.28,bottom:280.69},83.48],
    [740,82.22,320.67,148.58,{left:290,right:351.43,top:156,bottom:184},
      {left:311.72,right:332.05,top:164.97,bottom:189.1},98.67]
  ]){
    const hero={x,y,width,body}
    const dx=bombClockShift(box,[hero],[],[],w,reach)
    assert.ok(Number.isInteger(dx)&&dx>0&&dx<=reach)
    assert.ok(box.left+dx>x+97*width/186&&box.right+dx<w-8)
    const block={left:box.right,right:w,top:box.top,bottom:box.bottom}
    assert.equal(bombClockShift(box,[hero],[block],[],w,reach),0)
    assert.equal(bombClockShift(box,[hero],[],[block],w,reach),0)
    assert.equal(bombClockShift(box,[],[],[],w,reach),0)
  }
})

test('a streaming leap keeps its face beside Silence and below its own HP strip',()=>{
  const foe={left:132,right:230,top:135,bottom:161}
  const player={left:104,right:203,top:175,bottom:226}
  for(const mirror of [false,true]){
    const x=mirror?132:188
    const blocks=[foe,player].map(b=>mirror?{...b,left:320-b.right,right:320-b.left}:b)
    const face=leapPortrait(x,191,21,blocks,320,568)
    assert.ok(!blocks.some(b=>overlaps(face,b)))
    assert.ok(face.width>=22&&face.width<42)
    assert.ok(Math.abs(face.left+face.width/2-x)<=32)
    assert.ok(face.top>foe.bottom)
  }
})

test('a clear or completely crowded leap keeps the full portrait at its anchor',()=>{
  for(const blocks of [[],[{left:0,top:0,right:320,bottom:568}]]){
    const face=leapPortrait(188,191,21,blocks,320,568)
    assert.deepEqual(face,{left:167,right:209,top:170,bottom:212,width:42})
  }
})

function fight(width=740){
  const player={team:0,hp:3000,max:3000,x:50,y:50},g={player,time:60,units:[],settings:{}}
  const hero=(u,x,y)=>({u,x,y,width:width/9,screenBottom:340})
  const self=hero(player,370,110)
  const ally=hero({...player,hp:900},337,103)
  const archer=hero({...player},271,110)
  const enemy=hero({...player,team:1},436,110)
  const camp=unitBar(g,{kind:'golem',buff:'azure',team:2,x:54,y:50,hp:1630,max:5000},436,122,.44,82)
  markSmiteBar(camp,{damage:1600})
  camp.above+=16
  camp.left=camp.right=55
  function draw({bars=[self,ally,archer,enemy],units=[camp],hud=[],strip,watch=player,names='off',offsets,time,attributes}={}){
    const placed=[]
    const order=placeBars(bars,player,g.time,placed,names,strip,width,watch,hud,attributes)
    fitCombatBars(order,units,placed,hud,strip,width,340,offsets,time)
    placeUnitBars(units,placed,width,340)
    return placed
  }
  return {self,ally,archer,enemy,camp,draw}
}

test('Wukong’s staff lunge keeps its HP and lock above the model between player and portrait',()=>{
  for(const locked of [false,true])for(const state of ['settled','raised','clear']){
    const {self,enemy,draw}=fight(320)
    const raised=state==='raised',clear=state==='clear'
    Object.assign(self,{x:160,y:clear?140:212,width:69.565})
    Object.assign(enemy,{x:243.48,y:248.44,width:69.565,
      body:{left:233,right:255,top:raised?245.08:270,bottom:289}})
    Object.assign(enemy.u,{hero:{id:167},action:'Atk4_2'})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    const portrait={left:281.6,right:313,top:209,bottom:242,enemyPortrait:true}
    if(clear)portrait.left=295
    draw({bars:[self,enemy],units:[],hud:[portrait]})
    assert.equal(!!enemy.compact,!clear)
    assert.ok(enemy.bounds.left<243&&enemy.bounds.right>243)
    for(const b of [self.bounds,enemy.body,portrait])assert.ok(!overlaps(enemy.bounds,b),JSON.stringify({locked,raised,box:enemy.bounds,b}))
  }
})

test('a staff lunge keeps its HP and lock clear of the line hit at its feet',()=>{
  for(const width of [320,844])for(const selection of [null,'Battle_bgHp_Select2']){
    const tall=width===320,{self,enemy}=fight(width)
    Object.assign(self,{x:tall?160:422,y:tall?215:140,width:tall?69.565:94})
    self.u.silence=62
    Object.assign(enemy,{x:tall?257.4:553,y:tall?250:189,width:self.width,selection,barLock:!!selection,
      body:tall?{left:246,right:269,top:270,bottom:306}:{left:540,right:566,top:215,bottom:247}})
    Object.assign(enemy.u,{hero:{id:167},action:'Atk4_2'})
    const portrait=tall?{left:281.6,right:313,top:209,bottom:242,enemyPortrait:true}:
      {left:680,right:723,top:152,bottom:192,enemyPortrait:true}
    const ring=tall?{left:233,right:282,top:239,bottom:273}:{left:521,right:585,top:172,bottom:219}
    ring.pierceTip=enemy.u
    const placed=[ring]
    const order=placeBars([self,enemy],self.u,60,placed,'off',null,width,self.u,[portrait])
    fitCombatBars(order,[],placed,[portrait],null,width,tall?568:390)
    assert.ok(enemy.compact)
    for(const box of [ring,portrait,self.bounds,enemy.body])assert.ok(!overlaps(enemy.bounds,box))
  }
})

test('an ally landing under an Airborne banner can use the row above it',()=>{
  for(const mode of ['clear','hud','edge','watched','separate','tight']){
    const {self,ally,enemy,draw}=fight()
    const dy=mode==='edge'?-15:0
    Object.assign(self,{x:370,y:102.67+dy})
    Object.assign(ally,{x:342.33,y:78.72+dy})
    Object.assign(enemy,{x:mode==='separate'?490:358.77,y:78.07+dy})
    Object.assign(enemy.u,{stun:62,launchedUntil:61})
    const hud=mode==='hud'||mode==='tight'?[{left:305,right:355,top:0,bottom:mode==='tight'?13:20}]:[]
    draw({bars:[self,ally,enemy],units:[],hud,watch:mode==='watched'?ally.u:undefined})
    if(mode==='clear'){
      assert.ok(ally.compact&&ally.bounds.bottom<=enemy.bounds.top)
      assert.ok(ally.bounds.top>=2&&ally.y-ally.compact.y<=63)
      assert.ok(Math.round(enemy.y)+43*enemy.heroScale<Math.round(self.y)-17*self.heroScale)
      assert.ok(!overlaps(self.bounds,ally.bounds))
      assert.equal(ally.x,342.33)
    }else if(mode==='tight'){
      assert.equal(ally.bounds.top,13)
      assert.equal(enemy.y,78.07)
    }else if(mode==='separate')assert.ok(ally.compact&&ally.y-ally.compact.y<=44)
    else assert.equal(ally.compact,null,mode)
  }
})

test('a marked golem leaves room beside the player for a dashing ally',()=>{
  for(const mode of ['clear','blocked','unmarked','distant','watched']){
    const {self,ally,camp,draw}=fight(320)
    Object.assign(self,{x:160,y:212.4,width:69.565})
    Object.assign(ally,{x:mode==='distant'?120:90.25,y:207.42,width:69.565})
    Object.assign(camp,{x:118.25,y:183.3,above:26,below:14,left:54,right:54})
    const x=ally.x
    if(mode==='unmarked')camp.sword=null
    const hud=mode==='blocked'?[{left:0,right:40,top:120,bottom:225}]:[]
    draw({bars:[self,ally],units:[camp],hud,watch:mode==='watched'?ally.u:self.u})
    if(mode==='clear'){
      assert.ok(ally.bounds.right<=self.bounds.left&&ally.bounds.top>=camp.bounds.bottom)
      assert.ok(ally.compact&&x-ally.x<=93*ally.compact.k)
    }else assert.equal(ally.x,x,mode)
    assert.deepEqual([camp.x,camp.y,self.x],[118.25,183.3,160])
  }
})

test('a marked golem can clear Airborne above three heroes without entering the top HUD',()=>{
  for(const mode of ['clear','hud','unmarked','edge']){
    const {self,ally,enemy,camp,draw}=fight()
    Object.assign(self,{x:370,y:110.07})
    Object.assign(ally,{x:236.8,y:105.13})
    Object.assign(enemy,{x:253.24,y:mode==='edge'?84:86.78})
    Object.assign(enemy.u,{stun:62,launchedUntil:61})
    Object.assign(camp,{x:309.43,y:99.38,above:26,below:14,left:54.18,right:54.18})
    if(mode==='unmarked')camp.sword=null
    const hud=[{left:130,right:mode==='hud'?280:252,top:0,bottom:39}]
    const sword=camp.sword&&{...camp.sword}
    draw({bars:[self,ally,enemy],hud})
    if(mode==='clear'){
      assert.ok(camp.bounds.top>=2&&camp.bounds.bottom<=enemy.bounds.top)
      assert.ok(!overlaps(camp.bounds,hud[0]))
      assert.ok(camp.y>=99.38-72)
    }else assert.equal(camp.y,99.38,mode)
    assert.equal(camp.x,309.43)
    assert.deepEqual(camp.sword,sword)
  }
})

test('a crowded Smite target keeps the sword and name together above the hero layers',()=>{
  const {self,ally,archer,enemy,camp,draw}=fight()
  const original=[camp.x,camp.width,camp.sword.x,camp.sword.y]
  const placed=draw()
  assert.equal(placed.length,5)
  assert.deepEqual([camp.x,camp.width,camp.sword.x,camp.sword.y],original)
  assert.equal(camp.bounds.top,camp.y-camp.above)
  assert.equal(camp.bounds.bottom,camp.y+camp.below)
  assert.ok(camp.bounds.bottom<enemy.bounds.top)
  assert.ok(camp.y>=122-48)
  assert.ok(ally.compact&&ally.compact.y<ally.y)
  assert.ok(archer.compact)
  assert.ok(!self.compact&&!enemy.compact)
  for(const b of [ally,archer]){
    assert.ok(placed.includes(b.bounds))
    for(const box of placed)if(box!==b.bounds)assert.ok(!overlaps(b.bounds,box))
  }
  assert.deepEqual([self.x,self.y,enemy.x,enemy.y],[370,110,436,110])
})

test('an unobstructed ally returns to full size and only a marked camp can lift',()=>{
  const {self,ally,camp,draw}=fight()
  const plain={...camp,sword:null}
  draw({bars:[self,ally],units:[plain]})
  assert.equal(plain.y,122)
  assert.ok(ally.compact)
  ally.x=170
  const lane={...camp,u:{kind:'minion'}}
  draw({bars:[self,ally],units:[lane]})
  assert.equal(lane.y,122)
  assert.equal(ally.compact,null)
  camp.x=560
  draw({bars:[self,ally]})
  assert.equal(camp.y,122)
})

test('a covered ally retains the full plate when watched, selected, controlled or channeling',()=>{
  for(const patch of [{selection:'lock'},{channel:true},{timer:{height:10}},{casting:{}},
    {warningSize:16},{meteors:{count:1}},{will:{size:12}},{attribute:true}]){
    const {self,ally,draw}=fight()
    Object.assign(ally,patch)
    draw({bars:[self,ally],units:[]})
    assert.ok(!ally.compact)
  }
  for(const patch of [{stun:62},{levelAt:59},{recall:62},{mark:{until:62,left:1}},{replayProtection:'frame'}]){
    const {self,ally,draw}=fight()
    Object.assign(ally.u,patch)
    draw({bars:[self,ally],units:[]})
    assert.ok(!ally.compact)
  }
  const {self,ally,draw}=fight()
  draw({bars:[self,ally],units:[],watch:ally.u})
  assert.ok(!ally.compact&&!self.compact)
})

test('a blocked row never falls through to the minimap, a hero body or another objective',()=>{
  for(const mode of ['hud','strip','body','camp']){
    const {self,ally,enemy,camp,draw}=fight()
    const area={left:280,right:540,top:40,bottom:99}
    const opts={bars:[self,ally,enemy]}
    if(mode==='hud')opts.hud=[area]
    if(mode==='strip')opts.strip=area
    if(mode==='body')enemy.body=area
    if(mode==='camp')opts.units=[camp,{...camp,x:410,y:85,left:140,right:130,above:45,sword:null}]
    draw(opts)
    assert.equal(camp.y,122,mode)
    assert.equal(ally.compact,null,mode)
  }
})

test('a covered enemy keeps its HP endpoint and fits the level beside the strip',()=>{
  for(const [width,x,k] of [[740,430,.3],[740,436,.32],[844,450,.4]]){
    const {self,enemy,draw}=fight(width)
    enemy.x=x
    const placed=draw()
    assert.equal(enemy.rightLevel.k,k)
    assert.ok(Math.abs(enemy.rightLevel.left+186*k-(x+93*enemy.heroScale))<=.5)
    assert.ok(enemy.bounds.left>self.bounds.right)
    for(const box of placed)if(box!==enemy.bounds)assert.ok(!overlaps(enemy.bounds,box))
    assert.equal(enemy.x,x)
    assert.equal(enemy.y,self.y)
    assert.ok(!self.rightLevel)
    enemy.x+=120
    draw({bars:[self,enemy],units:[]})
    assert.equal(enemy.rightLevel,null)
    assert.equal(enemy.hideName,false)
  }
})

test('a bar squeezed between the player and a second enemy keeps its tap row through a lock',()=>{
  for(const hp of [1,3000]){
    const {self,enemy,archer,draw}=fight(844)
    Object.assign(self,{x:422,y:139.17})
    Object.assign(enemy,{x:487.64,y:133.55})
    Object.assign(archer,{x:590.8,y:133.55})
    archer.u.team=1
    enemy.u.hp=hp
    const opts={bars:[self,enemy,archer],units:[]}
    draw(opts)
    const raised=enemy.compact?.y
    assert.ok(raised<enemy.y)
    for(const selection of ['Battle_bgHp_Select2',null]){
      Object.assign(enemy,{selection,barLock:!!selection})
      draw(opts)
      assert.equal(enemy.compact.y,raised)
      assert.ok(!overlaps(enemy.bounds,self.bounds)&&!overlaps(enemy.bounds,archer.bounds))
    }
    draw({...opts,hud:[{left:424,right:540,top:50,bottom:120}]})
    assert.equal(enemy.compact,null)
    archer.x+=125
    draw(opts)
    assert.ok(enemy.rightLevel)
    assert.equal(enemy.compact,null)
  }
})

test('a phone duel can clear the low HP end by at most one level radius',()=>{
  for(const [width,x,heroWidth] of [[320,216,70],[568,340,62]]){
    const {self,enemy,draw}=fight(width)
    self.x=width/2
    self.width=enemy.width=heroWidth
    enemy.x=x
    enemy.u.hp=150
    const opts={bars:[self,enemy],units:[]}
    draw(opts)
    assert.ok(enemy.rightLevel)
    const {k,left}=enemy.rightLevel
    assert.equal(k,.32)
    const shift=left-Math.round(x+heroWidth/2-186*k)
    assert.ok(shift>0&&shift<=30*k)
    assert.ok(enemy.bounds.left>self.bounds.right)
    assert.ok(left<x&&enemy.bounds.right<width)
    assert.equal(enemy.y,self.y)
    const right=enemy.bounds.right
    Object.assign(enemy,{barLock:true,selection:'Battle_bgHp_Select2'})
    draw(opts)
    assert.deepEqual(enemy.rightLevel,{left,k})
    assert.ok(enemy.bounds.top<=enemy.y-26&&enemy.bounds.right>=right)
    enemy.u.stun=62
    draw(opts)
    assert.equal(enemy.rightLevel,null)
    enemy.u.stun=0
    // Keep the dial in place if the extension would cover a button.
    draw({...opts,hud:[{left:right-1,right:width,top:100,bottom:140}]})
    assert.equal(enemy.rightLevel,null)
  }
})

test('the enemy dial stays put when the move would cover another target or lose status details',()=>{
  for(const mode of ['hud','extension','body','edge','close','left','watch','selection','casting','stun','recall','timer']){
    const {self,enemy,draw}=fight()
    const opts={bars:[self,enemy],units:[]}
    const area={left:486,right:510,top:104,bottom:120}
    if(mode==='hud')opts.hud=[area]
    if(mode==='extension')opts.hud=[{...area,top:125,bottom:130}]
    if(mode==='body')self.body=area
    if(mode==='edge'){self.x+=252;enemy.x+=252}
    if(mode==='close')enemy.x=396
    if(mode==='left')enemy.x=305
    if(mode==='watch')opts.watch=enemy.u
    if(mode==='selection')enemy.selection='lock'
    if(mode==='casting')enemy.casting={}
    if(mode==='stun'||mode==='recall')enemy.u[mode]=62
    if(mode==='timer')enemy.timer={height:10}
    draw(opts)
    assert.equal(enemy.rightLevel,null,mode)
  }
})

test('scan captions stay in a clear lane until the hero moves away',()=>{
  const safe={left:0,right:844}
  const slot={home:362,width:120,top:238,bottom:253,offset:0}
  const body={left:353,right:383,top:216,bottom:247}
  const shift=()=>captionShift(slot,[{body}],[],[slot],safe)
  assert.equal(shift(),51)
  Object.assign(slot,{offset:51,left:413,right:533})
  // Leave an adequate gap even when the head moves a few pixels.
  body.bottom=234
  assert.equal(shift(),51)
  body.bottom=223
  assert.equal(shift(),0)
  assert.equal(captionShift(slot,[],[],[slot],safe),0)
})

test('a short landscape upgrade leaves the lane prompt clear of the panel and combat controls',()=>{
  const safe={left:0,right:740}
  const preview={left:101,right:329,top:40,bottom:202}
  const slot={home:267,width:205,top:191,bottom:205,offset:0,preview}
  const button={left:550,right:603,top:184,bottom:220}
  const shift=()=>captionShift(slot,[],[],[slot,button],safe)
  assert.equal(shift(),68)
  slot.offset=68
  assert.equal(shift(),68)
  button.left=529
  assert.equal(shift(),0)
  // A shorter comparison or a released hold restores the usual alignment.
  button.left=550
  preview.bottom=172
  assert.equal(shift(),0)
  delete slot.preview
  assert.equal(shift(),0)
})

test('flight captions clear bars and controls and stop at the safe inset',()=>{
  const safe={left:90,right:690}
  const slot={home:305,width:170,top:192,bottom:212,offset:0}
  const body={left:452,right:488,top:183,bottom:226}
  const hud={left:240,right:282,top:191,bottom:215}
  const shift=(occupied=[],controls=[])=>captionShift(slot,[{body}],occupied,controls,safe)
  assert.equal(shift(),-36)
  assert.equal(shift([],[hud]),0)
  assert.equal(shift([hud]),0)
  safe.left=270
  assert.equal(shift(),0)
  // No available row is preferable to an offscreen clock.
  assert.equal(captionShift(slot,[{body}],[],[],{left:305,right:475}),0)
})

test('an injured soldier under the player resource strip can lift into one clear row',()=>{
  const {self,draw}=fight(320)
  Object.assign(self,{x:160,y:209,width:70})
  const game={player:self.u,time:60,settings:{},units:[]}
  const soldier=(x,y,changes={})=>unitBar(game,{kind:'minion',hp:300,max:1000,team:1,x:51,y:50,...changes},x,y,70/186,70)
  const other=soldier(205,236)
  for(const mode of ['free','covered','neighbor','healthy','ally','offscreen','stunned','timer','edge']){
    const b=soldier(mode==='offscreen'?12:mode==='edge'?210:180,222,mode==='stunned'?{stun:62}:{})
    if(mode==='timer')b.timer={height:12}
    if(mode==='healthy')b.u.hp=b.u.max
    if(mode==='ally')b.u.team=0
    const hud=mode==='covered'?[{left:128,right:220,top:164,bottom:197}]:[]
    const units=[b,other]
    if(mode==='neighbor')units.push(soldier(180,190))
    const placed=draw({bars:[self],units,hud})
    assert.equal(other.y,236)
    if(mode==='free'){
      assert.equal(b.x,180)
      assert.ok(b.bounds.bottom<self.bounds.top&&b.y>=222-40)
      for(const box of placed)if(box!==b.bounds)assert.ok(!overlaps(b.bounds,box))
    }else assert.equal(b.y,222,mode)
  }
})

test('an airborne archer keeps its opening badge clear between the player and the leaping ally',()=>{
  for(const mode of ['clear','hud','ordinary stun','empty tail','neighbor','selected','motion']){
    const {self,ally,draw}=fight()
    Object.assign(self,{x:370,y:102.67,width:82.22})
    Object.assign(ally,{x:452.22,y:90.84,width:82.22,body:{left:435,right:462,top:112.07,bottom:135}})
    const game={player:self.u,time:62,settings:{},units:[]}
    const unit={kind:'minion',team:1,hp:38,max:600,x:53,y:49,stun:62.53,
      launchedUntil:mode==='ordinary stun'?0:62.53}
    const x=mode==='empty tail'?300:419.33
    const b=unitBar(game,unit,x,117.97,82.22/186,82.22,mode==='selected'&&'Battle_bgHp_Select')
    b.laneBody={x,y:142,left:x-12,right:x+12,top:130,bottom:154}
    const shield={left:436.5,right:527.2,top:35.11,bottom:52.71}
    const hud=[shield]
    if(mode==='hud')hud.push({left:403,right:490,top:54,bottom:66})
    const units=[b]
    if(mode==='neighbor')units.push(unitBar(game,{...unit,stun:0},432,96,.44,82))
    const offsets=mode==='motion'?new WeakMap([[unit,{w:740,h:340,lift:20,time:61.99}]]):null
    draw({bars:[self,ally],units,hud,offsets,time:62})
    if(mode==='clear'||mode==='motion'){
      assert.ok(b.bounds.left>self.bounds.right)
      assert.ok(b.x-x<=b.width/2)
      assert.ok(b.bounds.bottom<ally.body.top)
      assert.ok(b.bounds.top>=ally.bounds.bottom)
      assert.ok(b.above>=5+16*1.46123)
      assert.ok(ally.bounds.top>=shield.bottom&&ally.y-ally.compact.y<=44)
    }else assert.deepEqual([b.x,b.y],[x,117.97],mode)
  }
})

test('a threatened minion moves its arrow to the free side with its last pixel of HP',()=>{
  for(const mode of ['free','blocked','reward','timer','stun']){
    const {self,draw}=fight(740)
    Object.assign(self,{x:370,y:103,width:82.22})
    const g={player:self.u,time:60,settings:{},units:[]}
    const u={kind:'minion',team:1,life:1,x:51,y:50,hp:1,max:1300}
    if(mode==='reward')u.reward={bonus:'gold'}
    if(mode==='stun')u.stun=62
    const m=unitBar(g,u,396,113,82.22/186,82.22,null,'Battle_MinionHatred')
    const right=m.right
    m.finish=true
    m.laneBody={x:396,y:137,left:384,right:408,top:125,bottom:149}
    if(mode==='timer')m.timer={height:12}
    const hud=[{left:410,right:486,top:0,bottom:142}]
    if(mode==='blocked')hud.push({left:306,right:367,top:0,bottom:142})
    const offsets=new WeakMap([[u,{time:59.99,w:740,h:340,life:1,lift:0}]])
    draw({bars:[self],units:[m],hud,offsets,time:60})
    if(mode==='free'){
      assert.ok(m.threatLeft)
      assert.equal(m.left,right)
      assert.ok(m.x<396&&396-m.x<=m.width/2)
      assert.ok(m.bounds.bottom<self.bounds.top)
      assert.ok(m.bounds.right<hud[0].left)
      assert.equal(m.laneBody.x,396)
    }else{
      assert.ok(!m.threatLeft,mode)
      assert.deepEqual([m.x,m.y],[396,113],mode)
    }
  }
})

test('the gap under a hero takes the whole enemy strip before a distant second row',()=>{
  const {self,draw}=fight(740)
  Object.assign(self,{x:370,y:103,width:82.22,body:{left:360,right:381,top:121,bottom:149}})
  const g={player:self.u,time:60,settings:{},units:[]}
  const u={kind:'minion',team:1,x:51,y:50,hp:78,max:1300}
  const m=unitBar(g,u,375,120,82.22/186,82.22)
  m.laneBody={x:375,y:144,left:363,right:387,top:132,bottom:156}
  const hud=[{left:348,right:486,top:56,bottom:91}]
  draw({bars:[self],units:[m],hud})
  assert.equal(m.x,375)
  assert.ok(m.y-2>=self.bounds.bottom&&m.y+m.h+2<=m.laneBody.y-4)
})

test('holding Last Hit keeps the wounded archer out of the enemy tap area throughout its approach',()=>{
  const {enemy,draw}=fight(740)
  const u={kind:'minion',team:1,x:51,y:50,hp:744,max:1115,life:1}
  const g={player:{team:0,x:50,y:50},time:60,settings:{},units:[]}
  const offsets=new WeakMap()
  function frame(t,bars,farming){
    const m=unitBar(g,u,440,117,82/186,82)
    m.laneBody={x:440,y:140,left:428,right:452,top:128,bottom:152}
    m.farming=farming
    draw({bars,units:[m],offsets,time:t})
    return m
  }
  assert.equal(frame(1,[],false).y,117)
  const moving=frame(1.01,[enemy],false)
  assert.ok(moving.y>115&&moving.y<117)
  const held=frame(1.02,[enemy],true)
  assert.ok(held.y+held.h+2<enemy.bounds.top)
  assert.equal(frame(1.03,[enemy],false).y,held.y)
})

test('a tiny red strip and threat arrow fit past a Level Up banner on a portrait phone',()=>{
  const {self,enemy,draw}=fight(320)
  self.u.levelAt=59
  Object.assign(self,{x:160,y:206.33,width:69.57})
  Object.assign(enemy,{x:213,y:178.23,width:69.57,body:{left:199,right:227,top:208,bottom:236}})
  const g={player:self.u,time:60,settings:{},units:[]}
  const u={kind:'minion',team:1,x:51,y:50,hp:30,max:1115}
  const m=unitBar(g,u,201.1,206.6,69.57/186,69.57,null,'Battle_MinionHatred')
  m.laneBody={x:201.1,y:227.88,left:191,right:212,top:217,bottom:238}
  const hud=[{left:191,right:282,top:135,bottom:152.6}]
  draw({bars:[self,enemy],units:[m],hud})
  assert.ok(m.x-m.width/2-1>self.x+97*self.heroScale)
  assert.ok(m.x-m.width/2-1<=m.laneBody.x)
  assert.ok(m.bounds.top>=enemy.bounds.bottom&&m.bounds.bottom<m.laneBody.y)
  assert.ok(!m.threatLeft&&m.x+m.width/2+5>enemy.body.right)
})

test('a white strip fits below the next archer with its threat arrow outside both bars',()=>{
  const {self,enemy,draw}=fight(320)
  Object.assign(self,{x:160,y:206.33,width:69.57})
  Object.assign(enemy,{x:205,y:162,width:69.57,body:{left:191,right:219,top:200,bottom:228}})
  const g={player:self.u,time:60,settings:{},units:[]}
  const u={kind:'minion',team:1,x:51,y:50,hp:68,max:1115}
  const archer=(unit,x,y)=>unitBar(g,unit,x,y,69.57/186,69.57,null,'Battle_MinionHatred')
  const neighbor=archer({...u,hp:1115},189.8,198.6)
  const m=archer(u,201.07,206.41)
  m.laneBody={x:201.07,y:227.7,left:191,right:212,top:217.25,bottom:238}
  m.finish=true
  const hud=[{left:205,right:316,top:100,bottom:132}]
  draw({bars:[self,enemy],units:[neighbor,m],hud})
  assert.ok(m.y-2>=neighbor.bounds.bottom&&m.y+m.h+2<m.laneBody.y)
  assert.ok(m.x-m.width/2-1>self.bounds.right)
  assert.ok(!m.threatLeft&&m.x+m.width/2+5>neighbor.bounds.right)
  assert.equal(m.x-m.width/2-1,m.laneBody.x)
})

test('a white strip clears a newly arrived hero on the first frame, without altering the target',()=>{
  const {enemy,draw}=fight(740)
  const u={kind:'minion',team:1,x:51,y:50,hp:1,max:1300,life:1}
  const g={player:{team:0,x:50,y:50},time:60,settings:{},units:[]}
  const offsets=new WeakMap()
  function paint(bars,time){
    const b=unitBar(g,u,440,117,82/186,82)
    b.laneBody={x:440,y:140,left:428,right:452,top:128,bottom:152}
    b.finish=true
    draw({bars,units:[b],offsets,time})
    return b
  }
  assert.equal(paint([],1).y,117)
  const lifted=paint([enemy],1.01)
  assert.ok(lifted.bounds.bottom<enemy.bounds.top)
  assert.equal(paint([enemy],1.01).y,lifted.y)
  assert.equal(lifted.u,u)
  const leaving=paint([],1.02)
  assert.ok(leaving.y>lifted.y&&leaving.y<=lifted.y+2)
})

test('a moving soldier eases in and out of the free row without lagging behind its march',()=>{
  const {self,draw}=fight(320)
  Object.assign(self,{x:160,y:209,width:70})
  const g={player:self.u,time:60,settings:{},units:[]},offsets=new WeakMap()
  const u={kind:'minion',hp:300,max:1000,life:1,team:1,x:51,y:50}
  function frame(tick,x,y){
    const b=unitBar(g,u,x,y,70/186,70)
    draw({bars:[self],units:[b],offsets,time:tick/30})
    assert.equal(b.x,x)
    return y-b.y
  }
  assert.equal(frame(0,180,230),0)
  const first=frame(1,180,222)
  assert.ok(first>0&&first<=5)
  assert.equal(frame(1,182,222),first)
  let lift=first
  for(let i=2;i<=9;i++){
    const next=frame(i,182,222)
    assert.ok(next>=lift&&next<=lift+5)
    lift=next
  }
  assert.ok(lift>25)
  const lower=frame(10,216,225)
  assert.ok(lower<lift&&lower>=lift-5)
  u.life++
  assert.equal(frame(11,216,225),0)
})

function lanePair(){
  const {self,draw}=fight(320)
  const g={player:self.u,time:60,settings:{},units:[]}
  const soldier=()=>({kind:'minion',hp:80,max:1000,team:1,x:51,y:50,life:1})
  const first=soldier(),second=soldier()
  function frame({finish=true,both=false,selection,hud=[],offsets,time,x=165,y=170,dx=-14,reverse=false}={}){
    const a=unitBar(g,first,x,y,.5,93,selection)
    const b=unitBar(g,second,x+dx,y,.5,93)
    a.finish=finish
    b.finish=both
    const units=reverse?[b,a]:[a,b]
    draw({bars:[],units,hud,offsets,time})
    return {a,b,front:units.at(-1)}
  }
  return {frame,first}
}

test('a white last-hit fill keeps its column and clears the adjacent frame with or without a lock',()=>{
  const {frame}=lanePair()
  for(const selection of [false,'Battle_bgHp_Select','Battle_bgHp_Select2']){
    for(const reverse of [true,false]){
      const {a,b}=frame({selection,reverse})
      assert.equal(a.x,165)
      assert.equal(b.y,170)
      assert.ok(a.bounds.bottom<b.bounds.top&&a.y>=150)
    }
  }
  // Only the empty part of the strip overlaps.
  assert.equal(frame({dx:14}).a.y,170)
  assert.equal(frame({finish:false}).a.y,170)
})

test('a white fill paints over a normal wave when controls, the screen edge or an icon prevent lifting',()=>{
  const {first,frame}=lanePair()
  const hud=[{left:120,right:210,top:136,bottom:166}]
  for(const options of [{hud},{y:8},{x:15},{stun:true}]){
    first.stun=options.stun?62:0
    const {a,b,front}=frame(options)
    assert.equal(a.y,b.y)
    assert.equal(front,a)
  }
  first.stun=0
  const plain=frame({finish:false})
  assert.equal(plain.front,plain.b)
})

test('paired white strips choose one free row without chasing each other during easing',()=>{
  const {frame}=lanePair()
  const offsets=new WeakMap()
  frame({finish:false,offsets,time:0})
  let previous=170
  for(let tick=1;tick<=12;tick++){
    const {a,b}=frame({both:true,dx:-1,offsets,time:tick/30})
    assert.equal(b.y,170)
    assert.ok(a.y<=previous&&a.y>=previous-5.01)
    previous=a.y
    if(tick>=4)assert.ok(a.bounds.bottom<b.bounds.top)
  }
  const {a,b}=frame({both:true,dx:-1,offsets,time:0})
  assert.ok(a.bounds.bottom<b.bounds.top)
})

test('a buried enemy HP fill fits a clear compact row and the second tap stays put',()=>{
  for(const w of [320,740,1280])for(const dx of [-12,0,18]){
    const {self,enemy,draw}=fight(w)
    self.x=w/2
    enemy.x=self.x+dx
    self.width=enemy.width=Math.min(94,Math.max(64,w/10))
    enemy.u.hp=150
    const opts={bars:[self,enemy],units:[]}
    const boxes=draw(opts)
    assert.equal(self.compact,null)
    const row=enemy.compact
    assert.ok(row&&row.y<enemy.y&&enemy.y-row.y<=48)
    assert.equal(row.k,.32)
    assert.ok(!overlaps(enemy.bounds,self.bounds))
    assert.ok(boxes.includes(enemy.bounds))
    assert.equal(enemy.x,w/2+dx)
    Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    draw(opts)
    assert.deepEqual(enemy.compact,row)
    assert.ok(enemy.bounds.top<=row.y-26)
    assert.ok(!overlaps(enemy.bounds,self.bounds))
    enemy.x+=110
    draw(opts)
    assert.equal(enemy.compact,null)
  }
})

test('a covered enemy HP strip stays put under controls and active status plates',()=>{
  for(const mode of ['hud','strip','body','status','cast','selection','timer','watch','screen']){
    const {self,enemy,draw}=fight()
    enemy.x=self.x+8
    const settings={bars:[self,enemy],units:[]}
    const box={left:278,right:540,top:40,bottom:99}
    if(mode==='hud')settings.hud=[box]
    if(mode==='strip')settings.strip=box
    if(mode==='body')self.body=box
    if(mode==='status')enemy.u.stun=62
    if(mode==='cast')enemy.casting={}
    if(mode==='selection')enemy.selection='lock'
    if(mode==='timer')enemy.timer={height:10}
    if(mode==='watch')settings.watch=enemy.u
    if(mode==='screen')self.y=enemy.y=17
    draw(settings)
    assert.equal(enemy.compact,null,mode)
  }
})

test('the enemy lift follows the red fill, leaves an empty tail alone and reserves room for a lock',()=>{
  const {self,enemy,draw}=fight()
  const opts={bars:[self,enemy],units:[]}
  enemy.x=332
  enemy.u.hp=100
  draw(opts)
  assert.equal(enemy.compact,null)
  enemy.x=373
  draw(opts)
  assert.ok(enemy.compact)
  const y=enemy.compact.y
  const hud=[{left:280,right:440,top:y-24,bottom:y-13}]
  draw({...opts,hud})
  assert.ok(enemy.compact.caption)
  assert.ok(!overlaps(enemy.bounds,hud[0]))
  const first=enemy.compact
  Object.assign(enemy,{barLock:true,selection:'Battle_bgHp_Select2'})
  draw({...opts,hud})
  assert.deepEqual(enemy.compact,first)
  hud[0].bottom=self.bounds.top-16
  draw({...opts,hud})
  assert.equal(enemy.compact,null)
})

test('a crowd cannot hide another raised enemy or the local player',()=>{
  const {self,enemy,draw}=fight()
  enemy.x=374
  const other={...enemy,u:{...enemy.u},x:370}
  draw({bars:[self,enemy,other],units:[]})
  const moved=[enemy,other].filter(b=>b.compact)
  assert.equal(moved.length,1)
  assert.equal(self.compact,null)
  for(const b of [enemy,other,self])if(b!==moved[0])assert.ok(!overlaps(moved[0].bounds,b.bounds))
})

test('the lock caption does not displace the tap when names or a neighboring dial change',()=>{
  for(const names of ['off','all'])for(const dy of [-12,2,12]){
    const {self,enemy,draw}=fight(320)
    Object.assign(self,{x:160,y:155,width:64})
    Object.assign(enemy,{x:152,y:167,width:64})
    enemy.u.hp=240
    const other={...enemy,x:215,y:155+dy,u:{...enemy.u,hp:555}}
    const opts={bars:[self,enemy,other],units:[],names}
    draw(opts)
    const first=enemy.compact
    Object.assign(enemy,{barLock:true,selection:'Battle_bgHp_Select2'})
    draw(opts)
    assert.deepEqual(enemy.compact,first)
    assert.ok(!first||!overlaps(enemy.bounds,other.bounds))
  }
})

test('a visible name yields to the bar, but a one-pixel graze leaves the enemy in place',()=>{
  const {self,enemy,draw}=fight()
  enemy.x=self.x+10
  const opts={bars:[self,enemy],units:[],names:'all'}
  draw(opts)
  const first=enemy.compact
  assert.ok(first&&self.hideName)
  Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
  draw(opts)
  assert.deepEqual(enemy.compact,first)
  enemy.y=Math.floor(self.y+43*self.heroScale)-1
  draw(opts)
  assert.equal(enemy.compact,null)
})

function portraitScene(){
  const {self,enemy,draw}=fight(320)
  Object.assign(self,{x:160,y:209,width:70})
  const portrait={left:281,right:313,top:209,bottom:241,enemyPortrait:true}
  const signals={left:281,right:313,top:54,bottom:201}
  function frame({x=278,y=218,hp=2700,selection,barLock,hud=[portrait,signals],extra={},watch}={}){
    const bar={...enemy,x,y,width:70,u:{...enemy.u,hp},selection,barLock,...extra}
    const placed=draw({bars:[self,bar],units:[],hud,watch,names:'all'})
    if(bar.compact){
      assert.ok(bar.bounds.left>=2&&bar.bounds.right<=318)
      for(const box of placed.concat(hud))if(box!==bar.bounds)assert.ok(!overlaps(box,bar.bounds))
    }
    return bar
  }
  return {frame,portrait,signals,self}
}

test('a portrait and the signal column leave room for HP, the level dial and a repeatable lock',()=>{
  const {frame,portrait}=portraitScene()
  for(const x of [257,278,288,305,320]){
    const before=frame({x})
    assert.ok(before.compact.beside)
    assert.ok(before.bounds.right<=portrait.left)
    assert.ok(before.bounds.top<=before.compact.y-26)
    assert.ok(before.hideName)
    for(const barLock of [true,false]){
      const after=frame({x,hp:30,selection:'Battle_bgHp_Select2',barLock})
      assert.equal(after.x,before.x)
      assert.deepEqual(after.bounds,before.bounds)
      assert.deepEqual(after.compact,before.compact)
    }
  }
})

test('steering while silenced leaves the entire dial, fill and lock number between player and portrait',()=>{
  const {frame,portrait,signals,self}=portraitScene()
  self.u.silence=60.3
  const cancel={left:200,right:254,top:241,bottom:295}
  for(const [x,y] of [[281.72,212.59],[260.17,212.59],[211.48,212.59],[206,232],[272,232]]){
    const scene={x,y,hud:[portrait,signals,cancel]}
    const before=frame(scene)
    assert.ok(before.compact?.beside,JSON.stringify({x,y}))
    assert.ok(before.bounds.left>=self.bounds.right&&before.bounds.right<=portrait.left)
    assert.ok(before.bounds.top<=before.compact.y-26&&before.bounds.bottom<=cancel.top)
    assert.ok(Math.abs(before.x-x)<=40)
    for(const barLock of [true,false]){
      const after=frame({...scene,selection:'Battle_bgHp_Select2',hp:1,barLock})
      assert.equal(after.x,before.x)
      assert.deepEqual(after.bounds,before.bounds)
      assert.deepEqual(after.compact,before.compact)
    }
    const body={left:205,right:273,top:170,bottom:239}
    assert.equal(frame({...scene,extra:{body}}).compact,null)
  }
})

test('the Cancel button clears a moving target’s full tap area at the lower edge of a portrait',()=>{
  const {frame,portrait,signals,self}=portraitScene()
  self.u.silence=60.3
  Object.assign(self,{y:208.42,width:69.565})
  const cancel={left:199.95,right:253.7,top:241,bottom:294.75,cancel:true}
  for(const y of [234,239.59,241,243.5,248]){
    const scene={x:251.13,y,hud:[portrait,signals,cancel],extra:{width:69.565}}
    const initial=frame(scene)
    assert.ok(initial.compact?.beside,JSON.stringify({y,box:initial.bounds}))
    assert.ok(initial.bounds.bottom<=cancel.top)
    assert.ok(initial.bounds.left>=self.bounds.right&&initial.bounds.right<=portrait.left)
    for(const barLock of [false,true]){
      const aimed=frame({...scene,selection:'Battle_bgHp_Select2',barLock})
      assert.deepEqual(aimed.bounds,initial.bounds)
      assert.deepEqual(aimed.compact,initial.compact)
    }
  }
})

test('a level dial wedged between player HP and a portrait keeps both taps when locked',()=>{
  const {frame,portrait,signals,self}=portraitScene()
  self.u.silence=60.3
  const cancel={left:200,right:254,top:241,bottom:295}
  for(const y of [207.6,209,212.6]){
    const scene={x:243.48,y,hud:[portrait,signals,cancel]}
    const before=frame(scene)
    assert.ok(before.compact?.beside)
    assert.ok(before.bounds.left>=self.bounds.right&&before.bounds.right<=portrait.left)
    assert.ok(Math.abs(before.x-scene.x)<5)
    for(const barLock of [false,true]){
      const locked=frame({...scene,barLock,hp:30,selection:'Battle_bgHp_Select2'})
      assert.deepEqual(locked.bounds,before.bounds)
      assert.deepEqual(locked.compact,before.compact)
    }
    assert.equal(frame({...scene,extra:{casting:{}}}).compact,null)
  }
})

test('a portrait alone leaves the bar above the button and the lock survives the edge clamp',()=>{
  const {frame,portrait}=portraitScene()
  for(const x of [260,278,300]){
    const before=frame({x,hud:[portrait]})
    assert.ok(before.compact&&before.bounds.bottom<=portrait.top)
    assert.ok(before.y-before.compact.y<=48)
    assert.equal(before.x,Math.min(x,269))
    const after=frame({x,hud:[portrait],selection:'Battle_bgHp_Select2',barLock:true})
    assert.deepEqual(after.bounds,before.bounds)
    assert.deepEqual(after.compact,before.compact)
  }
})

test('transparent corners, ordinary controls, status timers and unavailable space keep the anchor',()=>{
  const {frame,portrait,signals}=portraitScene()
  // Only the transparent upper-left corner of the portrait overlaps.
  assert.equal(frame({x:248,y:205}).compact,null)
  assert.equal(frame({hud:[{...portrait,enemyPortrait:false}]}).compact,null)
  assert.equal(frame({hud:[]}).compact,null)
  assert.equal(frame({x:321}).compact,null)
  for(const extra of [{casting:{}},{timer:{height:14}},{channel:true},{warningSize:20}]){
    assert.equal(frame({extra}).compact,null)
  }
  const blocked=frame({hud:[portrait,signals,{left:185,right:275,top:145,bottom:225}]})
  assert.equal(blocked.compact,null)
  assert.equal(blocked.x,278)
})

test('two covered enemies share a clear row with stable fills, badges and lock captions',()=>{
  for(const names of ['off','all'])for(const dy of [-4,0,5]){
    function frame(lock){
      const {self,enemy,draw}=fight(320)
      Object.assign(self,{x:160,y:210,width:70})
      Object.assign(enemy,{x:129.4,y:209+dy,width:70})
      const other={...enemy,u:{...enemy.u},x:197.6,y:209}
      if(lock!=null)Object.assign([enemy,other][lock],{barLock:true,selection:'Battle_bgHp_Select2'})
      const bars=[self,other,enemy]
      const placed=draw({bars,units:[],names})
      assert.ok(!self.compact)
      assert.equal(other.compact?.y,enemy.compact?.y)
      for(const [b,x] of [[enemy,129.4],[other,197.6]]){
        assert.ok(b.compact?.beside)
        assert.ok(Math.abs(b.x-x)<=10)
        assert.ok(b.y-b.compact.y<=48)
        assert.ok(b.bounds.top<=b.compact.y-26)
        for(const box of placed)if(box!==b.bounds)assert.ok(!overlaps(b.bounds,box))
      }
      return [enemy,other].map(b=>[b.x,b.compact.y])
    }
    const plain=frame()
    assert.deepEqual(frame(0),plain)
    assert.deepEqual(frame(1),plain)
  }
})

test('a paired row yields to the HUD, hero bodies, control labels and narrow gaps',()=>{
  for(const mode of ['button','body','status','gap']){
    const {self,enemy,draw}=fight(320)
    Object.assign(self,{x:160,y:210,width:70})
    Object.assign(enemy,{x:129,y:209,width:70})
    const other={...enemy,u:{...enemy.u},x:mode==='gap'?174:198}
    const box={left:221,right:230,top:130,bottom:194}
    if(mode==='body')self.body=box
    if(mode==='status')other.u.stun=62
    draw({bars:[self,enemy,other],units:[],hud:mode==='button'?[box]:[]})
    assert.ok(!other.compact?.beside&&!enemy.compact?.beside,mode)
    for(const b of [enemy,other])if(b.compact)assert.ok(!overlaps(b.bounds,self.bounds))
  }
})

test('a landing beside the player lifts the full Fury duration track with its ally',()=>{
  for(const mode of ['stack','protected','clear','blocked','minion']){
    const {self,ally,draw}=fight()
    Object.assign(self,{x:370,y:102.67,width:82.22})
    Object.assign(ally,{x:mode==='clear'?551:427.56,y:96.60,width:82.22})
    Object.assign(ally.u,{hero:{id:129},fury:64})
    ally.casting=castTimer(ally.u,60)
    if(mode==='protected')ally.u.stun=61
    const hud=[{left:436.51,right:527.19,top:35.11,bottom:mode==='blocked'?85:52.71}]
    const units=mode==='minion'?[{u:{kind:'minion'},x:390,y:72,left:16,right:16,above:5,below:6}]:[]
    const {track,fill}=ally.casting
    draw({bars:[self,ally],hud,units})
    if(mode==='stack'){
      assert.equal(ally.compact.k,ally.heroScale)
      assert.ok(ally.compact.y>=ally.y-44)
      assert.ok(ally.bounds.top>hud[0].bottom)
      assert.ok(ally.bounds.bottom<self.bounds.top)
      assert.ok(ally.compact.y+ally.casting.top+timerHeight*ally.heroScale<=ally.bounds.bottom)
    }else assert.equal(ally.compact,null,mode)
    assert.equal(ally.casting.track,track)
    assert.equal(ally.casting.fill,fill)
  }
})

test('a stack beside the player clears the allied dial even beside the signal column',()=>{
  const data=JSON.parse(readFileSync('web/assets/status-motion.json')).attribute
  for(const mode of ['stack','blocked','expired','clear']){
    const {self,ally,draw}=fight(320)
    Object.assign(self,{x:160,y:206.33,width:69.57})
    Object.assign(self.u,{hero:{id:169},chastise:1,chastiseUntil:mode==='expired'?60:61})
    Object.assign(ally,{x:250.43,y:196.33,width:69.57})
    ally.u.hero={id:123}
    const signal={left:mode==='blocked'?270:281.61,right:313.61,top:168.36,bottom:200.36}
    const tower={left:187.93,right:278.61,top:135,bottom:152.6}
    const hud=mode==='clear'?[tower]:[tower,signal]
    draw({bars:[self,ally],hud,units:[],attributes:attributeRenderer(data)})
    assert.equal(self.x,160)
    assert.equal(self.attribute?.count,mode==='expired'?undefined:1)
    if(mode==='stack'||mode==='clear'){
      assert.ok(ally.compact)
      for(const box of [...hud,self.bounds])assert.ok(!overlaps(ally.bounds,box))
      assert.equal(ally.bounds.x,ally.x)
      assert.equal(ally.x,mode==='stack'?248.43:250.43)
    }else{
      assert.equal(ally.compact,null)
      assert.equal(ally.x,250.43)
    }
  }
})

test('a small dial overlap at a marked camp clears without moving the Smite target',()=>{
  for(const mode of ['clear','padded','blocked','unmarked','apart']){
    const {self,ally,camp,draw}=fight(320)
    const x=mode==='apart'?258:250.43
    Object.assign(self,{x:160,y:212.6,width:69.57})
    Object.assign(ally,{x,y:209.1,width:69.57})
    Object.assign(camp,{x:216,y:182,above:26,below:14,left:55,right:55})
    if(mode==='unmarked')camp.sword=null
    const hud=mode==='blocked'?[{left:288,right:312,top:195,bottom:224}]:
      mode==='padded'?[{left:281.61,right:313.61,top:168.36,bottom:200.36}]:[]
    draw({bars:[self,ally],hud})
    if(mode==='clear'||mode==='padded'){
      assert.ok(ally.bounds.left>=self.bounds.right+2)
      assert.ok(ally.x>x&&ally.x-x<=5)
      assert.equal(ally.x,ally.bounds.x)
      assert.ok(!overlaps(ally.bounds,camp.bounds))
    }else assert.equal(ally.x,x)
    assert.equal(ally.compact,null)
    assert.deepEqual([self.x,ally.y,camp.x,camp.y],[160,209.1,216,182])
  }
})

test('a marked camp can rise with the ally under it, keeping all three health bars clear',()=>{
  for(const [width,x,y,heroWidth] of [[320,216,210,70],[740,436,107,82]]){
    const {self,ally,camp,draw}=fight(width)
    Object.assign(ally,{x,y,width:heroWidth})
    Object.assign(self,{x:width/2,y:y+3,width:heroWidth})
    Object.assign(camp,{x,y:y-6,above:26,below:14,left:55,right:55})
    const start=camp.y,sword={...camp.sword}
    draw({bars:[self,ally]})
    assert.ok(ally.compact)
    assert.ok(ally.bounds.bottom<self.bounds.top)
    assert.ok(camp.bounds.bottom<ally.bounds.top)
    assert.ok(camp.y>=start-48)
    assert.ok(ally.compact.y>=y-44)
    assert.deepEqual(camp.sword,sword)
    assert.equal(ally.x,x)
    assert.equal(camp.x,x)
    assert.equal(self.y,y+3)
  }
})

function willStack(){
  const {self,ally,camp,draw}=fight(320)
  Object.assign(self,{x:160,y:212.6,width:69.57})
  Object.assign(ally,{x:174,y:209.1,width:69.57,will:{size:26,frame:0,side:0}})
  ally.u.hero={id:538}
  Object.assign(camp,{x:216,y:156,above:26,below:14,left:55,right:55})
  const shop={left:52,right:137,top:103,bottom:143}
  return {self,ally,camp,shop,draw:(extra={})=>draw({bars:[self,ally],hud:[shop],...extra})}
}

test('Spear Will clears the Smite sword without moving the full ally strip on reveal',()=>{
  let previous
  for(const [frame,side] of [[0,0],[0,26],[1,26],[2,26]]){
    const {self,ally,camp,shop,draw}=willStack()
    Object.assign(ally.will,{frame,side})
    const origin=ally.y,placed=draw()
    assert.ok(!ally.compact&&ally.hideName)
    assert.ok(ally.y<origin&&ally.y>=origin-44)
    assert.equal(ally.x,174)
    assert.ok(ally.bounds.bottom<self.bounds.top)
    assert.ok(camp.bounds.bottom<ally.bounds.top)
    assert.equal(camp.y,156)
    const tile=placed.find(a=>a.width===26)
    assert.ok(tile.right<camp.bounds.left&&tile.bottom<ally.bounds.top)
    assert.ok(!overlaps(tile,shop)&&tile.left>=ally.bounds.left)
    assert.equal(ally.willX,tile.left+13)
    assert.equal(ally.y-ally.willTop,tile.top)
    for(const other of placed)if(other!==tile)assert.ok(!overlaps(tile,other))
    if(previous)assert.deepEqual([ally.bounds,tile],previous)
    previous=[ally.bounds,tile]
  }
})

test('a lifted Smite plate and an optional name leave the Spear Will tile readable',()=>{
  const {self,ally,camp,draw}=willStack()
  const placed=draw({names:'all'})
  const tile=placed.find(a=>a.width===26)
  assert.ok(ally.hideName&&tile)
  assert.ok(camp.y<156&&camp.y>=108)
  assert.ok(ally.bounds.bottom<self.bounds.top)
  for(const other of placed)if(other!==tile)assert.ok(!overlaps(tile,other))
})

test('Spear Will can sit on either end when the golem covers the entire row above Ying',()=>{
  for(const right of [false,true]){
    const {self,ally,camp,draw}=willStack()
    ally.x=216
    const hud=right?[{left:120,right:159,top:171,bottom:203}]:[]
    const placed=draw({hud})
    const tile=placed.find(a=>a.width===26)
    assert.ok(ally.bounds.bottom<self.bounds.top)
    assert.ok(camp.bounds.bottom<ally.bounds.top)
    assert.ok(right?tile.left>ally.bounds.right:tile.right<ally.bounds.left)
    assert.equal(ally.y-ally.willTop,tile.top)
    assert.ok(tile.left>0&&tile.right<320)
    for(const other of placed.concat(hud))if(other!==tile)assert.ok(!overlaps(tile,other))
  }
})

test('Starburn keeps Resist, Spear Will and the marked golem clear through the tile reveal',()=>{
  for(const width of [320,740]){
    const small=width===320
    let previous
    for(const side of [0,24,26]){
      const {self,ally,camp,draw}=fight(width)
      const size=small?26:31
      Object.assign(self,small?{x:160,y:212.59,width:69.57}:{x:370,y:110.07})
      Object.assign(ally,small?{x:229.57,y:209.11,width:69.57}:{x:501.56,y:105.96})
      Object.assign(ally.u,{hero:{id:538},indomitable:61})
      ally.will={size,side,frame:0}
      Object.assign(camp,{x:small?215.65:426.60,y:small?203.55:105.99,above:26,below:14,left:55,right:55})
      const hud=small?[{left:281.61,right:313.61,top:168,bottom:200}]:
        [{left:525.39,right:651.39,top:41.39,bottom:79.39}]
      const start=camp.y,sword={...camp.sword}
      const strip=small?undefined:{left:270,right:555,bottom:40}
      const placed=draw({bars:[ally,self],hud,strip})
      const tile=placed.find(b=>b.width===size)
      assert.ok(tile&&ally.compact&&!ally.smallControl)
      assert.equal(ally.willX,tile.left+size/2)
      assert.equal(ally.y-ally.willTop,tile.top)
      assert.ok(camp.y<start&&start-camp.y<=60)
      assert.deepEqual(camp.sword,sword)
      const {k,y}=ally.compact,startX=Math.round(ally.x-93*k)
      const center=startX+93*k+ally.controlShift
      const status={left:center-41,right:center+31,top:y-(ally.compact.settled?30:42),bottom:y-3}
      const bar={left:startX-56*k,right:startX+190*k,top:y-17*k,bottom:y+43*k}
      for(const a of [bar,status,tile])for(const b of [self.bounds,camp.bounds,...hud])assert.ok(!overlaps(a,b))
      if(strip)assert.ok(camp.bounds.top>=strip.bottom&&camp.bounds.right<status.left)
      else assert.ok(camp.bounds.bottom<ally.bounds.top)
      if(previous)assert.deepEqual([ally.bounds,camp.bounds,tile],previous)
      previous=[ally.bounds,camp.bounds,tile]
    }
  }
})

for(const webgl of [false,true])test('Starburn fits Spear Will beside Resist below the golem in '+(webgl?'WebGL':'Canvas'),()=>{
  let previous
  for(const side of [0,28,31]){
    const {self,ally,camp,draw}=fight()
    Object.assign(self,{x:370,y:webgl?107.07:110.07})
    Object.assign(ally,{x:webgl?511.37:501.56,y:webgl?102.52:105.96,will:{size:31,side,frame:0},
      body:{left:webgl?494:489,right:webgl?514:510,top:webgl?129:130,bottom:155}})
    Object.assign(ally.u,{hero:{id:538},indomitable:61})
    Object.assign(camp,{x:webgl?452.16:445.64,y:webgl?94.84:99.38,above:26,below:14,left:54.18,right:54.18})
    const hud=[{left:525.39,right:651.39,top:41.39,bottom:79.39}]
    const tile=draw({bars:[ally,self],hud}).find(b=>b.width===31)
    assert.ok(tile&&ally.compact?.settled&&camp.bounds.bottom<=ally.bounds.top)
    assert.equal(tile.top,ally.compact.y-30)
    assert.equal(ally.willX,tile.left+31/2)
    for(const b of [self.bounds,ally.bounds,camp.bounds,...hud])assert.ok(!overlaps(tile,b))
    if(previous)assert.deepEqual([ally.bounds,camp.bounds,tile],previous)
    previous=[ally.bounds,camp.bounds,tile]
  }
})

test('Starburn does not detach the badge or move the camp if the row is blocked',()=>{
  const {self,ally,camp,draw}=willStack()
  Object.assign(ally,{x:230})
  ally.u.indomitable=61
  camp.y=204
  draw({hud:[{left:125,right:278,top:112,bottom:180}]})
  assert.equal(ally.willX,null)
  assert.equal(ally.compact,null)
  assert.equal(self.x,160)
  assert.equal(camp.y,204)
})

test('a Sweep over the player lifts Ying and the Smite target together only if Spear Will also fits',()=>{
  for(const mode of ['hidden','revealed','blocked','far']){
    const {self,ally,camp,draw}=fight(740)
    Object.assign(ally,{x:386.44,y:105.96,will:{size:31,frame:1,side:mode==='hidden'?0:30.2}})
    ally.u.hero={id:538}
    Object.assign(camp,{x:435.78,y:mode==='far'?105:99.38,above:26,below:14,left:54.18,right:54.18})
    const previous=[ally.y,camp.y],sword={...camp.sword}
    const hud=mode==='blocked'?[{left:275,right:380,top:20,bottom:65},
      {left:275,right:318,top:65,bottom:100}]:[]
    const placed=draw({bars:[ally,self],hud})
    const tile=placed.find(b=>b.width===31)
    if(mode==='blocked'||mode==='far'){
      assert.deepEqual([ally.y,camp.y],previous)
      assert.equal(tile,undefined)
      continue
    }
    assert.ok(tile&&tile.right<camp.bounds.left)
    assert.ok(ally.y>=previous[0]-44&&camp.y>=previous[1]-48)
    assert.ok(ally.bounds.bottom<=self.bounds.top&&camp.bounds.bottom<=ally.bounds.top)
    assert.ok(!ally.compact&&ally.hideName)
    assert.equal(ally.willX,tile.left+15.5)
    assert.equal(ally.y-ally.willTop,tile.top)
    assert.deepEqual(camp.sword,sword)
    for(const other of placed)if(other!==tile)assert.ok(!overlaps(tile,other))
  }
})

test('Spear Will stays with its original bar if the spare tile is blocked or the hero is busy',()=>{
  for(const mode of ['blocked','body','timer','watch','recall','status','free']){
    const {self,ally,draw}=willStack()
    const block={left:86,right:270,top:140,bottom:176}
    const options={}
    if(mode==='blocked')options.hud=[block]
    if(mode==='body')self.body=block
    if(mode==='timer')ally.timer={height:12}
    if(mode==='watch')options.watch=ally.u
    if(mode==='recall')ally.u.recall=61
    if(mode==='status')ally.u.stun=62
    if(mode==='free')self.x=60
    draw(options)
    assert.equal(ally.y,209.1,mode)
    assert.equal(ally.willX,null,mode)
    assert.ok(!ally.compact)
  }
})

test('an obstructed stack preserves the original camp row and the full ally bar',()=>{
  for(const mode of ['control','drift','body','other']){
    const {self,ally,camp,draw}=fight(320)
    Object.assign(ally,{x:216,y:210,width:70})
    Object.assign(self,{x:160,y:213,width:70})
    Object.assign(camp,{x:216,y:mode==='drift'?216:204,above:26,below:14,left:55,right:55})
    const block={left:165,right:250,top:130,bottom:150}
    const options={bars:[self,ally]}
    if(mode==='control')options.hud=[block]
    if(mode==='body')self.body=block
    if(mode==='other')options.units=[camp,{...camp,x:200,y:138,above:8,below:12,sword:null}]
    draw(options)
    assert.equal(ally.compact,null,mode)
    assert.equal(camp.y,185,mode)
    assert.equal(camp.bounds.bottom,199,mode)
  }
})

function closeArc(width,lock,names,block){
  const {self,enemy,draw}=fight(width)
  // Practice Arc in portrait and short landscape, including the
  // shop edge and the front of the highest hero's model.
  const small=width===320
  const size=small?70:82
  Object.assign(self,{x:width/2,y:small?210:107,width:size})
  const anchors=small?[[164,180],[198,198],[200,218]]:[[375,72],[414,92],[417,117]]
  const foes=anchors.map(([x,y])=>({...enemy,x,y,width:size,u:{...enemy.u}}))
  foes[0].body=small?{left:156,right:173,top:197,bottom:220}:{left:366,right:385,top:90,bottom:117}
  const hud=small?[{left:52,right:92,top:103,bottom:141}]:[]
  const wall={left:50,right:270,top:60,bottom:160}
  if(block==='hud')hud.push(wall)
  if(block==='body')self.body=wall
  if(block==='status')foes[1].u.stun=62
  if(block==='timer')foes[0].timer={height:9}
  if(block==='separate')foes[0].y-=10
  if(block==='narrow')foes[1].x=170
  if(lock!=null)Object.assign(foes[lock],{barLock:true,selection:'Battle_bgHp_Select2'})
  const placed=draw({bars:[self,...foes],units:[],names,hud})
  assert.ok(!self.compact)
  return {foes,anchors,blocks:[...placed,...hud,foes[0].body]}
}

test('subpixel parallax between two heroes at the same spot keeps both in the touch picker',()=>{
  for(const selected of [false,true]){
    const {self,enemy,draw}=fight(740)
    Object.assign(self,{x:370,y:102})
    Object.assign(enemy,{x:440.78,y:101.57})
    const other={...enemy,x:440.69,y:99.8,u:{...enemy.u,hp:765},
      selection:selected?'Battle_bgHp_Select':null}
    draw({bars:[self,enemy,other],units:[]})
    for(const b of [enemy,other]){
      assert.equal(b.compact,null)
      assert.ok(b.bounds.left<441&&b.bounds.right>441&&b.bounds.top<105&&b.bounds.bottom>105)
    }
  }
})

test('a close arc leaves all three HP strips, dials and lock captions clear at stable tap positions',()=>{
  for(const width of [320,740]){
    let first
    for(const names of ['off','all'])for(const lock of [null,0,1,2]){
      const {foes,anchors,blocks}=closeArc(width,lock,names)
      const layout=foes.map((b,i)=>{
        assert.ok(b.compact?.beside&&b.hideName)
        assert.ok(Math.abs(b.x-anchors[i][0])<=30)
        assert.ok(b.y-b.compact.y<=70)
        assert.ok(b.bounds.top>=2&&b.bounds.top<=b.compact.y-26)
        assert.ok(b.bounds.right>=b.x+35&&b.bounds.bottom>=b.compact.y+48*.32)
        for(const box of blocks)if(box!==b.bounds)assert.ok(!overlaps(b.bounds,box))
        return [b.x,b.compact.y]
      })
      assert.equal(layout[0][1],layout[1][1])
      assert.ok(layout[0][1]<layout[2][1])
      first??=layout
      assert.deepEqual(layout,first)
    }
  }
})

test('a close arc needs two clear rows, overlapping frames, simple strips and distinct anchors',()=>{
  for(const mode of ['hud','body','status','timer','separate','narrow']){
    const {foes}=closeArc(320,null,'all',mode)
    assert.ok(!foes.some(b=>b.compact?.beside),mode)
  }
})

test('the lock and bomb digit fit between a live channel, shop and Smite name without losing either tap',()=>{
  for(const casting of [false,true])for(const locked of [false,true])for(const loaded of [false,true]){
    const {self,ally,enemy,camp,draw}=fight(320)
    Object.assign(self,{x:160,y:212.59,width:69.565,body:{left:148,right:169,top:227,bottom:252}})
    Object.assign(ally,{x:76.52,y:171.66,width:69.565,body:{left:67.71,right:86.06,top:184.99,bottom:208.32}})
    Object.assign(ally.u,{hero:{id:110},volley:{start:59,end:61}})
    if(casting)ally.casting=castTimer(ally.u,60)
    else Object.assign(ally,{y:177.23,body:{left:81.87,right:98.61,top:189.99,bottom:208.93}})
    Object.assign(enemy,{x:118.26,y:180.01,width:69.565,body:{left:109.67,right:129.95,top:200.16,bottom:218.22}})
    if(loaded||!casting)enemy.u.bomb={until:62}
    if(loaded)enemy.timer={bomb:true,height:33,size:20.17}
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:160,labelX:160,y:170.97,width:69.565,left:54.18,right:54.18,above:26,below:14})
    const cub={u:{buff:'azure'},x:3.97,y:163.69,left:20.04,right:20.04,above:3,below:12}
    const hud=[{left:3,right:47.2,top:103,bottom:147},{left:51,right:136.54,top:103,bottom:143}]
    const placed=draw({bars:[self,ally,enemy],units:[camp,cub],hud})
    assert.ok(ally.compact&&enemy.compact?.status)
    if(casting)assert.ok(ally.bounds.bottom>=ally.compact.y+ally.casting.top+timerHeight*ally.compact.k)
    assert.ok(camp.x-camp.width/2<=160&&camp.labelX===camp.x&&camp.y===170.97)
    assert.ok(enemy.bounds.left<118.26&&enemy.bounds.right>118.26)
    const name={...camp.bounds,bottom:camp.y-11}
    const tap={...camp.bounds,left:camp.x-camp.width/2-1,top:camp.y-2}
    const boxes=[self.bounds,ally.bounds,enemy.bounds,cub.bounds,name,tap]
    if(loaded){
      const timer=placed.find(o=>o.top===enemy.y-enemy.timerTop&&o.left===enemy.x-enemy.timer.height/2)
      assert.ok(timer&&timer.bottom-timer.top>=20)
      boxes.push(timer)
    }
    for(const [i,b] of boxes.entries())for(const o of [...hud,ally.body,enemy.body,...boxes.slice(i+1)])
      assert.ok(!overlaps(b,o),JSON.stringify({locked,b,o}))
  }
})

test('the bomb counter stays above the lock beside the top roster and a channeling ally',()=>{
  for(const loaded of [false,true])for(const locked of [false,true])for(const casting of [false,true,'rising']){
    const {self,ally,enemy,camp,draw}=fight()
    Object.assign(self,{x:370,y:110.07,body:{left:356,right:381,top:126,bottom:155}})
    Object.assign(ally,{x:271.33,y:61.69,body:{left:260.93,right:282.61,top:75.99,bottom:103.56}})
    if(casting===true){
      Object.assign(ally.u,{hero:{id:110},volley:{start:59,end:61}})
      ally.casting=castTimer(ally.u,60)
    }
    Object.assign(enemy,{x:320.67,y:71.55,body:{left:310.52,right:334.49,top:93.92,bottom:115.26},
      timer:loaded?{bomb:true,height:39,size:23.84}:null})
    if(loaded||casting!==true)enemy.u.bomb={until:62}
    if(casting==='rising')Object.assign(ally,{y:71.55,body:{left:261.87,right:281.7,top:60.3,bottom:83.01}})
    if(!casting)Object.assign(ally,{y:68.27,body:{left:277.66,right:297.44,top:81.91,bottom:104.28}})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:370,labelX:370,y:60.87,left:54.18,right:54.18,above:26,below:14})
    const cub={u:{buff:'azure'},x:185.59,y:52.27,left:23.14,right:23.14,above:3,below:12}
    const roster={left:132,right:252,top:1,bottom:35.5}
    const placed=draw({bars:[self,ally,enemy],units:[camp,cub],hud:[roster]})
    assert.ok(ally.compact&&enemy.compact?.status)
    const timer=placed.find(o=>o.top===enemy.y-enemy.timerTop&&o.left===enemy.x-enemy.timer.height/2)
    if(loaded)assert.ok(timer&&timer.bottom-timer.top>=20)
    assert.ok(camp.x-camp.width/2<=370&&camp.labelX===camp.x&&camp.y===60.87)
    const boxes=[self.bounds,ally.bounds,enemy.bounds,cub.bounds,camp.bounds]
    if(loaded)boxes.push(timer)
    for(const [i,b] of boxes.entries())for(const o of [roster,ally.body,enemy.body,...boxes.slice(i+1)])
      assert.ok(!overlaps(b,o),JSON.stringify({locked,casting,b,o}))
  }
})

test('Nimbus above an allied Barrage preserves its full track and the marked monster’s tap beside the shop',()=>{
  for(const locked of [false,true])for(const blocked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight(320)
    Object.assign(self,{x:160,y:212.59,width:69.565,body:{left:148,right:169,top:227,bottom:252}})
    Object.assign(ally,{x:76.52,y:180.01,width:69.565,body:{left:73,right:91,top:201,bottom:220}})
    Object.assign(enemy,{x:118.26,y:166.26,width:69.565,body:{left:111,right:131.21,top:182.1,bottom:205.64}})
    Object.assign(enemy.u,{recall:65,nimbus:{duration:3}})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:160,labelX:160,y:170.97,width:69.565,left:54.18,right:54.18,above:26,below:14})
    const cub={u:{buff:'azure'},x:3.97,y:163.69,left:20.04,right:20.04,above:3,below:12}
    const hud=[{left:3,right:47.2,top:103,bottom:147},{left:51,right:136.54,top:103,bottom:blocked?149:143}]
    draw({bars:[self,ally,enemy],units:[camp,cub],hud})
    if(blocked){
      assert.equal(enemy.compact,null)
      assert.equal(camp.x,160)
      continue
    }
    assert.ok(ally.compact&&enemy.compact?.status)
    assert.ok(enemy.bounds.bottom>=enemy.compact.y+32*enemy.compact.k+5)
    assert.ok(camp.x-camp.width/2<=160&&camp.labelX===camp.x)
    assert.ok(enemy.bounds.left<118.26&&enemy.bounds.right>118.26)
    const boxes=[self.bounds,ally.bounds,enemy.bounds,cub.bounds,camp.bounds]
    for(const [i,b] of boxes.entries())for(const o of [...hud,ally.body,enemy.body,...boxes.slice(i+1)])
      assert.ok(!overlaps(b,o),JSON.stringify({locked,b,o}))
  }
})

test('a short screen uses the same Nimbus row and camp tap before and after lock',()=>{
  let first
  for(const locked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight()
    Object.assign(self,{x:370,y:110.07,body:{left:356,right:381,top:126,bottom:155}})
    Object.assign(ally,{x:271.33,y:71.55,body:{left:267,right:288,top:95,bottom:117}})
    Object.assign(enemy,{x:320.67,y:55.3,body:{left:312.24,right:335.97,top:72.57,bottom:100.38}})
    Object.assign(enemy.u,{recall:65,nimbus:{duration:3}})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:370,labelX:370,y:60.87,left:54.18,right:54.18,above:26,below:14})
    const cub={u:{buff:'azure'},x:185.59,y:52.27,left:23.14,right:23.14,above:3,below:12}
    const roster={left:132,right:252,top:1,bottom:35.5}
    draw({bars:[self,ally,enemy],units:[camp,cub],hud:[roster]})
    assert.ok(ally.compact&&enemy.compact?.status)
    assert.ok(enemy.bounds.bottom>=enemy.compact.y+32*enemy.compact.k+5)
    assert.ok(camp.x-camp.width/2<=370&&camp.labelX===camp.x&&camp.y===60.87)
    const boxes=[self.bounds,ally.bounds,enemy.bounds,cub.bounds,camp.bounds]
    for(const [i,b] of boxes.entries())for(const o of [roster,ally.body,enemy.body,...boxes.slice(i+1)])
      assert.ok(!overlaps(b,o),JSON.stringify({locked,b,o}))
    const centers=[camp.x,camp.y,enemy.x,enemy.compact.y,ally.x,ally.compact.y]
    first??=centers
    assert.deepEqual(centers,first)
  }
})

test('Recall and Nimbus keep the five-pixel progress track above a player crossing the HP strip',()=>{
  for(const flight of [false,true])for(const dy of [5,-23]){
    const {self,enemy,draw}=fight(844)
    Object.assign(self,{x:422,y:125})
    Object.assign(enemy,{x:355,y:125+dy})
    enemy.u.recall=62
    if(flight)enemy.u.nimbus={duration:3}
    const opts={bars:[self,enemy],units:[]}
    const boxes=draw(opts)
    const row=enemy.compact
    assert.ok(row&&row.y<enemy.y)
    assert.equal(enemy.x,355)
    assert.equal(enemy.rightLevel,null)
    assert.ok(boxes.includes(enemy.bounds))
    assert.ok(enemy.bounds.bottom>=row.y+32*row.k+5)
    assert.ok(enemy.bounds.bottom<self.bounds.top)
    Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    draw(opts)
    assert.deepEqual(enemy.compact,row)
    assert.ok(enemy.bounds.top<=row.y-26)
    assert.ok(enemy.bounds.bottom<self.bounds.top)
    enemy.x=240
    draw(opts)
    assert.equal(enemy.compact,null)
  }
})

test('a recall strip stays anchored when the only row is occupied or a second indicator needs space',()=>{
  for(const mode of ['hud','cast','status','mark','watched']){
    const {self,enemy,draw}=fight()
    enemy.x=self.x
    enemy.u.recall=62
    const opts={bars:[self,enemy],units:[]}
    if(mode==='hud')opts.hud=[{left:300,right:440,top:40,bottom:100}]
    if(mode==='cast')enemy.casting={}
    if(mode==='status')enemy.u.stun=61
    if(mode==='mark')enemy.u.mark={until:61,left:1}
    if(mode==='watched')opts.watch=enemy.u
    draw(opts)
    assert.equal(enemy.compact,null,mode)
  }
})

test('a flight countdown leaves the contact diamond visible until it clears the row',()=>{
  const slot={home:285,width:170,top:192,bottom:212,offset:0}
  const safe={left:0,right:740}
  const tip={strideTip:true,left:302,right:318,top:195,bottom:211}
  const shift=(hud=[])=>captionShift(slot,[],[tip],[slot,...hud],safe)
  assert.equal(shift(),44)
  slot.offset=44
  // Keep the position as the camera and projected impact move slightly.
  tip.top=215
  tip.bottom=231
  assert.equal(shift(),44)
  tip.top=225
  assert.equal(shift(),0)
  Object.assign(tip,{top:195,bottom:211})
  const combat={left:465,right:730,top:180,bottom:240}
  assert.equal(shift([combat]),0)
  tip.strideTip=false
  assert.equal(shift(),0)
})

test('a blocked Recall row can move the level dial without clipping the five-pixel meter',()=>{
  for(const nimbus of [false,true]){
    const {self,enemy,draw}=fight(844)
    Object.assign(self,{x:422,y:139})
    Object.assign(enemy,{x:497,y:141})
    enemy.u.recall=62
    if(nimbus)enemy.u.nimbus={duration:3}
    const hud=[{left:443,right:546,top:52,bottom:97}]
    const opts={bars:[self,enemy],units:[],hud}
    draw(opts)
    assert.ok(!enemy.compact)
    const dial=enemy.rightLevel
    assert.ok(dial&&dial.k===.32)
    assert.ok(enemy.bounds.left>self.bounds.right)
    const bottom=enemy.y+32*dial.k+5
    assert.ok(enemy.bounds.bottom>=bottom)
    Object.assign(enemy,{barLock:true,selection:'Battle_bgHp_Select2'})
    draw(opts)
    assert.deepEqual(enemy.rightLevel,dial)
    assert.ok(enemy.bounds.bottom>=bottom)
    // A control covering only the very bottom of the meter still blocks it.
    hud.push({left:dial.left,right:dial.left+60,top:Math.floor(bottom),bottom:bottom+5})
    draw(opts)
    assert.ok(!enemy.rightLevel&&!enemy.compact)
  }
})

test('a last-hit strip fits between a defender, a neighboring soldier and the tower core',()=>{
  for(const finish of [false,true])for(const blocked of [false,true]){
    const {self,enemy,draw}=fight(320)
    Object.assign(self,{x:118,y:234,width:70})
    Object.assign(enemy,{x:174,y:259,width:70})
    const game={player:self.u,time:60,settings:{},units:[]}
    const make=(x,y,team)=>unitBar(game,{kind:'minion',hp:40,max:600,team,x:51,y:50},x,y,70/186,70)
    const ally=make(146,238,0),soldier=make(174,257,1)
    soldier.finish=finish
    const tower={...make(190,211,1),u:{kind:'tower'},style:{guard:true},priority:1,
      core:{left:180,right:200,top:217,bottom:blocked?246:235}}
    draw({bars:[self,enemy],units:[ally,soldier,tower]})
    assert.equal(ally.y,238)
    assert.equal(soldier.x,174)
    if(finish&&!blocked){
      assert.ok(soldier.bounds.bottom<enemy.bounds.top)
      assert.ok(soldier.bounds.top>tower.core.bottom)
      assert.ok(soldier.x-soldier.width/2-1>ally.x+ally.width/2+1)
    }else assert.equal(soldier.y,257)
  }
})

// Measured positions while a Nimbus rider and a stunned enemy cross
// in front of Devara. Each render starts from the same world anchors.
function statusFight(w=320,selected,change=()=>{},names='off'){
  const [h,k,positions]=w===320?[568,.374,[[160,202],[230,213],[233,216]]]:
    w===568?[320,.339,[[284,111],[347,120],[347,138]]]:
      [390,.504,[[422,121],[522,136],[533,141]]]
  const player={hero:{id:537},team:0,hp:3000,max:3000}
  const enemy={team:1,hp:2500,max:3000}
  const [self,top,rider]=[player,{...enemy,hero:{id:109},stun:65},
    {...enemy,hero:{id:167},counterUntil:63,recall:65}].map((u,i)=>({
      u,x:positions[i][0],y:positions[i][1],width:186*k,screenBottom:h,
      selection:i===selected?'lock':null,barLock:i===selected
    }))
  const rect=(left,right,top,bottom)=>({left,right,top,bottom})
  const hud=w===320?[rect(281,313,209,241),rect(281,313,168,200),rect(170,278,100,132)]:
    w===568?[rect(387,513,84,122),rect(410,439,146,174),rect(106,311,50,78)]:[]
  const tower={u:{kind:'tower'},x:w===320?218:403,y:w===320?144:67,left:45,right:45,above:9,below:9}
  const units=w===844?[]:[tower]
  if(w===320)top.body=rect(219,238,230,250)
  change({self,top,rider,units,hud})
  const placed=[]
  const order=placeBars([self,top,rider],player,60,placed,names,null,w,player,hud)
  fitCombatBars(order,units,placed,hud,null,w,h)
  placeUnitBars(units,placed,w,h)
  return {self,top,rider,hud,placed}
}

test('two status rows keep both HP tracks, level dials and the full Recall meter clear of every obstacle',()=>{
  for(const w of [320,844]){
    let before
    for(const selected of [null,2,1,null]){
      const {top,rider,placed,hud}=statusFight(w,selected)
      const current=[top,rider].map(b=>[b.x,b.compact?.y])
      before??=current
      assert.deepEqual(current,before)
      for(const b of [top,rider]){
        assert.ok(b.compact.status&&b.smallControl&&!b.readout)
        const {k,y}=b.compact
        assert.ok(b.x-149*k>=b.bounds.left&&b.x+102*k<=b.bounds.right)
        assert.ok(y-21>=b.bounds.top&&y+32*k+5<=b.bounds.bottom)
        for(const obstacle of placed.concat(hud))if(obstacle!==b.bounds)
          assert.ok(!overlaps(b.bounds,obstacle))
      }
    }
  }
})

test('the short landscape layout keeps both tap centers as the Nimbus model loads',()=>{
  for(const y of [138,126])for(const lock of [null,1,2]){
    const {top,rider,placed,hud}=statusFight(568,lock,({rider,top})=>{
      rider.y=y
      top.body={left:340,right:355,top:135,bottom:155}
    })
    assert.deepEqual([top,rider].map(b=>[b.x,b.compact.y,b.compact.k]),[[356,93,.25],[356,121,.25]])
    for(const b of [top,rider])for(const block of placed.concat(hud,top.body))
      if(block!==b.bounds)assert.ok(!overlaps(block,b.bounds))
  }
})

test('blocked rows can move just the status icon and duration to a clear side of the lower strip',()=>{
  for(const lock of [null,1,2]){
    const {top,rider,placed,hud}=statusFight(568,lock,({hud})=>{hud[0].left=378})
    assert.equal(top.compact,null)
    assert.equal(rider.compact,null)
    assert.deepEqual([rider.x,rider.y],[347,138])
    const x=rider.sideStatus
    assert.ok(x>rider.x+93*rider.heroScale+10)
    const badge={left:x-10,right:x+10,top:124,bottom:145}
    for(const obstacle of placed.concat(hud))if(obstacle!==rider.bounds)
      assert.ok(!overlaps(badge,obstacle))
    assert.ok(rider.bounds.right>=badge.right)
  }
})

test('status rows yield to timers, blocked slots and ordinary separation',()=>{
  for(const change of [
    ({rider})=>{rider.timer={height:14}},
    ({rider})=>{rider.x-=90},
    ({top,rider})=>{top.u.stun=rider.u.counterUntil=rider.u.recall=0},
    ({hud})=>hud.push({left:0,right:320,top:145,bottom:232})
  ]){
    const {top,rider}=statusFight(320,1,change)
    assert.ok(!top.compact?.status&&!rider.compact?.status&&!rider.sideStatus)
  }
})

test('status rows keep the same order when both enemy centers coincide and the selected hero changes',()=>{
  for(const lock of [1,2]){
    const {top,rider}=statusFight(844,lock,({top,rider})=>{top.x=rider.x;top.y=rider.y})
    assert.ok(top.compact.y<rider.compact.y)
  }
})

test('an expanding tower plate cannot cover a row or change either tap center',()=>{
  let original
  for(const [lock,expanded] of [[null,false],[2,false],[null,true],[1,true]]){
    const {top,rider,placed}=statusFight(844,lock,({top,units})=>{
      top.body={left:505,right:530,top:158.31,bottom:186}
      units.push({u:{kind:'tower'},x:585,y:65,left:expanded?64:45,right:45,above:10,below:expanded?17.85:8})
    })
    const rows=[top,rider].map(b=>[b.x,b.compact.y])
    original??=rows
    assert.deepEqual(rows,original)
    for(const bar of [top,rider])for(const block of placed)
      if(block!==bar.bounds)assert.ok(!overlaps(block,bar.bounds))
  }
})

test('a stun or reflection expiring during Nimbus leaves both HP strips at the original tap positions',()=>{
  for(const w of [320,568,844]){
    let first
    for(const stun of [true,false])for(const spikes of [true,false])for(const lock of [null,2,1]){
      const {top,rider,placed,hud}=statusFight(w,lock,({top,rider})=>{
        if(!stun)top.u.stun=60
        // WebGL head position when the stunned pose returns to idle.
        if(w===320)top.body.top=stun?230.08:229.56
        if(!spikes)rider.u.counterUntil=60
        // A portrait lock can also outlast the effect.
        if(lock===1)top.barLock=false
      },'enemy')
      const rows=[top,rider].map(b=>[b.x,b.compact.y,b.compact.k])
      first??=rows
      assert.deepEqual(rows,first)
      assert.equal(top.smallControl,stun)
      assert.equal(rider.smallControl,spikes)
      for(const b of [top,rider]){
        assert.ok(b.hideName&&b.bounds.barTop==null)
        for(const block of placed.concat(hud))
          if(block!==b.bounds)assert.ok(!overlaps(b.bounds,block))
      }
    }
  }
})

test('a lone control without an active Recall leaves the original overlapping targets for the picker',()=>{
  for(const lock of [null,1,2]){
    const {top,rider}=statusFight(844,lock,({rider})=>{
      rider.u.counterUntil=rider.u.recall=60
    })
    for(const b of [top,rider])assert.ok(!b.compact&&!b.sideStatus)
    assert.ok(overlaps(top.bounds,rider.bounds))
  }
})

// Geometry from the two-thumb hammer preview. The HUD and the opening
// Reflect badge leave only 18–28 pixels for the locked enemy.
function hammerFight(gap,lock,extra=[]){
  const {self,enemy,draw}=fight(568)
  const width=186*.3393
  Object.assign(self,{x:284,y:116.66,width})
  Object.assign(enemy,{x:309.24,y:116.03,width,barLock:lock,selection:lock?'Battle_bgHp_Select2':null})
  const other={x:309.24,y:81+gap+46,width,u:{...enemy.u,counterUntil:62}}
  const strip={left:106,right:311,bottom:81}
  const hud=[{left:387,right:513,top:84,bottom:122},...extra]
  const placed=draw({bars:[self,enemy,other],strip,hud,units:[],names:'all'})
  return {enemy,other,self,others:[...placed.filter(o=>o!==enemy.bounds),...hud,{...strip,top:0}]}
}

test('a side caption keeps both the HP strip and the level tappable in a short landscape gap',()=>{
  for(const [gap,k] of [[18,.25],[21,.25],[22,.30],[23,.30],[24,.32],[28,.32]]){
    let original
    for(const locked of [false,true,false]){
      const {enemy,others}=hammerFight(gap,locked)
      const {x,compact,bounds}=enemy
      assert.equal(compact?.k,k)
      original??=compact
      assert.deepEqual(compact,original)
      assert.ok(enemy.hideName&&!enemy.readout)
      const {caption,y}=compact,start=Math.round(x-93*k)
      assert.ok(start+caption.left>=bounds.left&&caption.left+caption.width < -56*k)
      assert.ok(start+203*k<=bounds.right&&y-22*k>=bounds.top&&y+48*k<=bounds.bottom)
      assert.ok(y-4>=bounds.top&&y+12<=bounds.bottom)
      for(const other of others)assert.ok(!overlaps(bounds,other))
    }
  }
  assert.equal(hammerFight(17,true).enemy.compact,null)
})

test('a side caption uses the free edge and yields to blockers on both sides',()=>{
  const left={left:180,right:254,top:80,bottom:108}
  const right={left:352,right:440,top:80,bottom:108}
  // The tower callout begins at x=387, leaving too little room for
  // the right-hand number if the opposite edge is also reserved.
  assert.equal(hammerFight(24,true,[left]).enemy.compact,null)
  const {self,enemy,draw}=fight(568)
  Object.assign(self,{x:284,y:116,width:64})
  Object.assign(enemy,{x:309,y:116,width:64,barLock:true,selection:'Battle_bgHp_Select2'})
  const opts={bars:[self,enemy],units:[],strip:{left:100,right:410,bottom:83}}
  draw({...opts,hud:[left]})
  const {k,caption}=enemy.compact
  assert.ok(caption.left>203*k)
  assert.ok(Math.round(enemy.x-93*k)+caption.left+caption.width<=enemy.bounds.right)
  draw({...opts,hud:[left,right]})
  assert.equal(enemy.compact,null)
})

test('a Reflect icon below the player keeps its duration clear without changing either HP target',()=>{
  const {self,enemy,other}=hammerFight(22,true)
  assert.ok(other.smallControl)
  const center=other.x+other.controlShift
  assert.ok(center-12>=self.bounds.right)
  assert.ok(center+12<=other.bounds.right)
  assert.ok(center<other.x+93*other.heroScale)
  const blocker={left:center-13,right:center+13,top:other.y-30,bottom:other.y}
  const blocked=hammerFight(22,true,[blocker])
  assert.ok(blocked.other.sideStatus<other.x)
  assert.ok(blocked.other.sideStatus+10<=blocker.left)
  const x=blocked.other.sideStatus
  const busy=hammerFight(22,true,[blocker,{left:x-1,right:x+1,top:other.y-14,bottom:other.y}])
  assert.equal(busy.other.smallControl,false)
  assert.deepEqual(blocked.enemy.compact,enemy.compact)
  assert.equal(blocked.other.y,other.y)
})

test('a portrait edge and an opening Reflect badge leave the same level dial free before and after a tap',()=>{
  const {self,enemy,draw}=fight(320)
  Object.assign(self,{x:160,y:210.5,width:69.6})
  Object.assign(enemy,{x:229.6,y:212.6,width:69.6})
  const other={x:199,y:263.3,width:69.6,u:{...enemy.u,counterUntil:62}}
  const face={left:281.3,right:313.6,top:209.4,bottom:241.7,enemyPortrait:true}
  const opts={bars:[self,enemy,other],units:[],hud:[face]}
  let saved
  for(const locked of [false,true,false]){
    Object.assign(enemy,{selection:locked?'Battle_bgHp_Select2':null,barLock:locked})
    draw(opts)
    const {left,k}=enemy.rightLevel
    assert.ok(left-4*k>self.bounds.right)
    assert.ok(left+242*k<=face.left)
    assert.ok(other.sideStatus)
    assert.ok(!overlaps(other.bounds,enemy.bounds))
    assert.ok(!overlaps(other.bounds,self.bounds))
    saved??={left,k,status:other.sideStatus}
    assert.deepEqual({left,k,status:other.sideStatus},saved)
  }
  // Do not push the red fill back under the player's resources.
  face.left=275
  draw(opts)
  assert.ok(!enemy.rightLevel)
  face.left=281.3
  delete face.enemyPortrait
  draw(opts)
  assert.ok(!enemy.rightLevel)
})

test('a compact status beside the lower bar avoids the player, bodies and HUD',()=>{
  const {self,enemy,draw}=fight(568)
  Object.assign(self,{x:284,y:118,width:63})
  Object.assign(enemy,{x:269,y:150,width:63})
  enemy.u.counterUntil=62
  const opts={bars:[enemy,self],units:[]}
  draw(opts)
  const side=enemy.sideStatus
  assert.ok(side+10<enemy.x-149*enemy.heroScale)
  assert.ok(!overlaps(enemy.bounds,self.bounds))
  const left={left:side-10,right:side+10,top:136,bottom:157}
  draw({...opts,hud:[left]})
  const right=enemy.sideStatus
  assert.ok(right-10>enemy.x+97*enemy.heroScale)
  self.body={...left,left:right-10,right:right+10}
  draw({...opts,hud:[left]})
  assert.equal(enemy.sideStatus,null)
  assert.ok(!enemy.smallControl)
})

// The Reflect wearer crosses the selected enemy during a staff dash.
// Use the measured bar anchors, including the fractional WebGL positions.
function crossingBars(w,selected,change=()=>{}){
  const [x,y,dx,dy]=w===320?[244,206,2,25]:w===568?[359.73,120,0,18]:[542.5,130,6.5,32]
  return statusFight(w,selected,bars=>{
    const {top,rider}=bars
    Object.assign(top,{x,y})
    Object.assign(rider,{x:x+dx,y:y+dy})
    top.u.stun=rider.u.recall=0
    change(bars)
  })
}

test('one hidden status clears the upper HP strip and both tap areas across lock changes',()=>{
  for(const w of [320,568,844]){
    let first
    for(const lock of [null,1,2,null]){
      const {rider,top,placed,hud}=crossingBars(w,lock)
      const {sideStatus:x,y,statusDrop:drop}=rider
      assert.ok(x&&rider.smallControl&&!rider.compact&&!top.compact)
      const pos=[top.x,top.y,rider.x,y,x,drop]
      first??=pos
      assert.deepEqual(pos,first)
      const icon={left:x-10,right:x+10,top:y+drop-14,bottom:y+drop+7}
      if(w!==320){
        assert.equal(drop,0)
        assert.ok(icon.left>Math.round(rider.x-93*rider.heroScale)+203*rider.heroScale)
      }else{
        assert.ok(icon.top>y+48*rider.heroScale,JSON.stringify(pos))
        assert.ok(placed.some(b=>b.left===icon.left&&b.top===icon.top&&b.bottom===icon.bottom))
      }
      for(const b of placed.concat(hud))if(b!==rider.bounds&&b.top!==icon.top)
        assert.ok(!overlaps(icon,b))
    }
  }
})

test('the space below a level dial yields to bodies, units, controls and the screen edge',()=>{
  const {rider}=crossingBars(320)
  const box={left:rider.sideStatus-5,right:rider.sideStatus+5,top:267,bottom:275}
  for(const change of [
    ({hud})=>hud.push(box),
    ({top})=>{top.body=box},
    ({units})=>units.push({u:{kind:'tower'},x:rider.sideStatus,y:270,left:8,right:8,above:4,below:4}),
    ({rider})=>{rider.timer={height:10}},
    ({top,rider,hud})=>{top.y=518;rider.y=543;hud.push({left:286,right:320,top:528,bottom:568})},
    ({top,rider})=>{top.y=rider.y},
    ({top})=>{top.y-=60}
  ]){
    const {rider}=crossingBars(320,null,change)
    assert.equal(rider.sideStatus,null,String(change))
    assert.equal(rider.statusDrop,0)
  }
})

test('a status beside the player clears both resource tracks and keeps the level and HP taps through selection',()=>{
  for(const [w,k,dx,y] of [[320,.374,55.65,208],[568,.339,50.49,116],[844,.504,75,134],[1280,.7,112,206]]){
    for(const side of [-1,1])for(const status of ['counterUntil','immune','stun']){
      const {self,enemy,draw}=fight(w)
      const x=w/2+side*dx
      Object.assign(self,{x:w/2,y,width:186*k})
      enemy.u[status]=63
      let stable
      for(const lock of [false,true,false]){
        Object.assign(enemy,{x,y:y+4,width:186*k,barLock:lock,selection:lock?'Battle_bgHp_Select2':null})
        enemy.u.hp=lock?5:enemy.u.max
        const boxes=draw({bars:[self,enemy],units:[],names:'all'})
        const {compact,bounds}=enemy
        assert.ok(compact?.status&&enemy.hideName&&!enemy.readout)
        assert.ok(boxes.includes(bounds)&&!overlaps(bounds,self.bounds))
        assert.ok(bounds.bottom<self.bounds.top)
        const start=Math.round(enemy.x-93*compact.k)
        assert.ok(start-56*compact.k>=bounds.left&&start+195*compact.k<=bounds.right)
        assert.ok(compact.y-compact.rise>=bounds.top&&compact.y+48*compact.k<=bounds.bottom)
        stable??={...bounds}
        assert.deepEqual(bounds,stable)
      }
    }
  }
})

test('a close Ram clears the player’s status and both HP strips without moving the lock on tap',()=>{
  for(const side of [1,-1]){
    const {self,enemy,draw}=fight(320)
    Object.assign(self,{x:160,y:206,width:69.565,cover:{hidden:false}})
    Object.assign(enemy.u,{indomitable:61,counterUntil:63})
    let stable
    for(const lock of [false,true,false]){
      Object.assign(enemy,{x:160+side*26.08,y:210,width:69.565,selection:lock?'Battle_bgHp_Select2':null,barLock:lock})
      draw({bars:[self,enemy],units:[]})
      assert.ok(enemy.compact?.status)
      assert.ok(!overlaps(enemy.bounds,self.bounds))
      stable??={...enemy.bounds}
      assert.deepEqual(enemy.bounds,stable)
    }
  }
})

test('single status rows respect small gaps, centered stacks, grazing edges and unavailable space',()=>{
  for(const mode of ['narrow','blocked','body','center','graze','recall','cast','timer','stack']){
    const {self,enemy,draw}=fight(568)
    Object.assign(self,{x:284,y:120,width:63})
    Object.assign(enemy,{x:334,y:122,width:63})
    enemy.u.counterUntil=63
    const bars=[self,enemy],hud=[]
    const wall={left:260,right:410,top:0,bottom:108}
    if(mode==='narrow')hud.push({...wall,bottom:78})
    if(mode==='blocked')hud.push(wall)
    if(mode==='body')self.body=wall
    if(mode==='center')enemy.x=292
    if(mode==='graze')enemy.x=366
    if(mode==='recall')enemy.u.recall=63
    if(mode==='cast')enemy.casting={}
    if(mode==='timer')enemy.timer={height:11}
    if(mode==='stack')bars.push({x:349,y:122,width:63,u:{...enemy.u,counterUntil:0}})
    draw({bars,hud,units:[]})
    if(mode==='narrow'){
      assert.equal(enemy.compact?.k,.25)
      assert.ok(!overlaps(enemy.bounds,hud[0])&&!overlaps(enemy.bounds,self.bounds))
    }else assert.ok(!enemy.compact?.status,mode)
  }
})

test('a stunned ally clears a last-hit strip without dropping the control label',()=>{
  for(const mode of ['clear','covered','healthy','timer','watch','tail']){
    const {self,ally,draw}=fight()
    Object.assign(self,{x:370,y:102.67})
    Object.assign(ally,{x:304.22,y:149.97,body:{left:293,right:314,top:167,bottom:194}})
    ally.u.stun=61
    const game={player:self.u,time:60,settings:{},units:[]}
    const soldier=unitBar(game,{kind:'minion',team:1,x:51,y:50,hp:50,max:600},320.67,150.98,.442,82)
    if(mode==='tail')soldier.x=230
    soldier.finish=mode!=='healthy'
    const hud=mode==='covered'?[{left:180,right:330,top:50,bottom:120}]:[]
    if(mode==='timer')ally.timer={height:12}
    const placed=draw({bars:[self,ally],units:[soldier],hud,watch:mode==='watch'?ally.u:self.u})
    assert.equal(soldier.y,150.98)
    if(mode!=='clear'){
      assert.equal(ally.compact,null,mode)
      continue
    }
    assert.ok(ally.compact)
    const {y,k}=ally.compact
    const x=Math.round(ally.x-93*k)+93*k+ally.controlShift
    assert.ok(!ally.smallControl&&Math.abs(ally.controlShift)<=30)
    const label=placed.find(b=>b.left===x-42&&b.top===y-42)
    assert.ok(label)
    for(const b of [self.bounds,soldier.bounds,ally.body]){
      assert.ok(!overlaps(label,b))
      assert.ok(!overlaps(ally.bounds,b))
    }
  }
})

test('a stunned ally at a marked camp clears the player without losing the timer or moving the sword',()=>{
  for(const mode of ['open','blocked','distant','selection']){
    const {self,ally,camp,draw}=fight()
    Object.assign(ally,{x:321,y:105.96})
    ally.u.stun=61
    if(mode==='selection')ally.selection='lock'
    if(mode==='distant')camp.x=630
    const hud=[{left:215,right:287.3,top:72,bottom:103}]
    if(mode==='blocked')hud.push({left:256,right:370,top:24,bottom:74})
    const placed=draw({bars:[self,ally],hud})
    if(mode!=='open'){
      assert.equal(ally.compact,null,mode)
      assert.equal(ally.controlShift,0)
      assert.equal(ally.x,321)
      continue
    }
    assert.ok(ally.compact)
    const {y,k}=ally.compact
    const x=Math.round(ally.x-93*k)+93*k+ally.controlShift
    const label=placed.find(b=>b.top===y-42&&b.left===x-42)
    assert.ok(label&&label.right>=x+32)
    assert.equal(camp.x,436)
    assert.ok(camp.sword&&camp.y<122)
    assert.ok(Math.abs(ally.x-321)<=18&&ally.y-y<=44)
    for(const b of [self.bounds,camp.bounds,...hud]){
      assert.ok(!overlaps(ally.bounds,b))
      assert.ok(!overlaps(label,b))
    }
  }
})

test('a wounded soldier stays visible below a plain ally when its white fill turns red',()=>{
  for(const mode of ['white','red','healthy','blocked','timer','watch','edge']){
    const {self,ally,draw}=fight(320)
    Object.assign(self,{x:160,y:206.33,width:69.56,body:{left:152,right:169,top:224,bottom:247}})
    Object.assign(ally,{x:215.65,y:236.35,width:69.56,body:{left:207,right:224,top:256,bottom:278}})
    const game={player:self.u,time:60,settings:{},units:[]}
    const m=unitBar(game,{kind:'minion',team:1,x:53,y:49,hp:38,max:600},201.74,219.28,.374,70)
    m.finish=mode==='white'
    if(mode==='healthy')m.u.hp=m.u.max
    else if(mode==='edge')m.laneBody={x:258,y:240,left:248,right:268,top:230,bottom:250}
    else m.laneBody={x:202,y:240,left:191,right:213,top:230,bottom:251}
    if(mode==='timer')ally.timer={height:14}
    const hud=mode==='blocked'?[{left:198,right:300,top:150,bottom:228}]:[]
    draw({bars:[self,ally],units:[m],hud,watch:mode==='watch'?ally.u:self.u})
    assert.equal(m.x,201.74)
    if(!['red','white'].includes(mode)){
      assert.equal(ally.compact,null,mode)
      assert.equal(ally.x,215.65)
      continue
    }
    assert.equal(ally.x,246)
    assert.equal(ally.compact.y,216)
    for(const other of [self.bounds,self.body,m.bounds,m.laneBody,ally.body])
      assert.ok(!overlaps(ally.bounds,other))
  }
})

test('a staff lunge keeps the enemy HP, dial and tap area beside the retreat button',()=>{
  for(const mode of ['clear','locked','queued','blocked','ordinary','watched','status','far']){
    const {self,enemy,draw}=fight(320)
    Object.assign(self,{x:160,y:209,width:69.565})
    self.u.indomitable=61
    Object.assign(enemy,{x:282,y:mode==='far'?185:157,width:69.565,
      body:{left:272,right:298,top:177,bottom:202}})
    if(mode==='locked')Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    if(mode==='queued')Object.assign(enemy,{y:158.36,body:{left:274.5,right:297,top:171.79,bottom:191}})
    if(mode==='status')enemy.u.stun=62
    const signals={left:281.6,right:313.6,top:54.36,bottom:162.36,signals:mode!=='ordinary'}
    const buffs={left:170,right:277.61,top:100,bottom:132}
    const hud=[signals,buffs]
    if(mode==='blocked')hud.push({left:205,right:278,top:130,bottom:185})
    draw({bars:[self,enemy],units:[],hud,watch:mode==='watched'?enemy.u:self.u})
    if(mode==='clear'||mode==='locked'||mode==='queued'){
      assert.ok(enemy.compact?.beside)
      for(const box of [self.bounds,enemy.body,...hud])assert.ok(!overlaps(enemy.bounds,box))
      assert.ok(enemy.bounds.right<=signals.left&&282-enemy.x<=40)
      assert.equal(enemy.bounds.right,mode==='queued'?274:281)
    }else assert.ok(!enemy.compact?.beside,mode)
  }
})

test('a silenced player leaves the enemy bar beside the lower rim of a portrait',()=>{
  for(const mode of ['clear','lock','blocked','far']){
    const {self,enemy,draw}=fight(320)
    Object.assign(self,{x:160,y:207.03,width:69.565})
    self.u.silence=62
    Object.assign(enemy,{x:193.39,y:202.85,width:69.565})
    if(mode==='lock')Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    const portrait={left:281.26,right:313.61,top:mode==='far'?227:209.36,bottom:241.7,enemyPortrait:true}
    const hud=[portrait]
    if(mode==='blocked')hud.push({left:211,right:280,top:145,bottom:225})
    draw({bars:[self,enemy],units:[],hud})
    if(mode==='clear'||mode==='lock'){
      assert.ok(enemy.compact?.beside)
      assert.ok(enemy.bounds.left>=self.bounds.right&&enemy.bounds.right<portrait.left)
      assert.ok(enemy.x-193.39<=48)
    }else assert.ok(!enemy.compact?.beside,mode)
  }
})

test('a hammer slide beside Silence keeps the dial clear as the portrait drops below the row',()=>{
  for(const mode of ['below','above','off','blocked','stack']){
    const {self,enemy,draw}=fight(844)
    Object.assign(self,{x:422,y:132})
    self.u.silence=61
    Object.assign(enemy.u,{hero:{id:117},hammerDash:{},shield:120})
    const x=mode==='stack'?431:467
    const hud=mode==='off'?[]:[{left:679,right:718,top:mode==='above'?154:157,bottom:193,enemyPortrait:true}]
    if(mode==='blocked')hud.push({left:473,right:585,top:76,bottom:197})
    function paint(selection,barLock){
      Object.assign(enemy,{x,y:134,selection,barLock})
      draw({bars:[self,enemy],units:[],hud})
      if(mode==='blocked'||mode==='stack'){
        assert.equal(enemy.compact,null)
        return
      }
      assert.ok(enemy.compact?.beside)
      assert.ok(enemy.bounds.left>=self.bounds.right)
      assert.ok(enemy.bounds.top<=enemy.compact.y-26)
      assert.ok(enemy.x-x<=enemy.width/2)
      assert.ok(hud.every(b=>!overlaps(enemy.bounds,b)))
      return {...enemy.compact,x:enemy.x}
    }
    const initial=paint()
    assert.deepEqual(paint('Battle_bgHp_Select2',true),initial)
    assert.deepEqual(paint('Battle_bgHp_Select2',false),initial)
    assert.deepEqual(paint(),initial)
  }
})

test('a stun above the player leaves the adjacent enemy HP and both taps clear',()=>{
  for(const dx of [-49,-50,-51,-52,-54,-55,-57]){
    const {self,enemy,draw}=fight(568)
    self.width=enemy.width=64
    self.y=enemy.y=116
    self.x=284
    self.u.stun=62
    const effects={left:110,right:177,top:49,bottom:78}
    const paint=(locked=false)=>{
      enemy.x=self.x+dx
      enemy.selection=locked?'Battle_bgHp_Select2':null
      enemy.barLock=locked
      draw({bars:[self,enemy],units:[],hud:[effects]})
      assert.ok(enemy.compact?.beside)
      assert.ok(enemy.bounds.right<self.bounds.left)
      assert.ok(!overlaps(enemy.bounds,effects))
      assert.ok(Math.abs(enemy.x-self.x-dx)<=36)
      assert.equal(self.x,284)
      return {x:enemy.x,...enemy.compact}
    }
    const first=paint()
    assert.deepEqual(paint(true),first)
    assert.deepEqual(paint(),first)
  }
})

test('a visible HP endpoint or a blocked left lane keeps the original anchor',()=>{
  for(const mode of ['no stun','visible endpoint','blocked']){
    const {self,enemy,draw}=fight(568)
    self.width=enemy.width=64
    self.y=enemy.y=116
    self.x=284
    enemy.x=230
    if(mode!=='no stun')self.u.stun=62
    if(mode==='visible endpoint')enemy.u.hp=500
    const hud=mode==='blocked'?[{left:140,right:230,top:66,bottom:125}]:[]
    draw({bars:[self,enemy],units:[],hud})
    assert.equal(enemy.compact,null)
    assert.equal(enemy.x,230)
  }
})

test('an enemy immunity badge clears a queued skill prompt without moving the airborne HP tap',()=>{
  const {self,enemy,draw}=fight(320)
  Object.assign(self,{x:160,y:207,width:69.56})
  Object.assign(enemy,{x:187.83,y:141.25,width:69.56})
  self.u.silence=enemy.u.invulnerable=61
  const prompt={left:170,right:277.61,top:100,bottom:132}
  const redraw=(...hud)=>draw({bars:[self,enemy],units:[],hud})
  redraw()
  assert.equal(enemy.sideStatus,null)
  assert.ok(overlaps(enemy.bounds,prompt))
  const anchor=[enemy.x,enemy.y]
  const slots=redraw(prompt)
  assert.deepEqual([enemy.x,enemy.y],anchor)
  assert.ok(enemy.sideStatus&&enemy.smallControl)
  assert.ok(!overlaps(self.bounds,enemy.bounds))
  const icon=slots.find(o=>o.left===enemy.sideStatus-10)
  assert.ok(icon&&icon.top===127&&icon.bottom===148)
  assert.ok(slots.every(o=>!overlaps(o,prompt)))
  assert.ok(!overlaps(icon,enemy.bounds))
  redraw(prompt,icon)
  assert.equal(enemy.sideStatus,null)
  redraw()
  assert.equal(enemy.sideStatus,null)
  assert.ok(!enemy.smallControl)
})

test('the landscape effect row leaves room for the enemy level dial and immunity duration',()=>{
  const strip={left:322,right:542,bottom:39.0625,width:844}
  function scene(extra,hud=[]){
    const {self,enemy,draw}=fight(844)
    Object.assign(self,{x:422,y:132,width:93.78})
    Object.assign(enemy,{x:459.51,y:43.57,width:93.78})
    self.u.silence=enemy.u.invulnerable=61
    const placed=draw({bars:[self,enemy],units:[],hud,strip:{...strip,bottom:strip.bottom+extra}})
    return {enemy,placed}
  }
  const {enemy,placed}=scene(0)
  assert.equal(enemy.y,47.57)
  assert.equal(enemy.x,459.51)
  assert.ok(enemy.sideStatus+10<enemy.bounds.left)
  assert.equal(enemy.statusDrop,6)
  assert.ok(placed.every(o=>!overlaps(o,{...strip,top:0})))
  const blocked=scene(0,[{top:69,bottom:80,left:405,right:501}]).enemy
  assert.equal(blocked.y,43.57)
  assert.equal(blocked.sideStatus,null)
  assert.equal(scene(1).enemy.y,43.57)
})

test('Resist clears a wounded soldier under the level dial without losing the full HP track',()=>{
  for(const mode of ['open','moving','watch','blocked','selected','will','far']){
    const {self,ally,draw}=fight()
    Object.assign(self,{x:370,y:102.67})
    Object.assign(ally,{x:476.89,y:146.68,body:{left:462.63,right:486.28,top:170.75,bottom:196.96}})
    Object.assign(ally.u,{hero:{id:105},indomitable:61})
    if(mode==='selected')ally.selection='Battle_bgHp_Select'
    if(mode==='will')ally.will={size:31,side:24,frame:0}
    const game={player:self.u,time:60,settings:{},units:[]}
    const m=unitBar(game,{kind:'minion',team:1,x:53,y:49,hp:38,max:600},419.33,84,.442,82)
    m.laneBody={x:419.33,y:141.66,left:407,right:431.67,top:129.33,bottom:154}
    if(mode==='far')m.laneBody.top=172
    const hud=mode==='blocked'?[{left:525,right:580,top:120,bottom:200}]:[]
    draw({bars:[self,ally],units:[m],hud,watch:mode==='watch'?ally.u:self.u,
      offsets:mode==='moving'?new WeakMap():null,time:60})
    assert.equal(ally.compact,null)
    assert.equal(m.x,419.33)
    if(mode==='open'||mode==='moving'){
      assert.ok(ally.bounds.left>m.laneBody.right)
      assert.ok(ally.x-476.89<=56*ally.heroScale)
      assert.equal(ally.controlShift,0)
      assert.equal(ally.y,146.68)
    }else assert.equal(ally.x,476.89,mode)
  }
})

test('a marked Azure Golem and Resist fit beside chat or below the ally portraits',()=>{
  for(const width of [320,740]){
    const {self,ally,camp,draw}=fight(width)
    const small=width===320
    Object.assign(self,small?{x:160,y:212.59,width:69.57}:{x:370,y:110.07})
    Object.assign(ally,small?{x:275,y:206.33,width:69.57}:{x:271.33,y:102.67})
    Object.assign(ally.u,{hero:{id:105},indomitable:61})
    ally.body=small?{left:279.88,right:300.57,top:227.37,bottom:252.42}:
      {left:265.02,right:289.48,top:126.08,bottom:155.69}
    Object.assign(camp,small?{x:233.35,y:202.87,left:37.78,right:37.78}:
      {x:284.49,y:102,left:54.17,right:54.17})
    const hud=small?[{left:281.61,right:313.61,top:168.36,bottom:200.36}]:
      [{left:132,right:252,top:1,bottom:35.5}]
    const sword={...camp.sword}
    const placed=draw({bars:[self,ally],hud})
    const badge=placed.find(box=>box.width===74)
    assert.ok(ally.compact&&badge)
    assert.deepEqual(camp.sword,sword)
    assert.ok(camp.bounds.bottom<badge.top)
    for(const a of [ally.bounds,camp.bounds,badge])for(const b of [self.bounds,ally.body,...hud])
      assert.ok(!overlaps(a,b))
    assert.ok(!overlaps(ally.bounds,camp.bounds))
    if(small)assert.ok(badge.right<hud[0].left&&ally.bounds.top>hud[0].bottom)
  }
})

test('a rising enemy keeps Resist, Resolve and its cast timer clear of the player’s dial',()=>{
  for(const mode of ['free','selected','hud','crowd','allied','far','no timer']){
    const {self,enemy,ally,draw}=fight()
    Object.assign(self,{x:370,y:104.8})
    Object.assign(enemy,{x:mode==='far'?210:271.33,y:99})
    if(mode==='selected')enemy.selection='Battle_bgHp_Select2'
    Object.assign(enemy.u,{hero:{id:537},indomitable:61,rising:60.24})
    if(mode==='allied')enemy.u.team=0
    if(mode!=='no timer')enemy.casting=castTimer(enemy.u,60)
    const before=enemy.x
    const hud=mode==='hud'?[{left:160,right:204,top:56,bottom:92}]:[]
    Object.assign(ally,{x:161,y:101})
    draw({bars:mode==='crowd'?[self,enemy,ally]:[self,enemy],hud,units:[]})
    if(mode==='free'||mode==='selected'){
      assert.ok(enemy.bounds.right<self.bounds.left)
      assert.ok(before-enemy.x<=56*enemy.heroScale)
      assert.equal(enemy.bounds.x,enemy.x)
      assert.equal(enemy.y,99)
      assert.ok(!enemy.compact&&!enemy.smallControl)
      assert.ok(enemy.bounds.bottom>=enemy.y+enemy.casting.top+timerHeight*enemy.heroScale)
    }else assert.ok(Math.abs(enemy.x-before)<.5,mode)
  }
})

test('Millennium Echo leaves Resist, the flight timer and Smite on separate rows',()=>{
  for(const width of [320,740]){
    const {self,ally,camp,draw}=fight(width)
    const small=width===320
    Object.assign(self,small?{x:160,y:212.59,width:69.57}:{x:370,y:110.07})
    Object.assign(ally,small?{x:201.74,y:202.85,width:69.57}:{x:304.22,y:98.56})
    Object.assign(ally.u,{hero:{id:537},indomitable:62,rising:61})
    ally.casting=castTimer(ally.u,60)
    Object.assign(camp,{x:small?215.65:361.61,y:small?203.55:99.4,left:54.17,right:54.17,above:26,below:14})
    const hud=small?[{left:281.61,right:313.61,top:168.36,bottom:200.36}]:[]
    // The nearby Lizard reserves the right edge for its timer as well.
    const lizard={x:251.36,y:90.78,left:35.94,right:56.14,above:27,below:24,u:{buff:'lizard'}}
    const units=small?[camp]:[camp,lizard]
    const placed=draw({bars:[self,ally],hud,units})
    const badge=placed.find(box=>box.width===74)
    assert.ok(ally.compact&&badge)
    const {y,k}=ally.compact
    assert.equal(ally.casting.top,32*k)
    assert.ok(y+ally.casting.top+timerHeight*k<=ally.bounds.bottom)
    assert.ok(camp.bounds.bottom<badge.top)
    for(const a of [camp.bounds,badge,ally.bounds]){
      assert.ok(!overlaps(a,self.bounds))
      if(!small)assert.ok(!overlaps(a,lizard.bounds))
    }
  }
})

test('Tremor stacks Resist between the Smite readout and the player when side slots close',()=>{
  for(const width of [320,740]){
    const {self,ally,camp,draw}=fight(width)
    const small=width===320
    Object.assign(self,small?{x:160,y:212.59,width:69.57}:{x:370,y:110.07})
    Object.assign(ally,small?{x:201.74,y:206.33,width:69.57}:{x:419.33,y:102.67})
    Object.assign(ally.u,{hero:{id:105},indomitable:61})
    Object.assign(camp,{x:small?215.65:435.78,y:small?203.55:99.4,left:54.17,right:54.17,above:26,below:14})
    const hud=small?[{left:281.61,right:313.61,top:168.36,bottom:200.36}]:[]
    const anchor=camp.y
    const placed=draw({bars:[self,ally],hud})
    const badge=placed.find(box=>box.width===74)
    assert.ok(ally.compact?.settled&&badge)
    assert.ok(camp.bounds.bottom<badge.top&&camp.y>=anchor-66)
    assert.ok(ally.bounds.bottom<self.bounds.top)
    for(const a of [ally.bounds,badge,camp.bounds])for(const b of [self.bounds,...hud])
      assert.ok(!overlaps(a,b))
  }
})

test('a wounded soldier stays clear of both heroes before Tremor launches it',()=>{
  const {self,ally,draw}=fight(320)
  Object.assign(self,{x:160,y:206.33,width:69.57})
  Object.assign(ally,{x:236.52,y:197.02,width:69.57,body:{left:222.3,right:244.1,top:199.51,bottom:223.9}})
  Object.assign(ally.u,{hero:{id:105},indomitable:61})
  const game={player:self.u,time:60,settings:{},units:[]}
  const m=unitBar(game,{kind:'minion',team:1,x:53,y:49,hp:38,max:600},201.74,219.3,69.57/186,69.57)
  m.laneBody={x:201.74,y:240.55,left:191.3,right:212.2,top:230.1,bottom:251}
  const hud=[{left:281.61,right:313.61,top:168.36,bottom:200.36}]
  draw({bars:[self,ally],units:[m],hud})
  assert.ok(ally.compact&&ally.bounds.bottom<self.bounds.top)
  assert.equal(m.x,201.74)
  assert.ok(m.bounds.bottom<self.bounds.top&&m.bounds.top>=ally.bounds.bottom)
  for(const box of [ally.bounds,m.laneBody,...hud])assert.ok(!overlaps(m.bounds,box))
})

test('a new effect above the fight leaves room for settled Resist after the payout',()=>{
  for(const blocked of [false,true]){
    const {self,ally,draw}=fight()
    Object.assign(self,{x:370,y:102.67})
    Object.assign(ally,{x:395,y:109.8})
    Object.assign(ally.u,{hero:{id:105},indomitable:61})
    const strip={left:300,right:450,bottom:blocked?60:38,width:740}
    const placed=draw({bars:[self,ally],units:[],strip})
    if(blocked)assert.equal(ally.compact,null)
    else{
      assert.ok(ally.compact?.settled&&ally.bounds.bottom<=self.bounds.top)
      const badge=placed.find(box=>box.width===74)
      assert.ok(badge.top>strip.bottom&&badge.bottom===ally.compact.y)
    }
  }
})

test('an airborne ally leaves Resist beside its body and the wounded soldier below the dial',()=>{
  const {self,ally,draw}=fight()
  Object.assign(self,{x:370,y:102.67})
  Object.assign(ally,{x:432.96,y:92.1,body:{left:422.6,right:446.4,top:44.1,bottom:72.8}})
  Object.assign(ally.u,{hero:{id:105},indomitable:61})
  const game={player:self.u,time:60,settings:{},units:[]}
  const m=unitBar(game,{kind:'minion',team:1,x:53,y:49,hp:38,max:600},419.33,117.97,82.22/186,82.22)
  m.laneBody={x:419.33,y:141.66,left:407,right:431.67,top:129.33,bottom:154}
  const placed=draw({bars:[self,ally],units:[m]})
  const badge=placed.find(box=>box.width===74)
  assert.ok(ally.compact&&badge&&badge.left>ally.body.right)
  assert.ok(ally.bounds.left>self.bounds.right)
  assert.ok(m.bounds.left>self.bounds.right&&m.bounds.top>ally.bounds.bottom)
  assert.ok(m.x-419.33<=m.width/2&&m.bounds.bottom<m.laneBody.top)
})

test('a dashing enemy below the marked camp keeps a clear HP strip and a stable lock',()=>{
  const shop={left:66,top:104,right:157.24,bottom:147.96}
  function frame({locked=false,hud=[shop],marked=true}={}){
    const {self,ally,enemy,camp,draw}=fight()
    Object.assign(ally,{x:281.88,y:119.73,body:{left:267.51,right:290.84,top:138.14,bottom:162.2}})
    Object.assign(enemy,{x:309.70,y:122.76,body:{left:296.17,right:318.98,top:156.75,bottom:177.41}})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:320.67,y:99.4,left:54.18,right:54.18,above:26,below:14})
    draw({bars:[ally,enemy,self],units:marked?[camp]:[],hud})
    return {self,ally,enemy,camp}
  }
  const baseline=frame()
  for(const {self,ally,enemy,camp} of [baseline,frame({locked:true})]){
    for(const box of [self.bounds,ally.bounds,ally.body,enemy.body,camp.bounds,shop])
      assert.ok(!overlaps(enemy.bounds,box),JSON.stringify({enemy:enemy.bounds,box}))
    assert.ok(enemy.compact?.caption)
    assert.ok(309.7-enemy.x<=44)
    assert.equal(enemy.x,baseline.enemy.x)
    assert.equal(enemy.compact.y,baseline.enemy.compact.y)
    assert.ok(!overlaps(ally.bounds,camp.bounds))
  }
  const blocked=frame({hud:[{left:160,right:230,top:80,bottom:140}]})
  assert.equal(blocked.enemy.x,309.70)
  assert.equal(frame({marked:false}).enemy.x,309.70)
})

test('a wounded soldier between a raised ally and a dash keeps its white strip and tap center',()=>{
  for(const width of [320,740])for(const finish of [false,true]){
    const {self,enemy,ally,draw}=fight(width)
    const portrait=width===320,k=(portrait?69.565:82.22)/186
    Object.assign(self,{x:width/2,y:portrait?206.33:102.67,width:186*k})
    Object.assign(ally,{x:portrait?132.17:337.11,y:portrait?222.38:121.64,width:186*k})
    Object.assign(enemy,{x:portrait?173.91:386.44,y:portrait?227.68:139.5,width:186*k})
    const g={player:self.u,time:60,settings:{},units:[]}
    const x=portrait?118.26:320.67,y=portrait?231.25:130.66,r=portrait?10.44:12.34
    const m=unitBar(g,{kind:'minion',team:1,x:47,y:48,hp:50,max:600},x,portrait?209.97:106.97,k,186*k)
    m.finish=finish
    m.laneBody={x,y,left:x-r,right:x+r,top:y-r,bottom:y+r}
    draw({bars:[self,ally,enemy],units:[m]})
    assert.equal(m.x,x)
    for(const b of [self,ally,enemy]){
      assert.ok(!overlaps(m.bounds,b.bounds))
      assert.ok(!overlaps({left:x-1,right:x+1,top:y-1,bottom:y+1},b.bounds))
    }
    assert.ok(m.bounds.bottom<ally.bounds.top&&ally.bounds.bottom<self.bounds.top)
    assert.ok(enemy.bounds.left>m.laneBody.right)
  }
})

test('a teammate beside the silenced player keeps the dial clear under chat while entering Hymn',()=>{
  for(const mode of ['clear','arriving','crossing','blocked','distant','ordinary']){
    const {self,ally,draw}=fight(320)
    Object.assign(self,{x:160,y:209.81,width:69.565})
    if(mode!=='ordinary')self.u.silence=61
    const anchor=mode==='distant'?205:mode==='crossing'?206.35:mode==='arriving'?213:223.3
    Object.assign(ally,{x:anchor,y:212.59,width:69.565,
      body:{left:213.86,right:232.96,top:237.88,bottom:255.65}})
    if(mode==='arriving')ally.body.top=212.3
    if(mode==='crossing')ally.body={left:201.56,right:217.71,top:211.41,bottom:236.2}
    const chat={left:mode==='blocked'?279:281.61,right:313.61,top:168.36,bottom:mode==='blocked'?232:200.36}
    draw({bars:[self,ally],units:[],hud:[chat]})
    if(mode==='clear'||mode==='arriving'||mode==='crossing'){
      assert.ok(ally.compact&&ally.x>anchor&&anchor>=ally.x-149*ally.compact.k+1)
      if(mode!=='crossing')assert.ok(ally.x-anchor<=123*ally.compact.k)
      assert.equal(ally.compact.k,mode==='clear'?.32:.30)
      for(const box of [self.bounds,chat,ally.body])assert.ok(!overlaps(ally.bounds,box))
      assert.equal(ally.bounds.x,ally.x)
    }else assert.equal(ally.x,anchor)
  }
})

test('a volley timer and a low allied dial leave the wounded soldier above both strips',()=>{
  for(const [width,waiting] of [[320,true],[320,false],[740,false]]){
    const {self,enemy,ally,draw}=fight(width)
    const portrait=width===320,k=(portrait?69.565:82.22)/186
    Object.assign(self,{x:width/2,y:portrait?206.33:102.67,width:186*k})
    Object.assign(ally,{x:portrait?132.17:337.11,y:portrait?218.21:126.57,width:186*k})
    if(portrait){
      Object.assign(ally.u,{hero:{id:110},volley:{start:59,end:63}})
      ally.casting=castTimer(ally.u,60)
    }
    Object.assign(enemy,{x:portrait?173.91:386.44,y:portrait?waiting?216.82:223.02:128.49,width:186*k})
    const g={player:self.u,time:60,settings:{},units:[]}
    const x=portrait?118.26:320.67,y=portrait?231.25:130.66,r=portrait?10.44:12.34
    const m=unitBar(g,{kind:'minion',team:1,x:47,y:48,hp:50,max:600},x,portrait?209.97:106.97,k,186*k)
    m.finish=true
    m.laneBody={x,y,left:x-r,right:x+r,top:y-r,bottom:y+r}
    draw({bars:[self,ally,enemy],units:[m]})
    assert.ok(ally.compact&&ally.y-ally.compact.y<=52)
    assert.ok(m.bounds.bottom<ally.bounds.top&&ally.bounds.bottom<self.bounds.top)
    if(waiting)assert.ok(ally.bounds.right<=enemy.bounds.left)
    else{
      assert.ok(enemy.bounds.left>m.laneBody.right)
      assert.ok(enemy.compact.y-17*.32>Math.round(self.y)+43*k)
    }
    if(portrait)assert.ok(ally.compact.y+ally.casting.top+timerHeight*k<=ally.bounds.bottom)
  }
})

test('a new Chastise stack leaves the Volley timer above the player after the soldier dies',()=>{
  const data=JSON.parse(readFileSync('web/assets/status-motion.json')).attribute
  for(const mode of ['stack','expired','blocked']){
    const {self,ally,enemy,draw}=fight(320)
    Object.assign(self,{x:160,y:206.33,width:69.565})
    Object.assign(self.u,{hero:{id:169},chastise:1,chastiseUntil:mode==='expired'?60:61})
    Object.assign(ally,{x:132.17,y:218.21,width:69.565})
    Object.assign(ally.u,{hero:{id:110},volley:{start:59,end:63}})
    ally.casting=castTimer(ally.u,60)
    Object.assign(enemy,{x:173.91,y:249.59,width:69.565})
    const buff={left:170,right:277.6,top:100,bottom:mode==='blocked'?165:132}
    draw({bars:[self,ally,enemy],units:[],hud:[buff],attributes:attributeRenderer(data)})
    if(mode==='blocked')assert.equal(ally.compact,null)
    else{
      assert.equal(ally.compact?.y,mode==='stack'?172:174)
      assert.equal(ally.compact.k,ally.heroScale)
      assert.ok(ally.compact.y+ally.casting.top+timerHeight*ally.heroScale<self.bounds.top)
      assert.ok(ally.bounds.top>buff.bottom)
    }
  }
})

test('an ally beside a leaping teammate clears Resist and its level dial',()=>{
  for(const gap of [83,130]){
    const {self,ally,archer,draw}=fight()
    Object.assign(ally,{x:501,y:102})
    Object.assign(ally.u,{hero:{id:123},indomitable:62})
    Object.assign(archer,{x:501+gap,y:103})
    draw({bars:[self,ally,archer],units:[]})
    assert.ok(ally.resistingAlly)
    assert.equal(!!archer.compact,gap===83)
    assert.ok(!overlaps(ally.bounds,archer.bounds))
    assert.ok(!overlaps(self.bounds,archer.bounds))
  }
})

test('a hero screening a Smite target keeps a clear lock between its HP and an ally',()=>{
  for(const [width,tall] of [[320,true],[320,false],[740,false]])for(const locked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight(width)
    const small=width===320,k=(small?69.565:82.22)/186
    Object.assign(self,{x:width/2,y:small?212.59:110.07,width:186*k})
    Object.assign(ally,{x:small?76.52:271.33,y:small?180.16:72.25,width:186*k})
    Object.assign(enemy,{x:small?118.26:320.67,y:small?tall?170.27:175.84:67.14,width:186*k})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:width/2,labelX:width/2,y:small?170.97:65.14,width:186*k,left:54.18,right:54.18,above:26,below:14})
    const hud=small?[{left:3,right:47.2,top:103,bottom:147},{left:51,right:136.54,top:103,bottom:143}]:
      [{left:96,right:252,top:0,bottom:38}]
    const cub={u:{buff:'azure'},x:3.974,y:163.69,left:20.04,right:20.04,above:3,below:12}
    draw({bars:[self,ally,enemy],units:small?[camp,cub]:[camp],hud})
    const boxes=[self.bounds,ally.bounds,enemy.bounds,camp.bounds]
    if(small)boxes.push(cub.bounds)
    if(tall)assert.ok(ally.x>76.52&&ally.x-76.52<=30)
    for(const [i,b] of boxes.entries())for(const o of [...hud,...boxes.slice(i+1)])
      assert.ok(!overlaps(b,o),JSON.stringify({width,locked,b,o}))
    assert.ok(Math.abs(camp.x-width/2)<camp.width/2)
    assert.equal(camp.labelX,camp.x)
  }
})

test('a charging hero between an ally and the player keeps Resist below the marked camp',()=>{
  for(const locked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight()
    Object.assign(self,{x:370,y:110.07})
    Object.assign(ally,{x:271.33,y:68.27,body:{left:277.66,right:297.45,top:81.91,bottom:104.28}})
    Object.assign(enemy,{x:320.67,y:94.18})
    enemy.u.indomitable=61
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:370,labelX:370,y:60.87,left:54.18,right:54.18,above:26,below:14})
    const hud=[{left:132,right:252,top:1,bottom:35.5}]
    draw({bars:[self,ally,enemy],units:[camp],hud})
    const boxes=[self.bounds,ally.bounds,enemy.bounds,camp.bounds]
    for(const [i,b] of boxes.entries())for(const o of [...hud,ally.body,...boxes.slice(i+1)])
      assert.ok(!overlaps(b,o),JSON.stringify({locked,b,o}))
    assert.ok(enemy.compact?.status&&enemy.bounds.bottom<=self.bounds.top)
    assert.ok(ally.compact&&ally.bounds.bottom<=enemy.bounds.top)
  }
})

test('the shop and a cub leave room for a bomb carrier and its caster beside Smite',()=>{
  for(const motion of ['dash','leap','fury','portrait'])for(const locked of [false,true])for(const blocked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight(320)
    Object.assign(self,{x:160,y:212.59,width:69.565})
    Object.assign(ally,{x:21.53,y:180.01,width:69.565,body:{left:13,right:30,top:195,bottom:218}})
    Object.assign(enemy,{x:69.57,y:170.27,width:69.565,body:{left:53,right:79,top:191.84,bottom:213}})
    if(motion==='fury')Object.assign(enemy,{x:104.34,y:177.92,body:{left:93,right:113,top:193.75,bottom:218}})
    if(motion==='portrait')Object.assign(enemy,{x:104.34,y:177.92,body:{left:90.43,right:118.26,top:209.57,bottom:237.4}})
    if(motion==='leap'){
      Object.assign(enemy,{x:76.52,y:173.05,body:{left:64.75,right:87.76,top:201.27,bottom:221.66}})
      enemy.u.indomitable=61
    }
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:160,labelX:160,y:170.97,width:69.565,left:51.3,right:51.3,above:26,below:14})
    const cub={u:{buff:'azure'},x:3.97,y:163.69,left:20.04,right:20.04,above:3,below:12}
    const hud=[{left:3,right:47.2,top:103,bottom:blocked?157:147},{left:51,right:136.54,top:103,bottom:143}]
    draw({bars:[self,ally,enemy],units:[camp,cub],hud})
    if(blocked){
      assert.equal(ally.compact,null)
      assert.equal(enemy.compact,null)
      continue
    }
    const boxes=[self.bounds,ally.bounds,enemy.bounds,camp.bounds,cub.bounds]
    if(motion==='portrait'||motion==='fury'){
      assert.ok(self.bounds.left>104.34+1.5*69.565/5)
      assert.ok(self.x-93*self.heroScale<160)
    }
    for(const [i,b] of boxes.entries())for(const o of [...hud,ally.body,enemy.body,...boxes.slice(i+1)])
      assert.ok(!overlaps(b,o),JSON.stringify({locked,b,o}))
    assert.ok(enemy.compact?.status&&ally.compact&&ally.bounds.top>=enemy.bounds.bottom)
    assert.ok(ally.bounds.left<58&&enemy.bounds.left<69&&camp.x===160)
  }
})

test('a rising carrier fits both dials under the shop and leaves the Smite tap clear',()=>{
  for(const loaded of [false,true])for(const locked of [false,true])for(const blocked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight(320)
    Object.assign(self,{x:160,y:212.59,width:69.565})
    Object.assign(ally,{x:21.53,y:180.01,width:69.565,body:{left:13,right:30,top:195,bottom:218}})
    Object.assign(enemy,{x:104.35,y:161.11,width:69.565,body:{left:95.77,right:114.11,top:179.15,bottom:199.87}})
    if(loaded)enemy.timer={bomb:true,height:33,size:20.17}
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:160,labelX:160,y:170.97,width:69.565,left:51.3,right:51.3,above:26,below:14})
    const cub={u:{buff:'azure'},x:3.97,y:163.69,left:20.04,right:20.04,above:3,below:12}
    const hud=[{left:3,right:47.2,top:103,bottom:blocked?157:147},{left:51,right:136.54,top:103,bottom:143}]
    const placed=draw({bars:[self,ally,enemy],units:[camp,cub],hud})
    if(blocked){
      assert.equal(ally.compact,null)
      assert.equal(enemy.compact,null)
      continue
    }
    // The name is wider than the underlying HP strip, but sits above the head.
    const name={...camp.bounds,bottom:camp.y-11}
    const tap={...camp.bounds,left:camp.x-camp.width/2-1,right:camp.x+camp.width/2+1,top:camp.y-2}
    const boxes=[self.bounds,ally.bounds,enemy.bounds,cub.bounds,name,tap]
    if(loaded){
      const timer=placed.find(o=>o.top===enemy.y-enemy.timerTop&&o.left===enemy.x-16.5)
      assert.ok(timer&&timer.bottom-timer.top===33)
      boxes.push(timer)
    }
    for(const [i,b] of boxes.entries())for(const o of [...hud,ally.body,enemy.body,...boxes.slice(i+1)])
      assert.ok(!overlaps(b,o),JSON.stringify({locked,b,o}))
    assert.ok(enemy.compact?.status&&ally.compact&&ally.bounds.top>=enemy.bounds.bottom)
    assert.ok(enemy.bounds.right>104.35&&camp.x===160)
  }
})

test('a bomb timer keeps the enemy anchored while an ally fits below a cub',()=>{
  for(const locked of [false,true])for(const blocked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight()
    Object.assign(ally,{x:205.56,y:71.55,body:{left:196.54,right:216.13,top:88.47,bottom:114.22}})
    Object.assign(enemy,{x:263.11,y:66.62,timer:{bomb:true,height:39}})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:370,labelX:370,y:60.87,left:51.3,right:51.3,above:26,below:14})
    const cub={u:{buff:'azure'},x:185.59,y:blocked?55:52.27,left:23.15,right:23.15,above:3,below:12}
    const hud=[{left:132,right:252,top:1,bottom:35.5},{left:0,right:96,top:0,bottom:96}]
    draw({bars:[self,ally,enemy],units:[camp,cub],hud})
    assert.equal(enemy.compact,null)
    assert.equal(enemy.x,263.11)
    if(blocked)assert.equal(ally.compact,null)
    else{
      assert.ok(ally.compact&&ally.bounds.right<=enemy.bounds.left&&ally.bounds.top>=cub.bounds.bottom)
      for(const o of [...hud,ally.body,camp.bounds])assert.ok(!overlaps(ally.bounds,o))
    }
  }
})

test('an airborne bomb carrier leaves a marked camp name clear below the roster',()=>{
  for(const locked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight()
    Object.assign(ally,{x:205.56,y:71.55})
    Object.assign(enemy,{x:317.38,y:53.96,body:{left:304.66,right:325.55,top:78.27,bottom:104.8}})
    Object.assign(enemy.u,{hero:{id:123},halberd:{start:59.3},indomitable:61})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:370,labelX:370,y:60.87,left:51.3,right:51.3,above:26,below:14})
    const hud=[{left:132,right:252,top:1,bottom:35.5}]
    draw({bars:[self,ally,enemy],units:[camp],hud})
    assert.ok(enemy.compact?.status&&Math.abs(enemy.x-317.38)<30)
    assert.equal(camp.x,370)
    for(const b of [self.bounds,ally.bounds,enemy.body,camp.bounds,...hud])
      assert.ok(!overlaps(enemy.bounds,b))
  }
})

test('the attack lock number clears the chat button without moving the bar or tap center',()=>{
  const {self,enemy,draw}=fight(320)
  Object.assign(self,{x:160,y:211,width:69.565})
  Object.assign(enemy,{x:265,y:204,width:69.565,selection:'Battle_bgHp_Select2'})
  const chat={left:281.6,right:313,top:168,bottom:201}
  for(const visible of [false,true,false]){
    draw({bars:[self,enemy],units:[],hud:visible?[chat]:[]})
    assert.equal(enemy.x,265)
    assert.equal(enemy.y,204)
    assert.equal(!!enemy.lockPlate,visible)
    if(visible){
      const {right,width}=enemy.lockPlate
      const start=Math.round(enemy.x-93*enemy.heroScale)
      assert.ok(start+right<chat.left)
      assert.ok(start+right-width>=enemy.bounds.left)
      assert.ok(width>=54)
    }
  }
})

test('the landscape Volley timer clears the new Chastise level after the vault',()=>{
  const data=JSON.parse(readFileSync('web/assets/status-motion.json')).attribute
  for(const end of [60,61]){
    const {self,ally,enemy,draw}=fight()
    Object.assign(self,{x:370,y:102.67})
    Object.assign(self.u,{hero:{id:169},chastise:1,chastiseUntil:end})
    Object.assign(ally,{x:337.11,y:116.71})
    Object.assign(ally.u,{hero:{id:110},volley:{start:59,end:63}})
    ally.casting=castTimer(ally.u,60)
    Object.assign(enemy,{x:386.44,y:179.1})
    const strip={left:332.13,right:560.2,bottom:35.11,width:740}
    draw({bars:[self,ally,enemy],units:[],strip,attributes:attributeRenderer(data)})
    assert.ok(ally.compact&&ally.bounds.top>strip.bottom)
    assert.ok(ally.compact.y+ally.casting.top+timerHeight*ally.heroScale<self.bounds.top)
    assert.equal(ally.compact.k,ally.heroScale)
  }
})

test('the player dial clears a slide between an allied caster and the chosen golem',()=>{
  for(const locked of [false,true])for(const blocked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight(320)
    Object.assign(self,{x:160,y:212.59,width:69.565})
    Object.assign(ally,{x:76.52,y:180.01,width:69.565,body:{left:73.16,right:90.49,top:201.26,bottom:219.55}})
    Object.assign(enemy,{x:118.26,y:176.53,width:69.565,body:{left:110.33,right:126.32,top:204.23,bottom:221.34}})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:160,labelX:160,y:170.97,width:69.565,left:54.18,right:54.18,above:26,below:14})
    const cub={u:{buff:'azure'},x:3.97,y:163.69,left:20.04,right:20.04,above:3,below:12}
    const hud=[{left:3,right:47.2,top:103,bottom:147},{left:51,right:136.54,top:103,bottom:143}]
    if(blocked)hud.push({left:215,right:258,top:210,bottom:248})
    draw({bars:[self,ally,enemy],units:[camp,cub],hud})
    if(blocked){
      assert.equal(self.x,160)
      continue
    }
    const boxes=[self.bounds,ally.bounds,enemy.bounds,camp.bounds,cub.bounds]
    for(const [i,b] of boxes.entries())for(const o of [...hud,ally.body,enemy.body,...boxes.slice(i+1)])
      assert.ok(!overlaps(b,o),JSON.stringify({locked,b,o}))
    assert.ok(self.bounds.left>=118.26+1.5*69.565/5)
    assert.ok(Math.round(self.x-93*self.heroScale)<=160)
  }
})

test('a slide below a raised golem clears the level dial beside the player',()=>{
  const {self,ally,enemy,camp,draw}=fight()
  Object.assign(self,{x:370,y:110.07})
  Object.assign(ally,{x:271.33,y:71.55,body:{left:267.37,right:287.85,top:95.21,bottom:116.83}})
  Object.assign(enemy,{x:320.67,y:67.44,body:{left:311.29,right:330.2,top:98.72,bottom:118.96}})
  Object.assign(camp,{x:370,labelX:370,y:60.87,left:54.18,right:54.18,above:26,below:14})
  const hud=[{left:132,right:252,top:1,bottom:35.5}]
  draw({bars:[self,ally,enemy],units:[camp],hud})
  const boxes=[self.bounds,ally.bounds,enemy.bounds,camp.bounds]
  for(const [i,b] of boxes.entries())for(const o of [...hud,ally.body,enemy.body,...boxes.slice(i+1)])
    assert.ok(!overlaps(b,o),JSON.stringify({b,o}))
  assert.ok(Math.round(self.x-93*self.heroScale)<=370)
})

test('Spear Will and its enemy dial stay above the ally and beside a marked golem',()=>{
  for(const locked of [false,true])for(const blocked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight(320)
    Object.assign(self,{x:160,y:212.59,width:69.565})
    Object.assign(ally,{x:76.52,y:180.01,width:69.565,body:{left:73.16,right:90.49,top:201.26,bottom:219.55}})
    Object.assign(enemy,{x:118.26,y:176.53,width:69.565,will:{size:26},body:{left:110,right:128,top:202,bottom:221}})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:160,labelX:160,y:170.97,width:69.565,left:54.18,right:54.18,above:26,below:14})
    const cub={u:{buff:'azure'},x:3.97,y:163.69,left:20.04,right:20.04,above:3,below:12}
    const hud=[{left:3,right:47.2,top:103,bottom:147},{left:51,right:136.54,top:103,bottom:blocked?153:143}]
    const placed=draw({bars:[self,ally,enemy],units:[camp,cub],hud})
    if(blocked){
      assert.equal(enemy.willX,null)
      assert.equal(camp.x,160)
      continue
    }
    const tile=placed.find(b=>b.left===enemy.willX-13)
    assert.equal(tile.top,enemy.y-enemy.willTop)
    const boxes=[ally.bounds,enemy.bounds,camp.bounds,cub.bounds,tile]
    for(const [i,b] of boxes.entries())for(const o of [...hud,self.bounds,ally.body,enemy.body,...boxes.slice(i+1)])
      assert.ok(!overlaps(b,o),JSON.stringify({locked,b,o}))
    assert.ok(enemy.compact?.status&&ally.compact&&ally.bounds.top>=enemy.bounds.bottom)
    assert.ok(Math.abs(camp.x-160)<camp.width/2)
  }
})

test('an enemy charge starting beside a marked camp leaves both health bars clear under Resist',()=>{
  for(const locked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight()
    Object.assign(self,{x:370,y:110.07})
    Object.assign(ally,{x:271.33,y:71.55,body:{left:267.37,right:287.85,top:95.21,bottom:116.83}})
    Object.assign(enemy,{x:320.67,y:64.15})
    enemy.u.indomitable=61
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:370,labelX:370,y:60.87,left:54.18,right:54.18,above:26,below:14})
    const hud=[{left:132,right:252,top:1,bottom:35.5}]
    draw({bars:[self,ally,enemy],units:[camp],hud})
    const boxes=[self.bounds,ally.bounds,enemy.bounds,camp.bounds]
    for(const [i,b] of boxes.entries())for(const o of [...hud,ally.body,...boxes.slice(i+1)])
      assert.ok(!overlaps(b,o),JSON.stringify({locked,b,o}))
    assert.ok(enemy.compact?.status&&ally.compact&&enemy.bounds.bottom<=ally.bounds.top)
    assert.ok(Math.abs(camp.x-370)<camp.width/2)
  }
})

test('a leaping enemy keeps the cub clear between the roster and a marked golem',()=>{
  for(const locked of [false,true])for(const blocked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight()
    Object.assign(ally,{x:205.56,y:71.55,body:{left:196,right:216,top:89.5,bottom:114.77}})
    Object.assign(enemy,{x:257.63,y:44.93,body:{left:246.32,right:266.46,top:61.46,bottom:89.17}})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:370,labelX:370,y:60.87,left:51.3,right:51.3,above:26,below:14})
    const cub={u:{buff:'azure'},x:185.59,y:52.27,left:23.15,right:23.15,above:3,below:12}
    const hud=[{left:132,right:blocked?262:252,top:1,bottom:35.5}]
    draw({bars:[self,ally,enemy],units:[camp,cub],hud})
    if(blocked){
      assert.equal(enemy.compact,null)
      continue
    }
    assert.ok(enemy.compact?.status&&camp.x===370)
    assert.ok(enemy.bounds.left<257.63&&enemy.bounds.right>257.63)
    for(const o of [...hud,self.bounds,ally.bounds,camp.bounds,cub.bounds,enemy.body,ally.body])
      assert.ok(!overlaps(enemy.bounds,o),JSON.stringify({locked,o}))
  }
})

test('a fuse over Excalibur and the locked enemy fit beside the roster and golem name',()=>{
  for(const locked of [false,true])for(const blocked of [false,true]){
    const {self,ally,enemy,camp,draw}=fight()
    Object.assign(ally,{x:205.56,y:71.55,body:{left:196.54,right:216.14,top:88.48,bottom:114.22}})
    Object.assign(enemy,{x:296,y:49.22,body:{left:285.8,right:307.6,top:69.001,bottom:93.59},
      timer:{bomb:true,height:39,size:23.84}})
    if(locked)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    Object.assign(camp,{x:370,labelX:370,y:60.87,left:51.3,right:51.3,above:26,below:14})
    const cub={u:{buff:'azure'},x:185.59,y:52.27,left:23.15,right:23.15,above:3,below:12}
    const hud=[{left:132,right:blocked?262:252,top:1,bottom:35.5}]
    draw({bars:[self,ally,enemy],units:[camp,cub],hud})
    if(blocked){
      assert.equal(enemy.compact,null)
      continue
    }
    assert.ok(enemy.compact?.status&&camp.x===370)
    assert.ok(enemy.y-enemy.timerTop>=2)
    assert.equal(enemy.y-enemy.timerTop+enemy.timer.height,enemy.compact.y-enemy.compact.rise)
    for(const o of [...hud,self.bounds,ally.bounds,camp.bounds,cub.bounds,enemy.body,ally.body])
      assert.ok(!overlaps(enemy.bounds,o),JSON.stringify({locked,o}))
  }
})

test('a nearby enemy can keep its level and lock beside Protecting Winds on a narrow phone',()=>{
  const data=JSON.parse(readFileSync('web/assets/status-motion.json')).attribute
  for(const locked of [false,true])for(const y of [206.33,212.59]){
    const {self,enemy,draw}=fight(320)
    Object.assign(self,{x:160,y:208.42,width:69.565})
    Object.assign(self.u,{hero:{id:174},winds:62})
    Object.assign(enemy,{x:243.48,y,width:69.565,barLock:locked,selection:locked?'Battle_bgHp_Select2':null})
    const face={left:281.26,right:313.6,top:209.36,bottom:241.7,enemyPortrait:true}
    const hud=[face,{left:281.6,right:313.6,top:168.36,bottom:200.36}]
    draw({bars:[self,enemy],units:[],attributes:attributeRenderer(data),hud})
    assert.ok(self.attribute.dx<0)
    assert.ok(self.bounds.left>2)
    assert.ok(enemy.compact||enemy.rightLevel)
    assert.ok(enemy.bounds.left>self.bounds.right)
    assert.ok(enemy.bounds.right<face.left)
  }
})

test('moving a stat icon never displaces the player or covers a left-side ally or control',()=>{
  const data=JSON.parse(readFileSync('web/assets/status-motion.json')).attribute
  for(const block of ['ally','hud','edge']){
    const {self,enemy,ally,draw}=fight(320)
    const x=block==='edge'?63:160
    Object.assign(self,{x,y:208,width:69.565})
    Object.assign(self.u,{hero:{id:174},winds:62})
    Object.assign(enemy,{x:x+83.48,y:208,width:69.565})
    Object.assign(ally,{x:82,y:208,width:69.565})
    const hud=block==='hud'?[{left:70,right:100,top:192,bottom:220}]:[]
    draw({bars:block==='ally'?[self,ally,enemy]:[self,enemy],units:[],attributes:attributeRenderer(data),hud})
    assert.equal(self.x,x)
    assert.ok(self.attribute.dx>0)
  }
})

test('Dispel keeps its percentage when a sideways shift clears the enemy HP strip',()=>{
  const {self,enemy,draw}=fight(1280)
  Object.assign(self,{x:640,y:260,width:105})
  Object.assign(enemy,{x:754,y:205,width:105})
  Object.assign(self.u,{skyAt:59.8,skyUntil:62.8})
  enemy.u.indomitable=62
  const paint=hud=>draw({bars:[self,enemy],units:[],hud})
  paint([])
  assert.ok(self.controlShift<0&&!self.smallControl)
  const center=Math.round(self.x-self.width/2)+self.width/2+self.controlShift
  assert.ok(center-42>=self.bounds.left&&center+42<=enemy.bounds.left)
  const placement=[self.x,self.y,self.width]
  paint([{left:552,right:587,top:217,bottom:250}])
  assert.ok(self.smallControl)
  assert.deepEqual([self.x,self.y,self.width],placement)
  enemy.x+=50
  paint([])
  assert.equal(self.controlShift,0)
  assert.equal(self.smallControl,false)
})

test('a compact Dispel badge preserves the reduction and yields to HUD controls',()=>{
  for(const [w,width,y,x,enemyY] of [[320,69.565,206,215.65,175.35],[740,82.22,98.7,434.57,67.62]]){
    const {self,enemy,draw}=fight(w)
    Object.assign(self,{x:w/2,y,width})
    Object.assign(enemy,{x,y:enemyY,width})
    Object.assign(self.u,{skyAt:59.8,skyUntil:62.8})
    enemy.u.indomitable=62
    const paint=hud=>draw({bars:[self,enemy],units:[],hud})
    for(const dome of [false,true]){
      self.u.dome=dome
      paint([])
      assert.ok(self.smallControl&&self.dispelLabel,w)
      const center=Math.round(self.x-width/2)+width/2+self.controlShift
      assert.ok(center+26<=enemy.bounds.left&&center-26>=self.bounds.left)
      paint([{left:self.bounds.left,right:enemy.bounds.left-24,top:y-29,bottom:y}])
      assert.ok(self.smallControl&&!self.dispelLabel)
    }
  }
})

test('Resist clears the front target in a line without moving HP or changing the tap area',()=>{
  const {self,enemy,archer,ally,draw}=fight(844)
  const bars=[self,enemy,archer,ally]
  const points=[[422,136],[460,113],[496,81],[529,64]]
  for(const [i,b] of bars.entries()){
    b.u.team=i?1:0
    b.x=points[i][0]
    b.y=points[i][1]
  }
  self.u.indomitable=65
  draw({bars:bars.slice(),units:[]})
  assert.ok(self.smallControl)
  const center=Math.round(self.x-93*self.heroScale)+93*self.heroScale+self.controlShift
  assert.ok(center+12<enemy.bounds.left&&center-12>=self.bounds.left)
  assert.deepEqual(bars.map(b=>[b.x,b.y]),points)
  draw({bars:[self],units:[]})
  assert.equal(self.controlShift,0)
  assert.equal(self.smallControl,false)
})

test('an enemy crossing the player eases only the extra lift and keeps bounds on the painted row',()=>{
  for(const hz of [30,60]){
    const {self,enemy,draw}=fight(844)
    Object.assign(self,{x:422,y:130})
    const offsets=new WeakMap()
    function frame(y,tick){
      Object.assign(enemy,{x:443,y})
      draw({bars:[self,enemy],units:[],offsets,time:tick/hz})
      const row=enemy.compact?.y??enemy.y
      assert.equal(enemy.y,y)
      assert.ok(enemy.bounds.top<row&&row<enemy.bounds.bottom)
      if(enemy.bounds.y!=null)assert.equal(enemy.bounds.y,row)
      return row
    }
    const lifted=frame(145,0)
    assert.ok(lifted<110)
    const ticks=hz/3
    for(let i=1;i<=ticks;i++){
      const row=frame(153,i)
      assert.ok(Math.abs(row-Math.min(153,lifted+8+210*i/hz))<1e-6)
      assert.equal(frame(153,i),row)
    }
    assert.equal(enemy.compact,null)
    assert.ok(frame(145,ticks+1)>130)
    enemy.u.life=1
    assert.equal(frame(145,ticks+2),lifted)
    assert.equal(frame(153,0),153)
    assert.equal(frame(145,hz),lifted)
    assert.equal(frame(153,hz),153)
    assert.equal(frame(145,hz),lifted)
    enemy.y=153
    draw({bars:[self,enemy],units:[]})
    assert.equal(enemy.compact,null)
  }
})

test('a Sling stun keeps the two-pixel countdown clear of Gao’s HP and moves the lock with it',()=>{
  const {self,enemy,draw}=fight()
  Object.assign(enemy,{x:428,y:114})
  Object.assign(enemy.u,{stun:61,dagger:{owner:self.u,triggered:true,until:62}})
  const opts={bars:[self,enemy],units:[]}
  draw(opts)
  const row=enemy.compact
  assert.ok(row?.status)
  assert.ok(!overlaps(self.bounds,enemy.bounds))
  assert.ok(enemy.bounds.bottom>=row.y+31*row.k+2)
  Object.assign(enemy,{barLock:true,selection:'Battle_bgHp_Select2'})
  draw(opts)
  assert.deepEqual(enemy.compact,row)
  assert.ok(!overlaps(self.bounds,enemy.bounds))
  self.u.levelAt=59
  enemy.x=self.x+16
  draw(opts)
  assert.ok(self.levelBanner&&enemy.compact?.status)
  assert.ok(!overlaps(self.bounds,enemy.bounds))
  enemy.u.recall=62
  draw(opts)
  assert.equal(enemy.compact,null)
})
