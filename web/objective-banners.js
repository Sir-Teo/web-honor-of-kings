import {laneNames} from './shadow.js'

const bosses=new Map([
  ['Tyrant',['tyrant','Reign']],
  ['Dark Tyrant',['tyrant-dark','Reign']],
  ['Overlord',['overlord','2 Vanguard waves']],
  ['Shadow Overlord',['overlord-dark','2 Vanguard waves']],
  ['Tempest Dragon',['storm','Storm Awakening']]
])

export function objectiveBanner(event){
  const {team,by,lane,name}=event
  const side=team?'Red':'Blue'
  const boss=bosses.get(name)
  if(boss)return {team,by,title:name,icon:'map-'+boss[0],detail:side+' · '+by+' · '+boss[1]}
  if(name==='Shadow Vanguard')return {team,by,title:name,icon:'map-overlord-dark',
    detail:side+' · '+by+' · '+laneNames[lane]+' Lane'}
  if(['Outer tower','Inner tower','High ground tower'].includes(name)){
    return {team,by,title:team?'Allied tower lost':'Enemy tower down',icon:'notify-tower',
      detail:by+' · '+laneNames[lane]+' Lane · '+name}
  }
}

// Hero defeats take the banner immediately. Keep nearby objectives in order
// through a fight, but discard stale calls rather than replaying a long backlog.
export function bannerFeed(g){
  const pending=[]
  let cursor=0,active,start
  return ()=>{
    while(cursor<g.objectives.length){
      const event=g.objectives[cursor++]
      const banner=objectiveBanner(event)
      if(banner)pending.push({time:event.time,banner})
    }
    const last=g.combatLog.at(-1)
    if(last&&g.time-last.at<2.6){
      if(active&&g.time-start<.75)pending.unshift(active)
      active=null
      return last
    }
    if(active&&g.time-start<2.6)return active.banner
    while(pending.length&&g.time-pending[0].time>=6)pending.shift()
    active=pending.shift()
    start=g.time
    return active?.banner
  }
}
