import {Match} from './game.js'
import {matchBuild} from './loadouts.js'
import {dist} from './kits.js'

// Keep the same seats, common spells and loadouts as Confirm. No history,
// proficiency or saved replays are written for an exhibition match.
export function watchGame({pick,pool,settings,common,botSpells,level,botLoadouts}){
  const game=new Match(pick,settings,null,pool,botSpells,level,botLoadouts)
  game.botPlayer=true
  game.player.common=common
  game.player.botBuild=matchBuild(game.player,settings)
  return game
}

// Only the renderer gets full sight. The AI still queries the live
// match's team-specific brush, scouting, targeting and cooldown rules.
export function observerView(game){
  const all=[{team:0,x:50,y:50,range:100,until:Infinity}]
  // Each hero has one opposing team. Store its latest observation as a
  // point, never a reference to the actor that can move out of sight.
  const sightings=new Map()
  function observe(){
    for(const u of game.heroes){
      const fallen=!u.hp&&u.defeat
      if(fallen){
        if(fallen.at!==game.time||!(u.team?fallen.visible:fallen.redVisible))continue
      }else if(!u.hp||game.concealed(u,1-u.team))continue
      let p=sightings.get(u)
      if(!p)sightings.set(u,p={})
      const source=fallen||u
      p.x=source.x;p.y=source.y;p.at=game.time
    }
  }
  observe()
  return Object.assign(Object.create(game),{
    observe,
    sighting(u){
      if(this.visionTeam==null||u.team===this.visionTeam)return
      return sightings.get(u)
    },
    replay:true,input:{move:{x:0,y:0},spectator:game.player},
    scouts:all,visionTeam:null,
    setVision(team){
      this.visionTeam=team
      // Inherit the current scout list, including newly created reveals.
      if(team==null)this.scouts=all
      else delete this.scouts
    },
    concealed(u,team,sight){
      return this.visionTeam!=null&&game.concealed(u,this.visionTeam,sight)
    },
    settings:{...game.settings,edgeAlerts:false,visionRange:false,lastHitHints:false,shotWarnings:false}
  })
}

// Pick a participant rather than a point on the ground so the camera
// follows a moving fight. Prefer a threatened crystal to a distant duel.
export function actionHero(g,current,team=null){
  const eligible=u=>team==null||team===u.team
  let best=current.hp&&eligible(current)?current:g.heroes.find(h=>h.hp&&eligible(h))??g.heroes.find(eligible)??current,score=0
  for(const u of g.heroes){
    if(!u.hp||!eligible(u))continue
    let weight=0
    if(u.heroCombat>g.time-3){
      weight=8+2*(1-u.hp/u.max)
      for(const v of g.heroes)if(v.hp&&v.team!==u.team&&dist(u,v)<12&&(team==null||!g.concealed(v,team)))weight+=2
    }
    for(const d of g.defenses){
      if(d.hp&&d.underAttackUntil>g.time&&dist(u,d)<d.range+4)
        weight=Math.max(weight,(d.kind==='base'?24:5)+(u.team!==d.team?1:0))
    }
    for(const b of g.bosses)if(b.hp&&b.aggro&&dist(u,b)<12&&(team==null||!g.concealed(b,team)))
      weight=Math.max(weight,b.aggro===u?8:7)
    if(weight&&u===current)weight+=1
    if(weight>score){best=u;score=weight}
  }
  return best
}
