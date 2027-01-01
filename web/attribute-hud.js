import {particleFrame} from './particle-frame.js'
import {captivatePenalty} from './daji.js'
import {arenaDefense} from './lu-bu.js'
import {stacks} from './hou-yi.js'
import {spiritSpeed} from './lian-po.js'
import {attackPenalty} from './attack-speed.js'

// Each bar has one SpecialBuffIcon. Show incoming penalties first, then
// stack counts, then temporary stat gains. Keep other heroes' buffs private.
export function attributeState(u,player,t){
  if(!u.hp||u.returning||!u.hero&&!u.boss)return
  if((u===player||u.captivator===player)&&captivatePenalty(u,t))
    return {icon:'Battle_spelldefense_reduce',count:u.stacksMagic}
  if(u!==player)return
  if(u.pitSunder>t)return {icon:'Battle_physicalspelldefense_reduce'}
  if(attackPenalty(u,t)>0)return {icon:'Battle_attackspeed_reduce'}
  if(u.rageEnd>t&&u.rage)return {icon:'Battle_physicalattack_increase',count:u.rage}
  if(stacks(u,t))return {icon:'Battle_attackspeed_increase',count:u.chastise}
  if(u.wardEnd>t&&u.ward||arenaDefense(u,t))return {icon:'Battle_physicalspelldefense_increase'}
  if(u.armorUntil>t)return {icon:'Battle_physicalattack_increase'}
  if(u.outburst>t||u.winds>t||u.vaultSpeed>t||u.brand>t||u.shadowSpeed>t||u.hiddenUntil>t||spiritSpeed(u))
    return {icon:'Battle_attackspeed_increase'}
}

// Offsets relative to the center of the bar at its final, crowd-adjusted
// width. At the right screen edge, clear the level badge on the other side.
export function attributeLayout(b,anchor,screenWidth,threat=false){
  const boss=b.u.boss,k=b.heroScale??Math.max(.32,b.width/186)
  const half=boss?b.width/2:93*k
  const unit=Math.max(4.4,2*half/anchor.span)
  const size=Math.round(4.8*unit),font=Math.round(2.75*unit)
  const radius=Math.ceil(Math.max(size/2,anchor.count[0]*unit+font*.4))+2
  const gap=Math.max(anchor.gap*unit,radius+1)
  const right=half+gap+(threat?22:0)
  const dx=b.x+right+radius>screenWidth?-((boss?half:151*k)+gap):right
  const dy=(boss?5:8*k)-anchor.rise*unit
  return {dx,dy,unit,size,font,left:dx-radius,right:dx+radius,
    top:dy-size/2-1,bottom:dy+Math.max(size/2,anchor.count[1]*unit+font*.55)+2}
}

export function attributePulses(){
  const seen=new WeakMap()
  return (u,state,t)=>{
    if(!state){seen.delete(u);return}
    const prev=seen.get(u)
    if(!prev||prev.life!==u.life||prev.icon!==state.icon||prev.count!==state.count||prev.start>t){
      seen.set(u,{...state,life:u.life,start:t})
      return 0
    }
    return t-prev.start
  }
}

export function attributeRenderer(data,bar,reduced){
  const elapsed=attributePulses()
  let mask
  function prepare(b,player,t,screenWidth,threat,heroes,blocks,units){
    const {replayAttribute}=b.u
    const state=replayAttribute===undefined?attributeState(b.u,player,t):replayAttribute
    const age=replayAttribute?t-replayAttribute.start:elapsed(b.u,state,t)
    if(!state)return
    const anchor=b.u.boss?data.boss:data.hero
    let layout=attributeLayout(b,anchor,screenWidth,threat)
    // Use the screen-edge layout when the right-hand icon would hide
    // a nearby enemy's level dial or a wounded soldier's health.
    if(heroes&&b.u===player&&layout.dx>0){
      const occupied=(a,enemyOnly=false)=>{
        const left=b.x+a.left-2,right=b.x+a.right+2,top=b.y+a.top-2,bottom=b.y+a.bottom+2
        return heroes.some(other=>{
          if(other===b||!other.u.hp||enemyOnly&&other.u.team===player.team)return false
          const k=Math.max(.32,other.width/186)
          return other.x-149*k<right&&other.x+97*k>left&&other.y-17*k<bottom&&other.y+43*k>top
        })||units?.some(m=>m.laneBody&&m.x-m.left<right&&m.x+m.right>left&&
          m.y-m.above<bottom&&m.y+m.below>top)||!enemyOnly&&blocks.some(o=>o.left<right&&o.right>left&&o.top<bottom&&o.bottom>top)
      }
      if(occupied(layout,true)){
        const alt=attributeLayout(b,anchor,b.x,threat)
        if(b.x+alt.left>=2&&!occupied(alt))layout=alt
      }
    }
    return {...layout,...state,age,anchor}
  }
  function draw(ctx,b){
    const a=b.attribute
    if(!a)return
    const {unit,size,anchor,age,font}=a
    const x=Math.round(b.x+a.dx),y=Math.round(b.y+a.dy)
    ctx.save()
    const pulse=!reduced.matches&&particleFrame(data.pulse,age)
    if(pulse){
      // Both emitters use one fixed tint. Reuse the level effect's APK mask.
      if(!mask){
        mask=document.createElement('canvas')
        mask.dataset.particle='attribute'
        const img=new Image()
        img.onload=()=>{
          mask.width=img.naturalWidth
          mask.height=img.naturalHeight
          const layer=mask.getContext('2d')
          layer.drawImage(img,0,0)
          layer.globalCompositeOperation='source-in'
          layer.fillStyle='rgb('+pulse.rgb.join(',')+')'
          layer.fillRect(0,0,mask.width,mask.height)
        }
        img.src='assets/level-glow_shan.png'
      }
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      ctx.globalAlpha=pulse.alpha
      const side=unit*pulse.width
      ctx.drawImage(mask,x-side/2,y-side/2,side,side)
      ctx.restore()
    }
    bar(ctx,a.icon,x-size/2,y-size/2,size,size)
    if(a.count){
      ctx.font='bold '+font+'px HoK'
      ctx.lineJoin='round'
      ctx.lineWidth=Math.max(2,font*.21)
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      ctx.strokeStyle='rgb('+anchor.outline.slice(0,3).join(',')+')'
      ctx.fillStyle='rgb('+anchor.ink.slice(0,3).join(',')+')'
      const tx=x+unit*anchor.count[0],ty=y+unit*anchor.count[1]
      ctx.strokeText(String(a.count),tx,ty)
      ctx.fillText(String(a.count),tx,ty)
    }
    ctx.restore()
  }
  return {prepare,draw}
}
