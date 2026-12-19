import {inSight} from './vision.js'

// Damage received has its own downward, centered clips in the APK. Only
// physical and magic have these tracks. Keep true and critical cues distinct.
function incomingCurve(type){
  if(type==='physical')return 'incomingPhysical'
  if(type==='magic')return 'incomingMagic'
}
const hitTypes=new Set(['physical','magic','true'])

// Aggregate only the readout. Combat, shield checks and rewards run per impact.
export function combatNumber(game,target,amount,type,critical=false){
  if(!Number.isFinite(amount)||amount<.5||game.settings?.numbers===false)return
  // Check at impact. A later scout must not expose earlier blind hits, and
  // a hidden hit must not change a still-visible aggregate at the old spot.
  if(target.team!==game.player.team&&game.concealed(target,game.player.team))return
  const key=type+(critical?'Crit':'')
  let f=game.fx.find(f=>f.target===target&&f.life===target.life&&f.key===key&&game.time-f.start<(type==='immune'?.65:.18))
  if(!f){
    const incoming=target===game.player&&!critical&&incomingCurve(type)
    const left=target.nextNumberLeft??(target===game.player)
    if(type!=='heal'&&!incoming)target.nextNumberLeft=!left
    const curve=incoming||(type==='heal'?key:key+(left?'Left':'Right'))
    const duration=incoming?52/60:type==='heal'?1.7:critical||type==='tower'?1.3:1.04
    f=game.effect('number',target,target,null,duration)
    Object.assign(f,{key,target,life:target.life,curve,amount:0})
  }
  // A single impact, including one joining an earlier readout, must
  // cross the threshold. Never promote a sum of small hits.
  if(target!==game.player&&target.hero&&!critical&&amount>=target.max*.2&&hitTypes.has(type)){
    const left=f.curve.endsWith('Left')
    f.curve=type+(left?'HeavyLeft':'HeavyRight')
    f.duration=left||type!=='true'?102/60:77/60
  }
  if(type==='immune'){
    f.text='Immune'
    return
  }
  f.amount+=amount
  f.text=(type==='heal'?'+':'')+Math.round(f.amount)
}

// Lay out the newest hits first, leaving space above health bars for status badges.
export function placeNumber(box,occupied,w,h){
  const {width,height}=box
  const x=Math.max(width/2+2,Math.min(w-width/2-2,box.x))
  const y=Math.max(height/2+2,Math.min(h-height/2-2,box.y))
  const side=(box.side||1)*(width+4)
  // Fit beside the actual obstruction before moving a whole line or more.
  const offsets=[[0,0]]
  const line=height+3
  // Keep simultaneous incoming hits below the player's feet. Large hits
  // should climb over a health bar before sliding onto a different hero.
  if(box.below)offsets.push([0,line],[0,2*line],[side,0],[-side,0])
  if(box.overhead)offsets.push([0,-line],[0,-2*line])
  for(const b of occupied){
    const gapX=(b.width+width)/2+3,gapY=(b.height+height)/2+3
    if(Math.abs(b.x-x)>=gapX||Math.abs(b.y-y)>=gapY)continue
    const dx=b.x-x+Math.sign(side)*gapX,dy=b.y-y-gapY
    if(Math.abs(dx)<Math.abs(dy))offsets.push([dx,0],[0,dy])
    else offsets.push([0,dy],[dx,0])
    offsets.push([0,b.y-y+gapY])
  }
  offsets.push([0,-line],[side,0],[0,line],[0,-2*line],[side*2,0],[0,2*line],[side,-2*line],
    [-side,-2*line],[0,-3*line],[0,3*line],[0,-4*line],[0,4*line])
  for(const [dx,dy] of offsets){
    const cx=x+dx
    if(cx<width/2||cx>w-width/2)continue
    const cy=y+dy
    if(cy<height/2||cy>h-height/2)continue
    if(occupied.some(b=>Math.abs(b.x-cx)<(b.width+width)/2+2&&Math.abs(b.y-cy)<(b.height+height)/2+2))continue
    const placed={x:cx,y:cy,width,height}
    occupied.push(placed)
    return placed
  }
}

// Turn the signed distance in the APK atlas into a tinted face and dark outline.
// Cache each tint once, keeping the per-frame path to drawImage calls.
function tint(image,color){
  const sheet=document.createElement('canvas')
  sheet.width=image.width;sheet.height=image.height
  const ctx=sheet.getContext('2d')
  ctx.drawImage(image,0,0)
  const pixels=ctx.getImageData(0,0,image.width,image.height),p=pixels.data
  const rgb=color.match(/\w\w/g).map(s=>parseInt(s,16))
  for(let i=0;i<p.length;i+=4){
    const d=p[i],face=Math.min(1,Math.max(0,(d-104)/42))
    p[i]=rgb[0]*face;p[i+1]=rgb[1]*face;p[i+2]=rgb[2]*face
    p[i+3]=(d-46)*7
  }
  ctx.putImageData(pixels,0,0)
  return sheet
}

export async function combatText(){
  const image=new Image()
  image.src='assets/float-text.png'
  const [{glyphs,bearings,curves}]=await Promise.all([fetch('assets/float-text.json').then(r=>r.json()),image.decode()])
  const sheets=new Map()
  for(const {color} of Object.values(curves))if(!sheets.has(color))sheets.set(color,tint(image,color))
  return (ctx,game,screen,bars,w,h,s)=>{
    const occupied=bars.map(({left,right,top,bottom})=>({
      x:(left+right)/2,y:(top+bottom)/2,width:right-left,height:bottom-top
    }))
    ctx.save()
    const size=Math.max(14,Math.min(20,s*.85))
    for(let i=game.fx.length-1;i>=0;i--){
      const f=game.fx[i],gold=f.kind==='gold'
      if(!gold&&(f.kind!=='number'||game.settings.numbers===false))continue
      if(gold&&!inSight(game,f.p,game.player.team))continue
      const {frames,color,rate}=curves[f.curve||'gold']
      const frame=frames[Math.floor((game.time-f.start)*rate)]
      if(!frame||frame[4]<.06)continue
      const [dx,dy,sx,sy,alpha]=frame
      const incoming=f.curve?.startsWith('incoming')
      const [x,y]=screen(f.p,incoming?0:1)
      if(x< -20||x>w+20||y< -20||y>h+50)continue
      const immune=f.key==='immune'
      // The magic take stays at 0.4 scale. Normalize the two incoming
      // peaks for legibility at phone sizes while preserving their curves.
      const scale=size*(gold?.78:immune?.82:incoming?(f.curve==='incomingMagic'?2.2:1.3):1)/37
      const chars=Array.from(f.text,c=>glyphs[c])
      const advance=chars.reduce((sum,g)=>sum+g[2]+3,0)
      const anchor=incoming?y+.55*s:y-1.55*s-(gold?size:0)
      const box=placeNumber({x:x+dx*size,y:anchor-dy*size,
        below:incoming,overhead:f.curve?.includes('Heavy'),side:Math.sign(dx),width:(advance+5)*scale*sx,height:46*scale*sy},occupied,w,h)
      if(!box)continue
      ctx.globalAlpha=Math.min(1,alpha)
      let offset=-advance/2
      for(const [j,[u,v,gw,gh]] of chars.entries()){
        const top=immune?bearings[f.text[j]]-16:gh/2
        ctx.drawImage(sheets.get(color),u-4,v-4,gw+8,gh+8,
          box.x+(offset-4)*scale*sx,box.y-(top+4)*scale*sy,(gw+8)*scale*sx,(gh+8)*scale*sy)
        offset+=gw+3
      }
    }
    ctx.restore()
  }
}
