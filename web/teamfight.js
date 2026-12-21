// Regional S25 highlight tiers. Group nearby exchanges in the browser
// because the package doesn't include the server's teamfight detector.
export const keyGold=60,perfectGold=120
const quiet=5,radius=17
export function playLabel({kind,gold}){
  const grade=gold===perfectGold?'Perfect':'Key'
  return grade+' '+({damage:'teamfight damage',taken:'damage taken',initiation:'initiation'})[kind]
}

export function rewardNotice(g,title,gold,victim,duration){
  g.controlHighlight={until:g.time+duration,title,gold,victim,text:title+' · +'+gold+' gold'}
}

function nearby(g,v){
  let nearest,distance=radius
  for(const f of g.exchanges||[]){
    if(g.time-f.last>quiet+1e-8)continue
    const d=Math.hypot(v.x-f.x,v.y-f.y)
    if(d<=distance){nearest=f;distance=d}
  }
  return nearest
}

function side(){
  return {damage:new Map(),taken:new Map(),fallen:new Set(),total:0}
}
function add(map,u,amount){map.set(u,(map.get(u)||0)+amount)}

// Count actual hero HP removed, consistently with the damage report.
// Anchor contacts at impact, including projectiles fired across the map.
export function fightContact(g,u,v,hit,action){
  if(g.practice)return
  let f=nearby(g,v)
  if(!f){
    f={start:g.time,teams:[side(),side()]}
    g.exchanges??=[]
    g.exchanges.push(f)
  }
  f.x=v.x;f.y=v.y;f.last=g.time
  if(action){
    // Contact and control may be resolved in either order in the same hit.
    if(g.time-f.start>.5)return
    f.opener??={u,action,targets:new Set()}
    if(f.opener.action===action&&f.opener.u===u)f.opener.targets.add(v)
    return
  }
  const team=f.teams[u.team]
  team.total+=hit
  add(team.damage,u,hit)
  add(f.teams[v.team].taken,v,hit)
}

export function fightDefeat(g,killer,v,event,contributors){
  for(const fight of g.exchanges||[])if(fight.teams[v.team].taken.has(v))fight.teams[v.team].fallen.add(v)
  if(!killer)return
  const f=nearby(g,v)
  if(!f||!f.teams[v.team].taken.has(v))return
  const team=f.teams[killer.team]
  team.event??=event
  const first=f.opener
  if(!team.initiator&&first?.targets.has(v)&&contributors.includes(first.u)&&first.u.team===killer.team){
    team.initiator=first.u
    team.event=event
  }
}

function settle(g,f){
  // A duel, a gank and a wave clear cannot earn teamfight payouts.
  if(f.teams.some(t=>t.taken.size<3))return
  for(const [index,team] of f.teams.entries()){
    const event=team.event
    if(!event)continue
    let local=0,description
    function pay(u,kind,share){
      const gold=share>=90?perfectGold:keyGold
      const award={id:u.hero.id,kind,gold,at:g.time}
      if(share!=null)award.share=share
      event.teamAwards??=[]
      event.teamAwards.push(award)
      u.gold+=gold
      if(u===g.player){
        local+=gold
        description=local===gold?playLabel(award):'Teamfight highlights'
      }
    }
    if(team.initiator)pay(team.initiator,'initiation')
    for(const kind of ['damage','taken']){
      const total=kind==='damage'?team.total:f.teams[1-index].total
      for(const [u,amount] of team[kind]){
        if(kind==='taken'&&(!u.hp||team.fallen.has(u)))continue
        const share=Math.floor(100*amount/total+1e-8)
        if(share>=50)pay(u,kind,share)
      }
    }
    if(local){
      const u=g.player
      g.effect('gold',u,u,'#ffdf79',1.7,1,'+'+local+'g').curve='kill'
      g.cue(u,'kill-bonus')
      rewardNotice(g,description,local,event.victim,2)
    }
    if(event.teamAwards)g.teamAwardCount=(g.teamAwardCount||0)+event.teamAwards.length
  }
}

export function settleFights(g){
  if(!g.exchanges?.length)return
  for(let i=g.exchanges.length-1;i>=0;i--){
    const f=g.exchanges[i]
    if(g.winner==null&&g.time-f.last<quiet-1e-8)continue
    g.exchanges.splice(i,1)
    settle(g,f)
  }
}
