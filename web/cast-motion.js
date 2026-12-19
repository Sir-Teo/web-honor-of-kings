// Optional animation tails never extend the simulation's attack or movement locks.
export function castPose(u,m,action,t){
  const id=u.hero?.id
  if(id===166&&action==='Idle'&&u.charge>t)return {name:'Spell1_Idle'}
  if(id===105&&action==='Spell2_Suit'&&u.magma)
    return {name:action,elapsed:Math.max(0,t-u.magma.end+1)}
  if(id===123&&action==='Spell3_1')return {name:action,elapsed:Math.max(0,t-u.halberdStart)}
  if(id===117&&action==='Spell3'&&u.hurricane&&(u.moving||u.hammerDash)){
    // The travelling loop makes two turns in 25 frames. Keep the hammer
    // facing forward on every second pulse, even on a mid-spin dash.
    const loop=m.clips.Spell3_1
    const phase=(t-u.hurricane.start)/.8
    return {name:'Spell3_1',elapsed:(phase-Math.floor(phase))*(loop.rows.length-1)/loop.rate}
  }
  if(u.recall||action!=='Idle'&&action!=='Idle_Suit')return
  let from,name,elapsed
  if(id===123){
    // Spell3_1 ends with the halberd at the exact start pose of Spell3_2.
    from='Spell3_1';name='Spell3_2';elapsed=t-u.halberdStart-58/30
  }else if(id===117){
    // The hammer returns to the front on the eighth damage pulse at frame 96.
    from=m.last==='Spell3_1'?'Spell3_1':'Spell3';name='Spell3_2';elapsed=t-u.spinEnd
  }else if(id===105){
    // The ground hold lasts through frame 30. Play the remaining rise only at rest.
    from=name='Spell2_Suit';elapsed=t-u.busy+1
  }else return
  if(m.last!==from&&m.last!==name)return
  const clip=m.clips[name]
  if(elapsed>=-1e-8&&elapsed*clip.rate<clip.rows.length-1)
    return {name,elapsed:Math.max(0,elapsed)}
}

// Lu Bu's leap reaches ten model units above the floor. Keep the floor in view
// during the ascent and ease back to the weapon sweep after the landing.
export function leapFraming(seconds,aspect){
  const rise=Math.max(0,Math.min(1,(seconds-.24)/.42,(1.7-seconds)/.37))
  // The second clip sweeps across eight units in its first twelve frames.
  const sweep=Math.min(1,Math.max(0,(seconds-1.3)/.45))
  const wide=Math.max(4.5,(6+2.25*sweep)/Math.max(.82,aspect))
  const settle=Math.min(1,Math.max(0,(89/30-seconds)/.55))
  const span=3.3+(wide-3.3+(13.3-wide)*rise)*settle
  return {zoom:3.3/span,rise:(span-3.3)/2}
}
