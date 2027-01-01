import {advanceMarker,advanceThreshold} from './wukong.js'
import {curveValue} from './particle-frame.js'
import {lizardWarning} from './assets/lizard-warning.js'
import {inSwipe,riverSwipe,lookingAround} from './monster-motion.js'
import {slingDuration} from './gao.js'
import {tenthsLeft} from './match-clock.js'
import {drawAttackTiming} from './attack-timing.js'
import {barTarget} from './targeting.js'
import {traceDuration,traceGrace} from './traceless.js'
import {controlStatus} from './control.js'
import {unitParts} from './assets/unit-bars.js'
import {plateThresholds} from './structures.js'
import {channelDuration,portalProgress} from './portal.js'
import {visibleLoss} from './health-loss.js'
import {barHealing,healingForecast,teamHealing} from './recovery.js'
import {maxLevel,xpNeeded} from './skill-order.js'
import {timerPainter,timerHeight,timerHalfWidth} from './charge-timer.js'
import {recallProgress} from './recall.js'
import {executeMarker,shieldTotal} from './common.js'
import {shadowDelay,shadowRemaining,shadowFade} from './gao.js'
import {gaoActions} from './assets/gao-actions.js'
import {threatPoses,pitAlertIcon,pitAlertDuration} from './tower-aim.js'
import {counterDuration,counterWitnessed} from './countersiege.js'
import {skyDuration,skyReduction,skyWitnessed} from './sky.js'
import {moonDuration} from './moonguard.js'
import {windsDuration} from './traits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {manaShieldReady} from './magic-items.js'
import {attributeRenderer} from './attribute-hud.js'
import {upgradeAssets,drawDial} from './upgrade.js'
import {stormLimit} from './qiao-timing.js'

// The gold star is the meteor in flight. Only a connected hit fills
// a diamond. Leave the empty outlines visible in reduced motion too.
function drawMeteors(ctx,{count,pending,top,size},center){
  const r=size/2,y=top+r
  ctx.save()
  ctx.lineJoin='round'
  for(let i=0;i<stormLimit;i++){
    const x=center+(i-(stormLimit-1)/2)*(size+2)
    const falling=pending&&i===count
    ctx.beginPath()
    ctx.moveTo(x,y-r)
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2
      if(falling)ctx.lineTo(x+Math.cos(a-Math.PI/4)*r*.44,y+Math.sin(a-Math.PI/4)*r*.44)
      ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
    }
    ctx.closePath()
    ctx.lineWidth=3
    ctx.strokeStyle='#27152b'
    ctx.stroke()
    ctx.fillStyle=falling?'#fff1a0':i<count?'#ff8fd2':'#311d38'
    ctx.fill()
    ctx.lineWidth=1
    ctx.strokeStyle=falling?'#ffcf63':i<count?'#ffe1f0':'#c38cb6'
    ctx.stroke()
  }
  ctx.restore()
}

// One SoulFore socket per visible hero. Favor the protections that can
// stop a lethal hit, in the same order as Match.hurt.
export function protectionFrame(u,t){
  if(!u.hp)return
  if(u.replayProtection!==undefined)return u.replayProtection||undefined
  if(curtainReady(u,t))return 'Battle_SoulFore_Mingdao'
  if(sanctuaryReady(u,t))return 'Battle_SoulFore_Fuhuojia'
  if(manaShieldReady(u,t))return 'Battle_SoulFore_ChiRe'
}

// Reserve space for active shields before fitting pending healing into the bar.
export function healthSegments(u,t,ally=true,forecast){
  const general=u.hp?shieldTotal(u,t):0,veil=u.hp&&u.veil||0
  const current=u.hp+general+veil,total=Math.max(u.max,current)
  const pending=ally&&u.hp?u.replayPending??barHealing(forecast??healingForecast(u,t))??0:0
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

// A living soldier can have less than a pixel of HP left. Reserve
// the same visible column for painting, stacking and target selection.
export function unitFillWidth(u,width){
  return Math.max(u.kind==='minion'&&u.hp>0?2:0,width*Math.min(1,u.hp/u.max))
}

export function status(u,t){
  const control=controlStatus(u,t)
  if(control)return control
  if(u.invulnerable>t)return ['Battle_Wudi_Tag','Immune']
  if(u.immune>t)return ['Battle_WuliMianYi_Tag','Physical']
  if(u.shroud>t)return ['Battle_MianYiDanCi_Tag','Shroud']
  if(u.indomitable>t)return ['controlled_immunity','Resist']
  if(u.hp&&u.counterUntil>t)return ['counter','Reflect']
  if(u.hp&&u.skyUntil>t)return ['unyielding','−'+skyReduction(u.dome)+'%']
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

// Match the strip to the visible badge. A spectator who missed the
// start of an enemy's Moonguard sees the badge alone.
export function protectionProgress(u,t,team){
  if(!u.hp)return 0
  if(u.invulnerable>t){
    if(u.moonUntil>t)return u.team===team||u.moonSeenAt!=null?Math.min(1,(u.moonUntil-t)/moonDuration):0
    if(u.curtainUntil>t&&u.curtainAt!=null&&u.curtainAt<=t)
      return (u.curtainUntil-t)/(u.curtainUntil-u.curtainAt)
  }else if(u.immune>t)return u.winds>t?Math.min(1,(u.winds-t)/windsDuration):0
  else if(u.counterUntil>t)return counterWitnessed(u,team)?Math.min(1,(u.counterUntil-t)/counterDuration):0
  else if(u.skyUntil>t&&skyWitnessed(u,team))return Math.min(1,(u.skyUntil-t)/skyDuration)
  return 0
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
  const targeting=strike&&(strike.locked||riverSwipe(u))?
    !(player.untargetableUntil>t)&&inSwipe(u,player):
    strike?strike.v===player&&strike.life===player.life:
    minion?u.focusedLife===player.life:u.aggro===player&&
      (!u.holdsGround||Math.hypot(u.x-player.x,u.y-player.y)<=u.range+1e-8)
  if(targeting)return minion?'Battle_MinionHatred':'Battle_MonsterIcon'
  // The personal strike warning takes priority over the brief pull cue.
  if((u.aggro&&u.aggro!==player||u.holdsGround&&!u.aggro&&lookingAround(u,t))&&u.alertAt!=null&&t>=u.alertAt&&t+1e-8<u.alertAt+pitAlertDuration)
    return pitAlertIcon
}

const barPadX=1,barPadY=2

// A soldier's extra click area can reach the middle of another
// soldier's strip. Prefer the strip itself and keep the nearest
// painted layer when both hits are padding or both are on the bar.
export function barAt(targets,team,x,y){
  let padding
  for(let i=targets.length-1;i>=0;i--){
    const box=targets[i],{u,left,top,right,bottom}=box
    if(x<left||x>right||y<top||y>bottom||u.team===team)continue
    if(u.kind!=='minion')return padding??box
    if(x>=left+barPadX&&x<=right-barPadX&&y>=top+barPadY&&y<=bottom-barPadY)return box
    padding??=box
  }
  return padding
}

export const barTapMs=350

// The input timestamp can precede delivery by several busy frames. Use
// the most recent completed draw at contact, never a newer occupant of
// that pixel. Keep the full tap window at 240 Hz with room for a late
// press to be recognized and canceled after a busy frame.
export function barContacts(game){
  const frames=[],capacity=128,unavailable=new WeakMap(),watched=new Set()
  let count=0,paint=0
  function reset(){
    if(count)frames.length=count=0
    watched.clear()
  }
  function save(targets,hidden,now=performance.now()){
    const frame=frames[count%capacity]??={boxes:[]}
    frame.at=now
    frame.paint=++paint
    frame.life=game.player.life
    frame.boxes.length=0
    // Keep the original paint order across the hero and monster layers.
    // A friendly bar never blocks a selectable enemy underneath it.
    for(let i=targets.length-1;i>=0;i--){
      const box=targets[i],u=box.u
      if(u.team===game.player.team||!barTarget(u))continue
      frame.boxes.push(box)
      watched.add(u)
    }
    check(hidden,now)
    count++
  }
  // Vision can break and return between two draws. Track each painted
  // option until its first loss, even when the camera moves elsewhere.
  function check(hidden,now=performance.now()){
    for(const u of watched){
      if(game.canLock(u,'bar',hidden))continue
      // A fresh paint can share the loss's rounded clock time. Keep draw
      // order separately, but reject a delayed tap tied with the loss.
      unavailable.set(u,{paint,at:now})
      watched.delete(u)
    }
  }
  function pick(x,y,stamp,now=performance.now()){
    const expired=now-stamp>barTapMs
    for(let i=count-1;i>=Math.max(0,count-capacity);i--){
      const frame=frames[i%capacity]
      if(frame.at>stamp)continue
      const {life:playerLife,paint:painted}=frame
      const hits=[]
      for(const {u,life,left,top,right,bottom,labelTop} of frame.boxes){
        if(x<left||x>right||y<top||y>bottom)continue
        // Even a canceled press belongs to the field, so it cannot fall
        // through to a nearby button. Never let a lost target return.
        let canceled=expired
        hits.push({target:u,labelTop,valid(){
          const loss=unavailable.get(u)
          if(!canceled&&(playerLife!==game.player.life||u.life!==life||
             loss&&(loss.paint>=painted||loss.at>=stamp)||!game.canLock(u,'bar')))canceled=true
          return !canceled
        }})
      }
      if(!hits.length)return null
      // Keep the top bar for a tap and remember only the enemies whose
      // painted bounds actually contained this finger for a longer hold.
      const first=hits[0]
      return hits.length===1?first:{...first,stack:hits}
    }
    return null
  }
  return {save,pick,reset,check}
}

export async function healthBars(game,reduced){
  const threatPose=threatPoses()
  // Store the painted bounds in CSS pixels. Jumping heroes and stacked
  // bars can be a long way from the ground position of their models.
  const targets=[],lanePreviews=new Map(),contacts=barContacts(game)
  function saveBarFrame(hidden){
    if(hidden&&!game.replay)for(const box of targets)
      box.selectable=box.u.team!==game.player.team&&game.canFocus(box.u,hidden)
    if(hidden&&game.settings.tapHealthBars&&!game.replay)contacts.save(targets,hidden)
    else contacts.reset()
  }
  let healing
  function clearBars(){
    const t=game.time,team=game.player.team,heroes=game.heroes
    let active=game.campHeals?.some(orb=>orb.v.team===team)
    for(let i=0;i<heroes.length;i++){
      const h=heroes[i]
      if(h.team===team&&h.hp&&(h.link||h.hero.id===184&&(h.songEnd>t||h.tuneEnd>t))){active=true;break}
    }
    healing=active?teamHealing(game,team):undefined
    lanePreviews.clear()
    targets.length=0
    return healing
  }
  function pickBar(x,y,painted=false){
    const box=barAt(targets,game.player.team,x,y)
    if(!box)return null
    if(painted)return box.selectable?box:null
    const {u,life}=box
    return u.life===life&&game.canFocus(u)?u:null
  }
  const bonuses={gold:new Image(),xp:new Image()}
  bonuses.gold.src='assets/compare-gold.png'
  bonuses.xp.src='assets/compare-level.png'
  const question=new Image()
  question.src='assets/lizard-warning.png'
  const flame=new Image()
  if(game.heroes.some(u=>u.hero.id===167))flame.src='assets/cudgel-mark.png'
  function marks(ctx,u,x,y,size){
    if(!flame.naturalWidth||!(u.mark?.until>game.time))return
    const count=u.mark.left
    for(let j=0;j<count;j++){
      ctx.drawImage(flame,27,19,58,89,x+size*(j-count/2),y,size,size*1.5)
    }
  }
  const visibility={}
  for(const key of ['hidden','visible']){
    const icon=visibility[key]=new Image()
    icon.onload=()=>game.onReplayAsset?.()
    icon.src='assets/stealth-'+key+'.png'
  }
  function drawTrace(ctx,u,hidden,t,x){
    const ending=u.traceBreak>t
    const image=hidden?visibility.hidden:visibility.visible
    const color=!hidden?'#ffab88':ending?'#ffdb83':'#99ffdc'
    const ratio=Math.min(1,(u.traceUntil-t)/(ending?traceGrace:traceDuration(u)))
    const label=(hidden?'Hidden':'Visible')+' · '+tenthsLeft(u.traceUntil,t)+'s'
    ctx.save()
    ctx.fillStyle='#081c30e6'
    ctx.beginPath()
    if(ctx.roundRect)ctx.roundRect(x-48,-27,96,22,5)
    else ctx.rect(x-48,-27,96,22)
    ctx.fill()
    if(image.naturalWidth)ctx.drawImage(image,x-46,-27,20,20)
    ctx.fillStyle=color
    ctx.font='bold 11px HoK'
    ctx.fillText(label,x+9,-13,72)
    ctx.fillRect(x-44,-7,88*ratio,2)
    ctx.restore()
  }
  const spikes=new Image()
  spikes.src='assets/items/1327.png'
  spikes.onload=()=>game.onReplayAsset?.()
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
    // Paused practice can advance several ticks before the badge is
    // first painted. A Sky Dome kill refreshes the timer, not the cast.
    const lockStart=key==='silence'?u.silenceStart:color==='red'?u.stunStart:
      key==='unyielding'&&skyWitnessed(u,game.player.team)?u.skyAt:null
    if(current?.key!==key||current.life!==u.life){
      current={key,life:u.life,start:lockStart??t}
      shown.set(u,current)
    }
    // A slow frame may skip the entire icon-only part of a channel.
    // Use the cast clock so the label also appears when paused mid-cast.
    const travel=key==='transmitting'&&(u.teleport||game.portal.channel)
    const start=travel?travel.start??travel.end-(travel.duration??channelDuration):
      u.replayBadgeAt!=null?lockStart??u.replayBadgeAt:current.start
    const i=Math.max(0,Math.floor((t-start)*clip.rate))
    return reduced.matches?clip.frames.at(-1):clip.frames[i]||clip.frames.at(-1)
  }
  function drawControl(ctx,u,state,x,y,t,compact,dispelLabel){
    const [scale,label]=badgeFrame(u,state[0],t)
    if(state[0]==='counter'&&compact){
      if(spikes.naturalWidth)ctx.drawImage(spikes,x-8,y-21,16,16)
    }else if(state[0]==='counter'){
      if(label)drawBadge(ctx,'Battle_Wudi_Tag',state[1],x,y)
      const size=label?21:26*scale
      if(spikes.naturalWidth)ctx.drawImage(spikes,x-(label?19:0)-size/2,y-(label?17+size/2:7+size),size,size)
    }else if(dispelLabel&&label){
      badge(ctx,state[0],x-25,y-26,50,20)
      ctx.textAlign='center';ctx.fillStyle='white';ctx.font='bold 10px HoK'
      ctx.fillText(state[1],x+10,y-13,28)
    }else if(compact||!label){
      const size=(compact?16:26)*scale
      badge(ctx,state[0],x-size/2,y-size-3,size,size,true)
    }else drawBadge(ctx,state[0],state[1],x,y)
  }
  function drawBadge(ctx,key,label,x,y){
    badge(ctx,key,x-41,y-29,72,26)
    ctx.textAlign='center';ctx.fillStyle='white';ctx.font='bold 10px HoK'
    ctx.fillText(label,x+12,y-13)
  }
  function drawHealth(ctx,b,hit){
    const {u,x,width,selection,casting}=b
    const y=b.compact?.y??b.y
    const t=game.time,player=game.player
    const marked=u.dagger?.until>t&&(u.dagger.owner===player||u===player)
    const timer=(left,top,w)=>bar(ctx,u.dagger.triggered?'Battle_whiteHp':'Battle_YellowShieldHp',left,top,w*(u.dagger.until-t)/slingDuration,2)
    if(!u.hero){
      const side=u.team===player.team?'self':'enemy'
      const small=u.kind==='minion'
      const {style,monster,h,scale,highlight,threat,missed,guard,bonus}=b
      const fill=b.finish?'Battle_whiteHp2':style?style.fill+side:'nl_'+monster
      targets.push({u,life:u.life,left:x-width/2-barPadX,right:x+width/2+barPadX,top:y-barPadY,bottom:y+h+barPadY})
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
      const filled=unitFillWidth(u,width)
      if(fill==='bl_soldier_enemy')ctx.drawImage(pieces,...unitParts[fill],x-width/2,y,filled,h)
      else bar(ctx,fill,x-width/2,y,filled,h)
      if((small||u.buff)&&hit?.remaining<u.hp){
        const left=width*Math.max(0,hit.remaining)/u.max
        ctx.save()
        ctx.globalAlpha=.72
        bar(ctx,'Battle_redHp_deductionHigh',x-width/2+left,y,filled-left,h)
        ctx.restore()
      }
      const advance=u.buff&&advanceMarker(game,u)
      if(b.smite&&!b.smite.ally){
        const {damage:limit,lethal,projected}=b.smite
        if(lethal)bar(ctx,'Excute_nl_'+monster,x-width/2,y,filled,h)
        else if(b.smite.aimed){
          const loss=width*limit/u.max
          bar(ctx,'Battle_redHp_deductionHigh',x-width/2+filled-loss,y,loss,h)
        }
        // Keep the damage from pressing now separate from the allied
        // damage expected before the indicated opening.
        if(projected>0&&projected<u.hp){
          const left=x-width/2+width*projected/u.max
          const loss=filled-width*projected/u.max
          ctx.save()
          ctx.fillStyle='#032941'
          ctx.fillRect(left-1,y+h,loss+2,4)
          ctx.fillStyle='#89ebff'
          ctx.fillRect(left,y+h+1,loss,2)
          ctx.restore()
        }
        if(!b.sword&&limit<u.max)bar(ctx,lethal?'bl_killable':'bl_killunable',Math.round(x-width/2+width*limit/u.max)-2,y-1,4,h+2)
      }
      if(b.smite?.ally&&b.smite.damage<u.max){
        const mark=Math.round(x-width/2+width*b.smite.damage/u.max)
        ctx.save()
        ctx.fillStyle='#032941'
        ctx.fillRect(mark-2,y-2,4,h+4)
        ctx.fillStyle=b.smite.lethal?'#ffde7c':'#83efff'
        ctx.fillRect(mark-1,y-2,2,h+4)
        ctx.restore()
      }
      if(advance){
        const mark=Math.round(x-width/2+width*advanceThreshold)
        // Keep the two thresholds distinct even on a cub's narrow bar.
        const close=b.smite&&Math.abs(b.smite.damage/u.max-advanceThreshold)*width<5
        bar(ctx,advance,mark-2,close?y-5:y-1,4,close?5:h+2)
      }
      if(b.resisting||(small||u.buff)&&u.stun>t){
        // Named monsters already carry a name and HP total above the frame.
        const named=u.buff&&!u.wild?.small
        const entering=b.resisting&&u.campArrival
        const cx=entering&&!b.threatLeft?x-width/2-15:named?x+width/2+15:x,cy=named?y+h/2+11:y-2
        drawControl(ctx,u,status(u,t),cx,cy,t,true)
        const start=entering?u.deadUntil:u.attackAt
        const remaining=b.resisting&&u.indomitable>start?
          Math.min(1,(u.indomitable-t)/(u.indomitable-start)):controlProgress(u,t)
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
      if(u.buff==='lizard'&&question.naturalWidth&&lookingAround(u,t)&&!(u.stun>t)){
        const phase=reduced.matches?1:(t-u.spellAt)/lizardWarning.life
        const side=curveValue(lizardWarning.size,phase)*26
        ctx.drawImage(question,x-side/2,y+h+2,side,side)
      }
      const pose=threatPose(u,threat,t,reduced.matches)
      if(threat){
        const size=small?13:17,side=size*pose.scale
        const left=b.threatLeft?x-width/2-5-size:x+width/2+5
        bar(ctx,threat,left+(size-side)/2+pose.dx,y+(h-side)/2+pose.dy,side,side)
      }else if(missed){
        const size=Math.min(18,Math.max(15,width*.55))
        const left=x+width/2+4,top=y+(h-size)/2
        bar(ctx,'Battle_coins_bird',left,top,size,size)
        bar(ctx,'bl_base_timer_bar_Tag',left+size*.25,top+size*.3,size*1.5,size*1.2)
      }
      if(b.sword){
        const sword=b.sword
        bar(ctx,sword.key,x+sword.x-sword.width/2,y+sword.y,sword.width,2*sword.width)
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
    const scale=b.compact?.k??b.heroScale??Math.max(.32,width/186)
    const start=Math.round(x-93*scale)
    const k=b.rightLevel?.k??scale,left=b.rightLevel?.left??start
    // Include the level badge and resource strip, excluding floating labels.
    // Keep the selected HP label clear of the picker without making
    // the label itself part of the tap target.
    const paired=b.compact?.status,narrow=paired&&scale<.32
    const labelTop=selection?Math.round(y)+(b.compact?.caption?-4:paired?-b.compact.rise:b.readout?.top??-26):undefined
    // Preserve the original tap area when the dial moves to the right.
    targets.push({u,life:u.life,left:start-56*scale,right:b.rightLevel?left+242*k:start+190*scale,
      top:Math.round(y)-17*scale,bottom:Math.round(y)+43*scale,labelTop})
    const {general,current,total,preview}=healthSegments(u,t,game.replay||u.team===player.team,healing?.get(u))
    const hp=186*k*u.hp/total
    const color=u===player?'green':u.team===player.team?'blue':'red'
    ctx.save()
    ctx.translate(left,Math.round(y))
    if(selection)bar(ctx,selection,-17*k,-22*k,(paired?212:220)*k,70*k)
    // Mirror only the backing plate. Damage, shields, resources and
    // threshold markers continue to read from left to right.
    if(b.rightLevel){
      ctx.save()
      ctx.translate(186*k,0)
      ctx.scale(-1,1)
    }
    bar(ctx,'Battle_bgHp',-56*k,-17*k,246*k,60*k)
    if(b.rightLevel)ctx.restore()
    if(hp>=1)bar(ctx,'Battle_'+color+'Hp_v44',0,0,hp,16*k)
    // Only shade HP that is at risk from the next defense volley.
    // Leave the live shield pools and pending recovery separately visible.
    if(b.impact?.remaining<u.hp&&b.impact.loss){
      const from=hp-186*k*Math.min(b.impact.loss,u.hp-b.impact.remaining)/total
      ctx.fillStyle=b.impact.lethal?'#ef4048':'#ed6447'
      ctx.fillRect(from,0,hp-from,16*k)
      ctx.fillStyle='#ffe3ae'
      ctx.fillRect(from,0,Math.min(hp-from,1.25),16*k)
    }
    const end=186*k*current/total
    // Magic damage consumes the violet section first. Physical and true
    // damage bypass it, including the finish markers below.
    const split=186*k*(u.hp+general)/total
    bar(ctx,'bl_base_shield_1',hp,0,split-hp,16*k)
    bar(ctx,'bl_base_shield_2',split,0,end-split,16*k)
    // Shade only what this cast would remove, ending at the boundary
    // before Mist Veil. The health and shield strips stay at live values.
    if(hit){
      const removed=Math.max(0,u.hp-hit.remaining)+(hit.visibleAbsorbed??hit.absorbed??0)
      if(removed>0){
        const length=186*k*removed/total
        ctx.globalAlpha=.72
        bar(ctx,'Battle_redHp_deductionHigh',split-length,0,length,16*k)
        ctx.globalAlpha=1
      }
    }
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
    // A survivor at 1 HP can otherwise look defeated. Preserve the
    // true shield and damage boundaries and paint one live pixel last.
    if(hp>0&&hp<1)bar(ctx,'Battle_'+color+'Hp_v44',0,0,1,16*k)
    for(let mark=1000;mark<total;mark+=1000)
      bar(ctx,'Battle_Hpline',Math.round(mark/total*186*k),0,1,16*k)
    // Smite Aura has a single recipient. Show its breakpoint only on that
    // health bar and leave magic-only shields out of true damage absorption.
    const marker=hit??executeMarker(game,u)
    const limit=marker&&(marker.limit??marker.damage-general)
    if(limit>0&&limit<total){
      const w=Math.max(6,8*k)
      bar(ctx,marker.lethal?'Excute_bl_killable':'Excute_bl_killunable',
        Math.round(limit/total*186*k-w/2),-k,w,18*k)
    }
    if(u.hero.id===537){
      for(let j=0;j<6;j++)bar(ctx,j<u.resolve?'Battle_YellowShieldHp':'Battle_bgMp',j*31*k,20*k,29*k,8*k)
    }else if(u.maxMana)bar(ctx,'Battle_BuleMp',0,20*k,186*k*u.mana/u.maxMana,8*k)
    else if(u.hero.id===105)bar(ctx,'Battle_YellowShieldHp',0,20*k,186*k*u.spirit/100,8*k)
    if(marked)timer(0,31*k,186*k)
    const gauge=u===player&&(u.hiddenUntil>t||u.fade>t)
    if(b.timing&&!gauge&&!marked&&!casting&&!b.meteors&&!(u.mark?.until>t&&u.mark.left))
      drawAttackTiming(ctx,b.timing,k)
    let below=(marked?40:32)*k
    if(u.recall>t){
      bar(ctx,'Battle_bgMp',0,below,186*k,5)
      bar(ctx,'Battle_Img_Continuous_CastingBar',0,below,186*k*recallProgress(u,t),5)
      below+=7
    }
    if(casting)bar.castTimer(ctx,casting,k,b.timing?.fired)
    if(u.mark)marks(ctx,u,151*k,casting?casting.top+timerHeight*k:31*k,Math.max(11,24*k))
    if(b.meteors)drawMeteors(ctx,b.meteors,93*k)
    if(gauge){
      const {backdrop,fill}=gaoActions.stealth
      const charging=u.fade>t
      const fraction=charging?1-(u.fade-t)/shadowFade:shadowRemaining(u,t)/shadowDelay
      const width=(u.mark?.until>t?124:186)*k
      bar(ctx,backdrop,0,below,width,6)
      if(fraction>0)bar(ctx,charging?fill:'Battle_YellowShieldHp',1,below+1,(width-2)*fraction,4)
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
    ctx.fillText(u.level,b.rightLevel?212*k:-26*k,21*k)
    const channel=game.portal.channel?.u===u?game.portal.channel:u.teleport
    const state=channel?['transmitting',channel===u.teleport?'Teleport':'Portal']:status(u,t)
    if(!state)shown.delete(u)
    if(state){
      const side=b.sideStatus!=null
      const center=side?b.sideStatus-left:93*k+(b.controlShift||0)
      const length=paired?186*k:b.dispelLabel?44:b.smallControl?20:64
      if(paired||side){
        // Use the settled badge. The opening frame would otherwise grow
        // into the adjacent hero's resource bar.
        badgeFrame(u,state[0],t)
        const size=narrow?12:16
        const x=(side?center:-26*k)-size/2,y=side?b.statusDrop-14:-b.compact.rise
        if(state[0]!=='counter')badge(ctx,state[0],x,y,size,size,true)
        else if(spikes.naturalWidth)ctx.drawImage(spikes,x,y,size,size)
      }else if(b.compact?.settled){
        badgeFrame(u,state[0],t)
        drawBadge(ctx,state[0],state[1],center,0)
      }else drawControl(ctx,u,state,center,0,t,b.smallControl,b.dispelLabel)
      const remaining=channel?1-portalProgress(channel,t):
        state[0]==='Battle_Wudi_Tag'||state[0]==='Battle_WuliMianYi_Tag'||state[0]==='unyielding'||state[0]==='counter'?
          protectionProgress(u,t,player.team):controlProgress(u,t)
      if(remaining){
        const top=side?b.statusDrop+4:narrow?-4:-6,height=narrow?2:3
        bar(ctx,'Battle_bgMp',center-length/2,top,length,height)
        bar(ctx,'Battle_Img_DurationTimeBar',center-length/2,top,length*remaining,height)
      }
    }
    // Keep the lock caption centered over its hero even if the level
    // moved to the free side of the fight.
    if(selection&&b.rightLevel)ctx.translate(x-left-93*k,0)
    if(selection&&paired){
      const label=Math.ceil(u.hp)+' / '+Math.ceil(u.max)
      bar(ctx,'Battle_bgHp_Value2',0,-b.compact.rise,186*k,narrow?11:14)
      ctx.font=narrow?'bold 9px HoK':'bold 10px HoK'
      ctx.fillText(label,93*k,narrow?-8:-11,186*k-4)
    }else if(selection&&b.readout){
      const {width:w,top}=b.readout
      ctx.translate(93*k-w/2,top)
      ctx.fillStyle='#091728f5'
      ctx.beginPath()
      if(ctx.roundRect)ctx.roundRect(0,0,w,21,4)
      else ctx.rect(0,0,w,21)
      ctx.fill()
      ctx.strokeStyle='#eed190'
      ctx.lineWidth=1
      ctx.stroke()
      ctx.font='bold 12px HoK'
      ctx.fillStyle='#ffedc4'
      ctx.fillText(Math.ceil(u.hp)+' / '+Math.ceil(u.max),w/2,13,w-6)
      ctx.fillStyle='#5d4145'
      ctx.fillRect(4,16,w-8,3)
      ctx.fillStyle='#ff8263'
      ctx.fillRect(4,16,(w-8)*u.hp/u.max,3)
    }else if(!state){
      drawCaption(ctx,b,k,t,player)
    }
    ctx.restore()
  }
  function drawCaption(ctx,b,k,t,player){
    const {u,cover,selection,hideName}=b
    if(cover&&u.traceUntil>t){
      drawTrace(ctx,u,cover.hidden,t,93*k+(b.traceShift||0))
    }else if(selection){
      const label=Math.ceil(u.hp)+' / '+Math.ceil(u.max)
      ctx.font='bold '+Math.max(10,20*k)+'px HoK'
      const caption=b.compact?.caption
      if(caption){
        bar(ctx,'Battle_bgHp_Value2',caption.left,-4,caption.width,16)
        ctx.fillText(label,caption.left+caption.width/2,8,caption.width-6)
        return
      }
      // Fit the number over the dial side when a portrait occupies
      // the right margin of the compact frame.
      const beside=b.compact?.beside
      const plate=!b.compact&&!b.rightLevel&&b.lockPlate
      const w=Math.min(beside?Math.min(76,246*k):plate?plate.width:Infinity,Math.ceil(ctx.measureText(label).width)+12)
      const center=beside?67*k:plate?Math.min(93*k,plate.right-w/2):93*k
      bar(ctx,'Battle_bgHp_Value2',center-w/2,-26,w,16)
      ctx.fillText(label,center,-14,w-12)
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
    }else if(u.mirrorRevealedUntil>t){
      const center=93*k,remaining=(u.mirrorRevealedUntil-t)/(u.mirrorRevealedUntil-u.mirrorRevealedAt)
      ctx.font='bold '+Math.max(11,21*k)+'px HoK'
      ctx.strokeStyle='#241805'
      ctx.lineJoin='round'
      ctx.lineWidth=3
      ctx.fillStyle='#ffe49c'
      ctx.strokeText('Revealed',center,-9,74)
      ctx.fillText('Revealed',center,-9,74)
      bar(ctx,'Battle_bgMp',center-30,-6,60,3)
      bar(ctx,'Battle_YellowShieldHp',center-30,-6,60*remaining,3)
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
  }
  return {drawHealth,bar,drawBadge,clearBars,saveBarFrame,barContact:contacts.pick,checkBarContacts:contacts.check,pickBar,attributes,lanePreviews}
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

// Extra height for heroes whose head or crown reaches past the shared bar
// line in the idle pose. Fixed per hero, so an animation never moves the bar.
const headroom=new Map([[537,.7],[110,.6],[123,.5],[169,.45],[105,.45],[114,.4],[174,.3],[193,.3],
  [166,.3],[152,.25],[538,.25],[117,.25],[153,.2],[184,.2],[129,.15]])
export const barHeight=id=>2.55+(headroom.get(id)??0)

// Keep the strip attached to its hero. If a second bar sits directly
// above it, slide only the stealth caption toward the clear side.
function traceShift(bar,entries,width){
  const x=bar.x,top=bar.y-27,bottom=bar.y-5
  let left=0,right=0
  for(const other of entries){
    if(other===bar)continue
    const k=other.heroScale
    if(other.y+43*k<top||other.y-17*k>bottom)continue
    const a=other.x-56*k-93*k-50-x,b=other.x+97*k+50-x
    if(a>=0||b<=0)continue
    left=Math.min(left,Math.floor(a))
    right=Math.max(right,Math.ceil(b))
  }
  const limit=Math.min(54,bar.width*.75)
  return Math.abs(left)<=right?Math.max(left,-limit,50-x):Math.min(right,limit,width-50-x)
}

// Keep the selected target's HP readable if another bar covers the fill.
// Only its number plate can move. Give other badges and controls a clear row.
function stackReadout(bar,box,entries,blockers,strip,control){
  const k=bar.heroScale
  if(!entries.some(b=>b!==bar&&Math.abs(b.x-bar.x)<93*Math.max(k,b.heroScale)&&
    Math.abs(b.y-bar.y)<=30*Math.max(k,b.heroScale)))return
  const width=Math.max(66,Math.min(102,186*k))
  const left=bar.x-width/2-1,right=bar.x+width/2+1,y=Math.round(bar.y)
  // Fit the entire plate above the badge, including its first frame.
  let top=control?Math.floor(box.top)-24:y-33
  while(top>=2&&y-top<=(control?76:56)){
    if(strip&&left<strip.right&&right>strip.left&&top-1<strip.bottom)return
    const obstacle=blockers.find(b=>b!==box&&b.right>left&&b.left<right&&b.top<top+22&&b.bottom>top-1)
    if(!obstacle){
      box.top=Math.min(box.top,top-1)
      bar.readout={width,top:top-y}
      return
    }
    top=Math.floor(obstacle.top)-24
  }
}

// Prefer full captions. In a pile-up keep the icon and duration strip
// on the same hero, moving neither its HP fill nor its tap target.
function separateControls(controls,entries,width){
  if(controls.length<2)return
  const taken=[]
  for(const {bar,box} of controls){
    const {x,y,heroScale:k}=bar
    const near=taken.filter(b=>b.y>y-28&&b.y<y+28)
    const strips=entries.filter(b=>b!==bar&&b.y-17*b.heroScale<y-2&&b.y+43*b.heroScale>y-29)
    const edges=strips.map(b=>({left:b.x-149*b.heroScale,right:b.x+97*b.heroScale}))
    // Only turn a label into an icon when a full caption won't fit.
    // If bars themselves overlap, prioritize avoiding other captions.
    for(const half of [42,12,0]){
      const radius=half||12,limit=half===42?0:93*k
      const blocked=half?[...near,...edges]:near
      let best
      for(const center of [x,...blocked.flatMap(b=>[b.left-radius-2,b.right+radius+2])]){
        if(Math.abs(center-x)>limit||center<radius||center>width-radius||
          blocked.some(b=>center+radius>b.left&&center-radius<b.right))continue
        if(best==null||Math.abs(center-x)<Math.abs(best-x))best=center
      }
      if(best==null&&half)continue
      best??=x
      bar.smallControl=half!==42
      bar.controlShift=best-x
      taken.push({y,left:best-radius,right:best+radius})
      box.left=Math.min(box.left,best-radius)
      box.right=Math.max(box.right,best+radius)
      break
    }
  }
}

// A circular portrait only occludes part of its rectangular HUD slot.
// Ignore a graze and the transparent corners, but protect the whole
// HP track so taking damage cannot change the location of a tap.
function underPortrait(hud,x,y,k){
  const left=Math.round(x-93*k),right=left+186*k,top=Math.round(y)
  for(const b of hud){
    if(!b.enemyPortrait||left>=b.right||right<=b.left||top>=b.bottom||top+16*k<=b.top)continue
    const cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2
    const gap=Math.hypot(Math.max(0,left-cx,cx-right),Math.max(0,top-cy,cy-top-16*k))
    if(gap<(b.right-b.left)/2-1)return b
  }
  return false
}

// Anchor bars above their heroes before fitCombatBars handles crowds.
// Paint allies, then enemies, then the player and the watched hero.
export function placeBars(entries,player,t,placed=[],names,strip,screenWidth=strip?.width??Infinity,watched=player,hud=[],attributes,units){
  const priority=({u,selection})=>u===watched?0:u===player?1:u.team===player.team?4:selection?2:3
  // Draw the selection over other enemies so a second tap on the same
  // bar unlocks it. Other bars still follow camera depth.
  entries.sort((a,b)=>priority(a)-priority(b)||b.y-a.y)
  const blockers=[...placed,...hud],named=[],controls=[]
  let tracing,selected
  for(const bar of entries){
    const {u,width}=bar
    bar.readout=null
    bar.lockPlate=null
    bar.smallControl=false
    bar.dispelLabel=false
    bar.sideStatus=null
    bar.statusDrop=0
    bar.controlShift=0
    const k=bar.heroScale=Math.max(.32,width/186)
    const control=bar.channel||status(u,t)
    const trace=bar.cover&&u.traceUntil>t
    const level=!control&&!trace&&!bar.selection&&leveling(u,player,t)
    bar.levelBanner=level
    bar.levelHeight=level?38:0
    const a=attributes?.prepare(bar,player,t,screenWidth,false,entries,blockers,units)
    if(attributes)bar.attribute=a
    // Measure everything attached to the strip so damage numbers, team
    // signals and field markers can keep clear of the painted group.
    const marked=u.dagger?.until>t&&(u.dagger.owner===player||u===player)
    bar.slingTimer=marked
    const belowMana=(marked?40:32)*k
    const gauge=u===player&&(u.hiddenUntil>t||u.fade>t)?belowMana+(u.recall>t?7:0)+6:0
    const {casting}=bar
    const recall=u.recall>t?belowMana+5:0
    if(casting)casting.top=recall?recall+2:belowMana
    const timerBottom=casting?casting.top+timerHeight*k:0
    const marks=u.mark?.until>t&&u.mark.left?(timerBottom||31*k)+1.5*Math.max(11,24*k):0
    let lower=Math.max(gauge,marks,recall,timerBottom)
    if(bar.meteors){
      bar.meteors.top=Math.ceil(Math.max(lower,belowMana))+2
      bar.meteors.size=Math.max(8,Math.round(20*k))
      lower=bar.meteors.top+bar.meteors.size
    }
    const bottom=Math.ceil(Math.max(lower,a?.bottom||0,43*k))+2
    const badge=level?38:control?30:trace?28:bar.selection?28:bar.cover||u.mirrorRevealedUntil>t?24:0
    const name=!badge&&showName(u,player,names)
    let top=badge||Math.ceil(17*k)+2
    if(a)top=Math.max(top,Math.ceil(-a.top))
    const protectedLevel=protectionFrame(u,t)
    if(protectedLevel)top=Math.max(top,Math.ceil(27*k)+2)
    if(name&&(bar.timer||bar.will||bar.warningSize))top=Math.max(top,Math.ceil(17*k)+20)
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
    const left=Math.max(149*k,a?-a.left:0,trace?48:0)
    const right=Math.max((casting?timerHalfWidth:97)*k,a?.right||0,trace?48:badge?43:0)
    // Only the screen edge may move a bar, and only while its hero is in
    // view. Perspective can project the anchor just outside.
    const anchor=bar.x
    if(bar.x>=0&&bar.x<=screenWidth&&left+right+4<=screenWidth)
      bar.x=Math.min(screenWidth-right-2,Math.max(left+2,bar.x))
    if(bar.y>=0||bar.body?.bottom>0)bar.y=Math.max(top,bar.y)
    if(bar.screenBottom<Infinity)bar.y=Math.min(bar.screenBottom-bottom-2,bar.y)
    const box={x:bar.x,left:bar.x-left,right:bar.x+right,top:bar.y-top,bottom:bar.y+bottom}
    bar.bounds=box
    bar.compact=null
    bar.rightLevel=null
    // Sling's two-pixel strip ends inside the level dial even on the
    // smallest row. Only keep its extra clearance for a second timer.
    const eligible=u!==player&&u!==watched&&!bar.attribute&&
      !bar.warningSize&&!bar.meteors&&!marks&&!(marked&&lower)&&!protectedLevel
    const movableGroup=eligible&&!bar.timer
    bar.castingAlly=movableGroup&&!!casting?.track&&!bar.will&&!recall&&!badge&&u.team===player.team
    const free=movableGroup&&!casting
    const simple=free&&!bar.will
    bar.willX=null
    const resist=movableGroup&&!recall&&!bar.selection&&control?.[0]==='controlled_immunity'&&u.team===player.team
    bar.resistingAlly=resist&&!casting
    bar.resistingEnemyCast=movableGroup&&!recall&&!!casting?.track&&!bar.will&&
      control?.[0]==='controlled_immunity'&&u.team!==player.team
    bar.resistingCast=resist&&!!casting?.track&&!bar.will
    bar.willAlly=free&&!!bar.will&&!recall&&!badge&&u.team===player.team
    bar.stunnedAlly=simple&&!recall&&!bar.selection&&control?.[0]==='stun'&&u.team===player.team
    bar.plainAlly=simple&&!recall&&!badge&&u.team===player.team
    const selectedOnly=bar.selection&&!control&&!bar.cover&&!(u.mirrorRevealedUntil>t)
    bar.bombEnemy=eligible&&!!bar.timer?.bomb&&!casting&&!bar.will&&!recall&&
      (!badge||bar.barLock&&selectedOnly)&&u.team!==player.team
    bar.willEnemy=free&&!!bar.will&&!recall&&(!badge||bar.barLock&&selectedOnly)&&u.team!==player.team
    // A recall needs room below the strip for its five-pixel track.
    const enemy=simple&&u.team!==player.team
    const movable=enemy&&(!badge||bar.barLock&&selectedOnly)
    // Ordinary locks and bar taps must reserve the same space when
    // an enemy loses its control badge mid-flight.
    bar.pairEnemy=enemy&&!bar.channel&&!bar.cover&&!(u.mirrorRevealedUntil>t)
    bar.pairRecall=bar.pairEnemy&&!!recall
    bar.statusEnemy=bar.pairEnemy&&!!control
    bar.recallEnemy=movable&&!!recall
    bar.plainEnemy=movable&&!recall
    // The lock caption can inset the right edge. Test the original
    // strip both times so it cannot drop back under a stationary tap.
    bar.underPortrait=enemy&&!recall&&(!badge||selectedOnly)&&anchor>=0&&anchor<=screenWidth&&
      underPortrait(hud,Math.min(screenWidth-97*k-2,Math.max(left+2,anchor)),bar.y,k)
    bar.primary=u===player||u===watched
    bar.primaryControl=bar.primary&&!!control
    bar.primaryDispel=bar.primary&&control?.[0]==='unyielding'
    bar.clearResource=!lower&&!a&&!marked&&!bar.timing&&!bar.selection
    if(bar.selection&&u.team!==player.team&&!trace&&!bar.timer&&!bar.will&&!bar.warningSize)
      selected={bar,box,control}
    if(control)controls.push({bar,box,control})
    if(trace&&!control)tracing={bar,box}
    placed.push(box)
    blockers.push(box)
    bar.hideName=false
    if(name&&top<Math.ceil(17*k)+20)named.push({bar,box})
  }
  separateControls(controls,entries,screenWidth)
  if(tracing){
    const {bar,box}=tracing
    const shift=bar.traceShift=traceShift(bar,entries,screenWidth)
    box.left=Math.min(box.left,bar.x+shift-48)
    box.right=Math.max(box.right,bar.x+shift+48)
  }
  // Reserve the 146% opening frame before and after selection. Otherwise
  // tapping a lifted bar can shift it under the finger as a badge grows.
  for(const {bar,box,control} of controls){
    const rise=bar.smallControl?30:control[0]==='counter'?46:42
    box.top=Math.min(box.top,Math.round(bar.y)-rise)
  }
  if(selected){
    const {bar,box,control}=selected
    stackReadout(bar,box,entries,blockers,strip,control)
    // The edge controls can cover the number without reaching the HP
    // fill. Slide only the number within the already reserved bounds.
    if(!control&&!bar.readout){
      const y=Math.round(bar.y),start=Math.round(bar.x-93*bar.heroScale)
      let right=box.right
      for(const b of hud)if(b.left>bar.x&&b.left<right&&b.top<y-10&&b.bottom>y-26)
        right=Math.floor(b.left)-2
      if(right<box.right&&right-box.left>=54)
        bar.lockPlate={right:right-start,width:Math.floor(right-box.left)}
    }
  }
  // A name is optional. Drop it if it would cover another bar or a control.
  for(const {bar,box} of named){
    const top=box.top-18
    bar.hideName=top<0||blockers.some(b=>b!==box&&box.left<b.right&&box.right>b.left&&top<b.bottom&&box.top>b.top)||
      !!(strip&&top<strip.bottom&&box.left<strip.right&&box.right>strip.left)
    if(!bar.hideName){box.barTop=box.top;box.top=top}
  }
  return entries.reverse()
}
