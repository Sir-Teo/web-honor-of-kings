import {endingArt} from './assets/ending.js'

export const bannerStart=1.38,endingDuration=2.65
export const endingImages=['victory','defeat'].flatMap(result=>
  ['wing','title'].map(role=>'assets/ending-'+result+'-'+role+'.png'))

// The two wings share a texture. Use the original relative transforms,
// with the full width of the assembly as the responsive coordinate space.
export function endBanner(root,winner){
  const result=winner?'defeat':'victory',parts=endingArt[result]
  const span=Math.max(...parts.map(p=>2*Math.abs(p.x)+p.width))
  const panel=document.createElement('div')
  panel.id='endBanner'
  panel.hidden=true
  panel.setAttribute('role','status')
  const group=document.createElement('div')
  panel.append(group)
  const layers=parts.map(({x,y,width,height,role,mirror})=>{
    const image=new Image()
    image.alt=role==='title'?(winner?'Defeat':'Victory'):''
    image.src='assets/ending-'+result+'-'+role+'.png'
    // The mirrored textures have a six-pixel transparent gutter near
    // the tip. Join their opaque edges without doubling the glow below.
    const center=role==='wing'?Math.sign(x)*width*(.5-6/512):x
    Object.assign(image.style,{
      clipPath:role==='wing'?'inset(0 1.05% 0 0)':'none',
      left:50+100*center/span+'%',top:50+100*y/span+'%',
      width:100*width/span+'%',height:100*height/span+'%',
      transform:'translate(-50%,-50%)'+(mirror?' scaleX(-1)':'')
    })
    group.append(image)
    return image
  })
  root.append(panel)
  let last=-1,current=0
  // A fast replay can stop on the last frame before the art decodes.
  for(const image of layers)image.onload=()=>draw(current)
  function draw(age){
    current=age
    if(age<bannerStart||layers.some(img=>!img.naturalWidth))return
    const frame=Math.min(parts[0].alpha.length-1,Math.floor((age-bannerStart)*endingArt.rate))
    if(last===frame)return
    last=frame
    panel.hidden=false
    panel.style.setProperty('--fade',parts[0].alpha[frame])
    for(const [i,{alpha}] of parts.entries()){
      // The victory lettering has half-strength tint for the mobile shader.
      layers[i].style.opacity=alpha[frame]/alpha.at(-1)
    }
  }
  return {draw,remove(){
    for(const image of layers)image.onload=null
    panel.remove()
  }}
}
