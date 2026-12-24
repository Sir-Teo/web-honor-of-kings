import {floor} from './replay-motion.js'
import {laneNames} from './shadow.js'

// Keep the six flowers independent. The tower can fall between map frames,
// including on the tick one of its defenders collects the last flower.
export function dewRecorder(g){
  const tracks=g.dew.map(({x,y,ready,tower})=>({x,y,first:ready,lane:tower.lane,end:Infinity,takes:[]}))
  function capture(g){
    for(let i=0;i<tracks.length;i++){
      const {tower,pickup}=g.dew[i],track=tracks[i]
      if(!tower.hp&&track.end===Infinity)track.end=g.time
      if(pickup&&track.takes.at(-2)!==pickup.at)track.takes.push(pickup.at,{...pickup})
    }
  }
  return {capture,tracks}
}

function pickupAt(track,t){
  const i=floor(track.takes,t+1e-8,2)
  if(i>=0)return track.takes[i+1]
}

export function restoreDew(game,tracks,t){
  if(!tracks)return
  for(const [i,d] of game.dew.entries()){
    const track=tracks[i]
    if(!track)continue
    d.pickup=pickupAt(track,t)
    d.ready=d.pickup?.ready??track.first
  }
}

export function dewEvents(tracks,heroes){
  const events=[]
  for(const track of tracks??[]){
    for(let j=1;j<track.takes.length;j+=2){
      const {at,collector,partner}=track.takes[j]
      const who=heroes[collector]?.hero.name
      if(!who)continue
      const shared=partner!=null&&heroes[partner]?.hero.name
      const name=who+(shared?' shared Healing Dew with '+shared:' collected Healing Dew')+' · '+laneNames[track.lane]
      events.push({at,caster:collector,name})
    }
  }
  return events
}

export function paintRecordedDew(ctx,icon,tracks,t,size,sight){
  if(!icon?.naturalWidth)return
  for(const track of tracks){
    if(t>=track.end||sight&&!sight.sees(track))continue
    const ready=pickupAt(track,t)?.ready??track.first
    if(t+1e-8>=ready)ctx.drawImage(icon,track.x*(size/100)-5,track.y*(size/100)-5,10,10)
  }
}
