import {willArt} from './assets/spear-will.js'
import {curveValue,particleFrame} from './particle-frame.js'
import {spearCount} from './ying.js'

// Derive phase from the original gain, even when a hero enters sight
// halfway through a stack or playback jumps directly to the third form.
export function willFrame(u,t,width,reduced,low){
  if(u.hero.id!==538||!u.hp)return
  const count=spearCount(u,t)
  if(!count)return
  const icon=willArt.icons[count-1]
  const age=t-u.willUntil+willArt.life
  const glow=!low&&!reduced&&particleFrame(icon.glow,age)
  const show=age>=icon.delay-1e-7
  // Reserve the tile during the APK's opening delay even when Low
  // or reduced motion skips the glow. The sprite itself stays hidden.
  const size=Math.round(Math.max(23,Math.min(36,width*.38)))
  const scale=reduced?1:curveValue(willArt.curve,Math.max(0,age-icon.delay)/willArt.life)/willArt.curve[0][1]
  return {frame:icon.frame,size,side:show?size*scale:0,glow}
}

export function spearBadges(game,reduced){
  if(!game.heroes.some(u=>u.hero.id===538))return
  const low=game.settings.quality==='eco'
  function load(name){
    const image=new Image()
    if(game.replay)image.onload=()=>game.onReplayAsset?.()
    image.src='assets/'+name+'.png'
    return image
  }
  const icons=load('spear-will')
  // Tint the APK's soft glow mask with the original activation gradient.
  const mask=!low&&load('bow-hit-glow')
  let tint
  return {
    prepare(bar){
      if(icons.naturalWidth&&bar.u.hero.id===538)
        bar.will=willFrame(bar.u,game.time,bar.width,reduced.matches,low)
    },
    draw(ctx,bar){
      if(!bar.will)return
      const {frame,size,side,glow}=bar.will
      const x=bar.willX??bar.x,y=bar.y-bar.willTop+size/2
      if(glow&&mask.naturalWidth){
        if(!tint){
          const canvas=document.createElement('canvas')
          canvas.width=canvas.height=64
          tint=canvas.getContext('2d')
        }
        tint.globalCompositeOperation='copy'
        tint.drawImage(mask,0,0,64,64)
        tint.globalCompositeOperation='source-in'
        tint.fillStyle='rgb('+glow.rgb.join(',')+')'
        tint.fillRect(0,0,64,64)
        const span=size*glow.width/willArt.curve[0][1]
        ctx.save()
        ctx.globalAlpha*=glow.alpha
        ctx.globalCompositeOperation='lighter'
        ctx.drawImage(tint.canvas,x-span/2,y-span/2,span,span)
        ctx.restore()
      }
      if(side)ctx.drawImage(icons,128*(frame%2),128*Math.floor(frame/2),128,128,x-side/2,y-side/2,side,side)
    }
  }
}
