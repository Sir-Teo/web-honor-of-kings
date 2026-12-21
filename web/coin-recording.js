import {pickupRemaining} from './roaming.js'
import {floor} from './replay-motion.js'

// One row per pickup, plus a separate timeline for the active holder.
// A sale or an upgrade can change who sees an existing coin.
function sideRecorder(){
  const views=[],coins=[],live=new Map()
  let owner=-1,tail
  function capture(g,team){
    const drops=g.roaming[team].drops,t=g.time
    if(!drops.length&&!live.size)return
    const index=drops.length?g.heroes.findIndex(h=>h.team===team&&pickupRemaining(h)):-1
    if(index!==owner){
      views.push(t,index)
      owner=index
    }
    // New drops append, pickups remove. Even a replacement on the
    // same tick changes the tail when the count stays the same.
    if(live.size===drops.length&&tail===drops.at(-1))return
    tail=drops.at(-1)
    const present=new Set(drops)
    for(const [coin,row] of live)if(!present.has(coin)){
      row.until=t
      live.delete(coin)
    }
    for(const coin of drops)if(!live.has(coin)){
      const row={x:coin.x,y:coin.y,start:coin.start,at:t}
      coins.push(row)
      live.set(coin,row)
    }
  }
  return {capture,track:{views,coins}}
}

export function coinRecorder(){
  const sides=[sideRecorder(),sideRecorder()]
  return {
    capture(g){
      for(let i=0;i<sides.length;i++)sides[i].capture(g,i)
    },
    finish(){return sides.map(s=>s.track)}
  }
}

export function recordedCoins(track,time,index){
  if(!track)return
  for(const {views,coins} of track){
    const key=floor(views,time,2)
    if(key>=0&&views[key+1]===index)
      return coins.filter(c=>c.at<=time&&(c.until==null||time<c.until))
  }
}
