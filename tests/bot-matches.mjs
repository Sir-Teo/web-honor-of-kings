// Exercise the full simulation without browser input or rendering.
import assert from 'node:assert/strict'
import {tickRate} from '../web/match-clock.js'
import {Match} from '../web/game.js'
import {heroes,matchTeams,swapBotLanes} from '../web/heroes.js'
import {open} from '../web/nav.js'

const steals={retreat:0,chase:0}
const stats=[0,1].map(()=>({flash:0,smite:0,heal:0,allyHeals:0}))
class BotMatch extends Match{
  useCommon(u,aim){
    const {x,y,healing}=u
    if(!super.useCommon(u,aim))return false
    const team=stats[u.team]
    team[u.common]=(team[u.common]||0)+1
    assert.ok(u.commonReady>this.time)
    if(u.common==='flash'){
      assert.ok(open(u.x,u.y))
      assert.ok(Math.hypot(u.x-x,u.y-y)>=2.5)
    }
    const target=aim?.smiteUnit
    if(u.common==='smite'&&target?.hero&&target.hp>0&&target.smiteSlow>this.time){
      assert.ok(u.smiteSpeed>this.time)
      steals[u.retreat?'retreat':'chase']++
    }
    // Healing credit only counts HP actually restored to another hero.
    if(u.common==='heal'&&u.healing>healing)team.allyHeals++
    return true
  }
}

const custom=['execute','stun','sprint','frenzy','cleanse','intimidate','disrupt','smite','heal']
for(const offset of [0,5,11,17,3,1,7]){
  let pool=heroes.slice(offset).concat(heroes.slice(0,offset))
  if(offset===1){
    const pick=pool[0]
    const allies=matchTeams(pick,pool)[0]
    pool=swapBotLanes(pick,pool,0,allies[1].lane,allies[2].lane)
    pool=swapBotLanes(pick,pool,1,'Jungle','Mid Lane')
    pool=swapBotLanes(pick,pool,1,'Roaming','Farm Lane')
    assert.equal(pool[0],pick)
  }
  // The full custom draft gives Execute to a jungler who may spend
  // the entire match outside lethal range. Also exercise both solo lanes
  // with Execute while keeping both junglers on their normal spells.
  const lineup=matchTeams(pool[0],pool).flat()
  const overrides=offset===3?Object.fromEntries(lineup.slice(1).map((hero,i)=>[hero.id,custom[i]])):
    offset===7?Object.fromEntries(lineup.filter(h=>h.lane==='Clash Lane').map(h=>[h.id,'execute'])):undefined
  const g=new BotMatch(pool[0],{},null,pool,overrides)
  if(offset===3)assert.deepEqual(g.heroes.slice(1).map(u=>u.common),custom)
  if(offset===7)for(const h of g.heroes){
    if(h.hero.lane==='Clash Lane')assert.equal(h.common,'execute')
    if(h.hero.lane==='Jungle')assert.equal(h.common,'smite')
  }
  g.playerActions=dt=>g.bot(g.player,dt)
  for(let i=0;i<20*60*tickRate&&g.winner===null;i++){
    g.tick(1/tickRate)
    if(i%tickRate===0)for(const u of g.heroes){
      assert.ok(Number.isFinite(u.x+u.y+u.hp),u.hero.name+' at '+g.time)
    }
  }
  assert.ok([0,1].includes(g.winner),'Unfinished draft '+offset)
  assert.ok(g.defenses.some(d=>d.kind==='base'&&d.team!==g.winner&&!d.hp))
  console.log(pool[0].name,Math.floor(g.time)+'s',g.score.join('–'),'winner',g.winner)
}

for(const [team,counts] of stats.entries()){
  console.log('Team',team,counts)
  for(const [key,n] of Object.entries(counts))assert.ok(n>0,'No '+key+' for team '+team)
}

for(const key of custom)assert.ok(stats.some(team=>team[key]>0),'Unused custom spell '+key)

console.log('Nonlethal Smite Aura slows',steals)
