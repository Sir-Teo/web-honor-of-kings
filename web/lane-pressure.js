import {dist} from './kits.js'
import {visibleTroop,liveCall} from './signals.js'
import {nextDefense,approach,alliedAdvances,approaching,forecastRuns,earlierArrival} from './wave-approach.js'
export {nextDefense,approach,alliedAdvances}

export const defenseName=d=>d.kind==='base'?'Crystal':['','High ground','Inner','Outer'][d.tier]

export function lanePressure(g){
  const lanes=[],members=new Map(),runs=[],base=g.bases[g.player.team]
  for(const [index,m] of g.units.entries()){
    if(m.flight||!visibleTroop(g,m))continue
    const key=m.squad||m
    let row=members.get(key)
    if(!row){
      row={d:nextDefense(g,m.lane),squad:[],seconds:Infinity,index}
      members.set(key,row)
    }
    row.squad.push(m)
    // Signal the most advanced visible member of the deployment, even
    // if another soldier has a shorter path to the edge of tower range.
    if(dist(m,base)<dist(g.units[row.index],base))row.index=index
    const run=approach(m,row.d,g.time)
    if(run)runs.push(run)
  }
  forecastRuns(g,runs)
  for(const run of runs){
    const row=members.get(run.m.squad||run.m)
    if(earlierArrival(run,row)){row.seconds=run.seconds;row.blocker=run.blocker}
  }
  for(const row of members.values()){
    const lane=row.squad[0].lane
    if(earlierArrival(row,lanes[lane]))lanes[lane]=row
  }
  return lanes
}

// Only suggest an imminent clear when scouting the wave. Recheck the
// same unit and defense on release, including after a short map tap.
export function scoutPressure(g,point,previous){
  if(g.practice||g.winner!==null||!point&&!previous)return
  const runs=[]
  for(const m of point?g.units:[previous.m]){
    if(m.kind!=='minion'||m.flight||!point&&!g.units.includes(m))continue
    if(point&&dist(m,point)>=7||!visibleTroop(g,m))continue
    if(g.call?.waveTarget&&!g.call.holdWave&&g.call.squad.includes(m)&&liveCall(g))continue
    const d=nextDefense(g,m.lane)
    if(!point&&previous.d!==d)continue
    const run=approach(m,d,g.time)
    if(run&&run.seconds<=6)runs.push(run)
  }
  forecastRuns(g,runs)
  if(point)runs.sort((a,b)=>dist(a.m,point)-dist(b.m,point))
  return runs.find(run=>run.seconds<=6)
}

// Offer the push when scouting either the leading soldier or the
// structure. Tie the brief grace period after lifting to the same wave.
export function scoutSiege(g,point,previous){
  if(g.practice||g.winner!==null||!point&&!previous)return
  let best,limit=7
  for(const run of alliedAdvances(g).values()){
    const {m,d}=run
    if(run.blocker){
      if(run.seconds>4||!visibleTroop(g,run.blocker)||run.blocker.flight||
        g.call?.squad?.includes(run.blocker)&&liveCall(g))continue
    }else if(!approaching(run)||g.call?.objective===d&&liveCall(g))continue
    if(!point&&(previous.d!==d||previous.m!==m||previous.blocker!==run.blocker))continue
    const gap=point?Math.min(dist(point,d),dist(point,m)):0
    if(gap<limit){best=run;limit=gap}
  }
  if(best)return {...best,siege:true}
}

export function troopBadge(squad){
  const lead=squad[0]
  if(lead.shadowVanguard)return ['shadow','Shadow Vanguard']
  if(lead.vanguard)return lead.tempest?['tempest','Tempest Vanguard']:['vanguard','Vanguard']
  const side=lead.team?'-red':'-blue'
  if(squad.some(m=>m.super))return ['super'+side,'Super']
  const siege=squad.find(m=>m.siege)
  if(siege)return ['cannon'+side,siege.skin?.startsWith('ballista')?'Ballista':'Cannon']
  return ['troop'+side,squad.length===1?'Minion':'Minions']
}
