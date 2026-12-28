import test from 'node:test'
import assert from 'node:assert/strict'
import {combatAim,observeMovement,unsafeEngage} from '../web/bot-combat.js'
import {travel} from '../web/nav.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'

const skills=[
  {name:'Cloudchaser',id:538,slot:1,d:6,speed:10,ticks:19,side:3},
  {name:'Thunderblaze',id:537,slot:0,d:6.4,speed:15.8,ticks:6,side:2.5}
]

for(const {name,id,slot,d,speed,ticks,side} of skills){
  test(name+' leads a crossing hero on either side of the movement order',()=>{
    for(const level of ['Easy','Standard','Hard'])for(const team of [1,0]){
      const g=new Match(heroes.find(h=>h.id===166),{leadAim:false,groupAim:false},null,heroes,null,level)
      const index=team?5:1
      const u=Object.assign(g.heroes[index],g.makeHero(heroes.find(h=>h.id===id),team,index%5))
      const e=team?g.player:g.heroes[5]
      g.wave=Infinity
      g.time=50
      Object.assign(u,{x:46,y:52,ranks:[1,1,1],level:4,cd:[80,80,80],nextShop:90})
      u.cd[slot]=0
      Object.assign(e,{x:46+d,y:52-speed/10,revealed:99,moving:true,nextShop:90})
      // Three visible steps ending at y=52. The player walks before
      // the opposing bot and the opposing runner after the allied bot.
      const walk=()=>{travel(e,{x:0,y:1},speed/30);e.moving=true}
      for(let n=0;n<4;n++){
        if(n)walk()
        g.time+=1/30
        observeMovement(g,1/30)
      }
      const bot=g.bot,hp=e.hp
      g.bot=(hero,dt)=>{
        if(hero===u)bot.call(g,hero,dt)
        else if(hero===e)walk()
      }
      g.playerActions=()=>{if(team)walk()}
      g.tick(1/30)
      const dir=u.cloudStrike?.v||u.lightningDash?.dir
      for(let n=1;n<=ticks;n++)g.tick(1/30)
      const assisted=!team||level!=='Easy'
      assert.ok(dir,level)
      assert.equal(dir.y>.1,assisted)
      assert.equal(e.hp<hp,assisted)
    }
  })

  test(name+' tries for two visible hits without giving up the first target or rescue link',()=>{
    for(const mode of ['open','hidden','shroud','physical','tower','link']){
      const g=new Match(heroes[0],{leadAim:false,groupAim:false},null,heroes,null,'Standard')
      const u=Object.assign(g.heroes[5],g.makeHero(heroes.find(h=>h.id===id),1,0))
      g.time=30
      g.wave=Infinity
      g.bot=g.defend=g.playerActions=()=>{}
      Object.assign(u,{x:50,y:48,ranks:[1,1,1],nextShop:99})
      const e=g.player,other=g.heroes[1]
      for(const h of [e,other])Object.assign(h,{hp:5000,max:5000,nextShop:99,revealed:100})
      Object.assign(e,{x:55,y:48})
      Object.assign(other,{x:56,y:48+side})
      if(mode==='hidden')g.concealed=v=>v===other
      if(mode==='shroud')other.shroud=31
      if(mode==='physical')other.immune=other.indomitable=31
      if(mode==='tower')g.defenses.push({x:53,y:51,range:3,hp:1000,team:0})
      if(mode==='link'){
        const ally=Object.assign(g.heroes[6],{x:50,y:37.2,hp:100})
        u.link={ally,life:ally.life,left:3}
      }
      const aim=combatAim(g,u,e,slot,5)
      const turn=mode==='open'||mode==='physical'&&id===537
      assert.equal(aim.y>0,turn,mode)
      if(mode==='link'){
        u.link.ally.hp=u.link.ally.max
        assert.ok(combatAim(g,u,e,slot,5).y>0)
      }
      if(!turn)continue
      assert.ok(g.cast(u,slot,aim))
      for(let n=0;n<ticks;n++)g.tick(1/30)
      assert.ok(e.hp<5000&&other.hp<5000,mode)
    }
  })
}

test('Burst Ram keeps the safe direct cast if a group turn would break a rescue link',()=>{
  const g=new Match(heroes[0],{},null,heroes,null,'Standard')
  const u=Object.assign(g.heroes[5],g.makeHero(heroes.find(h=>h.id===105),1,0))
  g.time=30
  Object.assign(u,{x:50,y:48,ranks:[1,1,1]})
  const e=Object.assign(g.player,{x:55,y:48,revealed:100})
  Object.assign(g.heroes[1],{x:55.5,y:51,revealed:100})
  const turn=combatAim(g,u,e,0,5)
  assert.ok(turn.y>0)
  const ally=Object.assign(g.heroes[6],{x:50,y:37.2,hp:100})
  u.link={ally,life:ally.life,left:3}
  assert.ok(unsafeEngage(g,u,0,turn,e))
  const direct=combatAim(g,u,e,0,5)
  assert.equal(direct.y,0)
  assert.ok(!unsafeEngage(g,u,0,direct,e))
  assert.ok(g.cast(u,0,direct))
  assert.equal(u.sweepDash.to.y,48)
})
