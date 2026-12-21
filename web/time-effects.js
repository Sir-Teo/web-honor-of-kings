import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {clockParts,drawTimer,fluxHand} from './sun-clock.js'
import {timePoint} from './sun-bin.js'

// Cache the twelve tick marks in the caster's team color. Leave the
// narrow hand white for contrast when the watch is only 20 pixels wide.
function watchFace(image,rgb){
  const canvas=document.createElement('canvas')
  canvas.width=image.width
  canvas.height=image.height
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0)
  ctx.globalCompositeOperation='source-in'
  ctx.fillStyle='rgb('+rgb.join(',')+')'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  return canvas
}

export async function timePools(scene,quality,enemy=false){
  const loader=new T.TextureLoader()
  const low=quality==='eco'
  const [data,clocks,blue,trail,glow,light,flash,digits,face,needle,back]=await Promise.all([
    fetch('assets/sun-bin.json').then(r=>r.json()),
    fetch('assets/sun-clocks.json').then(r=>r.json()),
    ...['sling-blade',enemy?'arthur-trail':'kaizer-trail',enemy?'ember':'thunder-core',
      'aim-arrow',low?null:'level-glow_shan','time-digits','time-watch','time-needle','recap-dial']
      .map(k=>k&&loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools={}
  for(const [name,map] of Object.entries({bomb:blue,orb:trail,timer:light,dial:light,minute:light,hour:light,rim:light,
    band:low?null:light,tip:flash,warning:enemy?light:null,
    flux:trail,helix:blue,pop:blue,wave:glow})){
    if(!map)continue
    const options={blending:T.AdditiveBlending}
    if(enemy&&map===blue)options.color=new T.Color().setRGB(5,.22,.1)
    pools[name]=effectPool(scene,data[name],map,options)
  }
  for(const [key,map] of Object.entries({digits,face,needle,back})){
    pools[key]=effectPool(scene,data.watch,map,{})
  }
  const ticks=watchFace(face.image,fluxHand(clocks,.2,enemy,low).rgb)
  return {pools,clocks,low,enemy,digits:digits.image,face:ticks,needle:needle.image,back:back.image}
}

// The original clock face is translucent. On the terrain additive pass,
// boost its tint to keep tick marks legible against bright grass and stone.
export function spellClock(assets,place,age,field,reduced){
  clockParts(assets.clocks,age,field,assets.low,assets.enemy,reduced,(key,scale,y,yaw,alpha,rgb)=>{
    const mesh=place(key,scale,y,yaw,alpha)
    const gain=key==='dial'?2.4:key==='minute'||key==='hour'?1.6:1
    mesh.material.color.setRGB(...rgb.map(c=>c/255*gain))
  })
}

export async function timeEffects(scene,game){
  // Drafts have a single Sun Bin. Match the field to his team on this client.
  const enemy=game.heroes.some(u=>u.hero.id===118&&u.team!==game.player.team)
  const assets=await timePools(scene,game.settings?.quality,enemy)
  const {pools}=assets
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  function clock(p,r,age,field,reduced){
    spellClock(assets,(key,scale,y,yaw,alpha)=>place(key,p,y,yaw,r*scale,alpha),age,field,reduced)
  }
  function draw(hidden,visible,displayPoint,reduced,flight){
    const t=game.time,team=game.player.team,now=flight.time
    for(const shot of flight.timeShots){
      const r=shot.ultimate?1.22:.87,point=timePoint(shot)
      place(shot.ultimate?'orb':'bomb',point,point.height,now*9,r/(shot.ultimate?.88:.12),1)
      const core=place('wave',point,point.height+.04,-now*7,r*1.3,1)
      core.rotation.x=-Math.PI/3
    }
    for(const f of game.timeFields){
      if(visible(f)&&(f.shot.u.team===team||inSight(game,f,team)))clock(f,f.radius??6,now+5-f.until,true,reduced)
    }
    for(const u of game.units){
      if(!(u.bomb||u.flux)||hidden.has(u)||!visible(u))continue
      if(u.bomb?.until>t)clock(displayPoint(u),u.bomb.radius??4,now+3-u.bomb.until,false,reduced)
      if(u.flux?.until>t){
        const fade=Math.min(1,Math.max(0,u.flux.until-now)*4)
        place('flux',displayPoint(u),.15,now*4,2.6,fade)
        place('helix',displayPoint(u),.3,-now*5,1.8,.62*fade)
      }
    }
    for(const f of game.fx){
      if(!f.timeSpell||!visible(f.p)||!inSight(game,f.p,team))continue
      const a=(now-f.start)/f.duration
      if(a<0||a>=1)continue
      const r=f.r*(.35+.65*Math.sqrt(a))
      if(f.timeSpell==='bomb')place('pop',f.p,.18,a*4,r/.75,1-a)
      else place('wave',f.p,.2,-a*3,r/.53,1-a)
      place('rim',f.p,.15,a*5,r/.8,1-a)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
  draw.timer=(ctx,timer,x,top,reduced)=>drawTimer(ctx,assets,timer,x,top,reduced)
  return draw
}
