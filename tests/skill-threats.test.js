import {linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingFire,incomingHits,teamAid,projectSequence} from '../web/team-aid.js'
import {flashLanding} from '../web/common.js'
import {flashThreat} from '../web/flash-danger.js'
import {intimidateForecast} from '../web/intimidate-forecast.js'
import {rescueTeam} from '../web/bot-common.js'
import {disable} from '../web/rewards.js'
import {tickRate} from '../web/match-clock.js'
import {shroudThreat} from '../web/defensive-skills.js'

const hero=id=>heroes.find(h=>h.id===id)
function scene(id,slot,{target=166,distance=7,offset=0}={}){
  const g=new Match(hero(id),{auto:false},null,heroes,null,'Standard',null,hero(target))
  const [u,h]=g.heroes
  Object.assign(u,{x:45,y:50,revealed:10})
  Object.assign(h,{x:45+distance,y:50+offset,common:'heal',hp:2800,nextShop:100,baseDefense:{armor:290,resist:224}})
  g.defend=g.bot=()=>{}
  if(slot<0)g.attack(u,h)
  else assert.ok(g.cast(u,slot,{x:1,y:0,distance:Math.min(distance,9)}))
  function advance(n=1){for(let j=0;j<n;j++)g.tick(1/tickRate)}
  return {g,u,h,advance}
}

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
const spells=[[142,0],[142,1],[109,0],[109,1],[109,2],[112,0],[112,1],[112,2],[169,2],
  [174,0],[153,1],[106,0],[537,1],[184,1],[118,0],[118,2],[110,2],[110,-1],
  [152,1],[106,1],[106,2],[169,1]]
for(const [id,slot] of spells)test(hero(id).name+' '+(slot<0?'basic':hero(id).skills[slot][0])+' predicts live damage on the correct ticks',()=>{
  const {g,h,advance}=scene(id,slot)
  const taken=[0],forecasts=[]
  assert.equal(incomingFire(g,h).damage,0,'no warning during windup')
  for(let tick=1;tick<=72;tick++){
    advance()
    taken.push(h.taken)
    if(tick>45)continue
    const seed=g.seed
    const f=incomingFire(g,h)
    assert.deepEqual(incomingFire(g,h),f)
    assert.equal(g.seed,seed)
    assert.equal(h.taken,taken[tick])
    if(f.damage)forecasts.push({tick,damage:f.damage,end:Math.round(f.last*tickRate)})
  }
  assert.ok(forecasts.length)
  for(const {tick,end,damage} of forecasts){
    assert.ok(end>tick&&end<=tick+27)
    assert.ok(taken[end]>taken[end-1],'last impact on tick '+end)
    close(damage,taken[end]-taken[tick])
  }
})

function thunderScene(legacy=false,enhanced=true){
  const g=new Match(hero(537),{arcana:{}}),u=g.player,h=g.heroes[5],primary=g.heroes[6]
  g.bot=g.defend=g.playerActions=()=>{}
  g.time=90;g.wave=Infinity
  Object.assign(u,{x:50,y:50,thunderHit:enhanced?95:0,legacyUntil:legacy?95:0,revealed:95})
  Object.assign(primary,{x:56,y:50,revealed:95})
  Object.assign(h,{x:58,y:50,common:'intimidate',revealed:95})
  g.attack(u,primary)
  function advance(n=1){for(let i=0;i<n;i++)g.tick(1/tickRate)}
  advance(enhanced?6:3)
  return {g,u,h,primary,advance}
}

test('the released thunder wave sweeps once at its live width without doubling the primary bolt',()=>{
  for(const legacy of [false,true]){
    const {g,h,primary,advance}=thunderScene(legacy)
    const [wave]=g.thunderWaves
    const early=incomingHits(g,h)??[]
    assert.ok(wave&&early.every(hit=>hit.source===g.shots[0]),'wave has not launched yet')
    assert.equal(early.length,legacy?1:0,'Legacy bolt can already arc')
    advance()
    assert.equal(incomingHits(g,primary).length,2,'only the magic and physical bolt hits')
    primary.life++ // Losing the bolt lock cannot cancel the travelling wave.
    assert.equal(incomingHits(g,primary),undefined)
    h.y+=2
    assert.equal(!!incomingHits(g,h),legacy)
    if(!legacy)h.y-=2
    const before=h.hp,fire=incomingFire(g,h)
    assert.ok(!wave.seen.has(h)&&fire.damage>0)
    assert.deepEqual(incomingFire(g,h),fire)
    advance(Math.round((fire.last-g.time)*tickRate)-1)
    assert.equal(h.hp,before)
    advance()
    close(g.time,fire.last)
    close(before-h.hp,fire.hpLoss)
    assert.ok(wave.seen.has(h)&&!incomingHits(g,h))
  }
})

test('Intimidate must cover the Legacy arc as well as the wave, even on a shared tick',()=>{
  for(const x of [58,58.75])for(const hp of [145,215]){
    const {g,h,advance}=thunderScene(true)
    Object.assign(h,{x,y:52,hp})
    advance()
    const [wave,physical,arc]=incomingHits(g,h)
    assert.ok(wave.source===g.thunderWaves[0]&&arc.source===g.shots[0])
    assert.ok(wave.magic&&!physical.magic&&physical.secondary&&!arc.magic&&arc.secondary)
    assert.equal(physical.source,wave.source)
    close(physical.at,wave.at)
    close(arc.at-wave.at,x===58?1/tickRate:0)
    const plan=intimidateForecast(g,h)
    assert.equal(!!plan,hp===215)
    assert.ok(g.useCommon(h))
    advance(5)
    close(g.time,arc.at)
    close(h.hp,plan?.hp??0)
  }
})

test('a regular Legacy bolt needs a visible caster and a surviving primary lock to arc',()=>{
  for(const mode of ['hit','lost','untargetable']){
    const {g,h,u,primary,advance}=thunderScene(true,false)
    const before=h.hp,fire=incomingFire(g,h)
    assert.ok(fire.damage>0&&!g.thunderWaves.length)
    Object.assign(u,{revealed:0,hiddenUntil:95})
    assert.equal(incomingHits(g,h),undefined)
    u.revealed=95
    if(mode==='lost')primary.life++
    if(mode==='untargetable')primary.untargetableUntil=g.time+5/tickRate
    if(mode!=='hit')assert.equal(incomingHits(g,h),undefined)
    advance(Math.round((fire.last-g.time)*tickRate))
    close(before-h.hp,mode==='hit'?fire.hpLoss:0)
  }
})

function echoChain(){
  const scene=thunderScene(true)
  const {g,h,advance}=scene
  h.y=53
  for(const [i,y] of [[7,51],[8,52]])Object.assign(g.heroes[i],{x:56,y,revealed:95})
  advance()
  return scene
}

test('all three visible arcs keep one reaction clock and never hit a hero twice',()=>{
  const {g,h,advance}=echoChain()
  const [shot]=g.shots
  const first=incomingHits(g,g.heroes[7]).find(hit=>hit.source===shot)
  const before=h.hp,fire=incomingFire(g,h)
  close(fire.last-first.at,4/tickRate)
  for(let i=0;i<9;i++){
    const hits=incomingHits(g,h)
    assert.ok(hits.length===1&&hits[0].source===shot)
    close(hits[0].at,fire.last)
    assert.equal(h.hp,before)
    advance()
  }
  close(g.time,fire.last)
  close(before-h.hp,fire.hpLoss)
  for(const v of [h,g.heroes[7],g.heroes[8]])assert.equal(incomingHits(g,v),undefined)
})

test('pending Legacy arcs recheck caster life, visibility and the nearest visible target',()=>{
  for(const mode of ['interrupted','retargeted']){
    const {g,u,h,advance}=echoChain()
    advance(5)
    const before=h.hp,fire=incomingFire(g,h)
    assert.ok(fire.damage>0&&!g.shots.length)
    Object.assign(u,{revealed:0,hiddenUntil:95})
    assert.equal(incomingHits(g,h),undefined)
    u.revealed=95
    if(mode==='interrupted')u.life++
    else{
      const other=Object.assign(g.heroes[9],{x:56,y:53,revealed:95})
      const concealed=g.concealed.bind(g)
      g.concealed=(v,team)=>v===other||concealed(v,team)
      assert.deepEqual(incomingFire(g,h),fire)
      g.concealed=concealed
    }
    assert.equal(incomingHits(g,h),undefined)
    advance(8)
    assert.equal(h.hp,before)
    if(mode==='retargeted')assert.ok(g.heroes[9].hp<g.heroes[9].max)
  }
})

test('Intimidate can save a secondary wave target only when the attack is visible',()=>{
  for(const cast of [false,true]){
    const {g,u,h,advance}=thunderScene()
    h.hp=145
    advance()
    Object.assign(u,{revealed:0,hiddenUntil:95})
    assert.equal(incomingHits(g,h),undefined)
    u.revealed=95
    h.untargetableUntil=95
    assert.equal(incomingHits(g,h),undefined)
    h.untargetableUntil=0
    const plan=intimidateForecast(g,h)
    assert.ok(plan&&plan.hit.source===g.thunderWaves[0])
    if(cast)assert.ok(g.useCommon(h))
    advance(5)
    close(g.time,plan.at)
    close(h.hp,cast?plan.hp:0)
  }
})

test('Afterglow and Shock and Awe use the same center, rim and cast strength as live damage',()=>{
  for(const [id,distance,factor] of [[169,7,.5],[117,2.5,1/1.5]]){
    const {g,u,h,advance}=scene(id,1,{distance})
    advance(9)
    const w=g.warnings[0],center=incomingFire(g,h)
    assert.ok(center.damage>0)
    u.ranks[1]++
    u.bonus={attack:300}
    h.y=w.y+w.radius+.01
    assert.equal(incomingFire(g,h).damage,0)
    h.y=w.y+w.radius
    const rim=incomingFire(g,h)
    close(rim.damage,center.damage*factor)
    assert.equal(rim.last,center.last)
    u.revealed=0
    u.hiddenUntil=5
    assert.equal(incomingFire(g,h).damage,0)
    u.hiddenUntil=0
    advance(Math.round((rim.last-g.time)*tickRate)-1)
    assert.equal(h.taken,0)
    advance()
    close(h.taken,rim.damage)
    assert.equal(incomingFire(g,h).damage,0)
  }
})

test('cancelled ground attacks cannot prompt intervention and a released breeze survives its caster',()=>{
  for(const [id,ticks,released] of [[152,15,false],[106,3,false],[106,9,true]]){
    const {g,u,h,advance}=scene(id,1)
    advance(ticks)
    assert.ok(g.warnings.length)
    assert.equal(incomingFire(g,h).damage>0,id===152||released)
    u.life++
    const f=incomingFire(g,h)
    assert.equal(f.damage>0,released)
    advance(32)
    close(h.taken,f.damage)
  }
})

test('Ice Armor expires after five seconds and can trigger again exactly fifteen seconds after contact',()=>{
  const g=new Match(hero(142)),u=g.player,h=g.heroes[5]
  Object.assign(u,{x:50,y:50})
  Object.assign(h,{x:52,y:50,iceArmor:true,hp:10000,max:10000,shield:0,baseDefense:null})
  g.time=339/tickRate
  const hits=[340,490,790].map((tick,i)=>({u,at:tick/tickRate,stun:i!==1,power:300,magic:true,spell:true}))
  const expected=[0,300,0]
  assert.deepEqual(projectSequence(g,h,hits).map(e=>e.hpLoss),expected)
  for(const [i,hit] of hits.entries()){
    g.time=hit.at
    if(hit.stun)disable(g,u,h,g.time+.5)
    const hp=h.hp
    g.hurt(u,h,hit.power,true)
    assert.equal(hp-h.hp,expected[i])
  }
})

test('Ice Armor absorbs the control hit in the forecast and in combat',()=>{
  for(const [id,ticks] of [[152,15],[106,9],[109,9],[537,8],[184,8],[142,8]]){
    const {g,h,advance}=scene(id,1)
    h.iceArmor=true
    const before=h.hp
    advance(ticks)
    const f=incomingFire(g,h)
    assert.ok(f.damage>0&&f.hpLoss<f.damage,id)
    assert.ok(!h.iceBarrier&&!h.iceReady)
    advance(Math.round((f.last-g.time)*tickRate))
    close(before-h.hp,f.hpLoss)
    assert.ok(h.iceReady>g.time)
  }
})

test('a barrage can prompt a lifesaving Heal before contact without modifying burn stacks or live lanes',()=>{
  const {g,u,h,advance}=scene(142,0)
  h.hp=500
  advance(6)
  assert.equal(g.fireballs.length,5)
  const f=incomingFire(g,h)
  assert.ok(f.remaining<0)
  assert.ok(teamAid(g,h).incoming)
  for(const p of g.fireballs)assert.equal(p.seen.size+p.struck.size,0)
  assert.ok(!h.burning&&!u.blaze)
  assert.ok(rescueTeam(g,h))
  assert.equal(teamAid(g,h),undefined)
  const hp=h.hp
  advance(16)
  assert.ok(h.hp>0)
  close(h.hp,hp-f.damage)
  assert.equal(h.burning,5)
})

test('a released skill needs vision, and dodging a line or getting behind a hero clears the warning',()=>{
  for(const [id,slot,release] of [[142,0,6],[153,1,3],[169,2,9],[112,1,6]]){
    const {g,u,h,advance}=scene(id,slot,{distance:9})
    advance(release)
    const initial=incomingFire(g,h).damage
    assert.ok(initial>0,id)
    u.hiddenUntil=9
    u.revealed=0
    assert.equal(incomingFire(g,h).damage,0)
    u.revealed=10
    h.y+=5
    assert.equal(incomingFire(g,h).damage,0)
    h.y-=5
    const body=g.makeHero(hero(166),h.team,1)
    Object.assign(body,{x:48.5,y:50})
    g.units.push(body)
    g.heroes.push(body)
    assert.ok(incomingFire(g,body).damage>0,id)
    // Angela's outer lanes can pass either side of a distant blocker.
    const behind=incomingFire(g,h).damage
    if(id===142)assert.ok(behind>0&&behind<initial)
    else assert.equal(behind,0,id)
    if(id===153){
      body.invulnerable=4
      assert.equal(incomingFire(g,h).damage,0)
    }
    advance(26)
    close(h.taken,behind)
  }
})

test('a nearby teammate can take splash from an intercepted phoenix',()=>{
  const {g,h,advance}=scene(169,2)
  advance(9)
  const body=g.makeHero(hero(166),h.team,1)
  Object.assign(body,{x:h.x-1,y:h.y})
  g.units.push(body)
  g.heroes.push(body)
  const f=incomingFire(g,h)
  assert.ok(f.damage>0)
  assert.equal(f.last,incomingFire(g,body).last)
  advance(12)
  close(h.taken,f.damage)
})

test('minions block a bomb but only attenuate a piercing oak bolt',()=>{
  for(const [id,ticks] of [[118,8],[174,22]]){
    const {g,u,h,advance}=scene(id,0)
    advance(ticks)
    const before=incomingFire(g,h).damage
    assert.ok(before)
    g.add(h.team,'minion',{x:h.x-2,y:h.y},2000,1,1)
    const f=incomingFire(g,h)
    close(f.damage,id===118?0:.85*before)
    advance(20)
    close(h.taken,f.damage)
    assert.equal(u.hp,u.max)
  }
})

test('Shroud blocks an entire overlapping barrage without consuming live protection during the preview',()=>{
  const {g,h,advance}=scene(142,0,{target:167})
  h.shroud=1
  advance(6)
  const f=incomingFire(g,h)
  assert.equal(f.damage,0)
  assert.equal(h.shroud,1)
  assert.equal(h.shield,0)
  advance(16)
  assert.equal(h.shroud,0)
  assert.ok(h.shield>0)
  close(h.hp+h.shield,f.remaining)
})

test('a committed heart cannot warn on another life and unreleased hearts do not count',()=>{
  const {g,h,advance}=scene(109,2)
  advance(3)
  const first=incomingFire(g,h)
  assert.ok(first.damage>0)
  h.life++
  assert.equal(incomingFire(g,h).damage,0)
  h.life--
  advance(3)
  const pair=incomingFire(g,h)
  assert.ok(pair.damage>first.damage&&pair.damage<2*first.damage)
  assert.equal(g.dajiShots[0].struck.size,0)
  assert.ok(!h.stacksMagic)
})

function heartScene(slot,id=167,d=7){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(109))
  const [h,a]=g.heroes
  Object.assign(h,{x:51,y:53,revealed:20,nextShop:100,hp:15000,max:15000})
  Object.assign(a,{x:51,y:53-d,revealed:20,nextShop:100})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  assert.ok(g.cast(a,slot,{x:0,y:1,distance:d}))
  step(slot===1?8:15)
  const arrivals=()=>incomingHits(g,h)?.map(hit=>Math.round(hit.at*tickRate))??[]
  return {g,h,a,step,arrivals}
}

test('a visible Charm updates Shroud on reversal and can still be blocked on the last tick',()=>{
  for(const [sign,tick] of [[-1,19],[1,28]]){
    const {g,h,a,step,arrivals}=heartScene(1)
    const prompt=()=>shroudThreat(g,h)?.at
    assert.equal(prompt(),22/30)
    g.input.move={x:0,y:-sign}
    assert.equal(prompt(),(sign===1?19:28)/30)
    g.input.move={x:0,y:sign}
    assert.equal(prompt(),tick/30)
    a.hiddenUntil=9
    a.revealed=0
    assert.ok(!prompt()&&!arrivals().length)
    a.revealed=20
    step(tick-9)
    assert.ok(!h.stun&&!h.taken)
    assert.equal(prompt(),tick/30)
    assert.ok(g.cast(h,0))
    step()
    assert.ok(!h.shroud&&h.shield&&!h.stun&&!h.taken)
  }
})

test('committed hearts follow the pre-walk body, dash or interrupted Nimbus without moving the live flights',()=>{
  for(const [id,sign,ticks] of [
    [167,-1,[18,20,23,25,27]],[167,1,[19,24,28,33,37]],
    [193,-1,[18,20,21,22,24]],[193,1,[18,28,34,37,40]],
    [537,-1,[17,18,19,20,22]],[537,1,[27,30,33,36,39]],
    ['ride',-1,[17,19,22,25,28]],['ride',1,[]]
  ]){
    const {g,h,step,arrivals}=heartScene(2,id==='ride'?167:id)
    const dir={x:0,y:sign,distance:4}
    if(id===167)g.input.move=dir
    else if(id==='ride'){
      h.spawn={x:51,y:sign===-1?20:80}
      h.recall=6
      linearFlight(h,g.time)
    }else assert.ok(g.cast(h,id===193?1:0,dir))
    const state=()=>[h.hp,h.shield,h.x,h.y,h.recall,h.nimbus?.safe.y,h.stacksMagic,g.seed,
      g.dajiShots.map(p=>[p.x,p.y,p.struck.size])]
    const before=state(),damage=incomingFire(g,h).damage
    assert.deepEqual(arrivals(),ticks)
    assert.deepEqual(state(),before)
    const actual=[],start=h.taken-h.shield
    for(let n=16;n<=42;n++){
      const prev=h.taken-h.shield
      step()
      if(h.taken-h.shield>prev)actual.push(n)
    }
    assert.deepEqual(actual,ticks)
    close(h.taken-h.shield-start,damage)
  }
})

test('a Charm stops a runner before the following hearts unless protected',()=>{
  for(const guard of [null,'shroud','indomitable']){
    const {g,h,a,step,arrivals}=heartScene(1,167,7.5)
    h.y+=.4
    step(3)
    assert.ok(g.cast(a,2))
    step(6)
    if(guard)h[guard]=3
    g.input.move={x:0,y:1}
    const expected=guard?[27,38,43]:[27,35,38]
    assert.deepEqual(arrivals(),expected)
    // Trace only the two hearts already locked behind the Charm.
    const landed=[]
    for(const p of g.dajiShots){
      const impact=p.impact
      p.impact=e=>{
        if(e===h)landed.push(Math.round(g.time*tickRate))
        impact(e)
      }
    }
    step(27)
    assert.deepEqual(landed,expected)
    assert.equal(h.stun>g.time,!guard)
  }
})

test('Sun Bin warnings return at the forecast boundary for attached bombs and delayed field blasts',()=>{
  for(const slot of [0,2]){
    const {g,h,advance}=scene(118,slot)
    advance(25)
    const end=slot?g.timeFields[0].until:h.bomb.until
    assert.equal(incomingFire(g,h).damage,0)
    advance(Math.round((end-g.time)*tickRate)-28)
    assert.equal(incomingFire(g,h).damage,0)
    advance()
    const before=h.taken,f=incomingFire(g,h)
    assert.ok(f.damage>0)
    close(f.last,end)
    h.y+=7
    assert.equal(incomingFire(g,h).damage>0,!slot,'only an attached bomb follows the target')
    h.y-=7
    advance(26)
    assert.equal(h.taken,before)
    advance()
    close(h.taken-before,f.damage)
  }
})

test('Earworm waits for the actual bounce selection and discounts a repeated hit',()=>{
  const {g,h,advance}=scene(184,1)
  const first=g.add(h.team,'minion',{x:h.x-3,y:h.y},3000,1,1)
  advance(6)
  assert.equal(incomingFire(g,h).damage,0)
  for(let n=0;n<30&&g.notes[0]?.target!==h;n++)advance()
  assert.ok(g.notes[0]?.target===h)
  const full=incomingFire(g,h)
  assert.ok(full.damage>0)
  advance(Math.round((full.last-g.time)*tickRate))
  close(h.taken,full.damage)
  assert.ok(g.notes[0]?.target===first)
  assert.equal(incomingFire(g,h).damage,0)
  for(let n=0;n<30&&g.notes[0]?.target!==h;n++)advance()
  assert.ok(g.notes[0]?.target===h)
  const repeat=incomingFire(g,h)
  close(repeat.damage,full.damage*.25)
  advance(Math.round((repeat.last-g.time)*tickRate))
  close(h.taken,full.damage+repeat.damage)
})

function movingThunder(role,offset,{enhanced=false,follow=false,fragile=false,x=50,id=193}={}){
  const self=role==='lock'||role==='wave'||role==='echo'
  const g=new Match(hero(self?id:167),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(537))
  const [h,a]=g.heroes
  Object.assign(a,{x:43,y:50,revealed:30,nextShop:Infinity,baseSpeed:0,
    thunderHit:enhanced?3:0,legacyUntil:role==='wave'?0:3})
  Object.assign(h,{x,y:50+offset,hp:15000,max:15000,common:'flash',nextShop:Infinity})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  function ally(id,y){
    const e=Object.assign(g.makeHero(hero(id),h.team,g.heroes.length),{
      x:49,y,hp:10000,max:10000,nextShop:Infinity
    })
    g.units.push(e)
    g.heroes.push(e)
    return e
  }
  const primary=role==='lock'?h:ally(role==='primary'?id:117,50)
  const blade=self?h:role==='primary'?primary:ally(id,51)
  blade.ranks=[1,1,1]
  if(fragile)Object.assign(blade,{hp:1,combatUntil:30})
  g.attack(a,primary)
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  step(enhanced?8:2)
  assert.ok(enhanced?g.shots[0].thunder:a.thunderWindup.legacy)
  const dir={x:0,y:self&&offset>=3?-1:1}
  if(id===537)assert.ok(g.cast(blade,0,dir))
  else if(id!==193){
    const m=g.add(a.team,'minion',{x:blade.x,y:blade.y+4*dir.y},5000,0,1)
    if(id===166)blade.charge=g.time+4
    else blade.empowered=g.time+4
    g.attack(blade,m)
  }else if(follow){
    blade.empowered=g.time+4
    g.player=blade
    g.attack(blade,null,dir)
    g.player=h
  }else assert.ok(g.cast(blade,1,dir))
  assert.ok(blade.tempestDash||blade.staffDash||blade.chargeDash||blade.lightningDash)
  return {g,h,blade,step}
}

test('Wish, a locked bolt and Echo each follow their own contact tick through attack dashes',()=>{
  for(const [role,offset,options,expected] of [
    ['wave',0,{enhanced:true,follow:true},[]],
    ['wave',4,{enhanced:true,follow:true},[12,12]],
    ['echo',5.5,{},[6]],['echo',1.5,{follow:true},[6]],['echo',10,{follow:true},[]],
    ['lock',0,{},[6]],['lock',0,{enhanced:true,follow:true},[16,16]],
    ['primary',7,{follow:true},[6]],['relay',1.5,{},[8]],
    ['relay',7,{x:52},[8]],['relay',7,{x:52,fragile:true},[]],['relay',8,{x:52,fragile:true},[]],
    ['relay',4,{enhanced:true},[14]],['relay',4,{enhanced:true,fragile:true},[12]],
    ['wave',0,{id:537,enhanced:true},[]],['wave',3,{id:166,enhanced:true},[13,13]],
    ['echo',4,{id:537,enhanced:true},[11,11,12]],['echo',4,{id:167,enhanced:true},[12,13,13]],
    ['lock',0,{id:537,enhanced:true},[15,15]],['primary',7,{id:166},[]],
    ['relay',1.5,{id:167},[6]],['relay',7,{id:166,x:52,fragile:true},[]],
    ['relay',4,{id:167,enhanced:true,fragile:true},[12]]
  ]){
    const {g,h,blade,step}=movingThunder(role,offset,options)
    const shot=g.shots[0],wave=g.thunderWaves[0],start=Math.round(g.time*tickRate)
    const state=()=>[g.time,g.seed,shot?.x,shot?.y,wave?.age,wave?.seen.size,g.queue.length,
      h.hp,h.shield,blade.hp,blade.x,blade.y,blade.tempestDash?.end]
    const before=state()
    const hits=()=>incomingHits(g,h)?.map(hit=>Math.round(hit.at*tickRate)).sort((a,b)=>a-b)??[]
    const fire=incomingFire(g,h),guard=h.shield
    assert.deepEqual(hits(),expected,JSON.stringify([role,offset,options]))
    assert.deepEqual(state(),before)
    const actual=[],hurt=g.hurt
    g.hurt=function(u,v,...args){
      const taken=h.taken-h.shield
      const result=hurt.call(this,u,v,...args)
      if(v===h&&h.taken-h.shield>taken)actual.push(Math.round(g.time*tickRate))
      return result
    }
    for(let i=start+1;i<=21;i++){
      if(g.queue.some(job=>job.fn.echo))assert.deepEqual(hits(),expected.filter(n=>n>=i))
      step()
    }
    assert.deepEqual(actual,expected)
    close(fire.damage,h.taken+guard-h.shield)
    if(options.fragile)assert.equal(blade.hp,0)
  }
})

test('Flash fixes only its landing while the Legacy primary or relay can keep moving',()=>{
  for(const [role,y,options,sign,tick,deadline=tick] of [
    ['primary',1.5,{follow:true},1,6],['primary',0,{},-1,6],['primary',-2,{},-1,0,6],
    ['relay',5.5,{x:52},1,8],['relay',4,{follow:true},1,8],
    ['primary',1.5,{id:166},1,6],['primary',0,{id:537},-1,0,6],['relay',5.5,{id:167,x:52},1,8]
  ]){
    const {g,h,step}=movingThunder(role,y,options)
    const v={x:0,y:sign},point=flashLanding(h,v)
    const cue=flashThreat(g,point)
    assert.equal(cue.label,tick?'In Echo chain':'Clears Echo')
    assert.equal(cue.at,deadline/tickRate)
    assert.ok(g.useCommon(h,v))
    step(deadline-3)
    assert.equal(h.taken,0)
    step()
    assert.equal(h.taken>0,!!tick)
  }
})

test('a lost or concealed charge cannot relay Echo beyond its original reach',()=>{
  const {g,h,blade,step}=movingThunder('relay',7,{x:52,id:166})
  const threat=()=>incomingHits(g,h)?.[0]?.at
  assert.equal(threat(),8/tickRate)
  const visible=g.concealed.bind(g)
  g.concealed=(e,team)=>e===blade||visible(e,team)
  assert.equal(threat(),undefined)
  g.concealed=visible
  blade.chargeDash.shot.v.hp=0
  assert.equal(threat(),undefined)
  step(13)
  assert.equal(h.taken,0)
})
