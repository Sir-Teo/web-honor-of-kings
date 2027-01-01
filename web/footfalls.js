import {footfalls} from './assets/footfalls.js'
import {floor} from './replay-motion.js'
import {brush} from './vision.js'
import {spearAge} from './locomotion.js'

const lifetime=.44

function gait(u,t){
  const id=u.hero.id
  if(id===193&&u.armorUntil>t)return footfalls['193Run_Suit']
  if(id===166&&u.valiantUntil>t)return footfalls['166Spell1_Run']
  if(id===538&&spearAge(u,t)<3)return footfalls['538Run01']
  if(id===129&&u.rush>t||id===153&&u.hiddenUntil>t)return footfalls[id+'Run2']
  return footfalls[id]
}

// A step belongs to a distance crossing, including on a partial render
// frame. The two legs need not be exactly half a stride apart.
export function contacts(cycle,x,y,stride,at,bx,by,end,until,emit){
  const length=end-stride,dx=bx-x,dy=by-y
  if(!(length>0&&until>at)||length>12*(until-at)+.02)return
  const displacement=Math.hypot(dx,dy)
  if(!displacement||displacement>length+.025)return
  const period=cycle[0],sin=dx/displacement,cos=dy/displacement
  for(let leg=1;leg<=2;leg++){
    const [phase,right,forward]=cycle[leg]
    const last=phase+period*Math.floor((end-phase)/period+1e-9)
    // A long display frame can cross the same foot twice. Ignore steps
    // already outside the visible tail after a gap in a recording.
    const first=Math.max(stride,end-length*lifetime/(until-at))
    for(let step=last;step>first+1e-9;step-=period){
      const f=Math.min(1,(step-stride)/length)
      const px=x+dx*f+cos*right+sin*forward,py=y+dy*f-sin*right+cos*forward
      const along=px+py
      // Stay inside the two painted river reaches and off the bridge.
      const surface=brush({x:px,y:py})?'grass':
        Math.abs(px-py)<7&&along>32&&along<168&&Math.abs(along-100)>6?'water':'dust'
      emit({x:px,y:py,at:Math.min(until,at+(until-at)*f),dx:sin,dy:cos,leg,surface})
    }
  }
}

// Replay has the original position, accumulated walk and visibility
// channels. Recreate only the recent tail, without recording particles.
function replaySteps(path,team,cycle,now,emit){
  const {times,points,changes,blinks}=path
  let since=now-lifetime
  for(const key of ['life','replaySight']){
    if(key==='replaySight'&&team==null)continue
    const rows=changes[key],i=rows?floor(rows,now,2):-1
    if(i>=0)since=Math.max(since,rows[i])
  }
  for(let i=Math.max(0,floor(times,since));i+1<times.length&&times[i]<=now;i++){
    const a=i*4,b=a+4
    if(times[i]<since&&times[i+1]<since||blinks?.includes(times[i+1]))continue
    contacts(cycle,points[a]/256,points[a+1]/256,points[a+3]/128,times[i],
      points[b]/256,points[b+1]/256,points[b+3]/128,times[i+1],m=>{
        if(m.at>=since&&m.at<=now)emit(m)
      })
  }
}

export function stepTrails(){
  const tracks=new WeakMap()
  return (game,time,hidden,visible,point,draw)=>{
    for(const u of game.heroes){
      const cycle=gait(u,time)
      if(!cycle||!u.hp||hidden.has(u)||!visible(u)||u.legacyUntil>time||u.nimbus||u.leap||
        u.halberd||u.launchedUntil>time||u.rising>time||u.skyUntil>time||u.moonUntil>time){
        tracks.delete(u)
        continue
      }
      if(u.replaySteps){
        replaySteps(u.replaySteps,game.visionTeam,cycle,time,m=>draw(m,(time-m.at)/lifetime))
        continue
      }
      const p=point(u),stride=p.runDistance||0
      let track=tracks.get(u)
      if(!track||track.life!==u.life||time<track.time||time-track.time>lifetime){
        track={life:u.life,marks:[]}
        tracks.set(u,track)
      }else if(track.cycle===cycle&&stride>track.stride){
        contacts(cycle,track.x,track.y,track.stride,track.time,p.x,p.y,stride,time,m=>track.marks.push(m))
      }
      track.x=p.x;track.y=p.y;track.stride=stride;track.time=time;track.cycle=cycle
      for(let i=track.marks.length-1;i>=0;i--){
        const mark=track.marks[i],f=(time-mark.at)/lifetime
        if(f>=1)track.marks.splice(i,1)
        else draw(mark,f)
      }
    }
  }
}
