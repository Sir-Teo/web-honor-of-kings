import {oakPath} from './yu-timing.js'
import {cinderPoint} from './angela-path.js'
import {noteTrailLife,replayTrail} from './note-trail.js'
import {floor as frameIndex} from './replay-motion.js'

// Each row starts with seconds since release. Only record fields consumed
// by the field renderers. Keep launch vectors separate from mutable paths.
const xy=['x','y']
const motion={
  sunArrows:[...xy,'travel'],rockets:[...xy,'travel'],airships:xy,
  fireballs:[...xy,'left'],dajiShots:[...xy,'left','age'],oakBolts:[...xy,'distance'],
  daggers:xy,judgments:xy,feathers:[...xy,'left'],timeShots:xy,notes:[...xy,'remaining'],
  fan:[...xy,'dx','dy','left'],blade:xy,melee:[],
  // Fixed centers or an analytic arc between two fixed endpoints.
  bombs:[],timeFields:[],cinders:[]
}
const lists=Object.keys(motion).filter(k=>!['fan','blade','melee'].includes(k))
const fields=['x','y','dx','dy','team','color','kind','start','release','flyAt','at','until','range','width','radius','front',
  'reach','slot','lane','i','order','life','launched','ultimate','armored','meleeAt']
function initial(s){
  const props={}
  for(const k of fields){
    const v=s[k]
    if(v!=null&&typeof v!=='object'&&typeof v!=='function')props[k]=v
  }
  for(const k of ['axis','v','center','origin']){
    const p=s[k]
    if(p)props[k]={x:p.x,y:p.y}
  }
  if(s.flight)props.flight={lateral:s.flight.lateral,drop:s.flight.drop,back:s.flight.back}
  return props
}

export function spellRecorder(units){
  const paths=[],active=new Map(),seenNotes=new WeakSet()
  function sample(key,s,t,owner){
    if(s.drawing||key==='fireballs'&&!s.launched||key==='feathers'&&t<s.release)return
    const target=units.get(s.target)?.id
    let path=active.get(s)
    // Rebounds change target and reset the note's height clock.
    if(!path||path.target!==target){
      const from=units.get(owner)?.id
      if(from==null||s.target&&target==null)return
      if(path)path.until=t
      path={key,from,target,at:t,props:initial(s),points:[]}
      if(key==='judgments')path.props.legacy=s.legacy
      if(key==='feathers'&&s.scatter)path.props.scatter=true
      if(key==='notes'){
        if(active.has(s))delete path.props.origin
        if(s.legTime!=null)path.props.legTime=s.legTime
        if(s.corner)path.corner=s.corner
        seenNotes.add(s.trail)
      }
      if(key==='melee')path.props.sweep={...s.sweep}
      if(key==='timeFields')path.props.color=s.shot.color
      if(key==='timeShots')path.props.spawn=s.spawn
      active.set(s,path)
      paths.push(path)
    }
    path.last=t
    if(s.detonate&&!path.detonate){
      path.stopped=t
      path.detonate=s.detonate
      if(key==='judgments'&&s.center)path.blast={...s.center}
    }
    if(key==='oakBolts'&&s.flyAt!=null){
      // Preserve the still muzzle and the exact turn from rest to flight
      // between ticks. A straight shot needs no further position samples.
      if(!path.points.length){
        const {x,y,distance:d,reach,v,flyAt}=s
        path.points.push(0,x,y,d)
        if(flyAt>t)path.points.push(flyAt-t,x,y,0)
        path.points.push(flyAt-t+reach/oakPath.speed,x+v.x*(reach-d),y+v.y*(reach-d),reach)
      }
      return
    }
    const keys=motion[key]
    if(!keys.length)return
    const p=path.points,age=t-path.at
    if(p.at(-keys.length-1)===age)p.length-=keys.length+1
    p.push(age)
    for(const k of keys)p.push(s[k]??0)
  }
  function capture(g){
    const t=g.time
    let list
    if((list=g.sunArrows).length)for(let i=0;i<list.length;i++)sample('sunArrows',list[i],t,list[i].u)
    if((list=g.rockets).length)for(let i=0;i<list.length;i++)sample('rockets',list[i],t,list[i].u)
    if((list=g.airships).length)for(let i=0;i<list.length;i++)sample('airships',list[i],t,list[i].u)
    if((list=g.fireballs).length)for(let i=0;i<list.length;i++)sample('fireballs',list[i],t,list[i].u)
    if((list=g.dajiShots).length)for(let i=0;i<list.length;i++)sample('dajiShots',list[i],t,list[i].u)
    if((list=g.oakBolts).length)for(let i=0;i<list.length;i++)sample('oakBolts',list[i],t,list[i].u)
    if((list=g.daggers).length)for(let i=0;i<list.length;i++)sample('daggers',list[i],t,list[i].u)
    if((list=g.judgments).length)for(let i=0;i<list.length;i++)sample('judgments',list[i],t,list[i].u)
    if((list=g.feathers).length)for(let i=0;i<list.length;i++)sample('feathers',list[i],t,list[i].u)
    if((list=g.timeShots).length)for(let i=0;i<list.length;i++)sample('timeShots',list[i],t,list[i].u)
    if((list=g.notes).length)for(let i=0;i<list.length;i++)sample('notes',list[i],t,list[i].u)
    if((list=g.bombs).length)for(let i=0;i<list.length;i++)sample('bombs',list[i],t,list[i].u)
    if((list=g.timeFields).length)for(let i=0;i<list.length;i++)sample('timeFields',list[i],t,list[i].shot.u)
    if((list=g.cinders).length)for(let i=0;i<list.length;i++)sample('cinders',list[i],t,list[i].u)
    // A point-blank hit may retire between two captures. Record the strip
    // at impact, with zero active time so it cannot spawn a second head.
    if(g.noteTails.length)for(const {trail,u,start,origin,release,dx,dy} of g.noteTails){
      if(seenNotes.has(trail))continue
      seenNotes.add(trail)
      const from=units.get(u)?.id
      if(from==null)continue
      const {x,z}=trail.at(-1)
      paths.push({key:'notes',from,at:t,until:t,instant:true,props:{start,origin,release,dx,dy},points:[0,x,z,0]})
    }
    const heroes=g.heroes
    for(let i=0;i<heroes.length;i++){
      const u=heroes[i]
      if(u.fan?.x!=null)sample('fan',u.fan,t,u)
      if(u.blade?.x!=null)sample('blade',u.blade,t,u)
    }
    const shots=g.shots
    for(let i=0;i<shots.length;i++){
      const s=shots[i]
      if(s.sweep&&!s.done&&s.meleeAt!=null)sample('melee',s,t,s.u)
    }
    if(active.size)for(const [s,path] of active)if(path.last!==t){
      path.until=t
      // The simulation removes the note on this tick. Save its actual
      // endpoint for the fading strip without extending the projectile.
      if(path.key==='notes')path.tip={x:s.x,y:s.y,remaining:s.remaining}
      active.delete(s)
    }
  }
  function finish(){
    for(const path of paths){
      delete path.last
      path.points=Float32Array.from(path.points)
    }
    return paths
  }
  return {capture,finish}
}

function position(path,time,floor){
  const {key,props,points:p}=path
  const s={...props},keys=motion[key]
  if(key==='cinders')return Object.assign(s,cinderPoint(s,time))
  if(!keys.length)return s
  const age=time-path.at,stride=keys.length+1
  const j=floor(p,age,stride),dt=p[j+stride]-p[j]
  const f=dt>0?(age-p[j])/dt:0
  for(let i=0;i<keys.length;i++){
    const n=j+1+i
    s[keys[i]]=f?p[n]+f*(p[n+stride]-p[n]):p[n]
  }
  if(key==='judgments'&&s.start!=null)s.age=(time-s.start)*1000
  if(time>=path.stopped){
    s.detonate=path.detonate
    if(path.blast)s.center=path.blast
  }
  if(s.flight){
    const {lateral,drop,back=0}=s.flight,side=lateral*s.left
    s.flight={lateral,drop,back,x:s.x+s.v.y*side-s.v.x*back*s.left,
      y:s.y-s.v.x*side-s.v.y*back*s.left,height:1.2+drop*s.left}
  }
  return s
}

// Reuse the 3D spell samples on the overview. Actor IDs include structures
// and troops, whereas the replay controls index just the ten heroes.
export function mapFlights(field,heroes){
  const paths=(field?.spells??[]).filter(p=>['sunArrows','rockets','airships'].includes(p.key))
  const contacts=(field?.events??[]).filter(f=>f.mapHit)
  const icons=new Set(),events=[]
  const slots=new Map()
  if(paths.length){
    for(const [id,a] of field.actors.entries())if(a.kind==='hero')slots.set(id,slots.size)
  }
  if(contacts.length)icons.add('struck')
  const ends=new Map(contacts.map(f=>[(f.cannon?'rockets':'sunArrows')+':'+f.mapHit.team+':'+f.at,f]))
  for(const path of paths){
    if(path.key==='airships'){
      icons.add('aim-normal')
      icons.add('aim-circle')
      continue
    }
    const caster=slots.get(path.from),u=heroes[caster]
    if(!u)continue
    const side=u.team?'red':'blue',rocket=path.key==='rockets'
    icons.add('track-'+side)
    icons.add(rocket?'rocket-'+side:'arrow')
    // A miss exits the map with no impact. Older tracks only store flight.
    const impact=ends.get(path.key+':'+u.team+':'+path.until)
    if(!impact)continue
    const {x,y}=impact.mapHit
    if(Math.hypot(path.props.x-x,path.props.y-y)<=14)continue
    const slot=rocket?1:2,name=u.hero.name+' · '+u.hero.skills[slot][0]
    const camera=t=>{
      if(t<path.at||t>=impact.at+1.5)return
      return t<impact.at?position(path,t,frameIndex):impact.mapHit
    }
    events.push({at:path.at,caster,slot,name,camera})
  }
  function draw(t,painter){
    for(const path of paths){
      if(t<path.at||t>=path.until)continue
      const shot=position(path,t,frameIndex)
      if(path.key==='airships')painter.support(shot)
      else{
        shot.u=heroes[slots.get(path.from)]
        if(shot.u)painter.projectile(shot,path.key==='rockets')
      }
    }
    for(const f of contacts)if(f.at<=t&&t<f.until)painter.struck(f)
  }
  return {icons:[...icons],events,draw}
}

// Seek independently of the previous frame and reuse the live effect pools.
// Old recordings have no spell track.
export function spellPlayback(game,units,paths=[],end,floor){
  const times=paths.map(p=>p.at)
  const span=paths.reduce((max,p)=>Math.max(max,(p.until??end)-p.at),0)
  return t=>{
    const trails=new Map()
    game.noteTails.length=0
    for(const key of lists)game[key].length=0
    for(const u of game.heroes)u.fan=u.blade=null
    const last=floor(times,t)
    let first=last
    while(first>0&&t-times[first-1]<=span+noteTrailLife)first--
    for(let i=Math.max(0,first);i<=last;i++){
      const path=paths[i]
      let ribbon
      if(path.key==='notes'&&(path.until==null||t-path.until<noteTrailLife)){
        const key=path.from+'/'+path.props.start
        ribbon=trails.get(key)
        if(!ribbon){
          ribbon={points:[]}
          trails.set(key,ribbon)
        }
        replayTrail(ribbon.points,path,t)
      }
      if(t>=path.until)continue
      const s=position(path,t,floor),u=units[path.from].u
      if(ribbon){
        ribbon.active=true
        s.trail=ribbon.points
      }
      if(path.target!=null)s.target=units[path.target].u
      if(path.key==='fan'||path.key==='blade')u[path.key]=s
      else if(path.key==='melee')game.shots.push({...s,u})
      else{
        if(path.key==='timeFields')s.shot={u,color:s.color}
        else s.u=u
        game[path.key].push(s)
      }
    }
    for(const {active,points} of trails.values()){
      if(!active&&points.length>1&&t-points.at(-1).t<noteTrailLife)game.noteTails.push({trail:points})
    }
    // Preserve lane order when seeking across the volley release.
    if(game.fireballs.length>1)game.fireballs.sort((a,b)=>a.lane-b.lane)
  }
}
