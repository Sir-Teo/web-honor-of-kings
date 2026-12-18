import {openingGuide} from './lanes.js'
import {commands} from './signals.js'
import {radius} from './vision.js'

// A low resolution sight mask is shared by the map and the field overlay.
export function minimap(ctx,ground,game,portraits){
  const size=ctx.canvas.width,scale=size/100
  const fog=document.createElement('canvas')
  // Portrait cameras can see nearly 30 units past the battlefield.
  // Extend the same sight mask across the scenery, cropping only for radar.
  const pad=Math.ceil(size*.32)
  fog.width=fog.height=size+2*pad
  const mask=fog.getContext('2d')
  mask.translate(pad,pad)
  const halo=document.createElement('canvas')
  halo.width=halo.height=96
  const light=halo.getContext('2d')
  const edge=light.createRadialGradient(48,48,34,48,48,48)
  edge.addColorStop(0,'black');edge.addColorStop(1,'transparent')
  light.fillStyle=edge;light.fillRect(0,0,96,96)
  function clear(u,r){
    mask.drawImage(halo,(u.x-r)*scale,(u.y-r)*scale,2*r*scale,2*r*scale)
  }
  const {player}=game
  const guide=openingGuide(game),badge=new Image()
  badge.src='assets/branch-'+guide.key+'.png'
  function opening(){
    const end=guide.points.at(-1)
    if(game.time>=guide.until)return
    if(!player.hp||player.lastFight>=0||Math.hypot(player.x-end.x,player.y-end.y)<6){
      guide.until=0
      return
    }
    ctx.save()
    ctx.globalAlpha=Math.min(1,guide.until-game.time)
    ctx.beginPath()
    for(const p of guide.points)ctx.lineTo(p.x*scale,p.y*scale)
    ctx.strokeStyle='#ffe192';ctx.lineWidth=3;ctx.lineCap='round'
    ctx.setLineDash([4,8]);ctx.lineDashOffset=-game.time*22
    ctx.stroke()
    if(badge.naturalWidth){
      const x=Math.max(14,Math.min(size-14,end.x*scale)),y=Math.max(14,Math.min(size-14,end.y*scale))
      ctx.drawImage(badge,x-22,y-22,44,44)
    }
    ctx.restore()
  }
  const icons={}
  for(const key of ['overlord','overlord-dark','tyrant','tyrant-dark','storm','recall']){
    const img=new Image()
    img.src='assets/map-'+key+'.png'
    icons[key]=img
  }
  for(const [type] of commands){
    const img=new Image()
    img.src='assets/signal-'+type+'.png'
    icons[type]=img
  }
  function signal(field,screen){
    const call=game.call
    if(!call||game.time>=call.until)return
    const img=icons[call.type]
    if(!img.naturalWidth)return
    const age=game.time-call.at
    const pulse=1+.16*Math.sin(age*9)
    const [x,y]=screen(call)
    for(const [pen,cx,cy,r] of [[ctx,call.x*scale,call.y*scale,15],[field,x,y-36,19]]){
      pen.save()
      pen.shadowColor='#04152a';pen.shadowBlur=6
      pen.globalAlpha=Math.min(1,2*(call.until-game.time))
      const d=r*pulse
      pen.drawImage(img,cx-d,cy-d,d*2,d*2)
      pen.restore()
    }
  }
  function draw(field,x,y,w,h){
    mask.globalCompositeOperation='source-over'
    mask.fillStyle='#061027';mask.fillRect(-pad,-pad,fog.width,fog.height)
    mask.globalCompositeOperation='destination-out'
    for(const u of game.units)if(u.hp&&u.team===player.team)clear(u,radius(u))
    for(const zone of game.scouts)if(zone.team===player.team)clear(zone,zone.range)
    field.globalAlpha=.45
    field.drawImage(fog,x-pad*w/size,y-pad*h/size,w*fog.width/size,h*fog.height/size)
    field.globalAlpha=1
    ctx.drawImage(ground,0,0,size,size)
    ctx.globalAlpha=.6;ctx.drawImage(fog,-pad,-pad);ctx.globalAlpha=1
    opening()
    if(game.portal.open&&icons.recall.naturalWidth){
      const {x,y}=game.sprite.spawn
      ctx.globalAlpha=game.portal.ready>game.time?.45:1
      ctx.drawImage(icons.recall,x*scale-14,y*scale-14,28,28)
      ctx.globalAlpha=1
    }
    for(const path of game.paths)if(path){
      ctx.save()
      ctx.beginPath()
      for(const point of path.points)ctx.lineTo(point.x*scale,point.y*scale)
      ctx.lineCap=ctx.lineJoin='round'
      ctx.strokeStyle=path.team===player.team?'#b775ff99':'#ed526999'
      ctx.lineWidth=8*scale;ctx.stroke()
      ctx.restore()
    }
    for(const b of game.bosses)if(b.hp){
      const img=icons[b.buff+(b.dark?'-dark':'')]
      if(img?.naturalWidth){
        const r=b===game.storm?15:12
        ctx.drawImage(img,b.x*scale-r,b.y*scale-r,2*r,2*r)
        continue
      }
      ctx.strokeStyle=b===game.storm?'#8cffff':'#d9a6ff';ctx.lineWidth=b===game.storm?4:2
      ctx.beginPath();ctx.arc(b.x*scale,b.y*scale,7,0,7);ctx.stroke()
    }
  }
  function marker(u,color){
    if(u.boss)return
    if(u.shadowVanguard&&icons['overlord-dark'].naturalWidth){
      ctx.drawImage(icons['overlord-dark'],u.x*scale-9,u.y*scale-9,18,18)
      return
    }
    const x=u.x*scale,y=u.y*scale
    const r=u===player?12:u.hero?10:u.boss?6:u.kind==='minion'?2:4
    ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=color;ctx.fill()
    if(u.hero){
      const img=portraits[u.hero.id]
      if(img.naturalWidth){
        ctx.save();ctx.clip()
        ctx.drawImage(img,0,0,img.naturalWidth,img.naturalWidth,x-r,y-r,r*2,r*2)
        ctx.restore()
      }
      ctx.strokeStyle=color;ctx.lineWidth=u===player?3:2;ctx.stroke()
      if(u.recall>game.time&&icons.recall.naturalWidth){
        ctx.save();ctx.translate(x,y);ctx.rotate(game.time*3)
        ctx.drawImage(icons.recall,-r*2,-r*2,r*4,r*4)
        ctx.restore()
      }
    }
  }
  function frame(cx,cy,w,h){
    const {preview,shape,cancel}=game.input
    if(player.hero.id===169&&preview&&!cancel&&shape?.kind==='line'){
      ctx.beginPath()
      ctx.moveTo(player.x*scale,player.y*scale)
      ctx.lineTo((player.x+preview.x*shape.reach)*scale,(player.y+preview.y*shape.reach)*scale)
      ctx.strokeStyle='#ffda82';ctx.lineWidth=3;ctx.stroke()
    }
    for(const a of game.sunArrows)if(a.u.team===player.team){
      ctx.beginPath()
      ctx.moveTo((a.x-a.dx*6)*scale,(a.y-a.dy*6)*scale)
      ctx.lineTo(a.x*scale,a.y*scale)
      ctx.strokeStyle='#ffac46';ctx.lineWidth=5;ctx.stroke()
    }
    ctx.strokeStyle='#ffffffac';ctx.lineWidth=1.5
    ctx.strokeRect((cx-w/2)*scale,(cy-h/2)*scale,w*scale,h*scale)
  }
  return {draw,marker,frame,signal}
}
