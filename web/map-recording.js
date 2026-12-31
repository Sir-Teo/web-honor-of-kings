import {recordings} from './recording-session.js'
export {finishRecording} from './recording-session.js'
import {fieldRecorder} from './field-recording.js'
import {soundRecorder} from './sound-recording.js'
import {signalRecorder} from './signal-recording.js'
import {floor,move} from './replay-motion.js'

// A recording is separate from the simulation and cannot reveal fogged units
// to the live minimap. One packed frame per six ticks, plus event boundaries.
const troopTypes=['troop','cannon','super','siege','vanguard','tempest','shadow']
const neutralTypes=['golem','wild','overlord','tyrant','overlord-dark','tyrant-dark','storm']
const header=4+6*10
const vitality=u=>u.hp>0?Math.min(255,Math.ceil(255*u.hp/u.max)):0
const coord=v=>Math.min(255,Math.max(0,Math.round(v*2.55)))

export function beginRecording(g){
  if(g.practice||g.heroes.length!==10||recordings.has(g))return
  recordings.set(g,{finish,frames:[],period:.2,next:0,events:0,field:fieldRecorder(g),
    audio:soundRecorder(g),signals:signalRecorder(g)})
  captureFrame(g)
}

export function captureFrame(g,force=false){
  const rec=recordings.get(g)
  if(!rec)return
  rec.field.capture(g,force)
  rec.audio.capture()
  rec.signals.capture()
  const events=g.combatLog.length+g.objectives.length
  const due=g.time+1e-7>=rec.next
  if(!due&&!force&&events===rec.events)return
  const {frames}=rec
  if(frames.at(-1)?.time===g.time)frames.pop()
  // Keep the full timeline even in unusually long games.
  if(frames.length>=12000){
    rec.frames=frames.filter((_,i)=>i%2===0)
    rec.period*=2
  }
  if(due)rec.next=g.time+rec.period
  rec.events=events
  const bytes=[]
  for(const n of g.score)bytes.push(n&255,n>>8)
  for(const u of g.heroes){
    const x=Math.round(u.x*100),y=Math.round(u.y*100)
    bytes.push(x&255,x>>8,y&255,y>>8,vitality(u),u.level|(u.recall>g.time?128:0))
  }
  for(const d of g.defenses)bytes.push(vitality(d))
  for(const u of g.units){
    if(!u.hp||u.retired)continue
    let type
    if(u.kind==='minion'){
      type=u.shadowVanguard?6:u.vanguard?(u.tempest?5:4):(u.siege?1:0)+(u.super?2:0)
      if(u.team)type+=8
    }else if(u.boss||u.kind==='golem'||u.kind==='wild'){
      type=16+neutralTypes.indexOf(u.boss?u.buff+(u.dark?'-dark':''):u.kind)
    }else continue
    bytes.push(type,coord(u.x),coord(u.y))
  }
  rec.frames.push({time:g.time,bytes:Uint8Array.from(bytes)})
}

function finish(g){
  const rec=recordings.get(g)
  captureFrame(g,true)
  recordings.delete(g)
  const {frames}=rec
  const sites=g.defenses.map(({x,y,team,kind})=>({x,y,team,kind}))
  const times=Float64Array.from(frames,f=>f.time)
  const offsets=new Uint32Array(frames.length+1)
  frames.forEach(({bytes},i)=>offsets[i+1]=offsets[i]+bytes.length)
  const data=new Uint8Array(offsets.at(-1))
  frames.forEach(({bytes},i)=>data.set(bytes,offsets[i]))
  const field=rec.field.finish()
  field.sounds=rec.audio.finish()
  field.signals=rec.signals.finish()
  return {version:1,ids:g.heroes.map(h=>h.hero.id),sites,times,offsets,data,field}
}

export function matchesReport(track,g){
  if(track?.version!==1)return false
  const {ids,sites,times,offsets,data}=track
  return Array.isArray(ids)&&ids.length===10&&ids.every((id,i)=>id===g.heroes[i]?.hero.id)
    &&Array.isArray(sites)&&sites.length===20&&sites.every(d=>d&&[0,1].includes(d.team)
      &&['base','tower'].includes(d.kind)&&Number.isFinite(d.x)&&Number.isFinite(d.y))
    &&times instanceof Float64Array&&times.length>0&&times.at(-1)===g.time
    &&offsets instanceof Uint32Array&&offsets.length===times.length+1&&offsets[0]===0
    &&data instanceof Uint8Array&&data.length===offsets.at(-1)
    &&times.every((t,i)=>{
      const size=offsets[i+1]-offsets[i]-header-sites.length
      return t>=0&&(!i||t>times[i-1])&&size>=0&&size%3===0
    })
}

// Reuse the combat samples during a dash and in the two map intervals
// containing its start and landing. A short out-and-back may otherwise
// disappear entirely between map frames. Older map tracks stand alone.
const markerTracks=new WeakMap()
function actorMarkers(field){
  if(field?.version!==1||!Array.isArray(field.actors))return
  if(!markerTracks.has(field)){
    const actors=field.actors.filter(a=>a?.kind==='hero')
    const shadows=field.shadowPaths&&field.actors.filter(a=>a?.shadow&&a.times?.length&&a.points?.length===4*a.times.length)
    markerTracks.set(field,{heroes:actors.length===10?actors:null,shadows})
  }
  return markerTracks.get(field)
}

function moveMarker(actor,hero,time,from,to){
  const travel=actor?.changes?.replayTravel
  if(!travel&&!actor?.blinks)return
  if(!(actor.times?.[0]<=time)||actor.points?.length!==actor.times.length*4)return
  const start=travel&&floor(travel,from,2)
  const dash=travel&&(travel[start+1]||travel[start+2]<=to)
  if(dash||actor.blinks?.some(t=>t>from&&t<=to)){
    move(hero,actor,time,!!(travel&&travel[floor(travel,time,2)+1]))
  }
}

// The compact map can lag a partial hit by up to six ticks. When a
// field track is present, read its health and max HP at the playhead.
// Map-only recordings keep their original byte samples.
function recordedFraction(actor,time,fallback){
  const hp=actor?.changes?.hp,max=actor?.changes?.max
  if(!hp||!max)return fallback/255
  const value=hp[floor(hp,time,2)+1],limit=max[floor(max,time,2)+1]
  return value>=0&&limit>0?Math.min(1,value/limit):fallback/255
}

export function frameAt({times,offsets,data,sites,field},time){
  let lo=0,hi=times.length
  while(lo+1<hi){
    const mid=(lo+hi)>>1
    if(times[mid]<=time)lo=mid
    else hi=mid
  }
  let p=offsets[lo]
  const word=i=>data[i]+256*data[i+1]
  // Hero positions are signed hundredths. The score remains unsigned.
  // In-range coordinates in existing recordings use the same bytes.
  const position=i=>(word(i)<<16>>16)/100
  const score=[word(p),word(p+2)],heroes=[],markers=[],tracks=actorMarkers(field),actors=tracks?.heroes
  p+=4
  const span=times[hi]-times[lo],fraction=span>0?Math.max(0,(time-times[lo])/span):0
  for(let i=0;i<10;i++,p+=6){
    let x=position(p),y=position(p+2)
    // Keep the byte value for map consumers, but calculate the displayed
    // percentage from the original ratio to avoid rounding up twice.
    const hpFraction=recordedFraction(actors?.[i],time,data[p+4])
    const hp=Math.ceil(255*hpFraction),q=offsets[hi]+4+i*6
    if(fraction&&hp&&data[q+4]){
      const dx=position(q)-x,dy=position(q+2)-y
      // Never glide through a recall, respawn, portal or blink.
      if(Math.hypot(dx,dy)<=Math.min(3.5,span*17)){
        x+=dx*fraction
        y+=dy*fraction
      }
    }
    const hero={x,y,hp,hpFraction,level:data[p+5]&127,recall:!!(data[p+5]&128)}
    if(actors&&!hp){
      const {deadUntil,sanctuary}=actors[i].changes??{}
      if(deadUntil)hero.deadUntil=deadUntil[floor(deadUntil,time,2)+1]
      const revive=sanctuary?floor(sanctuary,time,2):-1
      if(revive>=0&&sanctuary[revive+1])hero.sanctuary=sanctuary[revive+1]
    }
    if(actors&&hp){
      const actor=actors[i],recall=actor.changes?.recall
      if(recall)hero.recall=recall[floor(recall,time,2)+1]>time
      if(hi<times.length)moveMarker(actor,hero,time,times[lo],times[hi])
    }
    heroes.push(hero)
  }
  const defenses=sites.map(site=>({...site,hp:data[p++]}))
  for(;p<offsets[hi];p+=3){
    const code=data[p],kind=code>=16?neutralTypes[code-16]:troopTypes[code&7]
    if(kind==='shadow'&&tracks?.shadows?.length)continue
    if(kind)markers.push({kind,team:code>>3,x:data[p+1]/2.55,y:data[p+2]/2.55})
  }
  // At full speed a Vanguard can be 3.6 units ahead of the last map
  // sample. Keep its icon at the path head, even on a paused replay.
  if(tracks?.shadows)for(const a of tracks.shadows){
    if(time<a.times[0]||time>=a.end)continue
    const point={hp:1}
    move(point,a,time)
    markers.push({kind:'shadow',team:a.team,x:point.x,y:point.y})
  }
  return {score,heroes,defenses,markers}
}
