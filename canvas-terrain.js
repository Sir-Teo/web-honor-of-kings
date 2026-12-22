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

// Reuse the supplied tower and crystal portraits when WebGL is unavailable.
export async function canvasTerrain(quality,camera,shadows=false,arrivals){
  const enabled=shadows&&quality!=='eco'
  const [ground,crystals,towers,heights]=await Promise.all([
    background(quality),
    Promise.all(['blue','red'].map(side=>image('notify-crystal-'+side+'.png'))),
    Promise.all(['blue','red'].map(side=>image('notify-tower-'+side+'.png'))),
    enabled&&shadowHeights().catch(()=>null)
  ])
  function structure(ctx,u,x,y,s){
    const base=u.kind==='base',r=(base?2.8:2)*s
    ctx.drawImage((base?crystals:towers)[u.team],x-r,y-r*1.3,r*2,r*2)
  }
  return {...ground,structure,actors:canvasActors(quality,camera,enabled&&battleShadow(heights),arrivals)}
}
