// Replay each draft with the same opponents, positions and combat seed
// on opposite sides. Separate wins by lineup from wins by map side.
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'
import {Match} from '../web/game.js'
import {draftPool,matchTeams} from '../web/heroes.js'
import {wealth} from '../web/equipment.js'
import {tickRate} from '../web/match-clock.js'

const slots=['Farm Lane','Clash Lane','Mid Lane','Jungle','Roaming']

export function pairedDraft(seed,arcana=true){
  // Separate the draft stream from combat. Adjacent seeds otherwise
  // produce almost identical first swaps in the lobby shuffle.
  let state=Math.imul(seed,0x9e3779b1)
  const pool=draftPool(()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  })
  // matchTeams puts the enemy marksman first. Seat each role in the
  // same slot on both sides so the swap preserves each starting position.
  const [a,b]=matchTeams(pool[0],pool).map(side=>slots.map(lane=>side.find(h=>h.lane===lane)))
  return [[...a,...b],[...b,...a]].map(draft=>{
    const game=new Match(draft[0],arcana?{arcana:{}}:{},null,draft)
    game.botPlayer=true
    game.seed=seed
    return game
  })
}

export function play(game,seconds=1500){
  let lead
  for(let i=1;i<=seconds*tickRate&&game.winner==null;i++){
    game.tick(1/tickRate)
    if(i===240*tickRate){
      lead=Math.round(game.heroes.reduce((sum,u)=>sum+(u.team?-1:1)*wealth(u),0))
    }
  }
  return {side:game.winner,time:Math.round(game.time),lead}
}

export function summarize(pairs){
  let blue=0,red=0,live=0,sameSideWinsBoth=0,sameLineupWinsBoth=0
  const leads=[]
  for(const pair of pairs){
    for(const {side,lead} of pair){
      if(side==null)live++
      else if(side===0)blue++
      else red++
      if(lead!=null)leads.push(lead)
    }
    if(pair.some(g=>g.side==null))continue
    if(pair[0].side===pair[1].side)sameSideWinsBoth++
    else sameLineupWinsBoth++
  }
  return {blue,red,live,sameSideWinsBoth,sameLineupWinsBoth,
    blueGoldLeadAt4:leads.length?Math.round(leads.reduce((a,b)=>a+b,0)/leads.length):null,
    openings:leads.length}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {values}=parseArgs({options:{
    pairs:{type:'string',default:'6'},seed:{type:'string',default:'12345'},'no-arcana':{type:'boolean'}
  }})
  const count=Number(values.pairs),start=Number(values.seed)
  if(!Number.isSafeInteger(count)||count<1||!Number.isSafeInteger(start)||start<1||start+count>2**32)
    throw Error('Use a positive integer pair count and a seed range within 1–4294967295')
  const pairs=[]
  for(let seed=start;seed<start+count;seed++){
    const games=pairedDraft(seed,!values['no-arcana'])
    const results=games.map(g=>play(g))
    pairs.push(results)
    const roster=games[0].heroes.map(h=>h.hero.id)
    console.log(seed,roster.slice(0,5).join('/'),'vs',roster.slice(5).join('/'),
      ...results.map(r=>(['Blue','Red'][r.side]??'Live')+' '+r.time+'s'))
  }
  console.log(summarize(pairs))
}
