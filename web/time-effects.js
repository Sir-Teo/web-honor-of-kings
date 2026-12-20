import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'

export async function timePools(scene,enemy=false){
  const loader=new T.TextureLoader()
  const [data,blue,trail,glow]=await Promise.all([
    fetch('assets/sun-bin.json').then(r=>r.json()),
    ...['sling-blade',enemy?'arthur-trail':'kaizer-trail',enemy?'ember':'thunder-core'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools={}
  for(const [name,map] of Object.entries({bomb:blue,orb:trail,timer:blue,dial:blue,minute:blue,hour:blue,rim:trail,
    flux:trail,helix:blue,pop:blue,wave:glow})){
    const options={blending:T.AdditiveBlending}
    if(enemy&&map===blue)options.color=new T.Color().setRGB(5,.22,.1)
    pools[name]=effectPool(scene,data[name],map,options)
  }
  return pools
}

export async function timeEffects(scene,game){
  // Drafts have a single Sun Bin. Match the field to his team on this client.
  const enemy=game.heroes.some(u=>u.hero.id===118&&u.team!==game.player.team)
  const pools=await timePools(scene,enemy)
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  function clock(p,r,remaining,field){
    const fade=Math.min(1,remaining*12)
    const angle=(1-remaining)*Math.PI*2
    // Both hands point along local -X. Start at twelve and sweep clockwise.
    place(field?'dial':'timer',p,.14,0,r/.21,.84*fade)
    place('minute',p,.18,-Math.PI/2-angle,r/.34,fade)
    if(field){
      place('hour',p,.19,-Math.PI/2-angle/12,r/.34,fade)
      place('rim',p,.12,-angle,r/.8,.75*fade)
    }
  }
  return (hidden,visible,displayPoint=u=>u)=>{
    const t=game.time,team=game.player.team
    for(const shot of game.timeShots){
      if(!visible(shot)||shot.u.team!==team&&!inSight(game,shot,team))continue
      const r=shot.ultimate?1.22:.87
      place(shot.ultimate?'orb':'bomb',shot,1.2,t*9,r/(shot.ultimate?.88:.12),1)
      const core=place('wave',shot,1.24,-t*7,r*1.3,1)
      core.rotation.x=-Math.PI/3
    }
    for(const f of game.timeFields){
      if(visible(f)&&(f.shot.u.team===team||inSight(game,f,team)))clock(f,6,(f.until-t)/5,true)
    }
    for(const u of game.units){
      if(!(u.bomb||u.flux)||hidden.has(u)||!visible(u))continue
      if(u.bomb?.until>t)clock(displayPoint(u),4,(u.bomb.until-t)/3,false)
      if(u.flux?.until>t){
        const fade=Math.min(1,(u.flux.until-t)*4)
        place('flux',displayPoint(u),.15,t*4,2.6,fade)
        place('helix',displayPoint(u),.3,-t*5,1.8,.62*fade)
      }
    }
    for(const f of game.fx){
      if(!f.timeSpell||!visible(f.p)||!inSight(game,f.p,team))continue
      const a=(t-f.start)/f.duration
      if(a<0||a>=1)continue
      const r=f.r*(.35+.65*Math.sqrt(a))
      if(f.timeSpell==='bomb')place('pop',f.p,.18,a*4,r/.75,1-a)
      else place('wave',f.p,.2,-a*3,r/.53,1-a)
      place('rim',f.p,.15,a*5,r/.8,1-a)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
