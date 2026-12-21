import {firstRespawn} from './ace.js'
import {laneNames} from './shadow.js'
import {notifyMotion} from './assets/notify-motion.js'

const visibleSeconds=(notifyMotion.alpha.length-1)/notifyMotion.rate

const bosses=new Map([
  ['Tyrant',['tyrant','Reign']],
  ['Dark Tyrant',['tyrant-dark','Reign']],
  ['Overlord',['overlord','2 Vanguard waves']],
  ['Shadow Overlord',['overlord-dark','2 Vanguard waves']],
  ['Tempest Dragon',['storm','Storm Awakening']]
])

export const riverObjective=name=>bosses.has(name)

export function actorIcon(by,team){
  const color=team?'red':'blue'
  if(by==='Minions')return team?'notify-soldier-red':'notify-soldier'
  if(by==='Siege minion')return 'notify-cannon-'+color
  if(by==='Tower')return 'notify-tower-'+color
  if(by==='Crystal'||by==='Fountain')return 'notify-crystal-'+color
  if(by==='Vanguard'||by==='Shadow Vanguard')return 'notify-vanguard'
  if(bosses.has(by))return 'notify-'+bosses.get(by)[0]
  if(team===2)return 'notify-wild'
}

export function objectiveBanner(event){
  const {team,by,lane,name}=event
  const side=team?'Red':'Blue'
  const boss=bosses.get(name)
  if(boss&&event.steal)return {team,by,title:'Crucial Kill Theft',icon:actorIcon(name,team),
    detail:by+' · '+name+' +'+event.steal+'g'}
  if(boss)return {team,by,title:name,icon:actorIcon(name,team),detail:side+' · '+by+' · '+boss[1]}
  if(name==='Shadow Vanguard')return {team,by,title:name,icon:actorIcon(name,team),
    detail:side+' · '+by+' · '+laneNames[lane]+' Lane'}
  if(['Outer tower','Inner tower','High ground tower'].includes(name)){
    return {team,by,title:team?'Allied tower lost':'Enemy tower down',icon:actorIcon('Tower',1-team),
      detail:by+' · '+laneNames[lane]+' Lane · '+name}
  }
}

// Hero defeats take the banner immediately. Keep nearby objectives in order
// through a fight, but discard stale calls rather than replaying a long backlog.
export function bannerFeed(g){
  const pending=[]
  let cursor=0,active,start,ace
  return ()=>{
    while(cursor<g.objectives.length){
      const event=g.objectives[cursor++]
      const banner=objectiveBanner(event)
      if(banner)pending.push({time:event.time,banner})
    }
    const last=g.combatLog.at(-1)
    // Keep the final kill and its Ace together. A newer kill still takes priority.
    if(last&&g.time-last.at<3.8){
      const age=g.time-last.at
      if(last.aceTeam!=null&&age>=1.6&&firstRespawn(g,last.aceTeam)){
        if(ace?.event!==last)ace={event:last,fallen:g.heroes.filter(u=>u.team===last.aceTeam)}
        return ace
      }
      if(age<visibleSeconds&&ace?.event!==last){
        if(active&&g.time-start<.75)pending.unshift(active)
        active=null
        return last
      }
    }
    if(active&&g.time-start<visibleSeconds)return active.banner
    while(pending.length&&g.time-pending[0].time>=6)pending.shift()
    active=pending.shift()
    start=g.time
    if(active)active.banner.at=start
    return active?.banner
  }
}
