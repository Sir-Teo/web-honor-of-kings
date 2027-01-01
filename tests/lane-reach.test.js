import test from 'node:test'
import assert from 'node:assert/strict'
import {chargeStrikeGuide} from '../web/charge-aim.js'
import {attackTiming} from '../web/attack-timing.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {lastHitGuide} from '../web/attack-hints.js'
import {staffGuide} from '../web/wukong.js'
import {tempestGuide} from '../web/kaizer.js'
import {laneDashGuide,lastHitHint,laneContacts} from '../web/lane-impact.js'
const hero=id=>heroes.find(h=>h.id===id)
function lane(id=166,d){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(152))
  const u=g.player
  g.time=60
  g.wave=Infinity
  g.defend=()=>{}
  g.bot=(v,dt)=>{if(v.kind==='minion')Match.prototype.bot.call(g,v,dt)}
  Object.assign(u,{x:50,y:50,nextShop:100,revealed:100})
  const creep=(x,hp=45,team=1)=>Object.assign(g.add(team,'minion',{x,y:50},800,10,1.5),{
    hp,speed:team?3.5:0,lane:1,skin:'warrior'+team,moving:!!team,reward:{gold:42,xp:40}
  })
  const m=creep(50+(d??u.range-.03)),ally=creep(m.x+5,800,0)
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const press=()=>{
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'minion'})
    step()
    g.input.attack=false
    g.input.attackMode=null
  }
  const guide=()=>lastHitGuide(g,g.attackReach(),new Map())
  return {g,u,m,ally,creep,step,press,guide}
}

const melee=[166,105,117,123,129,153,167,193,114,538]
for(const id of melee){
  test(hero(id).name+' checks the moving minion at melee contact before its next step',()=>{
    const {g,u,m,ally,guide,step,press}=lane(id)
    u.y=m.y=ally.y=47
    m.speed=6.3
    const delay=laneContacts(g,u,m,u.range).at[0],x=m.x
    const hint=guide()
    assert.equal(hint?.escaping,m)
    assert.equal(lastHitHint(g,m),false)
    assert.equal(m.x,x)
    assert.equal(g.auxiliaryTarget('minion'),m)
    press()
    assert.ok(g.shots.some(s=>s.u===u&&s.v===m))
    step(delay-1)
    assert.deepEqual(hint.point,{x:m.x,y:m.y})
    step()
    assert.equal(m.hp,45)
    assert.ok(!g.shots.some(s=>s.u===u))
  })
}

test('the same swing lands if the target stops or the player closes the gap',()=>{
  for(const change of ['step','stun','near','turn']){
    const {g,m,ally,press,step,guide}=lane()
    m.speed=6.3
    if(change==='step')g.input.move.x=1
    if(change==='stun')m.stun=g.time+.2
    if(change==='near')m.x-=.1
    if(change==='turn')ally.hp=0
    const hint=guide()
    assert.equal(hint?.unit,m,change)
    assert.equal(hint.gold,63)
    assert.equal(lastHitHint(g,m),true)
    press()
    step(6)
    assert.equal(m.hp,0,change)
    assert.ok(g.fx.some(f=>f.lastHit&&f.text==='+63g'))
  }
})

test('a visible alternative gets the helmet and the live tap unless the cursor pins the runner',()=>{
  for(const manual of [true,false]){
    const {g,m,creep,guide,press,step}=lane()
    m.speed=6.3
    const other=creep(48,52)
    if(manual)g.input.hover=m
    const hint=guide()
    assert.equal(manual?hint?.escaping:hint?.unit,manual?m:other)
    press()
    assert.equal(g.input.focus,manual?m:other)
    step(6)
    assert.equal(other.hp,manual?52:0)
    assert.equal(m.hp,45)
  }
})

test('a queue can lose range before windup, miss at contact or finish at the edge',()=>{
  for(const [d,canceled,miss] of [[2,true,true],[1.94,false,true],[1.89,false,false]]){
    const {g,u,m,guide,press,step}=lane(166,d)
    m.speed=6.3
    u.next=60.14
    const hint=guide()
    assert.equal(miss?hint?.escaping:hint?.unit,m)
    press()
    assert.equal(g.input.bufferedAttack?.target,m)
    const timing=attackTiming(g)
    assert.equal(timing.phase,'queued')
    assert.equal(timing.risk,miss?'Minion leaving range':undefined)
    g.settings.lastHitHints=false
    assert.equal(attackTiming(g).description,'Last Hit queued')
    step(4)
    assert.equal(g.shots.some(s=>s.u===u),!canceled)
    step(6)
    assert.equal(m.hp,miss?45:0)
  }
})

test('no countdown for an escaping target, and no warning for a nonlethal or ranged hit',()=>{
  const {g,u,m,guide}=lane()
  u.next=60.7
  assert.equal(guide()?.escaping,m)
  m.hp=m.max
  assert.equal(guide(),undefined)
  u.next=0
  assert.equal(guide(),undefined)
  const archer=lane(112,3.17)
  assert.equal(archer.guide()?.unit,archer.m)
})

test('the preview shares a draw but steering changes on the same tick take effect immediately',()=>{
  const {g,u,m}=lane()
  m.speed=6.3
  const cache=new Map()
  assert.equal(lastHitHint(g,m,cache),false)
  const original=g.attackReach
  g.attackReach=()=>{throw Error('Recomputed cached movement')}
  assert.equal(lastHitGuide(g,u.range,cache)?.escaping,m)
  g.attackReach=original
  g.input.move.x=1
  assert.equal(lastHitGuide(g,u.range)?.unit,m)
})

test('a fresh reservation survives a retreat when the troop catches up on that same tick',()=>{
  const {g,u,m,ally,press,guide,step}=lane(166,2.73)
  ally.hp=0
  u.next=g.time+2/30
  g.input.move.x=-1
  assert.equal(guide()?.unit,m)
  press()
  assert.equal(g.input.bufferedAttack?.target,m)
  assert.equal(attackTiming(g).risk,undefined)
  step(7)
  assert.equal(m.hp,0)
})

test('Ying can keep up during her thrust or step out of a finishing hit',()=>{
  for(const direction of [-1,1]){
    const {g,u,m,guide,press,step}=lane(538,3.25)
    m.speed=direction>0?4.95:3.5
    g.input.move.x=direction
    const hint=guide()
    assert.equal(direction>0?hint?.unit:hint?.stop,m)
    const delay=laneContacts(g,u,m,3.25).at[0]
    press()
    step(delay)
    assert.equal(m.hp,direction>0?0:45)
  }
})

test('a concealed minion cannot become the alternate target',()=>{
  const {g,m,creep,guide}=lane()
  m.speed=6.3
  const other=creep(48,52)
  const concealed=g.concealed.bind(g)
  g.concealed=(v,...args)=>v===other||concealed(v,...args)
  assert.equal(guide()?.escaping,m)
  assert.equal(g.auxiliaryTarget('minion'),m)
})

// A longer differential check for changes to wave AI, attack speed,
// reservation order or steering. Compare the actual tap with its HUD cue.
if(process.env.LANE_SWEEP==='1')test('melee last hits agree with combat across 2,520 moving encounters',()=>{
  for(const id of melee)for(const approaching of [false,true]){
    for(const margin of [.001,.07,.12,.25,.45,.65,.9])for(const delay of [0,2,5]){
      for(const speed of [3.5,4.95])for(const move of [1,0,-1]){
        const {g,u,m,ally,step,press,guide}=lane(id)
        if(approaching)ally.hp=0
        m.x=u.x+u.range-margin
        m.speed=speed
        u.next=g.time+delay/30
        g.input.move.x=move
        const ready=!!guide()?.gold
        const contact=laneContacts(g,u,m,u.range-margin).at[0]
        press()
        step(contact+Math.max(0,delay-1))
        assert.equal(ready,!m.hp,JSON.stringify({id,approaching,margin,delay,speed,move}))
      }
    }
  }
})

test('charged Last Hit follows the wave through windup, dash and sword contact',()=>{
  const full=process.env.LANE_SWEEP==='1'
  const gaps=full?[1,2,3.5,4.5,5,5.2,5.5,5.8,5.93,6]:[1,5,5.8]
  for(const y of [47,50])for(const approaching of full?[false,true]:[false]){
    for(const d of gaps)for(const delay of full?[0,2,4,5]:[0,5]){
      for(const speed of full?[3.5,4.95,9]:[3.5,9])for(const move of [-1,0,1]){
        const {g,u,m,ally,step,press,guide}=lane(166,d)
        u.y=m.y=ally.y=y
        if(approaching)ally.hp=0
        m.speed=speed
        Object.assign(u,{charge:63,next:g.time+delay/30})
        g.input.move.x=move
        const state=()=>[u.x,u.y,u.charge,u.swing,m.x,m.y,m.hp,ally.x,g.seed]
        const saved=state(),hint=guide(),white=lastHitHint(g,m)
        assert.deepEqual(state(),saved)
        const key=[y,approaching,d,delay,speed,move].join(' ')
        assert.equal(!!hint?.gold,white,key)
        press()
        step(Math.max(0,delay-1)+9)
        assert.equal(white,!m.hp,key)
      }
    }
  }
})

test('a queued charge keeps its landing on the marching soldier or drops the arrow if it escapes',()=>{
  for(const d of [5.5,5.8]){
    const {g,u,m,ally,press,step}=lane(166,d)
    u.y=m.y=ally.y=47
    Object.assign(u,{charge:63,next:g.time+.14})
    press()
    assert.equal(g.input.bufferedAttack.target,m)
    const plan=chargeStrikeGuide(g,new Set())
    if(d===5.8){
      assert.equal(attackTiming(g).risk,'Minion leaving range')
      assert.ok(!plan)
      step(5)
      assert.ok(!g.input.bufferedAttack&&u.charge>g.time)
    }else{
      assert.ok(plan.point.x>m.x)
      step(4)
      assert.deepEqual(u.chargeDash.to,plan.landing)
      step(9)
      assert.equal(m.hp,0)
    }
  }
})

function spearLane(n,d,hp,dir,delay=0){
  const scene=lane(538,d)
  const {g,u,m,ally}=scene
  u.y=m.y=ally.y=47
  Object.assign(u,{stacks:n,willUntil:66,next:g.time+delay/30})
  m.hp=hp
  g.input.move.x=dir
  let killer
  const hurt=g.hurt.bind(g)
  g.hurt=(a,b,...args)=>{
    const alive=b.hp
    const result=hurt(a,b,...args)
    if(b===m&&alive&&!m.hp)killer=a
    return result
  }
  return {...scene,foe:g.heroes[1],finish:()=>{
    scene.press()
    scene.step(46)
    return killer
  }}
}

test('Spear Will rewards and health bars follow individual moving passes through recovery and ice slows',()=>{
  const full=process.env.LANE_SWEEP==='1'
  for(const n of [1,2,3])for(const ice of [true,false])
    for(const offset of full?[.1,.5,1,2]:[.1,2])for(const delay of full?[0,4]:[0])
      for(const dir of full?[-1,0,1]:[-1,1])for(const hp of full?[45,175,300,445]:[175,445]){
        const d=[0,3.5,7,11.5][n]-offset
        const {g,u,m,guide,foe,finish}=spearLane(n,d,hp,dir,delay)
        if(!ice)foe.x=80
        const state=()=>[g.seed,u.critCharge,u.frostEnd,u.x,u.stacks,foe.shield,m.x,m.hp]
        const before=state(),gold=!!guide()?.gold,white=lastHitHint(g,m)
        assert.deepEqual(state(),before)
        const secured=finish()===u
        assert.deepEqual([gold,white],[secured,secured],JSON.stringify({n,d,ice,delay,dir,hp}))
      }
})

test('Peacemaker slows only when a pass reaches the ice shield beneath rescue',()=>{
  for(const rescue of [0,2400]){
    const {g,u,foe,m,guide,finish}=spearLane(1,3.4,445,1)
    m.speed=3.7
    Object.assign(foe,{rescue,rescueUntil:65})
    assert.equal(!!guide()?.gold,!!rescue)
    assert.equal(lastHitHint(g,m),!!rescue)
    assert.equal(foe.rescue,rescue)
    assert.equal(finish()===u,!!rescue)
  }
})

test('Peacemaker advises stopping only if a later pass can secure the soldier',()=>{
  const retreat=spearLane(1,2,210,-1)
  assert.equal(retreat.guide().stop,retreat.m)
  assert.equal(retreat.finish(),undefined)
  const still=spearLane(1,2,210,0)
  assert.equal(still.guide().gold,63)
  assert.equal(still.finish(),still.u)
  const far=spearLane(1,3.4,210,-1)
  assert.equal(far.guide().escaping,far.m)
  assert.equal(far.finish(),undefined)
})

test('Wildfire reaches a marching soldier on tick 38 before a same-tick tower hit',()=>{
  for(const tick of [37,38]){
    const {g,u,m,guide,finish}=spearLane(3,7.85,45,0)
    const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
    g.shots.push({u:tower,v:m,life:m.life,x:m.x+3.5,y:m.y-tick*4+.5,speed:120,damage:800})
    assert.equal(!!guide()?.gold,tick===38)
    assert.equal(lastHitHint(g,m),tick===38)
    assert.equal(finish(),tick===38?u:tower)
  }
})

test('Spear Will switches to a reachable soldier without disclosing a concealed ice shield',()=>{
  for(const hidden of [true,false]){
    const {g,foe,m,creep,guide,finish}=spearLane(1,3.4,445,1)
    m.speed=3.7
    if(hidden)Object.assign(foe,{hiddenUntil:66,revealed:0})
    const other=Object.assign(creep(52,450),{y:47,stun:66,speed:0})
    assert.equal(g.concealed(foe,0),hidden)
    assert.equal(lastHitHint(g,m),hidden)
    assert.ok(guide().unit===(hidden?m:other))
    if(!hidden){
      finish()
      assert.ok(m.hp>0&&!other.hp)
    }
  }
})

test('empowered strikes track the march through reservation, landing and contact',()=>{
  const full=process.env.LANE_SWEEP==='1'
  for(const id of [114,129,167,193])for(const speed of [3.5,9]){
    const gaps=full?[.03,.25,.5,1,1.5,2]:[.03,1]
    const delays=full&&speed===3.5?[0,2,4,5]:[0,4]
    const angles=full?[0,Math.PI/2,Math.PI/4,Math.PI]:[0]
    const distances=full&&speed===3.5?[2.5,6]:[6]
    for(const gap of gaps)for(const delay of delays)for(const move of [-1,0,1])
      for(const angle of angles)for(const distance of distances){
        const {g,u,m,ally,press,step,guide}=lane(id)
        g.heroes[1].x=80
        u.y=m.y=47
        u[id===114?'slam':'empowered']=66
        u.next=g.time+delay/30
        m.x=u.x+g.attackReach()-gap
        m.speed=speed
        ally.x=m.x+Math.cos(angle)*distance
        ally.y=m.y+Math.sin(angle)*distance
        g.input.move.x=move
        const state=()=>[u.x,u.y,u.slam,u.empowered,u.swing,m.x,m.y,m.hp,ally.x,ally.y,g.seed]
        const saved=state(),hint=guide(),white=lastHitHint(g,m)
        assert.deepEqual(state(),saved)
        const key=JSON.stringify({id,speed,gap,delay,move,angle,distance})
        assert.equal(!!hint?.gold,white,key)
        press()
        step(26)
        assert.equal(white,!m.hp,key)
      }
  }
})

test('staff and Tempest arrows point at the queued landing and vanish on a lost reservation',()=>{
  for(const id of [167,193])for(const gap of [.8,.2]){
    const {g,u,m,ally,press,step}=lane(id,(id===167?5:4)-gap)
    g.heroes[1].x=80
    u.y=m.y=ally.y=47
    Object.assign(u,{empowered:66,next:g.time+.14})
    press()
    assert.ok(g.input.bufferedAttack?.target===m)
    const plan=laneDashGuide(g,id===167?staffGuide(g):tempestGuide(g))
    if(gap===.2){
      assert.equal(attackTiming(g).risk,'Minion leaving range')
      assert.equal(plan,undefined)
      step(5)
      assert.ok(!g.input.bufferedAttack&&u.empowered>g.time)
    }else{
      assert.ok(plan.target===m)
      step(4)
      assert.deepEqual(plan.landing,(u.staffDash??u.tempestDash).to)
      step(15)
      assert.equal(m.hp,0)
    }
  }
})

function isolationLane(empowered,delay=0,move=0){
  const scene=lane(193,empowered?3.5:2)
  const {g,u,m,ally,creep}=scene,foe=g.heroes[1]
  foe.x=80
  u.y=m.y=ally.y=47
  g.input.move.x=move
  Object.assign(m,{stun:66,speed:0,hp:empowered?450:290})
  if(empowered)u.empowered=66
  u.next=g.time+delay/30
  const edge=empowered?57:53.5
  const other=creep(edge,800)
  other.y=47
  return {...scene,foe,edge,other}
}

test('Kaizer checks isolation where the wave meets the sword on ordinary and empowered strikes',()=>{
  const full=process.env.LANE_SWEEP==='1'
  for(const empowered of [false,true])for(const delay of [0,4])
    for(const move of full?[-1,0,1]:[0])for(const speed of full?[3.5,9]:[3.5])
      for(const wave of [true,false])for(const offset of full?[-1,-.65,-.35,-.05,.05,.35,.65,1]:[-.35,.35])
        for(const dir of [-1,1]){
          const {g,u,m,ally,other,guide,press,step}=isolationLane(empowered,delay,move)
          if(!wave)ally.hp=0
          other.x+=offset
          other.speed=speed
          ally.x=other.x+dir*5
          const state=()=>[g.seed,u.x,u.critCharge,u.empowered,m.hp,other.x,other.hp,other.next,ally.x]
          const before=state(),hint=guide(),white=lastHitHint(g,m)
          assert.deepEqual(state(),before)
          press()
          step(18)
          const key=JSON.stringify({empowered,delay,move,speed,wave,offset,dir})
          assert.equal(white,!m.hp,key)
          assert.equal(!!hint?.gold,white,key)
          if(!white)assert.ok(hint?.isolation===m||hint?.stop===m,key)
        }
})

test('an older tower shot frees the isolation bonus on the same tick but not one tick later',()=>{
  for(const empowered of [false,true])for(const late of [0,1]){
    const {g,u,m,other,guide,press,step}=isolationLane(empowered)
    Object.assign(other,{x:other.x-.5,stun:66,speed:0})
    const tick=1+laneContacts(g,u,m,m.x-u.x).at[0]+late
    const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
    g.shots.push({u:tower,v:other,life:other.life,x:other.x-tick+.25,y:47,speed:30,damage:3000})
    assert.equal(lastHitHint(g,m),!late)
    assert.ok(late?guide().isolation===m:guide().unit===m)
    assert.equal(other.hp,800)
    press()
    step(tick)
    assert.equal(other.hp,0)
    assert.equal(!m.hp,!late)
  }
})

test('a tower bolt on a moving bystander changes the isolation bonus at sword contact',()=>{
  const full=process.env.LANE_SWEEP==='1'
  for(const empowered of [false,true])for(const delay of [0,4])
    for(const speed of full?[3.5,4.95]:[3.5])for(const dir of [-1,1])
      for(const dx of [-1,1])for(const offset of full?[-2,-1,0,1,2]:[0,1]){
        const {g,u,m,ally,other,guide,press,step}=isolationLane(empowered,delay)
        other.x-=1.1
        other.speed=speed
        ally.x=other.x+dir*5
        ally.next=100
        const tick=Math.max(1,delay)+laneContacts(g,u,m,m.x-u.x).at[0]
        const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
        const bolt={u:tower,v:other,life:other.life,x:other.x+dx*(tick+offset-.25),y:47,speed:30,damage:3000}
        g.shots.push(bolt)
        const state=()=>[other.x,other.hp,bolt.x,bolt.done,u.next,u.empowered,m.hp,g.seed]
        const before=state(),white=lastHitHint(g,m),gold=!!guide()?.gold
        assert.deepEqual(state(),before)
        press()
        step(18)
        const key=JSON.stringify({empowered,delay,speed,dir,dx,offset})
        assert.deepEqual([white,gold],[!m.hp,!m.hp],key)
      }
})

test('a visible runner changes isolation, a concealed runner cannot reveal its position',()=>{
  for(const empowered of [false,true])for(const hidden of [true,false])for(const dx of [-1,1]){
    const {g,m,other,edge,foe,guide,press,step}=isolationLane(empowered)
    other.hp=0
    g.settings.leadAim=true
    g.practice.ai=true
    Object.assign(foe,{x:edge-.4*dx,y:47,puppet:false,hiddenUntil:hidden?64:0,revealed:hidden?0:100})
    foe.observed={x:foe.x,y:47,dx,dy:0,speed:3.5,at:g.time,life:foe.life}
    const bot=g.bot
    g.bot=(e,dt)=>{if(e===foe)e.x+=dx*3.5*dt;else bot(e,dt)}
    assert.equal(g.concealed(foe,0),hidden)
    assert.equal(!!guide()?.gold,hidden||dx>0)
    assert.equal(lastHitHint(g,m),hidden||dx>0)
    press()
    step(16)
    assert.equal(!m.hp,hidden||dx>0)
  }
})

test('isolation advice disappears if stopping wins, or the bonus itself cannot finish',()=>{
  const {g,m,other,ally,guide,press,step}=isolationLane(false,0,1)
  other.x-=.65
  ally.x=other.x+5
  m.hp=600
  assert.equal(guide(),undefined)
  m.hp=290
  assert.ok(guide().stop===m)
  g.input.move.x=0
  assert.equal(guide().gold,63)
  press()
  step(10)
  assert.equal(m.hp,0)
})

test('Last Hit prefers an isolated soldier but keeps an explicit choice in the crowded group',()=>{
  for(const empowered of [false,true])for(const hover of [true,false]){
    const {g,m,creep,other,ally,guide,press,step}=isolationLane(empowered)
    other.x+=.35
    ally.x=other.x-5
    const alone=Object.assign(creep(48,m.hp+5),{y:47,stun:66,speed:0})
    if(hover)g.input.hover=m
    const hint=guide()
    assert.ok(hover?hint.isolation===m:hint.unit===alone)
    press()
    step(16)
    assert.equal(!alone.hp,!hover)
    assert.ok(m.hp>0)
  }
})

function raceLane(id,d,speed,delay){
  const scene=lane(id,d)
  const {g,u,m,ally}=scene
  g.heroes[1].x=80
  // Ordinary attacks cannot count on a random extra bolt.
  g.sample=values=>values.at(-1)
  u.y=m.y=ally.y=47
  m.speed=speed
  u.next=g.time+delay/30
  return scene
}

function checkRace({g,u,m,ally,step,press,guide},key){
  const state=()=>[g.time,g.seed,u.x,u.next,u.hits,m.hp,m.x,m.frostEnd,ally.x,ally.next,
    ...g.shots.map(s=>[s.x,s.y,s.flyAt,s.release,s.done,s.u.windup===s])]
  const before=state(),white=lastHitHint(g,m),gold=!!guide()?.gold
  assert.deepEqual(state(),before,key)
  // The target dies either way. Record which attacker took the reward.
  let killer
  const hurt=g.hurt.bind(g)
  g.hurt=(a,b,...args)=>{
    const alive=b.hp
    const result=hurt(a,b,...args)
    if(b===m&&alive&&!m.hp)killer=a
    return result
  }
  press()
  step(40)
  assert.ok(killer,key)
  assert.deepEqual([white,gold],[killer===u,killer===u],key)
}

function towerRace(scene,delay,dx,fly,offset){
  const {g,u,m}=scene
  const impact=Math.max(1,delay)+laneContacts(g,u,m,m.x-u.x).at.at(-1)
  const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
  g.shots.push({u:tower,v:m,life:m.life,x:m.x+dx*(impact+offset-fly-.25),y:m.y,
    speed:30,damage:800,flyAt:g.time+fly/30})
}

test('a stationary soldier ignores a projectile that expires before impact',()=>{
  const scene=raceLane(166,1.5,0,0)
  const {g,m,guide}=scene
  towerRace(scene,0,1,0,-1)
  const incoming=g.shots.at(-1)
  assert.equal(lastHitHint(g,m),false)
  incoming.expires=g.time+1/30
  assert.equal(guide()?.gold,63)
  checkRace(scene,'expired shot on stationary soldier')
})

test('opposing bolts compete by arrival time and an expired threat restores the reward',()=>{
  const scene=raceLane(166,1.5,3.5,4)
  const {g,m,ally,guide}=scene
  ally.next=100
  towerRace(scene,4,-1,0,0)
  assert.equal(lastHitHint(g,m),true)
  towerRace(scene,4,1,0,1)
  const incoming=g.shots.at(-1)
  for(let i=0;i<2;i++){
    assert.equal(lastHitHint(g,m),false)
    assert.ok(!guide()?.gold)
    g.shots.reverse()
  }
  incoming.expires=g.time+1/30
  assert.equal(guide()?.gold,63)
  checkRace(scene,'expired incoming bolt')
})

test('a tower bolt chases the marching target before each melee or ranged last hit',()=>{
  const full=process.env.LANE_SWEEP==='1'
  const ranged=[142,169,174,106,109,152,112,184,118]
  for(const id of full?[...melee,...ranged]:[166,169])for(const delay of [0,4])
    for(const speed of full?[3.5,4.95]:[3.5])for(const dx of [-1,1])
      for(const fly of [0,2.4])for(const offset of full?[-1,0,1,2]:[0,1]){
        const scene=raceLane(id,ranged.includes(id)?4:1.5,speed,delay)
        scene.ally.next=100
        towerRace(scene,delay,dx,fly,offset)
        checkRace(scene,JSON.stringify({id,delay,speed,dx,fly,offset}))
      }
})

test('ranged reservations and shots agree near the edge of range while steering',()=>{
  const full=process.env.LANE_SWEEP==='1'
  for(const id of full?[142,169,174,106,109,152,112,184,118]:[112,142])
    for(const delay of full?[0,4]:[4])for(const speed of full?[3.5,4.95]:[3.5])
      for(const dx of [-1,1])for(const offset of [0,3])
        for(const near of full?[true,false]:[false])for(const dir of [-1,1]){
          const scene=raceLane(id,near?4:undefined,speed,delay)
          scene.ally.next=100
          scene.g.input.move.x=dir
          towerRace(scene,delay,dx,0,offset)
          checkRace(scene,JSON.stringify({id,delay,speed,dx,offset,near,dir}))
        }
})

test('the first icicle slows the race for later impacts and both Dryad hands keep separate release times',()=>{
  const full=process.env.LANE_SWEEP==='1'
  for(const id of [152,174])for(const delay of full?[0,4]:[0])for(const speed of [3.5,4.95])
    for(const dx of full?[-1,1]:[-1])for(const fly of [0,2.4])for(const offset of full?[-1,0,1,2]:[0,1]){
      const scene=raceLane(id,4,speed,delay)
      const {u,m,ally}=scene
      ally.next=100
      if(id===174)u.nextBolt=65
      else u.hits=2
      m.hp=id===174?205:130
      towerRace(scene,delay,dx,fly,offset)
      checkRace(scene,JSON.stringify({id,delay,speed,dx,fly,offset}))
    }
})

test('a winding-up soldier checks reach until release and a detached bolt follows the next steps',()=>{
  const full=process.env.LANE_SWEEP==='1'
  for(const type of ['archer','cannon','warrior'])for(const delay of full?[0,4]:[0])
    for(const speed of full?[3.5,4.95]:[3.5])for(const dx of [-1,1])
      for(const d of full?[.9,1.5,2,2.5,3,3.5,4,5]:[1.5,2])for(const left of [1.5,4.5,6]){
        const scene=raceLane(166,1.5,speed,delay)
        const {g,m,ally,creep}=scene
        m.range=.5
        Object.assign(ally,{x:m.x+dx*d,skin:type+'0',range:d,atk:100})
        if(dx===-1)Object.assign(creep(m.x+d-.2,800,0),{y:47,next:99})
        g.attack(ally,m)
        assert.equal(ally.windup.laneType,type)
        ally.windup.release=g.time+left/30
        checkRace(scene,JSON.stringify({type,delay,speed,dx,d,left}))
      }
})

test('a ready tap prices a chasing arrow at the moving contact, including the jungle cutoffs',()=>{
  for(const end of [240,600]){
    const {g,u,m,guide,press,step}=raceLane(169,4,3.5,0)
    const t=laneContacts(g,u,m,4).at[0]
    g.time=end-(t+2)/30
    Object.assign(u,{next:0,jungle:{tier:1},revealed:end+1})
    m.hp=end===240?30:u.atk*.9
    const gold=guide()?.gold
    press()
    step(t)
    assert.ok(m.hp>0)
    step(6)
    assert.equal(m.hp,0)
    assert.equal(g.fx.find(f=>f.lastHit)?.text,'+63g')
    assert.equal(gold,63)
  }
})

test('Kaizer last-hit advice drops a shared or interrupted sword on the exact landing tick',()=>{
  for(const empowered of [false,true])for(const safe of [false,true])for(const delta of [-1,0]){
    const {g,u,m,other,foe,guide,press,step}=isolationLane(empowered)
    other.hp=0
    g.practice.ai=true
    Object.assign(foe,g.makeHero(hero(123),1,0),{x:m.x,y:48,puppet:false,revealed:100,ranks:[1,1,1],nextShop:Infinity})
    if(safe)u.indomitable=100
    assert.ok(g.cast(foe,2,{x:-1,y:0,distance:1}))
    const delay=laneContacts(g,u,m,m.x-u.x).at[0]
    step(45-delay-1+delta)
    const hint=guide(),before=m.hp
    assert.equal(lastHitHint(g,m),delta<0)
    assert.equal(!!hint?.gold,delta<0)
    if(!delta)assert.equal(hint?.isolation===m,safe)
    press()
    step(delay)
    assert.equal(m.hp===0,delta<0)
    if(!delta)assert.equal(m.hp<before,safe)
  }
})
