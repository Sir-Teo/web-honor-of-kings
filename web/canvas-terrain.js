import {platforms} from './assets/terrain/platforms.js'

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

// Reuse the supplied tower and crystal portraits when WebGL is unavailable.
export async function canvasTerrain(){
  const [corners,crystals,towers]=await Promise.all([
    Promise.all(platforms.map(platform)),
    Promise.all(['blue','red'].map(side=>image('notify-crystal-'+side+'.png'))),
    Promise.all(['blue','red'].map(side=>image('notify-tower-'+side+'.png')))
  ])
  function draw(ctx,x,y,s,aspect){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(s,s*aspect)
    for(const corner of corners)corner(ctx)
    ctx.restore()
  }
  function structure(ctx,u,x,y,s){
    const base=u.kind==='base',r=(base?2.8:2)*s
    ctx.drawImage((base?crystals:towers)[u.team],x-r,y-r*1.3,r*2,r*2)
  }
  return {draw,structure}
}
