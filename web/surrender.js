import {wealth} from './equipment.js'

export const voteDuration=8
export function waitToVote(g){
  return Math.max(0,Math.ceil((g.voteReady??360)-g.time))
}

export function propose(g){
  if(g.winner!==null||g.vote||waitToVote(g))return false
  g.vote={start:g.time,ballots:[true]}
  return true
}

// Allies weigh the current team deficit and their own chance of a comeback.
// A personal losing streak alone is never enough to concede a close game.
function agrees(g,ally,index){
  const team=g.player.team,enemy=1-team
  const gold=[0,0],lost=[0,0]
  for(const h of g.heroes)gold[h.team]+=wealth(h)
  for(const d of g.defenses)if(d.kind==='tower'&&!d.hp)lost[d.team]++
  const deficit=(gold[enemy]-gold[team])/Math.max(1,gold[enemy],gold[team])
  const pressure=(g.score[enemy]-g.score[team])*.7+(lost[team]-lost[enemy])*2+20*deficit
  const personal=Math.min(2,Math.max(-2,(ally.deaths-ally.kills)*.5))
  return pressure+personal>=5+index
}

export function advanceVote(g){
  const v=g.vote
  if(!v||g.winner!==null)return
  if(v.failedAt!=null){
    if(g.time-v.failedAt>=2)g.vote=null
    return
  }
  const allies=g.heroes.filter(u=>u!==g.player&&u.team===g.player.team)
  while(v.ballots.length<5&&g.time-v.start>=voteDuration*v.ballots.length/4){
    const i=v.ballots.length-1
    v.ballots.push(agrees(g,allies[i],i))
    const yes=v.ballots.filter(Boolean).length
    if(yes>=4){
      const team=g.player.team
      g.bases[team].hp=0
      g.objectives.push({team,time:g.time,name:'Surrender',by:yes+' votes'})
      g.winner=1-team
      g.vote=null
      return
    }
    if(v.ballots.length-yes>=2){
      v.failedAt=g.time
      g.voteReady=g.time+120
      return
    }
  }
}
