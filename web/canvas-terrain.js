import {actorIcon} from './objective-banners.js'
import {attacker} from './recap.js'
import {canvasActors} from './canvas-actors.js'
import {battleShadow,shadowHeights} from './battle-shadow.js'
import {platforms} from './assets/terrain/platforms.js'

// Match the camera's maximum overhang plus the soft edge of the vision mask.
// The build tool and Canvas both use these bounds in battlefield units.
export const bounds={left:-25,top:-32,width:150,height:164}

async function image(path){
  const img=new Image()
  img.src='assets/'+path
  await img.decode()
  return img
}

async function platform({key,matrix,points,indices}){
  const img=await image('terrain/'+key+'.webp')
  const shape=new Path2D()
  for(let i=0;i<indices.length;i+=3){
    shape.moveTo(...points[indices[i]])
    shape.lineTo(...points[indices[i+1]])
    shape.lineTo(...points[indices[i+2]])
    shape.closePath()
  }
  return ctx=>{
    ctx.save()
    ctx.transform(...matrix)
    ctx.clip(shape)
    ctx.drawImage(img,0,0,1,1)
    ctx.restore()
  }
}

export async function background(quality){
  const name=quality==='eco'?'battlefield-low':'battlefield'
  const scene=await image('terrain/'+name+'.webp').catch(()=>null)
  if(scene){
    const {left,top,width,height}=bounds
    const sx=scene.naturalWidth/width,sy=scene.naturalHeight/height
    // Remove the camera margins and undo the projection for the square radar.
    const radar=document.createElement('canvas')
    radar.width=radar.height=512
    radar.getContext('2d').drawImage(scene,-left*sx,-top*sy,100*sx,100*sy,0,0,512,512)
    return {image:radar,draw(ctx,x,y,s,aspect){
      ctx.drawImage(scene,x+left*s,y+top*s*aspect,width*s,height*s*aspect)
    }}
  }
  // Keep the original ground and platforms usable after a failed download.
  const [plain,corners]=await Promise.all([
    image('terrain/ground.webp'),Promise.all(platforms.map(platform))
  ])
  return {image:plain,draw(ctx,x,y,s,aspect){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(s,s*aspect)
    ctx.drawImage(plain,0,0,100,100)
    for(const corner of corners)corner(ctx)
    ctx.restore()
  }}
}

// Optional portraits must not prevent entry when a file fails. Request
// only the missing actors' icons, and share each result across the wave.
export async function canvasTerrain(quality,camera,shadows=false,arrivals,signal){
  const enabled=shadows&&quality!=='eco'
  const [ground,heights]=await Promise.all([background(quality),enabled&&shadowHeights(signal).catch(()=>null)])
  signal?.throwIfAborted()
  const icons=new Map()
  function placeholder(ctx,u,x,y,s,color){
    const key=actorIcon(attacker(u),u.team)
    let img=icons.get(key)
    if(key&&!img){
      img=new Image()
      img.src='assets/'+key+'.png'
      icons.set(key,img)
    }
    const building=u.kind==='base'||u.kind==='tower'
    const r=s*(building?(u.kind==='base'?2.8:2):u.boss?1.6:u.vanguard?1.25:u.siege||u.buff?1:.75)
    if(building&&img?.naturalWidth){
      ctx.drawImage(img,x-r,y-r*1.3,r*2,r*2)
      return
    }
    ctx.save()
    ctx.beginPath()
    ctx.arc(x,y-r*.55,r,0,Math.PI*2)
    ctx.fillStyle='#07182c'
    ctx.fill()
    if(img?.naturalWidth){
      ctx.save()
      ctx.clip()
      ctx.drawImage(img,x-r,y-1.55*r,2*r,2*r)
      ctx.restore()
    }
    ctx.strokeStyle=color
    ctx.lineWidth=Math.max(1,r*.12)
    ctx.stroke()
    ctx.restore()
  }
  return {...ground,placeholder,actors:canvasActors(quality,camera,enabled&&battleShadow(heights),arrivals)}
}
