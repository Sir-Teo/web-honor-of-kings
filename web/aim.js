import {destination,slashReach} from './lu-bu.js'
import {iceBurstRadius} from './zhaojun.js'
import {shockAndAwe,hurricaneHammer,hammerReach} from './wuyan.js'
import {commonSkills,flashLanding} from './common.js'
import {airSupport} from './projectiles.js'
import {aimStyle} from './assets/aim-style.js'
import {paintIndicator} from './indicator-blend.js'
// Distances are measured on the ground plane. A short drag moves an area
// spell partway towards its maximum range, while skillshots retain full reach.
const line=(reach,width)=>({kind:'line',reach,width})
const area=(width,reach=9)=>({kind:'area',reach,width})
const self=reach=>({kind:'self',reach})
const sector=reach=>({kind:'sector',reach})
const dash=reach=>({kind:'dash',reach})
export const clawShape={...sector(5),cosine:.5}
export const afterglow={...area(4),inner:2,delay:.4}
const barrage=line(24,2.5)
export const burst={...self(barrage.reach),dread:5}
export const burstAngle=(i,count)=>2*Math.PI*i/count
const kits={
  110:[area(4),self(5),barrage],
  537:[dash(6),line(14,1.6),self(8)],
  129:[self(5.3),self(4),area(4,8)],
  184:[self(8),line(14,1.6),self(8)],
  118:[line(14,1.6),self(9),line(14,2)],
  193:[line(14,1.6),line(5,3),self(4)],
  105:[line(8,2.7),self(6),area(6)],
  106:[line(15,2),area(3.8),self(11)],
  109:[line(15,1.9),self(11),self(11)],
  112:[area(3.5),line(140,1.5),airSupport],
  114:[self(3),clawShape,self(5)],
  117:[dash(hammerReach),shockAndAwe,hurricaneHammer],
  123:[sector(slashReach),sector(8),{...area(6),snap:destination}],
  142:[line(15,2.4),line(14,1.6),line(19,2)],
  152:[area(3.6),area(3.5),area(6)],
  153:[self(4.5),line(14,1.4),line(9,2)],
  166:[dash(4),self(5),area(5)],
  167:[self(3.2),dash(6),self(5)],
  169:[self(10),afterglow,line(142,2)],
  174:[line(18,1.7),self(2),self(12)],
  538:[line(6,2.2),line(8,2),line(11,3)]
}
const common={flash:dash(commonSkills.flash.reach),heal:self(commonSkills.heal.radius),smite:self(commonSkills.smite.radius),cleanse:self(2)}
// Keep one shape per common skill so equal radii never share targeting rules.
for(const [key,skill] of Object.entries(commonSkills))common[key]??=self(skill.radius)
export const shape=(hero,i,key)=>i===3?common[key]:kits[hero.id][i]
export function reach(spec,aim){
  if(spec.kind!=='area')return spec.reach
  return Math.min(spec.reach,aim.distance??(aim.fraction??1)*spec.reach)
}

export function areaLanding(player,spec,aim,distance=reach(spec,aim)){
  const axis=k=>Math.min(98,Math.max(2,player[k]+aim[k]*distance))
  const target={x:axis('x'),y:axis('y')}
  return spec.snap?spec.snap(player,target):target
}

export function indicators(active){
  const sprites={}
  const names=['zone','line','arrow','range']
  if(active.some(h=>h.id===114))names.push('sector120')
  if(active.some(h=>h.id===123))names.push('sector180')
  for(const name of names){
    const img=sprites[name]=new Image()
    img.src='assets/aim-'+name+'.png'
  }
  return (ctx,[x,y],scale,aspect,spec,aim,player,groundRing=false)=>{
    const image=(name,...args)=>{
      const img=sprites[name]
      if(img.naturalWidth)ctx.drawImage(img,...args)
    }
    ctx.save()
    ctx.translate(x,y);ctx.scale(scale,scale*aspect)
    const footprint=(name,x,y,r)=>{
      const img=sprites[name]
      if(!img?.naturalWidth)return
      const {origin,radius}=aimStyle.shapes[name],k=r/radius
      ctx.save()
      paintIndicator(ctx,img,aimStyle.mix,x-origin[0]*k,y-origin[1]*k,
        img.naturalWidth*k,img.naturalHeight*k,ctx.globalAlpha)
      ctx.restore()
    }
    const zone=(x,y,r)=>footprint('zone',x,y,r)
    const r=reach(spec,aim),w=spec.width
    if(spec.landing)zone(spec.landing.x-player.x,spec.landing.y-player.y,1.2)
    if(spec.kind==='impact')zone(0,0,r)
    else if(spec===common.flash){
      const dest=flashLanding(player,aim)
      if(dest){
        const dx=dest.x-player.x,dy=dest.y-player.y
        zone(dx,dy,1)
        ctx.rotate(Math.atan2(dy,dx))
        const distance=Math.hypot(dx,dy)
        if(distance>1)image('arrow',0,-.75,distance,1.5)
      }else{
        ctx.globalAlpha*=.45
        zone(0,0,1)
      }
    }else if(spec.kind==='area'||spec.kind==='self'){
      const d=spec.reach
      if(!groundRing)image('range',-d,-d,2*d,2*d)
      if(spec.kind==='self'&&spec.inner)zone(0,0,spec.inner)
      if(spec===burst){
        image('range',-spec.dread,-spec.dread,2*spec.dread,2*spec.dread)
        const count=player.volley?.left||0
        const width=Math.min(1.1,22/Math.max(count,1))
        for(let i=0;i<count;i++){
          ctx.save()
          ctx.rotate(burstAngle(i,count))
          image('arrow',spec.dread,-width/2,3,width)
          ctx.restore()
        }
      }
      if(spec.kind==='area'){
        if(spec===kits[152][2]&&player.shield>0){
          ctx.save()
          ctx.globalAlpha*=.6
          zone(0,0,iceBurstRadius)
          ctx.restore()
        }
        const point=areaLanding(player,spec,aim,r)
        const offset=k=>point[k]-player[k]
        zone(offset('x'),offset('y'),w)
        if(spec.inner)zone(offset('x'),offset('y'),spec.inner)
      }
    }else{
      ctx.rotate(Math.atan2(aim.y,aim.x))
      if(spec.kind==='sector'){
        footprint(spec===clawShape?'sector120':'sector180',0,0,r)
      }else if(spec===airSupport){
        const start=spec.offset
        image('range',start-w,-w,2*w,2*w)
        image('range',r-w,-w,2*w,2*w)
        image('arrow',start,-1,r-start,2)
        ctx.globalAlpha*=.45
        ctx.rotate(-Math.PI/2)
        image('line',-1.5*w,start,3*w,r-start)
      }else if(spec.kind==='line'){
        ctx.rotate(-Math.PI/2)
        image('line',-1.5*w,0,3*w,Math.min(r,24))
      }else image('arrow',0,-.75,r,1.5)
    }
    ctx.restore()
  }
}
