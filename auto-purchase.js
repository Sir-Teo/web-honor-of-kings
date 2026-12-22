// AutoBuyEquip uses the world-space BloodHud origin. Project the clip with
// the same minimum scale and pixel snapping as the hero health strip.
export function purchaseFrame(clip,age,bar,occupied,w,h,reduced,shopRight=0,shopBottom=0){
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
  for(const left of [origin+sample(0)*scale-half,origin+196*k]){
    const right=left+2*half
    if(left<0||right>w||left<shopRight+3&&minY<shopBottom)continue
    if(occupied.some(b=>left<b.right&&right>b.left&&minY<b.bottom&&maxY>b.top))continue
    return {left,top,right,bottom,alpha:sample(2)}
  }
}

export async function autoPurchase(ctx,reduced){
  const clip=await fetch('./assets/auto-purchase.json').then(r=>r.json())
  const icon=new Image()
  return (event,t,bar,occupied,w,h,shopRight,shopBottom)=>{
    if(icon.getAttribute('src')!==event.icon)icon.src=event.icon
    if(!icon.complete||!icon.naturalWidth)return
    const box=purchaseFrame(clip,t-event.start,bar,occupied,w,h,reduced.matches,shopRight,shopBottom)
    if(!box?.alpha)return
    occupied.push(box)
    const {left,top,right,bottom,alpha}=box
    ctx.save()
    ctx.globalAlpha=alpha
    ctx.drawImage(icon,left,top,right-left,bottom-top)
    ctx.restore()
  }
}
