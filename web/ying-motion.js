export const yingClips=[
  'Spell4_Run','Spell5','Spell6','Spell2_Run01','Spell2_2','Spell3_1','Spell3_2','Spell3_3',
  'Atk1_Run','Atk2_Run','Atk3_Run','Run01','Run_Idle','Idle01','Idle01_Up','Run_Rest',
  'Spell4_Left','Spell4_Right','Spell4_Back','Spell5_Idle01','Spell6_1'
]

function transition(m,t,name,from,next){
  if(m.last===from)return name
  if(m.last!==name)return next
  const clip=m.clips[name]
  return (t-m.since)*clip.rate<clip.rows.length-1?name:next
}

export function yingPose(u,m,a,t){
  if(u.attackAt==null)return
  const age=t-u.attackAt
  if(a==='Idle'||a==='Run'){
    if(age<3)return {name:a==='Run'?'Run01':transition(m,t,'Run_Idle','Run01','Idle01')}
    if(a==='Run')return {name:transition(m,t,'Run_Rest','Run01','Run')}
    return {name:transition(m,t,'Idle01_Up','Idle01','Idle')}
  }
  if(!/^Atk[123]$/.test(a)&&!['Spell4_Run','Spell5','Spell6'].includes(a))return
  const f=Math.min(.99999,age/(u.busy-u.attackAt))
  const yaw=u.yingAim
  const frame=(name,index)=>({name,elapsed:index/m.clips[name].rate,yaw})
  if(a.startsWith('Atk')){
    if(!u.yingMoving)return {name:a,yaw}
    // Running strikes share the opening frames but have a shorter recovery.
    const name=a+'_Run',hit=[5,6,9][u.swing]
    const end=m.clips[name].rows.length-1,standing=m.clips[a].rows.length-1
    const progress=Math.max(0,(f*standing-hit)/(standing-hit))
    const pose=frame(name,Math.min(hit,f*standing)+progress*(end-hit))
    if(u.moving){
      const turn=u.runYaw-yaw
      pose.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*progress
    }
    return pose
  }
  if(a==='Spell4_Run'){
    // The side and back steps each contain one full spin.
    const turn=u.moving?u.runYaw-yaw:0
    const name=Math.cos(turn)<-Math.SQRT1_2?'Spell4_Back':
      Math.abs(Math.sin(turn))>Math.SQRT1_2?(Math.sin(turn)>0?'Spell4_Left':'Spell4_Right'):a
    return frame(name,(f*2%1)*(name===a?24:m.clips[name].rows.length-1))
  }
  if(a==='Spell5'){
    // The two thrusts and aerial strike occur at 0, .17 and .34 seconds
    // before attack-speed scaling. Both recoveries share frame 36.
    if(f<.25)return frame(a,2+24*f)
    if(f<.5)return frame(a,8+56*(f-.25))
    if(f<.8)return frame(a,22+14*(f-.5)/.3)
    const end=(f-.8)/.2
    return u.moving?frame(a,36+17*end):frame('Spell5_Idle01',7*end)
  }
  // Wildfire hits the ground at frame 30. Its recovery starts at frame 42.
  const hit=.35/.68
  if(f<hit)return frame(a,30*f/hit)
  if(f<.65)return frame(a,30+12*(f-hit)/(.65-hit))
  return frame('Spell6_1',21*(f-.65)/.35)
}
