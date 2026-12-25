import {wealth} from './equipment.js'
import {voteMotion} from './assets/vote-motion.js'
import {shareStatus} from './team-messages.js'

export const voteDuration=voteMotion.seconds
export function waitToVote(g){
  return Math.max(0,Math.ceil((g.voteReady??360)-g.time))
}

function available(g){
  return !g.practice&&!g.botPlayer&&g.winner===null&&!g.vote&&!waitToVote(g)
}

const allies=g=>g.heroes.filter(u=>u!==g.player&&u.team===g.player.team)
const personal=u=>Math.min(2,Math.max(-2,(u.deaths-u.kills)*.5))

export function propose(g){
  if(!available(g))return false
  g.vote={start:g.time,ballots:[true],answeredAt:g.time,bots:allies(g),nextBot:0}
  return true
}

// Allies weigh the current team deficit and their own chance of a comeback.
function pressure(g){
  const team=g.player.team,enemy=1-team
  const gold=[0,0],lost=[0,0]
  for(const h of g.heroes)gold[h.team]+=wealth(h)
  for(const d of g.defenses)if(d.kind==='tower'&&!d.hp)lost[d.team]++
  const deficit=(gold[enemy]-gold[team])/Math.max(1,gold[enemy],gold[team])
  return (g.score[enemy]-g.score[team])*.7+(lost[team]-lost[enemy])*2+20*deficit
}

// An ace or lost high-ground tower can prompt the most discouraged ally.
// In a solo match one bot always wants to keep playing on a bot proposal.
// The other three cannot end the player's match without their vote.
export function considerSurrender(g,team){
  if(team!==g.player.team||!available(g)||pressure(g)<5)return false
  const bots=allies(g).sort((a,b)=>personal(b)-personal(a))
  if(bots.length!==4)return false
  const initiator=bots.shift()
  g.vote={start:g.time,ballots:[true],initiator:initiator.hero.name,bots,nextBot:0}
  if(g.autoRejectVote||g.settings.autoReject)respond(g,false)
  return true
}

function ballot(g,yes){
  const v=g.vote
  v.ballots.push(yes)
  const votes=v.ballots.filter(Boolean).length
  if(votes>=4){
    const team=g.player.team
    g.bases[team].hp=0
    g.objectives.push({team,time:g.time,name:'Surrender',by:votes+' votes'})
    g.winner=1-team
    g.vote=null
  }else if(v.ballots.length-votes>=2){
    v.failedAt=g.time
    g.voteReady=g.time+120
  }
}

export function pending(g){
  const v=g.vote
  return !!v?.initiator&&g.winner===null&&v.failedAt==null&&v.answeredAt==null
}

export function respond(g,yes,restOfMatch=false){
  if(!pending(g)||g.time>=g.vote.start+voteDuration||typeof yes!=='boolean'||yes&&restOfMatch)return false
  if(restOfMatch)g.autoRejectVote=true
  g.vote.answeredAt=g.time
  g.vote.declined=!yes
  ballot(g,yes)
  return true
}

export function rally(g){
  const v=g.vote
  if(!v?.initiator||g.winner!==null||v.failedAt!=null||v.rallied||g.time>=v.start+voteDuration)return false
  if(!shareStatus(g,{text:'Keep fighting! We can turn this around.',image:'assets/cheer-punch.png'}))return false
  v.rallied=true
  return true
}

export function advanceVote(g){
  const v=g.vote
  if(!v||g.winner!==null)return
  if(v.failedAt!=null){
    if(g.time-v.failedAt>=2)g.vote=null
    return
  }
  if(pending(g)&&g.settings.autoReject)respond(g,false)
  // Response time is independent of the order in which the human votes.
  while(g.vote&&v.failedAt==null&&v.nextBot<v.bots.length&&g.time-v.start>=2*(v.nextBot+1)){
    const i=v.nextBot++
    const keepPlaying=v.initiator&&i===v.bots.length-1
    ballot(g,!keepPlaying&&pressure(g)+personal(v.bots[i])>=5+i)
  }
  if(pending(g)&&g.time-v.start>=voteDuration){
    v.answeredAt=g.time
    ballot(g,false)
  }
}
