import {warningArt} from './assets/shadow-warning.js'

// Keep the warning independent of the three-second proximity reveal. Return
// only a distance band, never a target, bearing or position for aim assist.
export function shadowThreat(g,hero){
  if(!hero.hp)return 0
  let level=0
  for(const enemy of g.heroes){
    if(enemy.team===hero.team||enemy.hero.id!==153||!enemy.hp||!(enemy.hiddenUntil>g.time))continue
    const d=Math.hypot(enemy.x-hero.x,enemy.y-hero.y)
    if(d<=10&&g.concealed(enemy,hero.team))level=Math.max(level,d<=3?3:d<=6?2:1)
  }
  return level
}

function layer(key){
  const image=new Image()
  image.src='assets/shadow-warning-'+key+'.png'
  if(key==='fill')return image
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  image.onload=()=>{
    const ctx=canvas.getContext('2d')
    const [r,g,b,a]=warningArt[key]
    ctx.drawImage(image,0,0)
    ctx.globalCompositeOperation='source-in'
    ctx.fillStyle='rgba('+[r,g,b,a/255].join(',')+')'
    ctx.fillRect(0,0,64,64)
  }
  return canvas
}

export function shadowWarnings(game,reduced){
  if(!game.heroes.some(u=>u.team!==game.player.team&&u.hero.id===153))return
  const base=layer('base'),fill=layer('fill'),outline=layer('outline')
  const shown=new WeakMap()
  return {
    prepare(bar){
      const u=bar.u
      if(u.team!==game.player.team)return
      const level=shadowThreat(game,u)
      if(!level){shown.delete(u);return}
      const previous=shown.get(u)
      if(!previous||previous.level!==level||previous.life!==u.life){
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
