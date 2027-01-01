import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {lanePlan,regroup,laneDew,holdWaveShare,regroupShelter} from '../web/bot-lane.js'
import {lastHitDamage} from '../web/strikes.js'
import {marchSpeed} from '../web/waves.js'
import {dist} from '../web/kits.js'

function lane(){
  const g=new Match(heroes[1])
  const u=g.heroes.find(h=>h.hero.id===169),enemy=g.heroes[5]
  g.time=80
  Object.assign(u,{x:49,y:50,commonReady:100,gold:0,cd:[100,100,100]})
  Object.assign(enemy,{x:55,y:50})
  const creep=(x,hp)=>Object.assign(g.add(1,'minion',{x,y:50},1000,60,2),
    {lane:u.lane,hp,baseDefense:{armor:180,resist:0}})
  return {g,u,enemy,creep}
}

test('a bot spends its ready attack on a finishable minion using its own attack and penetration',()=>{
  const {g,u,enemy,creep}=lane()
  const m=creep(57,100)
  g.player.atk=10
  assert.ok(lastHitDamage(g,m)<m.hp)
  assert.ok(lastHitDamage(g,m,u)>m.hp)
  assert.equal(g.target(u,14),enemy)
  g.bot(u,1/30)
  assert.equal(g.shots[0].v,m)
  assert.equal(g.shots[0].u,u)
  assert.equal(g.player.lastStrike,undefined)
})

test('a visible burst target, a focus request and a direct attack call override ordinary lane income',()=>{
  for(const mode of ['low','focus','order']){
    const {g,u,enemy,creep}=lane()
    creep(57,50)
    if(mode==='low')enemy.hp=enemy.max*.2
    if(mode==='focus')g.focusCall={target:enemy,life:enemy.life,until:90}
    if(mode==='order')g.call={type:'attack',heroTarget:enemy,life:enemy.life,until:90,responders:new Map([[u,u.life]])}
    g.bot(u,1/30)
    assert.equal(g.shots[0].v,enemy,mode)
  }
})

test('a closer last hit does not hide a fleeing opponent in lethal basic range',()=>{
  const {g,u,enemy,creep}=lane()
  g.wave=109
  Object.assign(u,{step:4,nextShop:100})
  Object.assign(enemy,{hp:80,heroCombat:g.time,lastFight:g.time,nextShop:100,commonReady:100,cd:[100,100,100]})
  const m=creep(50,80)
  assert.equal(g.target(u,14),m)
  g.tick(1/30)
  assert.equal(g.shots.find(s=>s.u===u)?.v,enemy)
  for(let i=1;i<20;i++)g.tick(1/30)
  assert.equal(enemy.hp,0)
  assert.equal(u.kills,1)
  assert.ok(m.hp>0)
})

test('keep the last hit if an immediate hero finish is unsafe or unavailable',()=>{
  for(const mode of ['survives','shield','immune','hidden','untargetable','far','cooldown','revive','curtain','counter','tower']){
    const {g,u,enemy,creep}=lane()
    const m=creep(50,80)
    enemy.hp=80
    if(mode==='survives')enemy.hp=180
    if(mode==='shield')Object.assign(enemy,{shield:500,shieldUntil:82})
    if(mode==='immune')enemy.immune=82
    if(mode==='hidden')enemy.hiddenUntil=82
    if(mode==='untargetable')enemy.untargetableUntil=82
    if(mode==='far')enemy.x=u.x+g.attackReach(u)+.1
    if(mode==='cooldown')u.next=80.5
    if(mode==='revive')enemy.defenseItems=new Set([1337])
    if(mode==='curtain')enemy.weapons=new Set([1127])
    if(mode==='counter'){
      Object.assign(u,{hp:1,level:4})
      enemy.counterUntil=82
      assert.equal(g.canAutoAttack(u,enemy),false)
    }
    if(mode==='tower'){
      const tower=g.defenses.find(d=>d.team===enemy.team&&d.lane===2&&d.tier===3)
      Object.assign(tower,{x:57,y:50})
      g.add(u.team,'minion',tower,500,10,1)
      assert.equal(g.canAutoAttack(u,enemy),false)
    }
    assert.equal(lanePlan(g,u,m)?.target,m,mode)
  }
})

test('off-lane, hidden and untargetable minions cannot pull a bot away from combat',()=>{
  const {g,u,enemy,creep}=lane()
  creep(56,20).lane=0
  const hidden=creep(57,1)
  g.concealed=m=>m===hidden
  creep(55,5).untargetableUntil=85
  creep(54,6).invulnerable=85
  assert.equal(lanePlan(g,u,enemy),undefined)
  g.bot(u,1/30)
  assert.equal(g.shots[0].v,enemy)
})

test('between shots marksmen close to the far rank unless it would lead into unsupported tower fire',()=>{
  const {g,u,enemy,creep}=lane()
  const front=creep(55,600),back=creep(61,900)
  for(const tower of g.defenses)if(tower.team===1&&tower.lane===1)tower.hp=0
  u.next=81
  const before=dist(back,u)
  assert.equal(lanePlan(g,u,enemy).collect,back)
  g.bot(u,1/30)
  assert.ok(dist(back,u)<before)
  const tower=g.defenses.find(d=>d.team===1&&d.tier===3)
  Object.assign(tower,{x:65,y:50})
  assert.equal(lanePlan(g,u,enemy).collect,undefined)
  u.hp=.4*u.max
  tower.hp=0
  assert.equal(lanePlan(g,u,enemy).collect,undefined)
  g.time=241
  assert.equal(lanePlan(g,u,enemy),undefined)
  front.hp=1
  assert.equal(lanePlan(g,u,enemy).target,front)
})

test('a losing trade falls back on a live allied tower and gives way to a dive or focus signal',()=>{
  const {g,u,enemy}=lane()
  const tower=g.defenses.find(d=>d.team===0&&d.tier===3&&d.lane===u.lane)
  Object.assign(tower,{x:33,y:50})
  u.hp=u.max*.45
  enemy.hp=enemy.max*.5
  const other=g.heroes[6]
  Object.assign(other,{x:54,y:50})
  g.concealed=h=>h===other
  assert.equal(regroup(g,u,enemy),undefined)
  g.concealed=()=>false
  assert.equal(regroup(g,u,enemy),tower)
  assert.equal(regroup(g,u,null),tower)
  g.focusCall={target:enemy,life:enemy.life,until:82}
  assert.equal(regroup(g,u,enemy),undefined)
  g.time=83
  enemy.x=40
  assert.equal(regroup(g,u,enemy),undefined)
  tower.hp=0
  assert.equal(regroup(g,u,null),undefined)
  g.respawn(u)
  assert.equal(u.regroupUntil,0)
})

test('a regrouping hero steps back inside XP range during Dew or Recovery without pursuing a dive',()=>{
  for(const mode of ['safe','recovery','dive','critical','expired','hidden']){
    const {g,u,enemy,creep}=lane()
    const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===u.lane)
    const m=creep(60.5,100)
    Object.assign(tower,{x:52,y:50,focus:m})
    Object.assign(u,{hp:u.max*(mode==='critical'?.24:.5),regroupUntil:83,
      dewUntil:mode==='expired'||mode==='recovery'?80:85,recoverUntil:mode==='recovery'?85:0,recoveryReady:100})
    enemy.x=mode==='dive'?56:63
    g.concealed=h=>h===m&&mode==='hidden'
    assert.ok(dist(u,m)>10)
    for(let n=0;n<18;n++)g.bot(u,1/30)
    if(mode==='safe'||mode==='recovery'){
      assert.ok(dist(u,m)<=10)
      assert.ok(dist(u,tower)<2)
      const xp=u.xp
      g.hurt(tower,m,2000)
      assert.equal(u.xp-xp,48)
    }else assert.ok(dist(u,m)>10,mode)
  }
})

test('a retreating marksman holds reward range only for a safe imminent tower finish',()=>{
  for(const mode of ['clear','bolt','diver','fresh hit','incoming','hidden','outside','forward','disabled','lost','healthy','siege','delayed','wrong focus']){
    const {g,u,enemy,creep}=lane()
    const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===u.lane)
    const m=creep(mode==='outside'?59.2:58.8,mode==='healthy'?900:100)
    Object.assign(tower,{x:mode==='forward'?50:52,y:50,focus:m})
    Object.assign(u,{hp:u.max*.15,lastFight:mode==='fresh hit'?g.time:g.time-1,retreat:true,recoveryReady:100})
    enemy.x=mode==='diver'?60:80
    if(mode==='incoming')g.shots.push({v:u,life:u.life,u:enemy,damage:30})
    if(mode==='disabled')tower.stun=90
    if(mode==='lost')tower.hp=0
    if(mode==='wrong focus')tower.focus=enemy
    if(mode==='siege')Object.assign(m,{siege:true,hp:400})
    if(mode==='delayed'||mode==='bolt')tower.next=g.time+.9
    if(mode==='bolt')g.shots.push({v:m,life:m.life,u:tower,damage:510})
    g.concealed=h=>h===m&&mode==='hidden'
    const before=dist(m,u)
    g.bot(u,1/30)
    assert.equal(u.recall,0,mode)
    if(mode==='clear'||mode==='bolt'){
      assert.equal(dist(m,u),before)
      g.hurt(tower,m,500)
      assert.equal(u.gold,41)
      assert.equal(u.xp,48)
      g.bot(u,1/30)
    }
    assert.ok(dist(m,u)>before,mode)
  }
})

test('a recovering laner interrupts its own Recall only for a safe wave beneath its outer tower',()=>{
  for(const mode of ['dew','shared','recovery','hidden','enemy','hp','mana','missing','expired','late','nimbus','other lane']){
    const {g,u,enemy,creep}=lane()
    const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===u.lane)
    const m=creep(57,100)
    Object.assign(tower,{x:51,y:50,focus:m})
    Object.assign(u,{hp:u.max*.46,mana:u.maxMana,retreat:true,recall:83,recoveryReady:100})
    const key=mode==='shared'?'sharedDewUntil':mode==='recovery'?'recoverUntil':'dewUntil'
    u[key]=mode==='expired'?80:85
    enemy.x=mode==='enemy'?56:80
    if(mode==='hp')u.hp=u.max*.44
    if(mode==='mana')u.mana=u.maxMana*.2
    if(mode==='missing')tower.hp=0
    if(mode==='late'){g.time=240;u[key]=243;u.recall=244}
    if(mode==='nimbus')u.nimbus={}
    if(mode==='other lane')m.lane=1
    g.concealed=h=>h===m&&mode==='hidden'
    const before=u.recall
    g.bot(u,1/30)
    if(['dew','shared','recovery'].includes(mode)){
      assert.equal(u.recall,0,mode)
      assert.equal(u.retreat,false)
      assert.equal(g.shots[0]?.v,m)
    }else{
      assert.equal(u.recall,before,mode)
      assert.ok(u.retreat)
    }
  }
})

test('a laner healing during Recall can remember a visible wave but cannot track it through fog',()=>{
  for(const mode of ['near','far','unseen','distant','danger','life','disabled','injured','overdue','new heal']){
    const {g,u,enemy,creep}=lane()
    const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===u.lane)
    Object.assign(tower,{x:51,y:50})
    const m=creep(51+tower.range+(mode==='distant'?8:5)*marchSpeed(u.lane,g.time),500)
    Object.assign(u,{hp:u.max*.4,mana:u.maxMana,retreat:true,recall:87,recoveryReady:100,dewUntil:86})
    enemy.x=80
    g.concealed=h=>h===m&&(mode==='unseen'||g.time>80)
    g.bot(u,1/30)
    assert.equal(u.recall,87,mode)
    g.time=mode==='overdue'?85.5:81
    m.x=mode==='far'?95:55
    u.hp=u.max*(mode==='injured'?.54:.57)
    if(mode==='life')u.life++
    if(mode==='disabled')tower.stun=86
    if(mode==='danger')enemy.x=58
    if(mode==='new heal')u.dewUntil=87
    g.bot(u,1/30)
    if(mode==='near'||mode==='far'){
      assert.equal(u.recall,0,mode)
      assert.equal(u.regroupUntil,86,mode)
      assert.equal(u.retreat,false)
    }else assert.equal(u.recall,87,mode)
  }
})

test('regroup behind the outer tower against ranged poke without leaving a visible wave payout',()=>{
  for(const mode of ['poke','hidden','flank','melee','healthy','late','payout','safe payout']){
    const {g,u,enemy,creep}=lane()
    const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===u.lane)
    const drop=g.dew.find(d=>d.tower===tower)
    Object.assign(tower,{x:49,y:50})
    Object.assign(drop,{x:46,y:50,ready:95})
    Object.assign(u,{hp:u.max*(mode==='healthy'?.55:.4),x:50,regroupUntil:90})
    Object.assign(enemy,{x:mode==='flank'?38:60,range:mode==='melee'?3:8})
    if(mode==='late')g.time=240
    if(mode==='payout')creep(59,100)
    if(mode==='safe payout')creep(55,100)
    g.concealed=h=>h===enemy&&mode==='hidden'
    const expected=mode==='poke'||mode==='safe payout'?drop:undefined
    assert.equal(regroupShelter(g,u,tower),expected,mode)
    if(mode==='poke'){
      g.bot(u,1/30)
      assert.ok(u.x<50)
    }
  }
})

test('a marksman shares the back caster behind a support without interrupting shots or chasing',()=>{
  for(const mode of ['safe','hidden','alone','behind','recall','danger','windup','barrage','far','tower']){
    const {g,u,enemy,creep}=lane()
    Object.assign(u,{x:50,action:'Atk1',next:81,swingMotion:{contact:mode==='windup'?81:79}})
    if(mode==='barrage')u.swingMotion.strafe=0
    const ally=g.heroes.find(h=>h.team===u.team&&h.hero.lane==='Roaming')
    Object.assign(ally,{roam:{tier:1},x:mode==='behind'?47:54,y:50,retreat:mode==='alone',recall:mode==='recall'?81:0})
    Object.assign(enemy,{x:57.5,range:3})
    const other=g.heroes.find(h=>h.team!==u.team&&h.hero.lane==='Mid Lane')
    if(mode==='danger'||mode==='hidden')Object.assign(other,{x:57.9,y:50})
    g.concealed=h=>h===other&&mode==='hidden'
    for(const d of g.defenses)d.hp=0
    if(mode==='tower'){
      const tower=g.defenses.find(d=>d.team!==u.team&&d.kind==='tower')
      Object.assign(tower,{x:64,y:50,hp:1000})
    }
    const back=creep(mode==='far'?62:60.5,300)
    if(mode!=='safe'&&mode!=='hidden'){
      assert.equal(lanePlan(g,u,enemy)?.collect,undefined,mode)
      continue
    }
    assert.deepEqual(lanePlan(g,u,enemy),{target:enemy,collect:back})
    for(let i=0;i<9;i++){
      g.bot(u,1/30)
      g.time+=1/30
    }
    assert.ok(dist(u,back)<=10&&dist(u,back)>9.5,mode)
    assert.equal(lanePlan(g,u,enemy)?.collect,undefined)
    g.hurt(ally,back,2000)
    assert.ok(u.xp>0)
  }
})

test('a marksman trading under tower walks into range of a lone caster between shots',()=>{
  for(const mode of ['safe','close','disabled','edge','damaged','hidden','focus']){
    const {g,u,enemy,creep}=lane()
    const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===u.lane)
    Object.assign(tower,{x:mode==='edge'?40:46,y:50,stun:mode==='disabled'?81:0})
    for(const d of g.defenses)if(d.team!==u.team)d.hp=0
    enemy.x=u.x+u.range-.1
    const m=creep(61.5,500)
    const other=g.heroes[6]
    if(mode==='close'||mode==='hidden')Object.assign(other,{x:53,y:50})
    if(mode==='damaged')u.hp=u.max*.5
    if(mode==='focus')g.focusCall={target:enemy,life:enemy.life,until:90}
    g.concealed=h=>h===other&&mode==='hidden'
    u.next=81
    const before=dist(u,m)
    for(let i=0;i<25;i++){
      g.bot(u,1/30)
      g.time+=1/30
    }
    if(mode==='safe'||mode==='hidden'){
      assert.ok(dist(u,m)<=10,mode)
      assert.ok(dist(u,tower)<=tower.range)
      g.hurt(tower,m,2000)
      assert.ok(u.xp>0)
    }else assert.ok(dist(u,m)>=before,mode)
  }
})

test('a nearby minion does not hide a losing trade from the lane bot',()=>{
  const {g,u,enemy,creep}=lane()
  const tower=g.defenses.find(d=>d.team===0&&d.tier===3&&d.lane===u.lane)
  Object.assign(tower,{x:33,y:50})
  const minion=creep(50,1000)
  u.hp=u.max*.4
  u.heroCombat=g.time-4
  assert.equal(g.target(u,14),minion)
  assert.equal(regroup(g,u,minion),undefined)
  u.heroCombat=g.time-1
  g.concealed=h=>h===enemy
  assert.equal(regroup(g,u,minion),undefined)
  g.concealed=()=>false
  g.focusCall={target:enemy,life:enemy.life,until:82}
  assert.equal(regroup(g,u,minion),undefined)
  g.focusCall=null
  assert.equal(regroup(g,u,minion),tower)
})

test('an outnumbered laner breaks off earlier while even trades and unseen reinforcements stay playable',()=>{
  const {g,u,enemy}=lane()
  const tower=g.defenses.find(d=>d.team===0&&d.tier===3&&d.lane===u.lane)
  Object.assign(tower,{x:33,y:50})
  const other=g.heroes[6]
  Object.assign(other,{x:54,y:50})
  u.hp=u.max*.65
  g.concealed=h=>h===other
  assert.equal(regroup(g,u,enemy),undefined)
  g.concealed=()=>false
  u.hp=u.max*.7
  assert.equal(regroup(g,u,enemy),undefined)
  u.hp=u.max*.65
  assert.equal(regroup(g,u,enemy),tower)
})

function dewReturn(){
  const {g,u,enemy}=lane()
  const drop=g.dew.find(d=>d.tower.team===u.team&&d.tower.lane===u.lane)
  g.time=58
  g.wave=76
  Object.assign(u,{x:drop.x-8,y:drop.y,hp:.4*u.max,mana:u.maxMana,recall:61,retreat:true})
  return {g,u,enemy,drop}
}

test('a retreating marksman times the return to Dew and takes the heal before defending',()=>{
  const {g,u,drop}=dewReturn()
  const before=u.hp
  g.time=57
  g.bot(u,1/30)
  assert.equal(u.recall,61)
  g.time=58
  assert.equal(laneDew(g,u),drop)
  const bot=g.bot.bind(g)
  g.bot=(h,dt)=>{if(h===u)bot(h,dt)}
  for(let i=0;i<60;i++)g.tick(1/30)
  assert.equal(u.recall,0)
  assert.ok(dist(u,drop)<1)
  for(let i=0;i<95;i++)g.tick(1/30)
  assert.ok(drop.ready>130)
  assert.ok(u.hp>before)
  assert.equal(u.retreat,false)
  assert.ok(u.regroupUntil>g.time)
})

test('a Recall ending just before departure can yield to a safe first Dew on either side',()=>{
  for(const team of [0,1]){
    const {g}=dewReturn()
    const u=g.heroes.find(h=>h.team===team&&h.hero.lane==='Farm Lane')
    const drop=g.dew.find(d=>d.tower.team===team&&d.tower.lane===u.lane)
    const dx=drop.x-drop.tower.x,dy=drop.y-drop.tower.y,k=6/Math.hypot(dx,dy)
    Object.assign(u,{x:drop.x+dx*k,y:drop.y+dy*k,hp:.42*u.max,mana:u.maxMana,
      retreat:true,recall:58.3,recoveryReady:120})
    g.time=58
    g.concealed=()=>true
    assert.equal(laneDew(g,u),drop)
    const bot=g.bot.bind(g)
    g.bot=(h,dt)=>{if(h===u)bot(h,dt)}
    for(let i=0;i<59;i++)g.tick(1/30)
    assert.equal(u.recall,0)
    assert.equal(u.returnedAt,undefined)
    assert.ok(dist(u,drop)<1)
    assert.equal(drop.ready,60)
    g.tick(1/30)
    assert.equal(drop.ready,135)
    assert.ok(u.dewUntil>g.time)
    for(let i=0;i<90;i++)g.tick(1/30)
    assert.equal(u.retreat,false)
  }
})

test('early Dew waits preserve Recall when safe and measure healing from actual pickup',()=>{
  const {g,u,drop}=dewReturn()
  u.x=drop.x-5
  assert.equal(laneDew(g,u),undefined)
  u.recall=58.1
  assert.equal(laneDew(g,u),drop)
  drop.ready=60.95
  assert.equal(laneDew(g,u),undefined)
  g.time=59.4
  u.recall=59.45
  // With a short approach, arrival leaves two seconds until the next
  // clash, but waiting for this pickup would leave less than two.
  u.x=drop.x-3
  assert.equal(laneDew(g,u),undefined)
  drop.ready=60.3
  assert.equal(laneDew(g,u),drop)
})

test('Dew never draws a retreating laner through a visible dive or late into a wave',()=>{
  for(const mode of ['visible','hidden','ruin','disabled','too far','late wave','low HP','low mana','spent','combat','exposed']){
    const {g,u,enemy,drop}=dewReturn()
    if(mode==='visible'||mode==='hidden'){
      Object.assign(enemy,{x:drop.x+5,y:drop.y})
      g.concealed=h=>h===enemy&&mode==='hidden'
    }
    if(mode==='ruin')drop.tower.hp=0
    if(mode==='disabled')drop.tower.stun=61
    if(mode==='too far')u.x=drop.x-21
    if(mode==='late wave')g.time=61
    if(mode==='low HP')u.hp=u.max*.1
    if(mode==='low mana')u.mana=1
    if(mode==='spent')Object.assign(u,{x:drop.x,dewUntil:61})
    if(mode==='combat')u.lastFight=g.time
    if(mode==='exposed')u.x=drop.tower.x+4
    assert.equal(laneDew(g,u),mode==='hidden'?drop:undefined,mode)
  }
})

test('losing Clash laners can leave the far outer tower on both sides of the APK map',()=>{
  const g=new Match(heroes[0])
  g.time=95
  for(const team of [0,1]){
    const u=g.heroes.find(h=>h.team===team&&h.hero.lane==='Clash Lane')
    const foe=g.heroes.find(h=>h.team!==team&&h.hero.lane==='Clash Lane')
    const outer=side=>g.defenses.find(d=>d.lane===0&&d.tier===3&&d.team===side)
    const home=outer(team),far=outer(1-team)
    const gap=far.range+.6
    Object.assign(u,{x:team?far.x:far.x-gap,y:team?far.y-gap:far.y,hp:u.max*.4})
    Object.assign(foe,{x:u.x,y:u.y,hp:foe.max})
    assert.ok(dist(u,home)>30&&dist(u,far)>far.range)
    assert.ok(regroup(g,u,foe)===home)
    assert.ok(u.regroupUntil>g.time)
    Object.assign(u,{x:50,y:50,regroupUntil:0})
    assert.equal(regroup(g,u,foe),undefined)
  }
})

test('after four minutes a marksman steps toward the back rank only between shots on a safe wave',()=>{
  for(const state of ['quiet','enemy','hidden','recent','tower','low','ready','other']){
    const {g,u,enemy,creep}=lane()
    g.time=300
    const front=creep(55,900),back=creep(61,1000)
    enemy.x=state==='enemy'||state==='hidden'?59:80
    for(const d of g.defenses)if(d.team===1)d.hp=0
    if(state==='tower'){
      const d=g.defenses.find(t=>t.team===1&&t.tier===3)
      Object.assign(d,{hp:d.max,x:64,y:50})
    }
    g.concealed=v=>state==='hidden'&&v===enemy
    if(state==='recent')u.heroCombat=299
    if(state==='low')u.hp=u.max*.5
    if(state==='other')back.lane=1
    u.next=state==='ready'?300:301
    const plan=lanePlan(g,u,front)
    if(state==='quiet'||state==='hidden'){
      assert.equal(plan.collect,back)
      assert.equal(plan.target,front)
      const before=dist(u,back)
      g.bot(u,1/30)
      assert.ok(dist(u,back)<before)
    }else assert.equal(plan?.collect,undefined,state)
  }
})

test('the roamer saves a safe wave for an approaching marksman and releases it on arrival',()=>{
  for(const team of [0,1]){
    const g=new Match(heroes[0])
    const ally=lane=>g.heroes.find(h=>h.team===team&&h.hero.lane===lane)
    const r=ally('Roaming'),carry=ally('Farm Lane')
    g.time=300
    Object.assign(r,{x:50,y:50,roam:{aura:'Guardian',tier:2},cd:[400,400,400],nextShop:400})
    Object.assign(carry,{x:39,y:50,face:{x:1,y:0},moving:true,gold:0})
    const m=Object.assign(g.add(1-team,'minion',{x:51,y:50},10,0,1),{lane:2,reward:{gold:100,xp:60}})
    assert.equal(lanePlan(g,r,m).wait,true)
    g.bot(r,1/30)
    assert.equal(r.attackAt,undefined)
    assert.equal(g.shots.length,0)
    carry.x=41
    assert.equal(lanePlan(g,r,m),undefined)
    g.bot(r,1/30)
    assert.equal(g.shots[0].v,m)
    g.hurt(r,m,500)
    assert.equal(carry.gold,150)
    assert.equal(carry.xp,72)
    assert.equal(g.roaming[team].drops.length,0)
  }
})

test('roamers keep clearing on danger, slow approaches, a change of direction or a missed rendezvous',()=>{
  for(const state of ['stopped','slow','retreat','turn','dead','timeout','enemy','tower','ally','low','no gear','elsewhere']){
    const {g,u,enemy,creep}=lane()
    const r=g.heroes.find(h=>!h.team&&h.hero.lane==='Roaming')
    const m=creep(55,500)
    g.time=300
    Object.assign(u,{x:38,y:50,moving:true,face:{x:1,y:0}})
    Object.assign(r,{x:53,y:50,roam:{tier:2}})
    enemy.x=80
    assert.equal(lanePlan(g,r,m)?.wait,true)
    if(state==='stopped')u.moving=false
    if(state==='slow')u.slow=301
    if(state==='retreat')u.retreat=true
    if(state==='turn')u.face.x=-1
    if(state==='dead')u.hp=0
    if(state==='timeout')g.time+=2
    if(state==='enemy')enemy.x=58
    if(state==='tower')Object.assign(g.defenses[1],{x:54,y:50})
    if(state==='ally')Object.assign(g.player,{x:54,y:50})
    if(state==='low')r.hp=r.max*.4
    if(state==='no gear')r.roam=null
    if(state==='elsewhere')u.lane=1
    assert.equal(lanePlan(g,r,m),undefined,state)
  }
})

test('both side lanes can use the next live tower after four minutes without running forward into a dive',()=>{
  for(const team of [0,1])for(const lane of [0,2]){
    const g=new Match(heroes[0])
    const u=g.heroes.find(h=>h.team===team&&h.lane===lane&&h.hero.lane!=='Jungle'&&h.hero.lane!=='Roaming')
    const v=g.heroes.find(h=>h.team!==team&&h.lane===lane)
    const [high,inner,outer]=g.defenses.filter(d=>d.team===team&&d.lane===lane)
    const dx=outer.x-inner.x,dy=outer.y-inner.y,length=Math.hypot(dx,dy)
    Object.assign(u,{x:inner.x+dx*11/length,y:inner.y+dy*11/length,hp:u.max*.4})
    Object.assign(v,{x:u.x+dx*3/length,y:u.y+dy*3/length})
    g.time=300
    assert.equal(regroup(g,u,v)?.tier,inner.tier)
    outer.hp=0
    assert.equal(regroup(g,u,v)?.tier,inner.tier)
    Object.assign(v,{x:inner.x,y:inner.y})
    assert.equal(regroup(g,u,v),undefined)
    Object.assign(u,{x:inner.x,y:inner.y,regroupUntil:0})
    inner.stun=g.time+1
    assert.equal(regroup(g,u,v)?.tier,high.tier)
    high.hp=0
    assert.equal(regroup(g,u,v),undefined)
    g.time+=2
    v.x=inner.x+dx*.8
    v.y=inner.y+dy*.8
    assert.equal(regroup(g,u,v)?.tier,inner.tier)
  }
})

test('roamers give a marksman outside sharing range a brief chance to finish the Falcon',()=>{
  for(const team of [0,1]){
    const g=new Match(heroes[0]),f=g.falcon
    const ally=lane=>g.heroes.find(h=>h.team===team&&h.hero.lane===lane)
    const r=ally('Roaming'),carry=ally('Farm Lane')
    g.time=44
    Object.assign(f,{x:50,y:50,hp:100})
    Object.assign(r,{x:52,y:50,roam:{tier:1},nextShop:100})
    Object.assign(carry,{x:42,y:50,gold:0})
    assert.equal(lanePlan(g,r,f),undefined)
    g.attack(carry,f)
    assert.equal(lanePlan(g,r,f),undefined)
    carry.x=39.9
    assert.equal(lanePlan(g,r,f).wait,true)
    g.bot(r,1/30)
    assert.equal(r.attackAt,undefined)
    g.hurt(carry,f,1000)
    assert.equal(carry.gold,74)
    assert.equal(carry.xp,86)
  }
})

test('a roamer continues the Falcon fight on danger, timeout or a change of plans',()=>{
  const g=new Match(heroes[0]),f=g.falcon,carry=g.heroes.find(h=>!h.team&&h.hero.lane==='Farm Lane')
  const r=g.heroes.find(h=>!h.team&&h.hero.lane==='Roaming'),enemy=g.heroes[5]
  g.time=45
  Object.assign(r,{x:50,y:50,roam:{tier:1}})
  Object.assign(f,{x:50,y:50,hp:225,aggro:carry})
  Object.assign(carry,{x:39.9,y:50,next:45.5})
  Object.assign(enemy,{x:55,y:50})
  assert.equal(lanePlan(g,r,f),undefined)
  enemy.hiddenUntil=50
  assert.equal(lanePlan(g,r,f).wait,true)
  for(const [actor,key,value] of [[carry,'retreat',true],[carry,'x',40],[carry,'hp',0],[r,'hp',100],[g,'time',46.51]]){
    const prior=actor[key]
    actor[key]=value
    assert.equal(lanePlan(g,r,f),undefined,key)
    actor[key]=prior
  }
  g.time=120
  Object.assign(enemy,enemy.spawn)
  carry.next=120.5
  assert.equal(lanePlan(g,r,f),undefined)
  f.life++
  assert.equal(lanePlan(g,r,f).wait,true)
})

test('a level one laner gives ground briefly when trailing under fire from several minions',()=>{
  for(const mode of ['wave','dead','hidden','stun','life','expired','far','winning','healthy','leveled','focus','backup','pair']){
    const {g,u,enemy,creep}=lane()
    const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===u.lane)
    Object.assign(tower,{x:33,y:50})
    u.hp=u.max*(mode==='healthy'?.6:.48)
    enemy.hp=enemy.max*(mode==='winning'?.4:.61)
    const a=creep(50,900),b=creep(51,900)
    for(const m of [a,b])m.retaliation={attacker:u,life:u.life,until:g.time+2}
    g.concealed=h=>mode==='hidden'&&h===b
    if(mode==='backup'||mode==='pair')Object.assign(g.heroes.find(h=>h.team===u.team&&h!==u),{x:48,y:50})
    if(mode==='pair')Object.assign(g.heroes[6],{x:54,y:50})
    if(mode==='dead')b.hp=0
    if(mode==='stun')b.stun=g.time+2
    if(mode==='life')b.retaliation.life--
    if(mode==='expired')b.retaliation.until=g.time
    if(mode==='far')b.x=53
    if(mode==='leveled')u.level=2
    if(mode==='focus')g.focusCall={target:enemy,life:enemy.life,until:g.time+2}
    if(mode!=='wave'){
      assert.equal(regroup(g,u,enemy),undefined,mode)
      continue
    }
    assert.equal(regroup(g,u,enemy),tower)
    b.retaliation=null
    g.time+=.5
    assert.equal(regroup(g,u,enemy),tower)
    g.time=u.regroupUntil
    assert.equal(regroup(g,u,enemy),undefined)
  }
})

test('a minion entering tower range cannot cancel a losing retreat while its hero stays outside',()=>{
  const {g,u,enemy,creep}=lane()
  const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===u.lane)
  Object.assign(tower,{x:40,y:50})
  Object.assign(u,{hp:u.max*.4,heroCombat:g.time})
  const m=creep(48,1000)
  assert.equal(g.target(u,14),m)
  assert.equal(regroup(g,u,m),tower)
  assert.ok(u.regroupUntil>g.time)
  assert.equal(regroup(g,u,m),tower)
  u.x=47
  assert.equal(regroup(g,u,m),undefined)
  u.x=49
  enemy.x=tower.x+tower.range-.5
  assert.equal(regroup(g,u,m),undefined)
  enemy.x=55
  g.concealed=v=>v===enemy
  assert.equal(regroup(g,u,m),undefined)
})

test('the marksman steps into Falcon sharing range between attacks and gets the reward on a support finish',()=>{
  for(const team of [0,1]){
    const g=new Match(heroes[0]),f=g.falcon
    const ally=lane=>g.heroes.find(h=>h.team===team&&h.hero.lane===lane)
    const r=ally('Roaming'),u=ally('Farm Lane')
    g.time=44
    g.wave=Infinity
    Object.assign(f,{x:52.2,y:47,hp:2000,spawn:{x:52.2,y:47},busy:47})
    Object.assign(r,{x:49,y:47,roam:{tier:1}})
    Object.assign(u,{x:44.2,y:47,gold:0,nextShop:100,cd:[99,99,99]})
    const think=g.bot.bind(g)
    g.bot=(h,dt)=>{if(h===u)think(h,dt)}
    g.defend=g.playerActions=()=>{}
    g.attack(u,f)
    assert.equal(lanePlan(g,u,f),undefined)
    const contact=u.swingMotion.contact
    // Simulate a displacement just beyond the collection boundary.
    for(let i=0;i<30;i++){
      if(g.time<contact&&g.time+1/30>=contact)u.x=42
      g.tick(1/30)
      if(g.time<contact)assert.equal(u.x,44.2)
      if(dist(u,f)<=10&&f.hp<2000)break
    }
    assert.ok(f.hp<2000)
    assert.ok(dist(u,f)<=10,u.hero.name)
    const before=u.gold,xp=u.xp
    g.hurt(r,f,1e4)
    assert.equal(u.gold-before,74)
    assert.equal(u.xp-xp,86)
  }
})

test('Falcon sharing movement respects danger, visibility, windup and the next available attack',()=>{
  const {g,u,enemy}=lane(),f=g.falcon
  const r=g.heroes.find(h=>h.team===u.team&&h.hero.lane==='Roaming')
  Object.assign(f,{x:50,y:47,hp:1000})
  Object.assign(r,{x:50,y:47})
  Object.assign(u,{x:39.9,y:47,next:81,action:'Atk1'})
  enemy.x=80
  g.concealed=h=>!!h.hidden
  assert.equal(lanePlan(g,u,f).collect,f)
  for(const [h,k,value] of [[enemy,'x',54],[f,'hidden',true],[r,'x',78],[u,'x',40],
    [u,'next',79],[u,'hp',1],[u,'heroCombat',79],[u,'swingMotion',{contact:81}],
    [u,'swingMotion',{strafe:0}],[f,'impact',{hit:false}],[u,'action','Spell1']]){
    const previous=h[k]
    h[k]=value
    assert.equal(lanePlan(g,u,f),undefined,k)
    h[k]=previous
  }
})

test('a marksman joins the allied Falcon clear when a defender is out of reach under tower',()=>{
  const {g,u,enemy,creep}=lane(),f=g.falcon
  const support=g.heroes.find(h=>h.team===u.team&&h.hero.lane==='Roaming')
  const tower=g.defenses.find(d=>d.team===enemy.team&&d.lane===2&&d.tier===3)
  for(const d of g.defenses)if(d.team===enemy.team&&d!==tower)d.hp=0
  Object.assign(tower,{x:61,y:50})
  Object.assign(enemy,{x:60,y:50})
  Object.assign(support,{x:43,y:50,roam:{tier:1}})
  Object.assign(f,{x:37,y:50,hp:2000,aggro:support})
  g.concealed=h=>!!h.hidden
  assert.equal(g.target(u,14),enemy)
  assert.equal(lanePlan(g,u,enemy).collect,f)
  const m=creep(56,400)
  assert.equal(lanePlan(g,u,enemy).target,m)
  m.hidden=true
  for(const [h,k,value] of [[f,'hidden',true],[f,'aggro',enemy],[support,'retreat',true],
    [tower,'stun',90],[tower,'hp',0],[u,'hp',10],[enemy,'x',56],[f,'impact',{hit:false}]]){
    const previous=h[k]
    h[k]=value
    assert.notEqual(lanePlan(g,u,enemy)?.target,f,k)
    h[k]=previous
  }
  g.focusCall={target:enemy,life:enemy.life,until:90}
  assert.equal(lanePlan(g,u,enemy),undefined)
  g.focusCall=null
  for(let i=0;i<60&&dist(u,f)>10;i++){
    g.bot(u,1/30)
    g.time+=1/30
  }
  assert.ok(dist(u,f)<=10)
  const before=u.gold,xp=u.xp
  g.hurt(support,f,1e4)
  assert.equal(u.gold-before,76)
  assert.equal(u.xp-xp,94)
})

test('regrouping laners keep a visible wave in XP range from inside tower cover',()=>{
  for(const mode of ['safe','incoming','enemy','fog','disabled','exposed','recent hit','low hp','late','outside']){
    const {g,u,enemy,creep}=lane()
    const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===u.lane)
    Object.assign(tower,{x:mode==='exposed'?39:41,y:50})
    enemy.x=mode==='enemy'?60:70
    const m=creep(mode==='outside'?59.2:58.9,100)
    g.concealed=h=>h===m&&mode==='fog'
    if(mode==='late')g.time=240
    Object.assign(u,{hp:u.max*(mode==='low hp'?.38:.52),regroupUntil:g.time+3,
      lastFight:g.time-(mode==='recent hit'?.2:2),recoveryReady:g.time+10})
    if(mode==='incoming')g.shots.push({v:u,life:u.life,u:enemy,damage:100})
    if(mode==='disabled'){
      tower.stun=g.time+1
      assert.equal(holdWaveShare(g,u,tower),false)
      continue
    }
    const before=u.x
    g.bot(u,1/30)
    if(mode!=='safe'){
      assert.ok(u.x<before,mode)
      continue
    }
    assert.equal(u.x,before)
    const ally=g.add(u.team,'minion',{x:58,y:50},1000,60,2)
    const xp=u.xp
    g.hurt(ally,m,2000)
    assert.equal(u.xp-xp,48)
    g.bot(u,1/30)
    assert.ok(u.x<before)
  }
})

test('a bot can fire on the same deadline as a held player attack',()=>{
  for(const delay of [0,1e-13,.001]){
    const {g,u,enemy}=lane()
    g.concealed=()=>false
    u.next=g.time+delay
    g.bot(u,1/30)
    assert.equal(g.shots.some(s=>s.u===u&&s.v===enemy),delay<.001)
  }
})
