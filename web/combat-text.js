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

// Intersect the ray from screen center with an inset viewport. Clamping
// each coordinate separately would send most distant awards to a corner.
function payoutAnchor(x,y,w,h){
  const dx=x-w/2,dy=y-h/2
  const k=Math.max(1,Math.abs(dx)/(.44*w),Math.abs(dy)/(.42*h))
  return [w/2+dx/k,h/2+dy/k]
}

// Lay out the newest hits first, leaving space above health bars for status badges.
export function placeNumber(box,occupied,w,h){
  const {width,height}=box
  const x=Math.max(width/2+2,Math.min(w-width/2-2,box.x))
  const y=Math.max(height/2+2,Math.min(h-height/2-2,box.y))
  const side=(box.side||1)*(width+4)
  function free(cx,cy){
    return !occupied.some(b=>Math.abs(b.x-cx)<(b.width+width)/2+2&&Math.abs(b.y-cy)<(b.height+height)/2+2)
  }
  function place(cx,cy){
    const placed={x:cx,y:cy,width,height}
    occupied.push(placed)
    return placed
  }
  // Clear hits need no fallback list. Keep candidate x/y pairs flat to
  // avoid allocating a separate array per offset on crowded frames.
  if(x<=w-width/2&&y<=h-height/2&&free(x,y))return place(x,y)
  const offsets=[]
  const line=height+3
  // Keep simultaneous incoming hits below the player's feet. Large hits
  // should climb over a health bar before sliding onto a different hero.
  if(box.below)offsets.push(0,line, 0,2*line, side,0, -side,0)
  if(box.overhead)offsets.push(0,-line, 0,-2*line)
  for(const b of occupied){
    const gapX=(b.width+width)/2+3,gapY=(b.height+height)/2+3
    if(Math.abs(b.x-x)>=gapX||Math.abs(b.y-y)>=gapY)continue
    const dx=b.x-x+Math.sign(side)*gapX,dy=b.y-y-gapY
    if(Math.abs(dx)<Math.abs(dy))offsets.push(dx,0, 0,dy)
    else offsets.push(0,dy, dx,0)
    offsets.push(b.x-x-Math.sign(side)*gapX,0, 0,b.y-y+gapY)
  }
  offsets.push(0,-line, side,0, 0,line, 0,-2*line, side*2,0, 0,2*line, side,-2*line,
    -side,-2*line, 0,-3*line, 0,3*line, 0,-4*line, 0,4*line)
  for(let i=0;i<offsets.length;i+=2){
    const cx=x+offsets[i]
    if(cx<width/2||cx>w-width/2)continue
    const cy=y+offsets[i+1]
    if(cy<height/2||cy>h-height/2)continue
    if(free(cx,cy))return place(cx,cy)
  }
  // On compact screens a tower, buff row and another label can surround
  // a gap that none of the fixed offsets hit. Slide along nearby edges,
  // staying within the same two-column, four-line neighborhood.
  const columns=[x,x+side,x-side,x+side*2,x-side*2]
  let best,score=Infinity
  for(const b of occupied){
    const gap=(b.height+height)/2+2.01
    if(Math.abs(b.x-x)>(b.width+width)/2+2*Math.abs(side)||Math.abs(b.y-y)>gap+4*line)continue
    for(const cy of [b.y-gap,b.y+gap]){
      if(cy<height/2+2||cy>h-height/2-2||Math.abs(cy-y)>4*line)continue
      for(const cx of columns){
        const d=(cx-x)**2+(cy-y)**2
        if(d>=score||cx<width/2+2||cx>w-width/2-2)continue
        if(!free(cx,cy))continue
        best={x:cx,y:cy,width,height}
        score=d
      }
    }
  }
  if(best)occupied.push(best)
  return best
}

// Turn the signed distance in the APK atlas into a tinted face and dark outline.
// Cache each tint once, keeping the per-frame path to drawImage calls.
function tint(image,color,glyph){
  const sheet=document.createElement('canvas')
  const [x,y,w,h]=glyph||[0,0,image.width,image.height]
  const pad=glyph?4:0
  sheet.width=w+2*pad;sheet.height=h+2*pad
  const ctx=sheet.getContext('2d')
  ctx.drawImage(image,pad-x,pad-y)
  const pixels=ctx.getImageData(0,0,sheet.width,sheet.height),p=pixels.data
  const rgb=glyph?null:color.match(/\w\w/g).map(s=>parseInt(s,16))
  const clamp=n=>Math.min(1,Math.max(0,n))
  for(let i=0;i<p.length;i+=4){
    const d=p[i],face=clamp((d-104)/42)
    if(rgb){
      p[i]=rgb[0]*face;p[i+1]=rgb[1]*face;p[i+2]=rgb[2]*face
    }else{
      // TextMeshPro tints the four corners of the symbol independently.
      const u=clamp((i/4%sheet.width-pad)/w),v=clamp((Math.floor(i/4/sheet.width)-pad)/h)
      for(let c=0;c<3;c++){
        const top=color[0][c]*(1-u)+color[1][c]*u
        const bottom=color[2][c]*(1-u)+color[3][c]*u
        p[i+c]=face*(top*(1-v)+bottom*v)
      }
    }
    p[i+3]=(d-46)*7
  }
  ctx.putImageData(pixels,0,0)
  return sheet
}

// The prefab's symbol offset assumes a short number. Move it far enough
// left for longer payouts and aggregated hits without shifting the amount.
export function numberIcon(frame,glyph,scale,width){
  if(!frame||frame[4]<.06)return
  const [dx,dy,sx,sy,alpha]=frame
  const w=(glyph[2]+8)*sx*scale,h=(glyph[3]+8)*sy*scale
  const x=Math.min(dx*37*scale,-(width+w)/2-1)
  return {w,h,x,y:-dy*37*scale,alpha:Math.min(1,alpha),extra:-x+w/2-width/2}
}

export async function combatText(){
  const image=new Image()
  image.src='assets/float-text.png'
  const [{glyphs,bearings,curves}]=await Promise.all([fetch('assets/float-text.json').then(r=>r.json()),image.decode()])
  // Adapt the APK's two tower shield clips. A cyan face distinguishes
  // absorption on a hero from white true damage even if the icon won't fit.
  for(const side of ['Left','Right']){
    const plate=curves['plate'+side]
    const colors=plate.icon.colors.map(([r,g,b])=>[r*.44,g*.9,b])
    curves['absorb'+side]={...plate,color:'#78ebff',icon:{...plate.icon,colors}}
  }
  const sheets=new Map(),icons=new Map()
  for(const {color,icon} of Object.values(curves)){
    if(!sheets.has(color))sheets.set(color,tint(image,color))
    if(!icon)continue
    const key=icon.glyph+icon.colors.flat().join(',')
    if(!icons.has(key))icons.set(key,tint(image,icon.colors,glyphs[icon.glyph]))
    icon.sheet=icons.get(key)
  }
  // Lane last hits use the same APK sword as kill credit. Keep each
  // payout clip's own activation, corner colors, scale and motion.
  const sword=curves.kill.icon.glyph
  for(const curve of [curves.gold,curves.roamLastHit]){
    const icon=curve.icon
    curve.lastHitIcon={...icon,glyph:sword,sheet:tint(image,icon.colors,glyphs[sword])}
  }
  return (ctx,game,screen,bars,w,h,s)=>{
    const occupied=bars.map(({left,right,top,bottom})=>({
      x:(left+right)/2,y:(top+bottom)/2,width:right-left,height:bottom-top
    }))
    ctx.save()
    const size=Math.max(14,Math.min(20,s*.85))
    for(let i=game.fx.length-1;i>=0;i--){
      const f=game.fx[i],gold=f.kind==='gold'
      if(!gold&&(f.kind!=='number'||game.settings.numbers===false))continue
      // A payout belongs to this player. If vision is gone, report the
      // amount at the recipient without locating a target in fog.
      const hidden=gold&&!inSight(game,f.p,game.player.team)
      const curve=curves[f.curve||'gold']
      const {frames,color,rate}=curve
      const icon=f.lastHit?curve.lastHitIcon:curve.icon
      const index=Math.floor((game.time-f.start)*rate)
      const frame=frames[index]
      if(!frame||frame[4]<.06)continue
      const [dx,dy,sx,sy,alpha]=frame
      const incoming=f.curve?.startsWith('incoming')
      const [x,y]=screen(hidden?game.player:f.p,incoming?0:1)
      if(!gold&&(x< -20||x>w+20||y< -20||y>h+50))continue
      const immune=f.key==='immune'
      // The magic take stays at 0.4 scale. Normalize the two incoming
      // peaks for legibility at phone sizes while preserving their curves.
      const scale=size*(gold?.78:immune?.82:incoming?(f.curve==='incomingMagic'?2.2:1.3):1)/37
      const chars=Array.from(f.text,c=>glyphs[c])
      const advance=chars.reduce((sum,g)=>sum+g[2]+3,0)
      const anchor=incoming?y+.55*s:y-1.55*s-(gold?size:0)
      const label={x:x+dx*size,y:anchor-dy*size,below:incoming,overhead:f.curve?.includes('Heavy'),
        side:Math.sign(dx),width:(advance+5)*scale*sx,height:46*scale*sy}
      if(gold&&(x<0||x>w||y<0||y>h)){
        const [edgeX,edgeY]=payoutAnchor(x,y,w,h)
        label.x=edgeX
        label.y=edgeY
      }
      const symbol=icon&&numberIcon(icon.frames[index],glyphs[icon.glyph],scale,label.width)
      let box
      if(symbol){
        const {extra}=symbol
        box=placeNumber({...label,x:label.x-extra/2,width:label.width+extra,
          height:Math.max(label.height,symbol.h+2*Math.abs(symbol.y))},occupied,w,h)
        if(box){
          // Keep the occupied rectangle centered on the combined bounds.
          box={x:box.x+extra/2,y:box.y}
          ctx.globalAlpha=symbol.alpha
          ctx.drawImage(icon.sheet,box.x+symbol.x-symbol.w/2,box.y+symbol.y-symbol.h/2,symbol.w,symbol.h)
        }
      }
      if(!box)box=placeNumber(label,occupied,w,h)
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
