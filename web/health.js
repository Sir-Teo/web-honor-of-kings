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

export const barTapMs=350

// The input timestamp can precede delivery by several busy frames. Use
// the most recent completed draw at contact, never a newer occupant of
// that pixel. Keep enough frames for a 350 ms tap at 120 Hz.
export function barContacts(game){
  const frames=[],capacity=48,unavailable=new WeakMap()
  let count=0
  function reset(){
    if(count)frames.length=count=0
  }
  function save(targets,hidden,now=performance.now()){
    const frame=frames[count%capacity]??={boxes:[]}
    frame.at=now
    frame.life=game.player.life
    frame.boxes.length=0
    // Bounds are immutable after painting. Retain only the topmost
    // layer of hero bars, including friendly bars that can block a tap.
    for(let i=targets.length-1;i>=0&&targets[i].u.hero;i--)frame.boxes.push(targets[i])
    for(const u of game.heroes){
      if(u.team!==game.player.team&&!game.canLock(u,'bar',hidden))unavailable.set(u,now)
    }
    count++
  }
  function pick(x,y,stamp,now=performance.now()){
    if(now-stamp>barTapMs)return null
    for(let i=count-1;i>=Math.max(0,count-capacity);i--){
      const frame=frames[i%capacity]
      if(frame.at>stamp)continue
      const {life:playerLife,at}=frame
      for(const {u,life,left,top,right,bottom} of frame.boxes){
        if(x<left||x>right||y<top||y>bottom)continue
        if(u.team===game.player.team)return null
        // Even a canceled press belongs to the field, so it cannot fall
        // through to a nearby button. Never let a lost target return.
        let canceled=false
        return {target:u,valid(){
          if(!canceled&&(playerLife!==game.player.life||u.life!==life||
             unavailable.get(u)>=at||!game.canLock(u,'bar')))canceled=true
          return !canceled
        }}
      }
      return null
    }
    return null
  }
  return {save,pick,reset}
}

export async function healthBars(game,reduced){
  const threatPose=threatPoses()
  // Store the painted bounds in CSS pixels. Jumping heroes and stacked
  // bars can be a long way from the ground position of their models.
  const targets=[],lanePreviews=new Map(),contacts=barContacts(game)
  function saveBarFrame(hidden){
    if(hidden&&game.settings.tapHealthBars&&!game.replay)contacts.save(targets,hidden)
    else contacts.reset()
  }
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
    const k=b.heroScale??Math.max(.32,width/186),left=Math.round(x-93*k)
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
      if(b.sideIcon)badge(ctx,state[0],-56*k-15,-17*k,15,15,true)
      else drawControl(ctx,u,state,93*k,0,t,false)
      const remaining=channel?1-portalProgress(channel,t):controlProgress(u,t)
      if(remaining){
        const length=b.sideIcon?186*k:64
        const start=93*k-length/2,top=b.sideIcon?-4:-6
        bar(ctx,'Battle_bgMp',start,top,length,3)
        bar(ctx,'Battle_Img_DurationTimeBar',start,top,length*remaining,3)
      }
    }else if(b.compactValue){
      const label=Math.ceil(u.hp)+'/'+Math.ceil(u.max)
      ctx.font='bold 10px HoK'
      ctx.lineWidth=2.5
      ctx.strokeStyle='#23090c'
      ctx.lineJoin='round'
      ctx.strokeText(label,93*k,6,45)
      ctx.fillText(label,93*k,6,45)
    }else if(selection){
      const label=Math.ceil(u.hp)+' / '+Math.ceil(u.max)
      ctx.font='bold '+Math.max(10,20*k)+'px HoK'
      const w=Math.ceil(ctx.measureText(label).width)+12
      bar(ctx,'Battle_bgHp_Value2',93*k-w/2,-26,w,16)
      ctx.fillText(label,93*k,-14)
    }else if(b.sideIcon){
      ctx.drawImage(arrows.images[0],-56*k-15,-17*k,15,15)
    }else if(leveling(u,player,t)){
      if(!reduced.matches)drawDial(ctx,arrows,t-u.levelAt,-26*k,12*k,k)
      const clip=clips.level
      const index=reduced.matches?20:Math.floor((t-u.levelAt)*clip.rate)
      const [dx,dy,sx,sy,text]=clip.frames[index]
      if(sx>0&&sy>0){
        const fit=b.levelHeight/38
        ctx.translate(93*k+2*dx*fit,(-17-1.4*dy)*fit)
        ctx.scale(sx*fit,sy*fit)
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
  return {drawHealth,bar,drawBadge,clearBars,saveBarFrame,barContact:contacts.pick,pickBar,attributes,lanePreviews}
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
  function remember(b,t,watching=false){
    const {u,x,y}=b
    let prev=history.get(u)
    if(!prev)history.set(u,prev={})
    if(prev.frame===frame-1&&prev.watching===watching&&prev.x!=null&&prev.life===u.life&&t>=prev.time&&t-prev.time<.2&&
        Math.abs(prev.anchorX-x)<b.width*.4&&Math.abs(prev.anchorY-y)<b.width*.4){
      b.previous=prev
      const dx=x-prev.anchorX,dy=y-prev.anchorY
      // Repainting the same tick must not add travel to a stationary
      // bar. Allow small interpolated camera and hero movements through.
      // In split view a portrait can leave the row above the player
      // one frame after the fight thins out. Ease back over several ticks.
      const ease=watching&&b.portraitBottom!=null&&!b.airborne&&
        Math.hypot(prev.x-prev.anchorX,prev.y-prev.anchorY)<b.width*.25
      const speed=ease?60:330
      b.slide=t===prev.time?Math.min(3,Math.hypot(dx,dy)):(t-prev.time)*speed
      // A direct camera pan can be faster than a walking hero. Only
      // smooth the extra displacement caused by avoiding the HUD.
      if(watching)b.slide=Math.max(b.slide,Math.hypot(dx,dy))
      b.followX=prev.x+dx
      b.followY=prev.y+dy
      // Try a recent offset only for small motions. Refit periodically
      // so a retreating wave cannot leave an empty space in the stack.
      if(!watching&&t-prev.solved<.15&&Math.abs(x-prev.originX)+Math.abs(y-prev.originY)<4){
        b.tryX=b.followX
        b.tryY=b.followY
      }
    }else prev.solved=-Infinity
    // The watched hero keeps priority, scale and a fresh anchor every
    // frame. Its previous paint is only a hint for moving past controls.
    if(watching)b.tracking=prev
    else b.layout=prev
    prev.watching=watching
    prev.anchorX=x
    prev.anchorY=y
    prev.life=u.life
    prev.time=t
    prev.frame=frame
  }
  return {
    begin(heroes,units,watched,t){
      frame++
      for(const b of heroes){
        if(b.u!==watched)remember(b,t)
        else if(Number.isFinite(b.screenBottom))remember(b,t,true)
      }
      for(const b of units)remember(b,t)
    },
    reset(){frame++}
  }
}

function clearOf(rects,left,right,top,bottom,skip){
  for(const b of rects)if(b!==skip&&left<b.right&&right>b.left&&top<b.bottom&&bottom>b.top)return false
  return true
}

// Later heroes haven't been placed yet. Taking their last painted space
// (including badges and names) can send a target across the fight.
function displacedRows(entries,start,x0,x1,y0,y1,limit){
  let cost=0
  for(let i=start;i<entries.length;i++){
    const b=entries[i].previous?.box
    if(!b||b.left>=x1||b.right<=x0||b.top>=y1||b.bottom<=y0)continue
    const w=Math.min(x1,b.right)-Math.max(x0,b.left)
    const h=Math.min(y1,b.bottom)-Math.max(y0,b.top)
    cost+=12*Math.min(w,h)
    if(cost>=limit)break
  }
  return cost
}

function barCeiling(left,right,row,blockers,strip){
  let ceiling=strip&&left<strip.right&&right>strip.left?strip.bottom:0
  for(const b of blockers)if(b.top<row&&left<b.right&&right>b.left)
    ceiling=Math.max(ceiling,b.bottom)
  return ceiling
}

// Fit a temporary badge above the watched hero before moving the HP
// strip sideways. Reserve room for the model, timers and fixed controls.
// Require a few extra pixels to grow again as the idle pose breathes.
function watchedBadgeHeight(bar,k,row,minimum,blockers,strip,level){
  const {x,previous}=bar
  const left=x-149*k,right=x+Math.max(97*k,43)
  const ceiling=barCeiling(left,right,row,blockers,strip)
  const available=row-(bar.timer?.height||0)-(bar.will?bar.will.size+2:0)-(bar.warningSize||0)
  const space=available-ceiling
  // A portrait can clip just the right edge of a full banner. Check
  // the actual footprint of the left-hand icon before changing rows.
  if(space<minimum){
    const l=left-15,r=x+97*k
    const top=available-minimum
    if(strip&&l<strip.right&&r>strip.left&&top<strip.bottom||
        !clearOf(blockers,l,r,top,row))return level?38:30
    return 0
  }
  const last=previous?.badgeHeight
  if(level&&space>=(last<38?41:38))return 38
  return space>=(last===0?33:30)?30:0
}

// Project up to 32 controls onto an axis. A shared bit across both
// axes guarantees the HUD penalty. Further controls still get the
// normal collision check. Use the same tolerance as the full score.
const hudTolerance=.25
function hudMask(hud,start,end,horizontal){
  let mask=0
  for(let i=0;i<hud.length&&i<32;i++){
    const b=hud[i]
    const overlap=horizontal?Math.min(end,b.right)-Math.max(start,b.left):Math.min(end,b.bottom)-Math.max(start,b.top)
    if(overlap>hudTolerance)mask|=1<<i
  }
  return mask
}

// A long jump across other bars is harder to follow than a row change.
// This cost increases with distance, so horizontal travel alone gives
// a lower bound for testing an entire column.
const travelRate=tracking=>tracking ? .45 : .85
function travelCost(distance,teamFight,tracking){
  // Favor the live anchor over the previous row for the watched hero.
  const base=travelRate(tracking)*distance
  if(tracking)return base
  return base+Math.min(20,distance*.5)+(teamFight?Math.max(0,distance-20):0)
}

// When a crossing hero clears the watched badge, get around its edge
// before switching rows. The intermediate box must still fit the HUD.
function slideBar(bar,watch,open,left,right,top,bottom,w,teamFight){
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
  if(bar.tracking){
    // If a diagonal path crosses a control corner, slide along the
    // clear axis before moving into the newly available row.
    if(Math.abs(dx)<=step&&move(bar.x,y))return
    if(Math.abs(dx)>step&&move(x,p.y))return
    if(Math.abs(dy)>step&&move(p.x,y))return
    return
  }
  // A blocked diagonal in a packed fight can still have a clear row
  // or column. Allow a slightly faster step along it, without overshoot.
  const stride=step*1.5
  if(teamFight&&stride>0&&distance>stride){
    if(Math.abs(dx)>=stride&&move(p.x+Math.sign(dx)*stride,p.y))return
    if(Math.abs(dy)>=stride&&move(p.x,p.y+Math.sign(dy)*stride))return
  }
  if(!watch||x+right<=watch.left||x-left>=watch.right)return
  const edge=p.x<watch.x?watch.left-right-1:watch.right+left+1
  // Follow the upper edge until the whole bar can descend. The watched
  // hero's idle pose can shift that edge a fraction between ticks.
  const above=watch.top-bottom
  if(Math.abs(p.y-above)<=step+1&&move(x,above))return
  if(bar.y<=above&&p.y>above&&Math.abs(edge-p.x)<=step&&move(edge,p.y-step))return
  if(Math.abs(edge-p.x)<=step&&move(edge,y))return
  const side=p.x+Math.max(-step,Math.min(step,edge-p.x))
  const row=dy>0?watch.top-bottom:watch.bottom+top
  if(Math.abs(row-p.y)<=step)move(side,row)
}

// Reserve the player's position first. Keep crowded bars close to their unit,
// even when several allies share the fountain or a landing point.
export function placeBars(entries,player,t,placed=[],names,strip,screenWidth=strip?.width??Infinity,watched=player,hud=[],attributes,units){
  const priority=u=>u===watched?-1:u===player?0:u.team!==player.team?1:2
  entries.sort((a,b)=>priority(a.u)-priority(b.u))
  const focus=entries.find(b=>b.u===watched)?.body
  const bodies=entries.map(b=>b.body).filter(Boolean)
  const deferred=[]
  // Reuse these temporary lists across heroes in this frame.
  const nearby=[],neighbors=[],columnBodies=[],columnBlocks=[]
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
  const fixedBodies=focus?[focus]:[]
  if(units)for(const b of units)if(b.core){
    bodies.push(b.core)
    fixedBodies.push(b.core)
  }
  const blockers=[...placed,...hud]
  const firstHero=blockers.length
  let compactRows
  let watch,watchSqueezed=false
  for(const bar of entries){
    bar.hideName=false
    if(bar.u!==watched&&bar.density>2){
      const minimum=Math.min(bar.width,186*.32)
      bar.width=Math.max(minimum,bar.width*(1-.25*Math.min(1,(bar.density-2)/3)))
    }
    const {u,y,width}=bar
    const fitTarget=Number.isFinite(bar.screenBottom)
    // In a small split view, keep room for two rows between the score
    // and portraits. Spectators have extra space where the skills were.
    // Keep the watched hero at full size and scale the painted hit area
    // along with the other bars. The minimum HP strip is 46.5 by 4 px.
    const short=screenWidth<420&&bar.screenBottom<350
    // With under 300px of height, two opponents may have to share a
    // single row between the map and skills. Start narrowing in a trio.
    const full=bar.screenBottom<300?2:3
    const small=short&&entries.length>=2*full
    let k=Math.max(.32,width/186)
    if(short&&bar.layout&&entries.length>full){
      const minimum=watched===player ? .25 : .28
      k=small?minimum:k-(k-minimum)*(entries.length-full)/full
    }
    bar.heroScale=k
    const control=bar.channel||status(u,t)
    const level=!control&&!bar.selection&&leveling(u,player,t)
    // Two full banners can occupy five rows in a short split view.
    // Keep the symbol beside the level dial and the duration above HP.
    const tight=k===.25&&bar.screenBottom<300
    // A formation can span the screen without being dense near any
    // one hero. Fit names last if the visible bars would fill a row.
    // Keep the watched bar and its name anchored during crossings.
    const narrow=small||bar.layout&&(short&&entries.length>full||entries.length*246*k>screenWidth)
    const teamFight=small||entries.length>=6&&(narrow||bar.layout&&bar.screenBottom<=300)
    const duel=watch&&bar.layout&&entries.length===2&&watch.top<width*1.75
    // A quarter-size bar is exactly 15 pixels tall, so adjacent rows
    // round together. Leave half a pixel for fractional-height bars.
    const compact=teamFight&&fitTarget
    // A vote or distant camera can occupy a whole column even when
    // the team would otherwise fit across the screen in one row.
    const avoidHud=compact||fitTarget&&bar.layout
    const padding=narrow?1:2
    const inset=k===.25?0:.5
    const a=attributes?.prepare(bar,player,t,screenWidth)
    if(attributes)bar.attribute=a
    const marked=u.dagger?.until>t&&(u.dagger.owner===player||u===player)
    const belowMana=(marked?40:32)*k
    const gauge=u===player&&u.hiddenUntil>t?belowMana+(u.recall>t?7:0)+4:0
    const {casting}=bar
    const recall=u.recall>t?belowMana+5:0
    if(casting)casting.top=recall?recall+2:belowMana
    const timerBottom=casting?casting.top+timerHeight*k:0
    const marks=u.mark?.until>t&&u.mark.left?(timerBottom||31*k)+1.5*Math.max(11,24*k):0
    const extent=Math.max(gauge,marks,recall,timerBottom,a?.bottom||0,43*k)
    const bottom=compact?extent+inset:Math.ceil(extent)+padding
    // A stun can lower the head for a few frames. Keep a nearby clear
    // row moving with the hero instead of following that pose down.
    // During a leap the bar follows the raised model. Keep its full
    // footprint so two airborne heroes stay on separate sides.
    const grounded=bar.tracking&&!bar.airborne
    const hold=grounded&&bar.previous&&focus&&bar.followY<y&&y-bar.followY<=width*.12
    // Keep the watched badge's clearance constant as nearby heroes
    // come and go. Even two extra pixels can force a change of column.
    const badgeTop=compact||grounded&&short?17*k+inset:Math.ceil(17*k)+padding
    // The second row of portraits can leave just enough room for HP
    // and mana above the head. Let the empty lower corners of the
    // level dial enter the model padding before switching columns.
    let snug
    if(grounded&&focus&&short&&extent===43*k&&!bar.timer&&!bar.will&&!bar.warningSize){
      const ceiling=barCeiling(bar.x-149*k,bar.x+97*k,y,blockers,strip)
      const row=Math.max(ceiling,bar.portraitBottom||0)+badgeTop
      if(row>focus.top-bottom&&row+32*k<=focus.top+6&&Math.abs(row-y)<width*.25)snug=row
    }
    let height=level?38:control?30:0
    if(grounded&&height){
      const row=snug??Math.min(hold?bar.followY:y,focus?focus.top-bottom:y)
      height=watchedBadgeHeight(bar,k,row,badgeTop,blockers,strip,level)
    }
    if(bar.tracking)bar.tracking.badgeHeight=level||control?height:undefined
    bar.sideIcon=(tight||!height)&&!!(control||level)
    bar.levelBanner=level&&!bar.sideIcon
    bar.levelHeight=bar.levelBanner?height:0
    // Locking and unlocking must not add a new row under the finger.
    bar.compactValue=tight&&!!bar.selection&&!control&&!bar.timer&&!bar.will&&!bar.warningSize
    const badge=bar.sideIcon||bar.compactValue?0:height||(bar.selection?28:bar.cover?24:0)
    const name=!badge&&!bar.sideIcon&&!bar.compactValue&&showName(u,player,names)
    // The player's name is optional. Recheck its space above the final
    // row so a change in crowd density cannot push HP off its anchor.
    const defer=name&&!bar.warningSize&&!bar.timer&&!bar.will&&(grounded||bar.density>=4||narrow||duel)
    let top=badge||(name&&!defer?Math.ceil(17*k)+20:badgeTop)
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
    const left=Math.max(149*k+(bar.sideIcon?15:0),a?-a.left:0)
    const right=Math.max((casting?timerHalfWidth:97)*k,a?.right||0,badge?43:0)
    // Only matching footprints can exchange slots without moving a
    // banner, status icon or timer into a neighbor.
    const plain=compact&&bar.layout&&top===badgeTop&&bottom===43*k+inset&&left===149*k&&right===97*k
    // A visible touch target includes the level badge. Perspective can
    // project its anchor outside the screen while the hero is still inside.
    const limit=(bar.screenBottom??Infinity)-bottom-2
    const fitLabel=(badge||a||bar.timer||bar.will||casting)&&bar.x>=0&&bar.x<=screenWidth
    if((fitTarget||fitLabel)&&left+right+4<=screenWidth)
      bar.x=Math.min(screenWidth-right-2,Math.max(left+2,bar.x))
    const x=bar.x
    const below=strip&&x+right>strip.left&&x-left<strip.right&&y>=0?strip.bottom+top:0
    // When both heroes leap, the watched badge has to leave its
    // original column. Refit a neighbor still following the old row.
    const prev=watchSqueezed&&below&&y<below&&bar.previous?.y>=below+top+bottom?null:bar.previous
    // Keep the watched bar anchored when a different character runs
    // underneath it. Other bars can make room for the entire group.
    // If the strip forces our own badge onto our head, we already
    // have to move. Pick the side that also clears the other heroes.
    const squeezed=u===watched&&below&&y<below&&focus&&focus.top<below+bottom&&focus.bottom>strip.bottom&&
      x-left<focus.right&&x+right>focus.left
    // In a team fight, routing the watched bar around every passing
    // hero can send it from the effects row all the way to the skills.
    const lead=u===watched&&(!squeezed||fitTarget&&entries.length>=3)
    const obstacles=lead?(focus?[focus]:[]):bodies
    // Most frames need no search. Recheck the whole footprint, including
    // newly gained badges and moving bodies, before accepting an offset.
    const open=(cx,cy,skip)=>cy>=top&&cy<=limit&&
      !(strip&&cx+right>strip.left&&cx-left<strip.right&&cy-top<strip.bottom)&&
      clearOf(blockers,cx-left,cx+right,cy-top,cy+bottom)&&
      // While sliding through a crowd, a passing shoulder should not
      // force an instant switch to the other side of the fight. The
      // destination still checks every body, even on the next frame.
      clearOf(skip&&teamFight&&!lead?fixedBodies:obstacles,cx-left,cx+right,cy-top,cy+bottom,skip)
    const save=()=>{
      if(prev)slideBar(bar,watch,open,left,right,top,bottom,screenWidth,teamFight)
      const box={x:bar.x,left:bar.x-left,right:bar.x+right,top:bar.y-top,bottom:bar.y+bottom}
      if(u===watched){
        watch=box
        watchSqueezed=squeezed
      }
      placed.push(box)
      blockers.push(box)
      if(plain){
        compactRows??=[]
        compactRows.push({bar,box})
      }
      if(defer)deferred.push({bar,box})
      const history=bar.layout||bar.tracking
      if(history){
        // Keep the actual footprint so a late row exchange updates it too.
        history.box=compact?box:null
        history.x=bar.x
        history.y=bar.y
      }
    }
    if(snug!=null&&open(x,snug,focus)){
      bar.y=snug
      save()
      continue
    }
    if(hold&&open(x,bar.followY)){
      bar.y=bar.followY
      save()
      continue
    }
    const pending=compact&&bar.layout&&prev?blockers.length-firstHero+1:entries.length
    if(open(x,y)){
      // After a swap, the natural anchor can look free until its new
      // occupant is processed. Keep the nearby offset if it still fits.
      if(plain&&prev&&pending<entries.length){
        const {followX,followY}=bar
        const offset=Math.abs(x-followX)+Math.abs(y-followY)
        if(offset>0&&offset<width&&followX>=left&&followX+right<=screenWidth&&
          displacedRows(entries,pending,x-left,x+right,y-top,y+bottom,0)&&open(followX,followY)){
          bar.x=followX
          bar.y=followY
        }
      }
      save()
      continue
    }
    // In a duel with little headroom, a horizontal pass needs a clear
    // row above the watched hero. A vertical pass needs a free column.
    // Keep the last direction through pauses and subpixel camera motion.
    if(duel&&x-left<watch.right&&x+right>watch.left){
      const above=watch.top-bottom
      if(!prev)bar.layout.horizontal=true
      else{
        const dx=Math.abs(bar.followX-prev.x),dy=Math.abs(bar.followY-prev.y)
        if(Math.abs(dx-dy)>.5)bar.layout.horizontal=dx>dy
      }
      if(bar.layout.horizontal&&Math.abs(y-entries[0].y)<width*.3&&open(x,above)){
        bar.y=above
        save()
        continue
      }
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
    if(prev&&tryX>=left&&tryX+right<=screenWidth&&open(tryX,tryY)){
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
    // All rows in a column have the same horizontal footprint. Filter
    // once per column and keep the original order for scoring ties.
    const column=(side,models,blocks)=>{
      models.length=blocks.length=0
      const l=side-left,r=side+right
      for(const b of obstacles)if(b.left<r&&b.right>l)models.push(b)
      for(const b of blockers)if(b.left<r&&b.right>l)blocks.push(b)
    }
    column(x,nearby,neighbors)
    // A single hero with several stacked indicators can occupy two rows.
    // Keep the next bar above that group, or below it near the top edge.
    // A fixed control can leave no row above the hero. Allow a lower
    // row or a sideways move when the control covers the natural anchor.
    // Passing heroes should not pull the watched bar sideways.
    const panel=(u===watched||fitTarget)&&neighbors.some(b=>b.top<y+bottom&&b.bottom>y-top&&hud.includes(b))
    const tall=neighbors.some(b=>b.bottom-b.top>width)
    // In a cluster, try open rows below the models as well as above.
    // A distant HUD edge must not pull a bar across the battlefield.
    const packed=u!==watched&&(bar.density>=4||teamFight)
    const minY=Math.max(fitTarget?top:-Infinity,y-width*(neighbors.length>=2||tall?2:1.2))
    const maxY=packed?Math.min(limit,Math.max(minY,below,y+width*(compact?2:1.5))):limit
    const lowerEdge=packed?maxY:y+width*(panel?(fitTarget?1.5:1):tall?.8:.35)
    const row=below?Math.max(y,below):y
    const options=[fitTarget?Math.min(maxY,Math.max(minY,row)):row]
    for(const b of nearby){
      options.push(b.top-bottom)
      if(packed&&b.bottom+top<=y+width)options.push(b.bottom+top)
    }
    for(const b of neighbors){
      options.push(b.top-bottom)
      if(b.bottom+top<=lowerEdge)options.push(b.bottom+top)
    }
    const hudPenalty=2*(top+bottom)*32
    const bodyCost=compact&&!lead?7:5
    let best=Infinity
    // Every hit adds to the cost. Stop once this placement cannot win.
    const cost=(side,offset,models,blocks)=>{
      let score=Math.abs(offset-y)+Math.abs(side-x)
      if(prev){
        // Breaking a tie by distance alone sends a badge from above a
        // duel to below it each time an animated shoulder moves.
        const delta=Math.abs(side-prev.x)+Math.abs(offset-prev.y)
        score+=travelCost(delta,teamFight,bar.tracking)
      }
      if(offset<top)score+=(top-offset)*8
      if(score>=best)return score
      const x0=side-left,x1=side+right,y0=offset-top,y1=offset+bottom
      for(const b of models){
        const overlap=Math.min(y1,b.bottom)-Math.max(y0,b.top)
        if(overlap>0)score+=overlap*(b===focus?32:bodyCost+(b===bar.body?4:0))
        // A second jumper can arrive a few ticks later. Prefer the
        // unoccupied side as soon as their head enters the row below.
        if(squeezed&&b!==focus&&b.top<offset+width&&b.bottom>=y0)score+=width*.5
        if(score>=best)return score
      }
      for(const b of blocks){
        if(y0>=b.bottom||y1<=b.top)continue
        const overlap=Math.min(y1,b.bottom)-Math.max(y0,b.top)
        const cover=Math.min(x1,b.right)-Math.max(x0,b.left)
        // A button steals the tap even if the bar is partly visible.
        if(avoidHud&&overlap>hudTolerance&&cover>hudTolerance&&hud.includes(b))score+=hudPenalty
        score+=overlap*Math.max(.4,cover/(246*k))*32
        // Penalize collisions beyond the padding of the level badge.
        if(packed&&overlap>(compact?1:2)&&cover>1)score+=compact?(top+bottom)*32:2*width
        if(score>=best)return score
      }
      if(pending<entries.length)score+=displacedRows(entries,pending,x0,x1,y0,y1,best-score)
      return score
    }
    // A camera pan changes the available rows every frame. Score the
    // last slot too, but give it up as the hero moves away from it.
    if(tight&&prev&&prev.x>=left&&prev.x+right<=screenWidth&&prev.y>=top&&prev.y<=limit&&
      !(strip&&prev.x+right>strip.left&&prev.x-left<strip.right&&prev.y-top<strip.bottom)){
      column(prev.x,columnBodies,columnBlocks)
      best=cost(prev.x,prev.y,columnBodies,columnBlocks)+2*Math.max(0,Math.hypot(prev.x-x,prev.y-y)-width*1.5)
      bar.x=prev.x
      bar.y=prev.y
    }
    for(const offset of options){
      if(!best)break
      if(offset<minY||offset>maxY||below&&offset<below)continue
      const score=cost(x,offset,nearby,neighbors)
      if(score<best){bar.x=x;bar.y=offset;best=score}
    }
    // Slide a level badge clear of its neighbor. If stacking would hide
    // the watched hero or run into the effect strip, use the nearest side.
    const leap=below&&best>width&&y<below+top+bottom
    const crowd=bodies.length&&watched!==u&&best>width*.35
    if(best>0&&(neighbors.length||nearby.length)){
      const wide=crowd||panel
      // When the local column is already covered by another bar, the
      // nearest opening can be beside a control in the next column.
      const blocked=teamFight&&best>2*width
      const reach=blocked?(left+right)*(small?1.35:1)+3:width*(leap?1.45:wide?1:.28)
      // Adjacent controls and stacked bars often share an edge. Score
      // each legal row and each column once, in first-seen order.
      const lines=[],seen=[]
      const addLine=line=>{
        if(line>=top&&line>=minY&&line<=maxY&&!lines.includes(line))lines.push(line)
      }
      addLine(options[0])
      if(wide){
        for(let i=1;i<options.length;i++)addLine(options[i])
        for(const b of blockers){
          addLine(b.top-bottom)
          if(packed)addLine(b.bottom+top)
        }
      }
      // Reuse row checks only when a blocked bar needs the wider search.
      const rowMasks=avoidHud&&blocked?[]:null
      // Every row pays for the gap between the old and natural rows
      // through travel, displacement from the anchor, or both.
      const minVertical=prev?Math.abs(y-prev.y)*travelRate(bar.tracking):0
      const trySide=side=>{
        const shift=Math.abs(side-x)
        if(shift>reach||shift>=best||side<left||side+right>screenWidth)return
        const minimum=prev?shift+travelCost(Math.abs(side-prev.x),teamFight,bar.tracking):shift
        if(minimum+minVertical>best||seen.includes(side))return
        seen.push(side)
        column(side,columnBodies,columnBlocks)
        const covered=rowMasks?hudMask(hud,side-left,side+right,true):0
        const underStrip=strip&&side+right>strip.left&&side-left<strip.right
        for(let i=0;i<lines.length;i++){
          const line=lines[i]
          if(minimum+Math.abs(line-y)>=best)continue
          if(underStrip&&line-top<strip.bottom)continue
          if(covered&&best<=hudPenalty){
            const row=rowMasks[i]??=hudMask(hud,line-top,line+bottom,false)
            if(covered&row)continue
          }
          const score=cost(side,line,columnBodies,columnBlocks)
          if(score<best){bar.x=side;bar.y=line;best=score}
        }
      }
      for(const b of blocked?blockers:neighbors){
        trySide(b.left-right-2)
        trySide(b.right+left+2)
      }
      for(const b of nearby){
        trySide(b.left-right-2)
        trySide(b.right+left+2)
      }
    }
    if(fitTarget&&bar.layout&&
      !clearOf(blockers,bar.x-left+.25,bar.x+right-.25,bar.y-top+.25,bar.y+bottom-.25)){
      makeRoom(bar,{x,y,left,right,top,bottom,plain:tight&&plain},entries,firstHero,blockers,screenWidth,strip)
    }
    save()
  }
  if(compactRows)alignRows(compactRows)
  for(const {bar,box} of deferred){
    const top=box.top-18
    const overlap=b=>b!==box&&box.left<b.right&&box.right>b.left&&top<b.bottom&&box.top>b.top
    bar.hideName=top<0||blockers.some(overlap)||bodies.some(overlap)||!!(strip&&
      top<strip.bottom&&box.left<strip.right&&box.right>strip.left)
    if(!bar.hideName)box.top=top
  }
  return entries.reverse()
}

// Keep the painted target, the next frame and the space reserved for
// names and minions in sync when a later bar needs an earlier slot.
function moveRow({bar,box},dx,dy){
  box.left+=dx;box.right+=dx;box.top+=dy;box.bottom+=dy
  bar.x+=dx;bar.y+=dy
  box.x=bar.layout.x=bar.x
  bar.layout.y=bar.y
}

// The last hero in a packed fight may have found the only free slot
// on the opposite side. Exchange equal-sized slots if that brings the
// pair closer to their heroes and avoids a long jump from the last draw.
function alignRows(rows){
  function cost(bar,slot){
    const dx=bar.layout.anchorX-slot.x,dy=bar.layout.anchorY-slot.y
    const distance=dx*dx+dy*dy
    if(!bar.previous)return distance
    const x=bar.followX-slot.x,y=bar.followY-slot.y
    // A jump over two compact rows costs about one whole slot of
    // displacement. Compare against the previous position plus camera
    // and unit motion, so a fast pan alone never triggers a swap.
    const travel=x*x+y*y
    return distance+.5*travel+(travel>30*30?64*64:0)
  }
  // Each bar participates in several comparisons. Only a swap changes
  // its current cost, and both replacement costs are already known.
  for(const row of rows)row.cost=cost(row.bar,row.bar)
  for(let pass=0;pass<4;pass++){
    let changed=false
    for(let i=0;i<rows.length;i++){
      const a=rows[i].bar
      for(let j=i+1;j<rows.length;j++){
        const b=rows[j].bar
        if(a.heroScale!==b.heroScale)continue
        const current=rows[i].cost+rows[j].cost
        const first=cost(a,b)
        if(first>=current)continue
        const second=cost(b,a)
        if(current<=first+second+.01)continue
        rows[i].cost=first
        rows[j].cost=second
        const dx=b.x-a.x,dy=b.y-a.y
        moveRow(rows[i],dx,dy)
        moveRow(rows[j],-dx,-dy)
        changed=true
      }
    }
    if(!changed)break
  }
}

// A crowded split view can have two half-open rows. Try moving a
// single neighbor by at most two compact rows to make a full opening.
// Only run this when the normal search still leaves a collision.
function makeRoom(bar,{x,y,left,right,top,bottom,plain},entries,firstHero,blocks,w,strip){
  const h=bar.screenBottom
  // Search farther only when the slot can be traded back to a closer hero.
  const reachX=plain?w*2/3:bar.width*2.1,reachY=bar.width*(plain?4:2.3)
  const vertical=new Set([bar.y,y]),horizontal=new Set([bar.x,x])
  for(const b of blocks){
    horizontal.add(b.left-right-.25)
    horizontal.add(b.right+left+.25)
    vertical.add(b.top-bottom)
    vertical.add(b.bottom+top)
  }
  function fits(b,dx,dy){
    const l=b.left+dx,r=b.right+dx,t=b.top+dy,d=b.bottom+dy
    return l>=0&&r<=w&&t>=0&&d<=h&&
      !(strip&&r>strip.left&&l<strip.right&&t<strip.bottom)&&
      clearOf(blocks,l+.001,r-.001,t+.001,d-.001,b)
  }
  // Keep row and column order for ties. A row outside vertical
  // reach cannot be used by any column, even after moving a neighbor.
  const rows=[],hits=[]
  for(const cy of vertical)if(cy>=top&&cy+bottom<=h&&Math.abs(cy-y)<=reachY)rows.push(cy)
  let best=Infinity,choice
  for(const cx of horizontal){
    const l=cx-left,r=cx+right
    if(l<0||r>w||Math.abs(cx-x)>reachX)continue
    const minimum=Math.abs(cx-x)+Math.abs(cx-bar.x)*.5+(bar.previous?Math.abs(cx-bar.previous.x)*.8:0)
    if(minimum>=best)continue
    hits.length=0
    for(let j=0;j<blocks.length;j++){
      const b=blocks[j]
      if(b.left<r&&b.right>l)hits.push(j)
    }
    const underStrip=strip&&r>strip.left&&l<strip.right
    row:for(const cy of rows){
      const t=cy-top,d=cy+bottom
      if(underStrip&&t<strip.bottom)continue
      let neighbor,dx=0,dy=0
      for(const j of hits){
        const b=blocks[j]
        if(b.top>=d||b.bottom<=t)continue
        // The HUD and the watched bar are fixed. Other bars appear
        // after the HUD in the same order as the sorted entries.
        const i=j-firstHero
        if(neighbor||i<0||!entries[i].layout)continue row
        const sx=r-b.left<b.right-l?r-b.left:l-b.right
        const sy=d-b.top<b.bottom-t?d-b.top:t-b.bottom
        if(Math.abs(sy)<=30&&fits(b,0,sy))dy=sy
        else if(Math.abs(sx)<=30&&fits(b,sx,0))dx=sx
        else continue row
        neighbor={box:b,bar:entries[i],dx,dy}
      }
      let score=Math.hypot(cx-x,cy-y)+Math.hypot(cx-bar.x,cy-bar.y)*.5
      if(bar.previous)score+=Math.hypot(cx-bar.previous.x,cy-bar.previous.y)*.8
      score+=2*(Math.abs(dx)+Math.abs(dy))
      if(score<best){best=score;choice={cx,cy,neighbor}}
    }
  }
  if(!choice)return
  bar.x=choice.cx
  bar.y=choice.cy
  const {neighbor}=choice
  if(neighbor)moveRow(neighbor,neighbor.dx,neighbor.dy)
}
