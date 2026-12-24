import {warningArt} from './assets/shadow-warning.js'
import {shadowRadius} from './gao.js'

// Keep the warning independent of the three-second proximity reveal. Return
// only a distance band, never a target, bearing or position for aim assist.
export const warningReach=[0,10,6,3]
export function shadowThreat(g,hero){
  if(!hero.hp)return 0
  if(g.replay)return hero.replayShadowWarning?.level??0
  let level=0
  for(const enemy of g.heroes){
    if(enemy.team===hero.team||enemy.hero.id!==153||!enemy.hp||!(enemy.hiddenUntil>g.time))continue
    const d=Math.hypot(enemy.x-hero.x,enemy.y-hero.y)
    if(d<=warningReach[1]&&g.concealed(enemy,hero.team))level=Math.max(level,d<=warningReach[3]?3:d<=warningReach[2]?2:1)
  }
  return level
}

function layer(name,tint,game){
  const image=new Image()
  image.src='assets/'+name+'.png'
  if(game?.replay)image.addEventListener('load',()=>game.onReplayAsset?.(),{once:true})
  if(!tint)return image
  const canvas=document.createElement('canvas')
  image.onload=()=>{
    canvas.width=image.naturalWidth
    canvas.height=image.naturalHeight
    const ctx=canvas.getContext('2d')
    const [r,g,b,a]=tint
    ctx.drawImage(image,0,0)
    ctx.globalCompositeOperation='source-in'
    ctx.fillStyle='rgba('+[r,g,b,a/255].join(',')+')'
    ctx.fillRect(0,0,canvas.width,canvas.height)
  }
  return canvas
}

// The ring in aim-range is centered 89 pixels from the middle of the
// 182-pixel image. Its footprint follows the same rule as the reveal timer.
export function shadowCircle(game){
  const image=layer('aim-range',[255,221,92,255],game)
  return (ctx,[x,y],scale,aspect,detected)=>{
    const r=shadowRadius*scale*91/89
    ctx.save()
    ctx.globalAlpha=detected?1:.62
    ctx.drawImage(image,x-r,y-r*aspect,2*r,2*r*aspect)
    ctx.restore()
  }
}

export function shadowWarnings(game,reduced){
  if(!game.heroes.some(u=>u.team!==game.player.team&&u.hero.id===153))return
  const base=layer('shadow-warning-base',warningArt.base,game)
  const fill=layer('shadow-warning-fill',null,game),outline=layer('shadow-warning-outline',warningArt.outline,game)
  const shown=new WeakMap()
  return {
    prepare(bar){
      const u=bar.u
      if(u.team!==game.player.team)return
      const level=shadowThreat(game,u)
      if(!level){shown.delete(u);return}
      const previous=shown.get(u)
      if(game.replay)shown.set(u,u.replayShadowWarning)
      else if(!previous||previous.level!==level||previous.life!==u.life){
        shown.set(u,{level,life:u.life,at:game.time})
      }
      if(!fill.naturalWidth)return
      bar.warning=level
      bar.warningSize=Math.round(Math.max(36,bar.width*.53))
    },
    draw(ctx,bar){
      const {warningSize:size,warning:level,u}=bar
      if(!level)return
      // The visible gold artwork spans rows 14–50. Reveal it from the
      // bottom, with all three planes anchored to the displaced HP bar.
      const row=[0,37,26,14][level],x=Math.round(bar.x-size/2),y=Math.round(bar.y-bar.warningTop)
      ctx.drawImage(base,x,y,size,size)
      ctx.drawImage(fill,0,row,64,51-row,x,y+row*size/64,size,(51-row)*size/64)
      if(!reduced.matches&&game.time-shown.get(u).at<warningArt.flash)ctx.drawImage(outline,x,y,size,size)
    }
  }
}
