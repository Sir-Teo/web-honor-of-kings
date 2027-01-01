import {recallPanel} from './assets/battle-info.js'
import {utilityThreats} from './team-aid.js'
import {tenthsLeft} from './match-clock.js'
import {recallTick} from './wukong.js'
import {recallProgress} from './recall.js'

// GoBackProcessBar uses center anchors on a height-matched canvas.
// Keep the frame and clipped fill aligned even when a narrower caption
// slot forces the two layers to scale down together.
const {height,center,label,frame,fill,size,color}=recallPanel
export const channelStyle=[
  '--channel-scale:'+height,
  '--channel-width:'+fill[2],
  '--channel-height:'+fill[3],
  '--channel-offset:'+(fill[0]-label[0]),
  '--channel-frame:'+frame[2]/fill[2],
  '--channel-bottom:'+100*(center-fill[1]+fill[3]/2)/height+'%',
  '--channel-x:'+label[0],
  '--channel-space:'+(label[1]-fill[1]+(fill[3]-label[3])/2),
  '--channel-size:'+size,
  '--channel-ink:'+color
].join(';')

// Shots resolve before the fountain return on a tied tick. A damage
// shield can absorb the whole hit without saving the channel. Immunity
// and a spell block, on the other hand, can prevent contact entirely.
function channelRisk(g){
  const p=g.player
  if(g.botPlayer||!p.recall||g.settings.shotWarnings===false)return
  return utilityThreats(g,p,recallTick(p,g.time))
}

export function recallThreat(g){
  return channelRisk(g)?.recall
}

export function recallWarning(risk,t){
  if(!risk?.recall)return ''
  return (risk.gust?' · Gust in ':' · Hit in ')+tenthsLeft(risk.recall,t)+'s'
}

// Use the same simulation time as the button and overhead channel ring.
export function recallReadout(g,channel){
  const p=g.player,t=g.time
  if(!p.hp)return
  if(p.recall>t){
    const risk=channelRisk(g)
    const left=tenthsLeft(p.recall,t)+'s'
    return {state:risk?'danger':'active',progress:recallProgress(p,t),
      text:channel+' · '+left+recallWarning(risk,t)}
  }
  const hint=g.recallHint
  if(hint?.until>t&&hint.life===p.life)return {state:'broken',text:hint.text}
}
