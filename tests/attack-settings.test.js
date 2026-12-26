import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function duel(settings={}){
  const g=new Match(heroes[0],settings),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:52,y:50})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  return {g,p,e}
}

test('a portrait tap orders one basic attack, while a lock alone only selects',()=>{
  const {g,p,e}=duel({target:'near',autoAttack:false})
  const closer=g.add(1,'minion',{x:50.1,y:50},5000,5,2)
  g.input.hover=closer
  assert.ok(g.lockHero(e))
  g.tick(1/30)
  assert.equal(p.attackAt,undefined)
  assert.equal(g.tapPortrait(e),false)
  assert.equal(g.lockedHero(),null)
  assert.ok(g.tapPortrait(e))
  g.tick(1/30)
  assert.equal(p.lastStrike.target,e)
  assert.equal(p.lastStrike.mode,'basic')
  assert.equal(g.lockedHero(),e)
  const at=p.attackAt
  for(let i=0;i<75;i++)g.tick(1/30)
  assert.equal(p.attackAt,at)
})

test('a queued portrait strike follows its original lock and life or expires',()=>{
  for(const event of ['switch','deselect','life','death','hide','away','stun','auto','press','stop','disable']){
    const {g,p,e}=duel({target:'near',autoAttack:false})
    const other=Object.assign(g.heroes[6],{x:51,y:50})
    p.next=.14
    assert.ok(g.tapPortrait(e))
    g.tick(1/30)
    assert.equal(g.input.bufferedAttack?.target,e)
    if(event==='switch')assert.ok(g.tapPortrait(other))
    if(event==='deselect')g.tapPortrait(e)
    if(event==='life')e.life++
    if(event==='death')e.hp=0
    if(event==='hide')e.hiddenUntil=10
    if(event==='away')e.x=56
    if(event==='stun')p.stun=.2
    if(event==='auto')g.settings.autoAttack=true
    if(event==='press')g.input.attack=g.input.attackPressed=true
    if(event==='stop')g.stopAttacks()
    if(event==='disable')g.settings.portraits=false
    for(let i=0;i<8;i++)g.tick(1/30)
    assert.equal(g.input.bufferedAttack,null,event)
    if(event==='switch')assert.equal(p.lastStrike.target,other)
    else if(event==='auto'||event==='press')assert.equal(p.lastStrike.target,e)
    else assert.equal(p.attackAt,undefined,event)
  }
})

test('an out-of-reach or unready portrait locks without a delayed attack or chase',()=>{
  for(const state of ['away','recovery','recall','precision','skill']){
    const {g,p,e}=duel({chase:'long'})
    if(state==='away')e.x=56
    if(state==='recovery')p.next=.3
    if(state==='recall')p.recall=5
    if(state==='precision')g.input.precision={}
    if(state==='skill')g.input.preview={x:1,y:0}
    assert.equal(g.tapPortrait(e),false,state)
    assert.equal(g.lockedHero(),e)
    assert.ok(!g.input.bufferedAttack)
    assert.ok(!g.input.order)
    Object.assign(g.input,{preview:null,precision:null})
    e.x=52
    for(let i=0;i<15;i++)g.tick(1/30)
    assert.equal(p.attackAt,undefined,state)
    assert.equal(p.x,50)
  }
})

test('idle attacks are optional, pause on Stop, and resume with an attack command',()=>{
  const {g,p,e}=duel()
  g.tick(.05)
  assert.equal(p.attackAt,undefined)
  g.settings.autoAttack=true
  g.tick(.05)
  assert.equal(g.input.focus,e)
  const first=p.attackAt
  g.stopAttacks()
  g.time+=2;g.tick(.05)
  assert.equal(p.attackAt,first)
  g.input.attack=true;g.tick(.05)
  assert.ok(p.attackAt>first)
  g.input.attack=false;g.time+=2;g.tick(.05)
  assert.equal(p.attackAt,g.time)
})

test('auto attacks respect movement, casting, recall, concealment and portrait locks',()=>{
  const {g,p,e}=duel({autoAttack:true})
  g.input.move.x=1;g.tick(.05)
  g.input.move.x=0;g.input.preview={x:1,y:0};g.tick(.05)
  g.input.preview=null;p.recall=10;g.tick(.05)
  assert.equal(p.recall,10)
  p.recall=0;p.hiddenUntil=10;g.tick(.05)
  p.hiddenUntil=0;p.fade=10;g.tick(.05)
  p.fade=0;Object.assign(p,{x:43,y:43});Object.assign(e,{x:44,y:43});g.tick(.05)
  assert.equal(p.attackAt,undefined)
  Object.assign(p,{x:50,y:50});Object.assign(e,{x:55,y:50})
  g.add(1,'minion',p,1000,5,1)
  assert.ok(g.lockHero(e))
  g.tick(.05)
  assert.equal(p.attackAt,undefined)
  e.x=52;g.tick(.05)
  assert.equal(g.input.focus,e)
})

test('automatic targeting ignores hover and leaves neutral camps alone',()=>{
  const {g,p,e}=duel({autoAttack:true})
  const monster=g.units.find(u=>u.buff)
  Object.assign(monster,{x:51,y:50,hp:monster.max})
  g.input.hover=monster
  assert.equal(g.attackTarget(3,true),e)
  e.hp=0
  assert.equal(g.attackTarget(3,true),null)
  monster.aggro=p
  assert.equal(g.attackTarget(3,true),monster)
})

function coveredDuel(kind){
  const {g,p,e}=duel({autoAttack:true,target:'near'})
  // Use live defense acquisition while the two heroes stay in position.
  delete g.defend
  const defense=kind==='base'?g.bases[1]:g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  Object.assign(defense,{x:56,y:50})
  const cover=g.add(0,'minion',{x:51,y:50},5000,1,1)
  g.defend(defense)
  assert.equal(defense.focus,cover)
  return {g,p,e,defense,cover}
}

test('idle and attack-move preserve minion cover until an explicit chase targets the defender',()=>{
  for(const kind of ['tower','base']){
    const {g,p,e,defense,cover}=coveredDuel(kind)
    g.tick(1/30)
    assert.equal(p.attackAt,undefined,kind)
    assert.ok(g.lockHero(e))
    g.order({x:54,y:50},null,false,true)
    assert.equal(g.attackMoveScan().target,null)
    g.tick(1/30)
    assert.ok(p.x>50)
    assert.equal(p.attackAt,undefined)
    assert.equal(defense.focus,cover)
    g.order(null,e)
    for(let i=0;i<10;i++)g.tick(1/30)
    assert.equal(p.lastStrike.target,e)
    assert.ok(e.hp<e.max)
    assert.equal(defense.focus,p)
  }
})

test('a melee swing through a minion needs a manual press when it would draw tower fire',()=>{
  const {g,p,e,defense,cover}=coveredDuel('tower')
  const minion=g.add(1,'minion',{x:52,y:50},1000,1,1)
  e.y=51
  assert.ok(g.lockTarget(minion))
  assert.equal(g.attackMoveScan().target,null)
  g.tick(1/30)
  assert.equal(p.attackAt,undefined)
  assert.equal(defense.focus,cover)
  Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'minion'})
  g.tick(1/30)
  assert.equal(p.lastStrike.target,minion)
  g.input.attack=false
  for(let i=0;i<9;i++)g.tick(1/30)
  assert.ok(minion.hp<minion.max&&e.hp<e.max)
  assert.equal(defense.focus,p)
})

test('automatic attacks can still farm a minion when the swing misses the defender',()=>{
  const {g,p,e,defense,cover}=coveredDuel('tower')
  const safe=g.add(1,'minion',{x:47.5,y:50},1000,1,1)
  assert.equal(g.attackMoveScan().target,safe)
  for(let i=0;i<10;i++)g.tick(1/30)
  assert.equal(p.lastStrike.target,safe)
  assert.ok(safe.hp<safe.max)
  assert.equal(e.hp,e.max)
  assert.equal(defense.focus,cover)
})

test('chase follows only a held attack, respects target class and stops when steering',()=>{
  const {g,p,e}=duel({chase:'close'})
  e.x=56
  g.input.attack=true;g.tick(.05)
  assert.equal(p.x,50)
  g.settings.chase='long';g.input.attackMode='minion';g.tick(.05)
  assert.equal(p.x,50)
  g.input.attackMode='basic';g.tick(.05)
  assert.equal(g.input.focus,e)
  const x=p.x
  assert.ok(x>50)
  g.input.attack=false;g.tick(.05)
  assert.equal(p.x,x)
  g.input.attack=true;g.input.move.x=-1;g.tick(.05)
  assert.ok(p.x<x)
  g.input.move.x=0;e.x=54;g.settings.chase='close'
  for(let i=0;i<12;i++)g.tick(.05)
  assert.ok(p.attackAt>0)
  assert.ok(p.x<51.5)
})

test('a precise camp lock waits for a manual attack or aggression against the player',()=>{
  const {g,p,e}=duel({autoAttack:true})
  const camp=g.camps[0]
  Object.assign(camp,{x:52,y:50,hp:camp.max,aggro:null})
  assert.ok(g.lockTarget(camp))
  g.playerActions(1/30)
  assert.equal(p.attackAt,undefined)
  assert.equal(g.lockedTarget(),camp)
  assert.equal(g.attackTarget(),camp)
  camp.aggro=e
  assert.equal(g.attackTarget(3,true),null)
  camp.aggro=p
  assert.equal(g.attackTarget(3,true),camp)
  camp.aggro=null
  g.input.attack=true
  g.playerActions(1/30)
  assert.equal(p.lastStrike.target,camp)
})

test('moving chase uses one movement step, starts a swing at the edge and returns steering after release',()=>{
  for(const x of [-1,1]){
    const {g,p,e}=duel({chase:'close',chaseWhenMove:true})
    e.x=54.5
    g.input.move.x=x
    g.input.attack=true
    const dt=1/30,start=p.x
    g.tick(dt)
    assert.equal(g.input.focus,e)
    assert.ok(Math.abs(p.x-start-g.walkSpeed(p)*dt)<1e-8)
    for(let i=0;i<20&&!p.attackAt;i++)g.tick(dt)
    assert.equal(p.lastStrike.target,e)
    assert.ok(e.x-p.x<=g.attackReach())
    const at=p.x
    g.input.attack=false
    for(let i=0;i<15;i++)g.tick(dt)
    assert.ok((p.x-at)*x>0)
    assert.ok(e.hp<e.max)
  }
})

test('attack-move checks the final step before finishing or switching to a queued walk',()=>{
  for(const id of [166,169])for(const queued of [false,true]){
    const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false}),p=g.player,e=g.heroes[5]
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    Object.assign(p,{x:50,y:50})
    const goal={x:51,y:50},end={x:50,y:50}
    Object.assign(e,{x:goal.x+g.attackReach()-.005,y:50,revealed:10,hp:1})
    g.order(goal,null,false,true)
    if(queued)g.order(end,null,true)
    for(let i=0;i<30&&!p.attackAt;i++)g.tick(1/30)
    assert.ok(p.lastStrike?.target===e)
    assert.equal(p.x,goal.x)
    assert.ok(g.input.order?.attackMove)
    for(let i=0;i<90&&g.input.order;i++)g.tick(1/30)
    assert.equal(e.hp,0)
    assert.equal(g.input.order,null)
    assert.equal(p.x,queued?end.x:goal.x)
  }
})

test('moving chase yields to skill aim, target restrictions, concealment and attack recovery',()=>{
  for(const reason of ['aim','preview','tower','far','off','hidden','recovery','idle','precision']){
    const {g,p,e}=duel({chase:'close',chaseWhenMove:true,autoAttack:true})
    e.x=reason==='far'?56:54
    g.input.move.x=-1
    g.input.attack=reason!=='idle'
    if(reason==='aim')g.input.aiming=true
    if(reason==='preview')g.input.preview={x:1,y:0}
    if(reason==='tower')g.input.attackMode='tower'
    if(reason==='off')g.settings.chase='off'
    if(reason==='hidden')e.hiddenUntil=2
    if(reason==='recovery')p.next=1
    if(reason==='precision')g.input.precision=true
    g.tick(1/30)
    assert.ok(p.x<50,reason)
    assert.equal(p.attackAt,undefined,reason)
  }
})

test('Last Hit during precision aim keeps steering and never chases or substitutes a hero',()=>{
  for(const moving of [false,true])for(const reason of ['death','range','untargetable']){
    const {g,p,e}=duel({chase:'long',chaseWhenMove:true,autoAttack:true})
    const m=g.add(1,'minion',{x:50+g.attackReach()+1,y:50},2000,10,1)
    m.stun=10
    Object.assign(g.input,{precision:{target:e},attack:true,attackMode:'minion',attackPressed:true})
    if(moving)g.input.move.x=-1
    g.tick(1/30)
    assert.ok(moving?p.x<50:p.x===50)
    assert.equal(p.attackAt,undefined)
    assert.equal(g.input.focus,null)
    Object.assign(m,{x:p.x+1,y:p.y})
    g.input.attackPressed=true
    p.next=g.time+.12
    g.tick(1/30)
    assert.equal(g.input.bufferedAttack?.target,m)
    if(reason==='death')m.hp=0
    if(reason==='range')m.x+=g.attackReach()
    if(reason==='untargetable')m.untargetableUntil=1
    Object.assign(g.input,{attack:false,attackMode:null})
    p.next=0
    g.tick(1/30)
    assert.ok(!g.input.bufferedAttack)
    assert.equal(p.attackAt,undefined)
  }
})

test('moving chase keeps portrait locks and uses the minion button independently',()=>{
  const {g,p,e}=duel({chase:'long',chaseWhenMove:true})
  e.x=56
  const m=g.add(1,'minion',{x:50,y:54},2000,10,1)
  g.input.move.x=-1
  g.input.attack=true
  assert.ok(g.lockHero(e))
  g.tick(1/30)
  assert.ok(p.x>50)
  assert.equal(g.input.focus,e)
  g.input.attackMode='minion'
  g.tick(1/30)
  assert.equal(g.input.focus,m)
  assert.ok(p.y>50)
  assert.equal(g.lockedHero(),e)
})

test('automatic follow-up stays on the tapped enemy across windups until a new command',()=>{
  const {g,p,e}=duel({autoAttack:true,target:'absolute'})
  Object.assign(e,{revealed:100,hp:2000})
  const next=Object.assign(g.heroes[6],{x:51,y:50,hp:500,revealed:100})
  Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true,hover:e})
  g.tick(.05)
  assert.ok(p.lastStrike?.target===e)
  Object.assign(g.input,{attack:false,attackMode:null,hover:next})
  g.time+=2;g.tick(.05)
  assert.ok(g.input.focus===e)
  assert.ok(p.lastStrike.target===e)
  g.input.move.y=1;g.tick(.05)
  assert.equal(g.input.autoTarget,null)
  g.input.move.y=0;g.time+=2;g.tick(.05)
  assert.ok(g.input.focus===next)
  assert.equal(g.input.autoTarget,null)
})

test('a short command during stun clears the automatic preference without clearing a manual lock',()=>{
  for(const command of ['move','attack','minion','none','locked']){
    const {g,p,e}=duel({autoAttack:true,target:'absolute'})
    const tick=()=>g.tick(1/30)
    Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true,hover:e})
    tick()
    const first=p.attackAt
    Object.assign(g.input,{attack:false,attackMode:null,hover:null})
    for(let n=0;n<18;n++)tick()
    assert.equal(g.input.autoTarget?.target,e)
    const next=Object.assign(g.heroes[6],{x:48,y:50,hp:500})
    e.invulnerable=g.time+2
    p.stun=g.time+.2
    if(command==='locked')assert.ok(g.lockHero(e))
    if(command==='move'||command==='locked')g.input.move.x=1
    if(command==='attack'||command==='minion')
      Object.assign(g.input,{attack:true,attackPressed:true,attackMode:command==='attack'?'basic':'minion',hover:next})
    tick()
    assert.equal(p.x,50)
    assert.ok(!g.input.bufferedAttack)
    g.input.move.x=0
    Object.assign(g.input,{attack:false,attackMode:null,hover:null})
    for(let n=0;n<30&&p.attackAt===first;n++)tick()
    if(command==='none'||command==='locked'){
      assert.equal(p.attackAt,first)
      assert.equal(command==='locked'?g.lockedHero():g.input.autoTarget?.target,e)
    }else{
      assert.equal(g.input.autoTarget,null,command)
      assert.equal(p.lastStrike?.target,next,command)
    }
  }
})

test('automatic follow-up drops stale targets and never adopts an auxiliary attack',()=>{
  for(const change of ['lock','stop','range','life','hidden','off','aim','minion','death']){
    const {g,p,e}=duel({autoAttack:true})
    if(change==='minion')g.add(1,'minion',{x:51,y:50},1200,1,1)
    Object.assign(g.input,{attack:true,attackMode:change==='minion'?'minion':'basic',attackPressed:true})
    g.tick(.05)
    assert.ok(p.lastStrike)
    if(change!=='minion')assert.ok(g.input.autoTarget?.target===e)
    g.input.attack=false
    if(change==='stop')g.stopAttacks()
    if(change==='lock')g.lockHero(e)
    if(change==='range')e.x=79
    if(change==='life')e.life++
    if(change==='hidden')e.hiddenUntil=1
    if(change==='off')g.settings.autoAttack=false
    if(change==='aim')g.input.aiming=true
    if(change==='death')p.hp=0
    g.tick(.05)
    assert.ok(!g.input.autoTarget,change)
  }
})

test('health bar taps select the touched hero for one strike while steering, independently of portraits',()=>{
  const {g,p,e}=duel({portraits:false,autoAttack:false,target:'near'})
  const closer=g.add(1,'minion',{x:50.1,y:50},5000,5,2)
  assert.equal(g.tapHero(e,'bar'),false)
  assert.equal(g.lockedTarget(),null)
  g.settings.tapHealthBars=true
  for(const invalid of [closer,g.heroes[1],p])assert.equal(g.tapHero(invalid,'bar'),false)
  assert.equal(g.lockedTarget(),null)
  g.input.move={x:0,y:-1}
  assert.ok(g.tapHero(e,'bar'))
  g.tick(1/30)
  assert.equal(p.lastStrike.target,e)
  assert.ok(p.y<50)
  const at=p.attackAt
  g.input.move={x:0,y:0}
  for(let i=0;i<75;i++)g.tick(1/30)
  assert.equal(p.attackAt,at)
  assert.equal(g.lockedTarget(),e)
  assert.equal(g.tapHero(e,'bar'),false)
  assert.equal(g.lockedTarget(),null)
})

test('health bar locks stay in range and cannot redirect a lost or disabled target to another unit',()=>{
  for(const lost of ['disabled','dead','range','hidden','respawn']){
    const {g,p,e}=duel({tapHealthBars:true,autoAttack:false,chase:'long'})
    Object.assign(g.heroes[6],{x:51,y:50})
    e.x=60
    assert.equal(g.tapHero(e,'bar'),false)
    assert.equal(g.lockedHero(),e)
    assert.ok(!g.input.bufferedAttack&&!g.input.order)
    g.lockTarget(null)
    e.x=52
    assert.ok(g.tapHero(e,'bar'))
    if(lost==='disabled')g.settings.tapHealthBars=false
    if(lost==='dead')e.hp=0
    if(lost==='range')e.x=68
    if(lost==='hidden')e.hiddenUntil=10
    if(lost==='respawn')e.life++
    g.tick(1/30)
    assert.equal(g.lockedTarget(),null,lost)
    assert.equal(p.lastStrike,undefined,lost)
    assert.equal(p.x,50,lost)
  }
})
