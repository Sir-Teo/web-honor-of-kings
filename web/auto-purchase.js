// AutoBuyEquip uses the world-space BloodHud origin. Project the clip with
// the same minimum scale and pixel snapping as the hero health strip.
export function purchaseFrame(clip,age,bar,occupied,w,h,reduced,shopRight=0,shopBottom=0,{controls,heroes,side}={}){
  const {rate,frames,size,span}=clip
  if(age<0||age*rate>=frames.length-1)return
  const f=reduced?(frames.length-1)/2:age*rate,i=Math.floor(f)
  const sample=j=>frames[i][j]+(frames[i+1][j]-frames[i][j])*(f-i)
  const k=Math.max(.32,bar.width/186),scale=186*k/span,half=size*k/2
  const origin=Math.round(bar.x-93*k),mid=Math.round(bar.y)+12*k
  const top=mid-sample(1)*scale-half,bottom=top+2*half
  // Check the whole rise so an obstacle won't flip the badge mid-animation.
  const minY=mid-half,maxY=mid+half-(reduced?0:frames[0][1]*scale)
  if(minY<0||maxY>h)return
  for(const rightSide of [false,true]){
    if(side!=null&&rightSide!==side)continue
    const left=rightSide?origin+196*k:origin+sample(0)*scale-half
    const right=left+2*half
    if(left<0||right>w||left<shopRight+3&&minY<shopBottom)continue
    const overlaps=b=>left<b.right&&right>b.left&&minY<b.bottom&&maxY>b.top
    if(occupied.some(overlaps)||controls?.some(overlaps)||heroes?.some(b=>b.body&&overlaps(b.body)))continue
    return {left,top,right,bottom,alpha:sample(2),rightSide}
  }
}

export async function autoPurchase(ctx,reduced){
  const clip=await fetch('./assets/auto-purchase.json').then(r=>r.json())
  const icon=new Image()
  let previous,side
  return (event,t,bar,occupied,w,h,{shopRight,shopBottom,controls,heroes})=>{
    if(icon.getAttribute('src')!==event.icon)icon.src=event.icon
    if(!icon.complete||!icon.naturalWidth)return
    // Once visible, stay on that side for this receipt. Let a crossing
    // badge obscure it briefly instead of jumping across the hero.
    if(event!==previous){previous=event;side=null}
    const box=purchaseFrame(clip,t-event.start,bar,occupied,w,h,reduced.matches,shopRight,shopBottom,{controls,heroes,side})
    if(!box?.alpha)return
    side=box.rightSide
    occupied.push(box)
    const {left,top,right,bottom,alpha}=box
    ctx.save()
    ctx.globalAlpha=alpha
    ctx.drawImage(icon,left,top,right-left,bottom-top)
    ctx.restore()
  }
}
