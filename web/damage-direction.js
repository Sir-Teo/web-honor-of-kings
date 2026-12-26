// Clockwise from the top of the map. Save only the sector seen at
// contact, never the attacker's coordinates or a reference to the actor.
const directions=['north','north-northeast','northeast','east-northeast',
  'east','east-southeast','southeast','south-southeast',
  'south','south-southwest','southwest','west-southwest',
  'west','west-northwest','northwest','north-northwest']
const count=directions.length,step=2*Math.PI/count
export const validBearing=n=>Number.isInteger(n)&&n>=0&&n<count

export function hitBearing(g,u){
  const p=g.player
  if(!u.hp||u.team===p.team||g.replay||g.botPlayer||
     !(u.hero||u.boss||u.kind==='tower'||u.kind==='base'))return
  const dx=u.x-p.x,dy=u.y-p.y
  if(!(dx*dx+dy*dy>.01)||g.concealed(u,p.team))return
  return (Math.round(Math.atan2(dx,-dy)/step)+count)%count
}

export function bearingIcon(n){
  if(!validBearing(n))return ''
  const label='Attacker to the '+directions[n]+' at impact'
  return '<i class="hitBearing" role="img" aria-label="'+label+'" title="'+label+
    '" style="--bearing:'+n*360/count+'deg"></i>'
}

const colors={physical:'#ff9354',magic:'#ed89ff',true:'#e3f8ff'}
const lifetime=.75

// Merge repeated hits without extending an older hit's contribution.
// The strongest hit supplies the color. Resolve ties newest first.
export function recentDirections(g,sectors){
  if(sectors.size)sectors.clear()
  const {incoming,player,time}=g
  if(!incoming?.length||!player.hp||player.sanctuary||g.replay||g.botPlayer||
      g.winner!=null||g.settings.damageDirections===false)return
  for(let i=incoming.length-1;i>=0;i--){
    const hit=incoming[i],age=time-hit.at
    if(age>=lifetime||hit.at<player.spawnedAt)break
    if(age<0||hit.bearing==null)continue
    const current=sectors.get(hit.bearing)
    if(!current)sectors.set(hit.bearing,{age,amount:hit.amount,strongest:hit})
    else{
      current.amount+=hit.amount
      if(hit.amount>current.strongest.amount)current.strongest=hit
    }
  }
}

export function damageDirections(g){
  const sectors=new Map()
  return (ctx,screen,scale,aspect,reduced,occupied)=>{
    recentDirections(g,sectors)
    if(!sectors.size)return
    const radius=Math.max(31,Math.min(83,scale*2.3))
    const unit=Math.max(.8,Math.min(1.45,radius/40))
    const [x,y]=screen(g.player)
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(1,aspect)
    ctx.lineJoin='round'
    for(const [bearing,{age,amount,strongest}] of sectors){
      const strength=Math.min(1,amount/(g.player.max*.15))
      const half=radius*.18,depth=unit*(4+4*strength)
      // Reserve the marker for floating numbers after health bars are placed.
      const angle=bearing*step-Math.PI/2
      const cx=x+radius*Math.cos(angle),cy=y+radius*Math.sin(angle)*aspect
      const pad=Math.hypot(half,depth)+1.5*unit
      occupied.push({left:cx-pad,right:cx+pad,top:cy-pad*aspect,bottom:cy+pad*aspect})
      ctx.save()
      ctx.rotate(angle)
      ctx.translate(radius,0)
      ctx.globalAlpha=reduced?1:Math.min(1,(lifetime-age)/.35)
      // Open chevron pointing outwards, tucked below health bars.
      ctx.beginPath()
      ctx.moveTo(-depth,-half)
      ctx.lineTo(6*unit,0)
      ctx.lineTo(-depth,half)
      ctx.lineTo(-depth*.42,0)
      ctx.closePath()
      ctx.lineWidth=3*unit
      ctx.strokeStyle='#240e23'
      ctx.stroke()
      ctx.fillStyle=colors[strongest.type]
      ctx.fill()
      ctx.lineWidth=unit
      ctx.strokeStyle='#fffcdf'
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
  }
}
