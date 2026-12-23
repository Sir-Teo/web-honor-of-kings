import {unitParts} from './assets/unit-bars.js'
import {plateThresholds} from './structures.js'
import {portalProgress} from './portal.js'
import {visibleLoss} from './health-loss.js'
import {fluxHealing} from './sun-bin.js'
import {recoveryRate} from './kits.js'
import {lastHitHint} from './lane-impact.js'
import {maxLevel,xpNeeded} from './skill-order.js'
import {timerPainter,timerHeight,timerHalfWidth} from './charge-timer.js'
import {recallProgress} from './recall.js'
import {smiteThreshold,commonSkills,canUseCommon,executeMarker,shieldTotal} from './common.js'
import {shadowDelay,shadowRemaining} from './gao.js'
import {threatPoses} from './tower-aim.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {manaShieldReady} from './magic-items.js'
import {attributeRenderer} from './attribute-hud.js'
import {upgradeAssets,drawDial} from './upgrade.js'

// One SoulFore socket per visible hero. Favor the protections that can
// stop a lethal hit, in the same order as Match.hurt.
export function protectionFrame(u,t){
  if(!u.hp)return
  if(u.replayProtection!==undefined)return u.replayProtection||undefined
  if(curtainReady(u,t))return 'Battle_SoulFore_Mingdao'
  if(sanctuaryReady(u,t))return 'Battle_SoulFore_Fuhuojia'
  if(manaShieldReady(u,t))return 'Battle_SoulFore_ChiRe'
}

// The pending Time Flux heal is a forecast. Reserve space for the shields
// already in play before fitting it into the bar's remaining width.
export function healthSegments(u,t,ally=true){
  const general=u.hp?shieldTotal(u,t):0,veil=u.hp&&u.veil||0
  const current=u.hp+general+veil,total=Math.max(u.max,current)
  const pending=ally&&u.hp&&u.flux?.until>t?
    Math.min(u.max-u.hp,fluxHealing(u.flux)*recoveryRate(u,t)):0
  return {general,veil,current,total,pending,preview:Math.min(total-current,pending)}
}

async function sheet(name){
  const image=new Image()
  image.src='./assets/'+name+'.png'
  const [rects]=await Promise.all([fetch('./assets/'+name+'.json').then(r=>r.json()),image.decode()])
  // The monster fill UVs include transparent rows below the actual strip.
  if(name==='bars')for(const [kind,height] of [['monster',8],['bigmonster',10],['dragon',14]]){
    rects['nl_'+kind][3]=rects['Excute_nl_'+kind][3]=height
  }
  const draw=(ctx,key,x,y,w,h,icon=false)=>{
    if(w<=0)return
    if(icon){
      const [sx,sy,,size]=rects[key]
      // The circular symbol is centered about 46 pixels into the 150px badge.
      ctx.drawImage(image,sx+19,sy,size,size,x,y,w,h)
    }else ctx.drawImage(image,...rects[key],x,y,w,h)
  }
  if(name==='bars')draw.castTimer=timerPainter(image,rects)
  return draw
}

export function status(u,t){
  if(u.launchedUntil>t)return ['knock_up','Airborne']
  if(u.petrifiedUntil>t)return ['petrify','Petrified']
  if(u.frozen>t)return ['freeze','Frozen']
  if(u.fearUntil>t)return ['fear','Dread']
  if(u.stun>t)return ['stun','Stunned']
  if(u.silence>t)return ['silence','Silenced']
  if(u.invulnerable>t)return ['Battle_Wudi_Tag','Immune']
  if(u.immune>t)return ['Battle_WuliMianYi_Tag','Physical']
  if(u.shroud>t)return ['Battle_MianYiDanCi_Tag','Shroud']
  if(u.indomitable>t)return ['controlled_immunity','Resist']
}

// The badge may change from a knock-up to a stun while movement remains
// locked. Show that continuous lock first, then any remaining silence.
export function controlProgress(u,t){
  const key=u.stun>t?'stun':u.silence>t?'silence':null
  if(!key)return 0
  const start=u[key+'Start']
  if(start==null||start>t)return 0
  return (u[key]-t)/(u[key]-start)
}

function leveling(u,player,t){
  // SoulLevelEffect closes to zero height at frame 180 (60 Hz).
  const age=t-u.levelAt
  return u.team===player.team&&age>=0&&age<3
}

// A committed swing keeps its victim until contact even when aggro changes.
export function threatIcon(u,player,t){
  if(u.replayThreat)return u.replayThreat.icon
  if(!player.hp||!u.hp||u.team===player.team||u.stun>t||u.returning||u.sideObjective||u.flight)return
  const minion=u.kind==='minion'
  if(!minion&&!u.buff)return
  const strike=minion?u.windup:u.monsterStrike
  const targeting=strike?strike.v===player&&strike.life===player.life:
    minion?u.focusedLife===player.life:u.aggro===player
  if(targeting)return minion?'Battle_MinionHatred':'Battle_MonsterIcon'
}

export async function healthBars(game,reduced){
  const threatPose=threatPoses()
  // Store the painted bounds in CSS pixels. Jumping heroes and stacked
  // bars can be a long way from the ground position of their models.
  const targets=[],lanePreviews=new Map()
  function clearBars(){
    lanePreviews.clear()
    targets.length=0
  }
  function pickBar(x,y){
    for(let i=targets.length-1;i>=0;i--){
      const {u,life,left,top,right,bottom}=targets[i]
      if(x>=left&&x<=right&&y>=top&&y<=bottom)return u.life===life&&game.canFocus(u)?u:null
    }
    return null
  }
  const bonuses={gold:new Image(),xp:new Image()}
  bonuses.gold.src='assets/compare-gold.png'
  bonuses.xp.src='assets/compare-level.png'
  const flame=new Image()
  if(game.heroes.some(u=>u.hero.id===167))flame.src='assets/cudgel-mark.png'
  function marks(ctx,u,x,y,size){
    if(!flame.naturalWidth||!(u.mark?.until>game.time))return
    const count=u.mark.left
    for(let j=0;j<count;j++){
      ctx.drawImage(flame,27,19,58,89,x+size*(j-count/2),y,size,size*1.5)
    }
  }
  const pieces=new Image()
  pieces.src='assets/unit-bars.png'
  const [bar,badge,clips,arrows]=await Promise.all([
    sheet('bars'),sheet('status'),fetch('assets/status-motion.json').then(r=>r.json()),upgradeAssets(),pieces.decode()
  ])
  const attributes=attributeRenderer(clips.attribute,bar,reduced)
  const shown=new WeakMap()
  function badgeFrame(u,key,t){
    const color=key==='silence'?'purple':key==='stun'||key==='knock_up'||key==='fear'||
      key==='petrify'||key==='freeze'?'red':'gold'
    const clip=clips[color]
    let current=shown.get(u)
    const lockStart=key==='silence'?u.silenceStart:color==='red'?u.stunStart:null
    if(current?.key!==key||current.life!==u.life){
      current={key,life:u.life,start:lockStart??t}
      shown.set(u,current)
    }
    const start=u.replayBadgeAt!=null?lockStart??u.replayBadgeAt:current.start
    const i=Math.max(0,Math.floor((t-start)*clip.rate))
    return reduced.matches?clip.frames.at(-1):clip.frames[i]||clip.frames.at(-1)
  }
  function drawControl(ctx,u,state,x,y,t,compact){
    const [scale,label]=badgeFrame(u,state[0],t)
    if(compact||!label){
      const size=(compact?16:26)*scale
      badge(ctx,state[0],x-size/2,y-size-3,size,size,true)
    }else drawBadge(ctx,state[0],state[1],x,y)
  }
  function drawBadge(ctx,key,label,x,y){
    badge(ctx,key,x-41,y-29,72,26)
    ctx.textAlign='center';ctx.fillStyle='white';ctx.font='bold 10px HoK'
    ctx.fillText(label,x+12,y-13)
  }
  function drawHealth(ctx,b,smiteAim){
    const {u,x,y,width,selection,hideName,cover,casting}=b
    const t=game.time,player=game.player
    const marked=u.dagger?.until>t&&(u.dagger.owner===player||u===player)
    const timer=(left,top,w)=>bar(ctx,u.dagger.triggered?'Battle_whiteHp':'Battle_YellowShieldHp',left,top,w*(u.dagger.until-t)/3,2)
    if(!u.hero){
      const side=u.team===player.team?'self':'enemy'
      const small=u.kind==='minion'
      const {style,monster,h,scale,highlight,threat,missed,guard,bonus}=b
      const finish=small&&game.settings.lastHitHints!==false&&lastHitHint(game,u,lanePreviews)
      const fill=finish?'Battle_whiteHp2':style?style.fill+side:'nl_'+monster
      targets.push({u,life:u.life,left:x-width/2-1,right:x+width/2+1,top:y-2,bottom:y+h+2})
      if(highlight){
        const w=highlight[2]*scale,height=highlight[3]*scale
        ctx.drawImage(pieces,...highlight,x-w/2,y+(h-height)/2,w,height)
      }
      if(style){
        const w=style.frame[0]*scale,height=style.frame[1]*scale,top=y-style.top*scale
        if(small)bar(ctx,'bl_soldier_empty',x-w/2,top,w,height)
        else ctx.drawImage(pieces,...unitParts[fill+'_empty'],x-w/2,top,w,height)
      }else if(u.buff&&monster!=='monster'){
        // Both ornate frames are stored as a left half in Battle_Atlas.
        ctx.save()
        ctx.translate(x,y)
        for(let i=0;i<2;i++){
          bar(ctx,'nl_'+monster+'_empty',-width/2-3,-2,width/2+3,h+8)
          ctx.scale(-1,1)
        }
        ctx.restore()
      }else bar(ctx,'nl_monster_empty',x-width/2-1,y-1,width+2,h+2)
      const filled=width*Math.min(1,u.hp/u.max)
      if(fill==='bl_soldier_enemy')ctx.drawImage(pieces,...unitParts[fill],x-width/2,y,filled,h)
      else bar(ctx,fill,x-width/2,y,filled,h)
      if(u.buff&&player.common==='smite'&&!u.returning&&!(u.invulnerable>t)&&canUseCommon(game,player)){
        const limit=smiteThreshold(player,u,t)
        const lethal=u.hp<=limit&&Math.hypot(player.x-u.x,player.y-u.y)<=commonSkills.smite.radius
        if(lethal)bar(ctx,'Excute_nl_'+monster,x-width/2,y,width*u.hp/u.max,h)
        if(limit<u.max)bar(ctx,lethal?'bl_killable':'bl_killunable',Math.round(x-width/2+width*limit/u.max)-2,y-1,4,h+2)
      }
      if((small||u.buff)&&u.stun>t){
        // Named monsters already carry a name and HP total above the frame.
        const named=u.buff&&!u.wild?.small
        const cx=named?x+width/2+15:x,cy=named?y+h/2+11:y-2
        drawControl(ctx,u,status(u,t),cx,cy,t,true)
        const remaining=controlProgress(u,t)
        if(remaining){
          bar(ctx,'Battle_bgMp',cx-11,cy-3,22,2)
          bar(ctx,'Battle_Img_DurationTimeBar',cx-11,cy-3,22*remaining,2)
        }
      }else shown.delete(u)
      if(selection&&!highlight)bar(ctx,'Battle_Soldier_Select',x-width/2-4,y-4,width+8,h+8)
      if(bonus){
        const icon=bonuses[bonus]
        if(icon?.naturalWidth){
          // Use the central symbol without the long streaks of the rank badge.
          const size=Math.max(13,Math.min(19,width*.58))
          ctx.drawImage(icon,12,30,44,44,x-width/2-size-4,y+(h-size)/2,size,size)
        }
      }
      const pose=threatPose(u,threat,t,reduced.matches)
      if(threat){
        const size=small?13:17,side=size*pose.scale
        bar(ctx,threat,x+width/2+5+(size-side)/2+pose.dx,y+(h-side)/2+pose.dy,side,side)
      }else if(missed){
        const size=Math.min(18,Math.max(15,width*.55))
        const left=x+width/2+4,top=y+(h-size)/2
        bar(ctx,'Battle_coins_bird',left,top,size,size)
        bar(ctx,'bl_base_timer_bar_Tag',left+size*.25,top+size*.3,size*1.5,size*1.2)
      }
      if(marked)timer(x-width/2,y+h+1,width)
      if(u.mark)marks(ctx,u,x,y+h+2,9)
      if(u.kind==='tower'||u.kind==='base'){
        if(guard){
          const [dx,dy,d]=guard,size=d*scale
          bar(ctx,'bl_icon_organ_'+side,x+dx*scale-size/2,y+dy*scale-size/2,size,size)
        }
        const ticks=plateThresholds(u,t)
        for(let i=1;i<=ticks;i++){
          const key=side==='self'?'Battle_Defense_Shield_Scale_Blue':'Battle_Defense_Shield_Scale_Red'
          bar(ctx,key,Math.round(x-width/2+width*i/4)-1,y-1,2,h+2)
        }
      }
      if(u.shield>0)bar(ctx,'bl_organ_shield',x-width/2,y-3,width*Math.min(1,u.shield/u.max),3)
      return
    }
    const k=Math.max(.32,width/186),left=Math.round(x-93*k)
    // Include the level badge and resource strip, excluding floating labels.
    targets.push({u,life:u.life,left:left-56*k,right:left+190*k,top:Math.round(y)-17*k,bottom:Math.round(y)+43*k})
    const {general,current,total,preview}=healthSegments(u,t,u.team===player.team)
    const hp=186*k*u.hp/total
    const color=u===player?'green':u.team===player.team?'blue':'red'
    ctx.save()
    ctx.translate(left,Math.round(y))
    if(selection)bar(ctx,selection,-17*k,-22*k,220*k,70*k)
    bar(ctx,'Battle_bgHp',-56*k,-17*k,246*k,60*k)
    bar(ctx,'Battle_'+color+'Hp_v44',0,0,hp,16*k)
    const end=186*k*current/total
    // Magic damage consumes the violet section first. Physical and true
    // damage bypass it, including the two finish markers below.
    const split=186*k*(u.hp+general)/total
    bar(ctx,'bl_base_shield_1',hp,0,split-hp,16*k)
    bar(ctx,'bl_base_shield_2',split,0,end-split,16*k)
    const loss=Math.min(visibleLoss(u,t),total-current)
    if(loss>0){
      const sprite=u===player?'Battle_greenHp_deduction':u.team===player.team?'Battle_blueHp_sham':
        loss>=u.max*.15?'Battle_redHp_deductionHigh':'Battle_redHp_deduction'
      bar(ctx,sprite,end,0,186*k*loss/total,16*k)
    }
    if(preview>0){
      ctx.globalAlpha=.6
      bar(ctx,'Battle_Hp_recovery',end,0,186*k*preview/total,16*k)
      ctx.globalAlpha=1
    }
    for(let mark=1000;mark<total;mark+=1000)
      bar(ctx,'Battle_Hpline',Math.round(mark/total*186*k),0,1,16*k)
    // Smite Aura has a single recipient. Show its breakpoint only on that
    // health bar and leave magic-only shields out of true damage absorption.
    const marker=smiteAim?.target===u?
      {limit:smiteAim.damage-general,lethal:smiteAim.lethal}:executeMarker(game,u)
    if(marker&&marker.limit>0&&marker.limit<total){
      const w=Math.max(6,8*k)
      bar(ctx,marker.lethal?'Excute_bl_killable':'Excute_bl_killunable',
        Math.round(marker.limit/total*186*k-w/2),-k,w,18*k)
    }
    if(u.hero.id===537){
      for(let j=0;j<6;j++)bar(ctx,j<u.resolve?'Battle_YellowShieldHp':'Battle_bgMp',j*31*k,20*k,29*k,8*k)
    }else if(u.maxMana)bar(ctx,'Battle_BuleMp',0,20*k,186*k*u.mana/u.maxMana,8*k)
    else if(u.hero.id===105)bar(ctx,'Battle_YellowShieldHp',0,20*k,186*k*u.spirit/100,8*k)
    if(marked)timer(0,31*k,186*k)
    let below=(marked?40:32)*k
    if(u.recall>t){
      bar(ctx,'Battle_bgMp',0,below,186*k,5)
      bar(ctx,'Battle_Img_Continuous_CastingBar',0,below,186*k*recallProgress(u,t),5)
      below+=7
    }
    if(casting)bar.castTimer(ctx,casting,k)
    if(u.mark)marks(ctx,u,151*k,casting?casting.top+timerHeight*k:31*k,Math.max(11,24*k))
    if(u===player&&u.hiddenUntil>t){
      const left=shadowRemaining(u,t)
      const step=(u.mark?.until>t?124:186)*k/shadowDelay
      for(let i=0;i<shadowDelay;i++){
        bar(ctx,'Battle_bgMp',i*step,below,step-2,4)
        bar(ctx,'Battle_YellowShieldHp',i*step,below,(step-2)*Math.min(1,left-i),4)
      }
    }
    ctx.textAlign='center';ctx.fillStyle='white'
    ctx.font='bold '+Math.max(10,25*k)+'px HoK'
    if(u===player){
      const progress=u.level===maxLevel?1:Math.min(1,u.xp/xpNeeded(u.level))
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(-26*k,12*k)
      ctx.arc(-26*k,12*k,30*k,-Math.PI/2,Math.PI*2*progress-Math.PI/2)
      ctx.closePath()
      ctx.clip()
      bar(ctx,'Battle_Experience',-53*k,-15*k,54*k,54*k)
      ctx.restore()
    }
    // The 80px sprites include extra transparent rows below the ring.
    // Center their opening on the 54px experience dial.
    const frame=protectionFrame(u,t)
    if(frame)bar(ctx,frame,-66*k,-27*k,80*k,80*k)
    ctx.fillText(u.level,-26*k,21*k)
    const channel=game.portal.channel?.u===u?game.portal.channel:u.teleport
    const state=channel?['transmitting','Teleport']:status(u,t)
    if(!state)shown.delete(u)
    if(state){
      drawControl(ctx,u,state,93*k,0,t,false)
      const remaining=channel?1-portalProgress(channel,t):controlProgress(u,t)
      if(remaining){
        bar(ctx,'Battle_bgMp',93*k-32,-6,64,3)
        bar(ctx,'Battle_Img_DurationTimeBar',93*k-32,-6,64*remaining,3)
      }
    }else if(selection){
      const label=Math.ceil(u.hp)+' / '+Math.ceil(u.max)
      ctx.font='bold '+Math.max(10,20*k)+'px HoK'
      const w=Math.ceil(ctx.measureText(label).width)+12
      bar(ctx,'Battle_bgHp_Value2',93*k-w/2,-26,w,16)
      ctx.fillText(label,93*k,-14)
    }else if(leveling(u,player,t)){
      if(!reduced.matches)drawDial(ctx,arrows,t-u.levelAt,-26*k,12*k,k)
      const clip=clips.level
      const index=reduced.matches?20:Math.floor((t-u.levelAt)*clip.rate)
      const [dx,dy,sx,sy,text]=clip.frames[index]
      if(sx>0&&sy>0){
        ctx.translate(93*k+2*dx,-17-1.4*dy)
        ctx.scale(sx,sy)
        bar(ctx,'Battle_Hero_LevelUp',-43,-16.5,86,33)
        if(text){
          ctx.shadowColor='#422600';ctx.shadowBlur=3
          ctx.font='bold 13px HoK'
          ctx.fillStyle=clip.ink
          ctx.fillText(clip.label,0,5)
        }
      }
    }else if(cover){
      ctx.shadowColor='black';ctx.shadowBlur=4
      const {hidden,edge}=cover
      const label=hidden?'Hidden':'Visible'
      const size=Math.max(16,34*k)
      ctx.fillStyle=edge?'#ffdb83':hidden?'white':'#ffaf94'
      if(edge)bar(ctx,'Battle_EnemyInGrass',93*k-(ctx.measureText(label).width+size)/2-2,-12-size/2,size,size)
      ctx.fillText(label,93*k+(edge?size/2:0),-8)
    }else if(!hideName&&showName(u,player,game.settings.heroNames)){
      ctx.font='bold '+Math.max(11,23*k)+'px HoK'
      ctx.fillStyle=u===player?'#fff3c4':u.team===player.team?'#d6f1ff':'#ffdfd4'
      ctx.strokeStyle='#061522'
      ctx.lineJoin='round'
      ctx.lineWidth=3
      const top=-Math.ceil(17*k)-3
      ctx.strokeText(u.hero.name,93*k,top,204*k)
      ctx.fillText(u.hero.name,93*k,top,204*k)
    }
    ctx.restore()
  }
  return {drawHealth,bar,drawBadge,clearBars,pickBar,attributes,lanePreviews}
}

function showName(u,player,mode){
  return mode==='all'||mode==='enemy'&&u.team!==player.team
}

// Project the head and torso of the visible APK rig, including Devara's
// alternate form. Canvas reuses a rasterized pose while its origin moves.
// Anchor the cached pose at the current display position.
const cores=new WeakMap()
export function heroBounds(u,body,screen,scale){
  if(!body?.visible)return
  const rig=body.transformed?.visible?body.transformed:body.base||body
  let joints=cores.get(rig)
  if(!joints){
    joints=['Bip001 Head','Bip001 Spine1','Bip001 Spine'].map(name=>rig.getObjectByName(name)).filter(Boolean)
    cores.set(rig,joints)
  }
  if(!joints.length)return
  const origin=body.matrixWorld.elements,p=body.position
  const offsetX=p.x-origin[12],offsetY=p.y-origin[13],offsetZ=p.z-origin[14]
  const radius=Math.max(6,.57*scale)
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  for(const joint of joints){
    const m=joint.matrixWorld.elements
    const [x,y]=screen({x:m[12]+offsetX,y:m[14]+offsetZ},m[13]+offsetY)
    left=Math.min(left,x-radius);right=Math.max(right,x+radius)
    top=Math.min(top,y-radius);bottom=Math.max(bottom,y+radius)
  }
  return {u,left,right,top,bottom}
}

// Keep label offsets local to one live view. Positions are hints for the
// collision search, never interpolated after the hit targets are recorded.
export function barHistory(){
  const history=new WeakMap()
  let frame=0
  function remember(b,t){
    const {u,x,y}=b
    let prev=history.get(u)
    if(!prev)history.set(u,prev={})
    if(prev.frame===frame-1&&prev.x!=null&&prev.life===u.life&&t>=prev.time&&t-prev.time<.2&&
        Math.abs(prev.anchorX-x)<b.width*.4&&Math.abs(prev.anchorY-y)<b.width*.4){
      b.previous=prev
      b.slide=Math.max(3,(t-prev.time)*330)
      // Try a recent offset only for small motions. Refit periodically
      // so a retreating wave cannot leave an empty space in the stack.
      if(t-prev.solved<.15&&Math.abs(x-prev.originX)+Math.abs(y-prev.originY)<4){
        b.tryX=prev.x+(x-prev.anchorX)
        b.tryY=prev.y+(y-prev.anchorY)
      }
    }else prev.solved=-Infinity
    b.layout=prev
    prev.anchorX=x
    prev.anchorY=y
    prev.life=u.life
    prev.time=t
    prev.frame=frame
  }
  return {
    begin(heroes,units,watched,t){
      frame++
      for(const b of heroes)if(b.u!==watched)remember(b,t)
      for(const b of units)remember(b,t)
    },
    reset(){frame++}
  }
}

function clearOf(rects,left,right,top,bottom,skip){
  for(const b of rects)if(b!==skip&&left<b.right&&right>b.left&&top<b.bottom&&bottom>b.top)return false
  return true
}

// When a crossing hero clears the watched badge, get around its edge
// before switching rows. The intermediate box must still fit the HUD.
function slideBar(bar,watch,open,left,right,top,bottom,w){
  const {previous:p,slide:step}=bar
  const dx=bar.x-p.x,dy=bar.y-p.y
  const distance=Math.hypot(dx,dy)
  if(distance<=step)return
  const move=(x,y)=>{
    if(x<left||x+right>w||!open(x,y,bar.body))return false
    bar.x=x
    bar.y=y
    return true
  }
  const x=p.x+dx*step/distance,y=p.y+dy*step/distance
  if(move(x,y))return
  if(Math.abs(dy)<=step&&move(x,bar.y))return
  if(!watch||x+right<=watch.left||x-left>=watch.right)return
  const edge=p.x<watch.x?watch.left-right-1:watch.right+left+1
  if(Math.abs(edge-p.x)<=step&&move(edge,y))return
  const side=p.x+Math.max(-step,Math.min(step,edge-p.x))
  const row=dy>0?watch.top-bottom:watch.bottom+top
  if(Math.abs(row-p.y)<=step)move(side,row)
}

// Reserve the player's position first. Keep crowded bars close to their unit,
// even when several allies share the fountain or a landing point.
export function placeBars(entries,player,t,placed=[],names,strip,screenWidth=strip?.width??Infinity,watched=player,hud=[],attributes,units){
  const priority=u=>u===player||u===watched?0:u.team!==player.team?1:2
  entries.sort((a,b)=>priority(a.u)-priority(b.u))
  const focus=entries.find(b=>b.u===watched)?.body
  const bodies=entries.map(b=>b.body).filter(Boolean)
  const deferred=[]
  // Narrow the other bars gradually as squads converge. Use the original
  // positions for the whole group so layout order never changes density.
  for(const bar of entries){
    const {x,y,width}=bar
    let density=0
    if(bodies.length>=4)for(const other of entries){
      if(other===bar)continue
      const distance=Math.max(Math.abs(x-other.x),1.4*Math.abs(y-other.y))/width
      density+=Math.min(1,Math.max(0,2.5-distance))
    }
    bar.density=density
  }
  // Keep other heroes' labels clear of visible emitters. A tower must
  // never count as an extra hero or move the watched player's badge.
  if(units)for(const b of units)if(b.core)bodies.push(b.core)
  const blockers=[...placed,...hud]
  let watch
  for(const bar of entries){
    bar.hideName=false
    if(bar.u!==watched&&bar.density>2){
      const minimum=Math.min(bar.width,186*.32)
      bar.width=Math.max(minimum,bar.width*(1-.25*Math.min(1,(bar.density-2)/3)))
    }
    const {u,y,width}=bar,k=Math.max(.32,width/186)
    const control=bar.channel||status(u,t)
    bar.levelBanner=!control&&!bar.selection&&leveling(u,player,t)
    const badge=control?30:bar.selection?28:bar.levelBanner?38:bar.cover?24:0
    const name=!badge&&showName(u,player,names)
    // In a team fight, fit the optional text after the HP, level and
    // timed indicators. Units elsewhere on the map must have no effect.
    const defer=name&&!bar.warningSize&&!bar.timer&&!bar.will&&bar.density>=4
    let top=badge||Math.ceil(17*k)+(name&&!defer?20:2)
    const a=attributes?.prepare(bar,player,t,screenWidth)
    if(attributes)bar.attribute=a
    if(a)top=Math.max(top,Math.ceil(-a.top))
    if(protectionFrame(u,t))top=Math.max(top,Math.ceil(27*k)+2)
    if(bar.timer){
      top+=bar.timer.height
      bar.timerTop=top
    }
    if(bar.will){
      top+=bar.will.size+2
      bar.willTop=top
    }
    if(bar.warningSize){
      top+=bar.warningSize
      bar.warningTop=top
    }
    const marked=u.dagger?.until>t&&(u.dagger.owner===player||u===player)
    const belowMana=(marked?40:32)*k
    const gauge=u===player&&u.hiddenUntil>t?belowMana+(u.recall>t?7:0)+4:0
    const {casting}=bar
    const recall=u.recall>t?belowMana+5:0
    if(casting)casting.top=recall?recall+2:belowMana
    const timerBottom=casting?casting.top+timerHeight*k:0
    const marks=u.mark?.until>t&&u.mark.left?(timerBottom||31*k)+1.5*Math.max(11,24*k):0
    const bottom=Math.ceil(Math.max(gauge,marks,recall,timerBottom,a?.bottom||0,43*k))+2
    const left=Math.max(149*k,a?-a.left:0),right=Math.max((casting?timerHalfWidth:97)*k,a?.right||0,badge?43:0)
    // Keep visible control labels and stack digits on screen as one group.
    // Off-camera heroes are handled by the separate edge warning.
    if((badge||a||bar.timer||bar.will||casting)&&bar.x>=0&&bar.x<=screenWidth&&left+right+4<=screenWidth)
      bar.x=Math.min(screenWidth-right-2,Math.max(left+2,bar.x))
    const x=bar.x
    const prev=bar.previous
    const below=strip&&x+right>strip.left&&x-left<strip.right&&y>=0?strip.bottom+top:0
    // Keep the watched bar anchored when a different character runs
    // underneath it. Other bars can make room for the entire group.
    const obstacles=u===watched?(focus?[focus]:[]):bodies
    // Most frames need no search. Recheck the whole footprint, including
    // newly gained badges and moving bodies, before accepting an offset.
    const open=(cx,cy,skip)=>cy>=top&&
      !(strip&&cx+right>strip.left&&cx-left<strip.right&&cy-top<strip.bottom)&&
      clearOf(blockers,cx-left,cx+right,cy-top,cy+bottom)&&
      clearOf(obstacles,cx-left,cx+right,cy-top,cy+bottom,skip)
    const save=()=>{
      if(prev)slideBar(bar,watch,open,left,right,top,bottom,screenWidth)
      const box={x:bar.x,left:bar.x-left,right:bar.x+right,top:bar.y-top,bottom:bar.y+bottom}
      if(u===watched)watch=box
      placed.push(box)
      blockers.push(box)
      if(defer)deferred.push({bar,box})
      if(bar.layout){
        bar.layout.x=bar.x
        bar.layout.y=bar.y
      }
    }
    if(open(x,y)){
      save()
      continue
    }
    // In a duel with little headroom, fit the second bar beside the
    // watched hero so it can follow a crossing without switching rows.
    if(watch&&bar.layout&&entries.length===2&&watch.top<width*1.75&&x-left<watch.right&&x+right>watch.left){
      const rightSide=Math.abs(x-watch.x)<width*.15&&prev?prev.x>watch.x:x>=watch.x
      const row=Math.max(y,below)
      const side=rightSide?watch.right+left+1:watch.left-right-1
      if(side>=left&&side+right<=screenWidth&&Math.abs(side-x)<width*1.4&&
        y>=watch.top-bottom-width*.35&&y<=watch.bottom+top+width*.38&&open(side,row)){
        bar.x=side
        bar.y=row
        save()
        continue
      }
    }
    const {tryX,tryY}=bar
    if(tryX>=left&&tryX+right<=screenWidth&&open(tryX,tryY)){
      bar.x=tryX
      bar.y=tryY
      save()
      continue
    }
    if(bar.layout){
      bar.layout.originX=bar.layout.anchorX
      bar.layout.originY=y
      bar.layout.solved=t
    }
    const neighbors=blockers.filter(b=>x-left<b.right&&x+right>b.left)
    const nearby=obstacles.filter(b=>x-left<b.right&&x+right>b.left)
    // A single hero with several stacked indicators can occupy two rows.
    // Keep the next bar above that group, or below it near the top edge.
    // Allow the watched bar to shift by a bar width only when the HUD
    // itself covers it. Passing heroes should not pull the bar sideways.
    const panel=u===watched&&neighbors.some(b=>hud.includes(b)&&b.top<y+bottom&&b.bottom>y-top)
    const tall=neighbors.some(b=>b.bottom-b.top>width)
    // In a cluster, try open rows below the models as well as above.
    // A distant HUD edge must not pull a bar across the battlefield.
    const packed=u!==watched&&bar.density>=4
    const minY=y-width*(neighbors.length>=2||tall?2:1.2)
    const maxY=packed?y+width*1.5:Infinity
    const lowerEdge=packed?maxY:y+width*(panel?1:tall?.8:.35)
    const options=[below?Math.max(y,below):y]
    for(const b of nearby){
      options.push(b.top-bottom)
      if(packed&&b.bottom+top<=y+width)options.push(b.bottom+top)
    }
    for(const b of neighbors){
      options.push(b.top-bottom)
      if(b.bottom+top<=lowerEdge)options.push(b.bottom+top)
    }
    let best=Infinity
    // Every hit adds to the cost. Stop once this placement cannot win.
    const cost=(side,offset)=>{
      let score=Math.abs(offset-y)+Math.abs(side-x)
      if(prev){
        // Breaking a tie by distance alone sends a badge from above a
        // duel to below it each time an animated shoulder moves.
        const delta=Math.abs(side-prev.x)+Math.abs(offset-prev.y)
        score+=.85*delta+Math.min(20,delta*.5)
      }
      if(offset<top)score+=(top-offset)*8
      if(score>=best)return score
      for(const b of side===x?nearby:obstacles){
        if(side-left>=b.right||side+right<=b.left)continue
        const overlap=Math.min(offset+bottom,b.bottom)-Math.max(offset-top,b.top)
        if(overlap>0)score+=overlap*(b===focus?32:b===bar.body?9:5)
        if(score>=best)return score
      }
      for(const b of side===x?neighbors:blockers){
        const overlap=Math.min(offset+bottom,b.bottom)-Math.max(offset-top,b.top)
        if(overlap>0){
          const cover=Math.min(side+right,b.right)-Math.max(side-left,b.left)
          if(cover>0){
            score+=overlap*Math.max(.4,cover/(246*k))*32
            // Penalize collisions beyond the padding of the level badge.
            if(packed&&overlap>2&&cover>1)score+=2*width
          }
          if(score>=best)return score
        }
      }
      return score
    }
    for(const offset of options){
      if(!best)break
      if(offset<minY||offset>maxY||below&&offset<below)continue
      const score=cost(x,offset)
      if(score<best){bar.y=offset;best=score}
    }
    // Slide a level badge clear of its neighbor. If stacking would hide
    // the watched hero or run into the effect strip, use the nearest side.
    const leap=below&&best>width&&y<below+top+bottom
    const crowd=bodies.length&&watched!==u&&best>width*.35
    if(best>0&&(neighbors.length||nearby.length)){
      const wide=crowd||panel
      const lines=wide?new Set(options):[options[0]]
      if(wide)for(const b of blockers){
        if(b.top-bottom>=minY&&b.top-bottom<=maxY)lines.add(b.top-bottom)
        if(packed&&b.bottom+top>=minY&&b.bottom+top<=maxY)lines.add(b.bottom+top)
      }
      for(const b of [...neighbors,...nearby])for(const side of [b.left-right-2,b.right+left+2]){
        const shift=Math.abs(side-x)
        if(shift>width*(leap?1.45:wide?1:.28))continue
        if(shift>=best||side<left||side+right>screenWidth)continue
        for(const line of lines){
          if(line<top||line<minY||line>maxY||shift+Math.abs(line-y)>=best)continue
          if(strip&&side+right>strip.left&&side-left<strip.right&&line-top<strip.bottom)continue
          const score=cost(side,line)
          if(score<best){bar.x=side;bar.y=line;best=score}
        }
      }
    }
    save()
  }
  for(const {bar,box} of deferred){
    const top=box.top-18
    const overlap=b=>b!==box&&box.left<b.right&&box.right>b.left&&top<b.bottom&&box.top>b.top
    bar.hideName=top<0||blockers.some(overlap)||bodies.some(overlap)||!!(strip&&
      top<strip.bottom&&box.left<strip.right&&box.right>strip.left)
    if(!bar.hideName)box.top=top
  }
  return entries.reverse()
}
