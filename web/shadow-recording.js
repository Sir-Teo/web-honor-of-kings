import {floor} from './replay-motion.js'

// Only the head moves. Save each completed bend once and keep it separate
// from the dragon, which can die or walk away before the corridor fades.
export function shadowRecorder(){
  const runs=[],active=[null,null]
  function capture(g){
    for(let team=0;team<2;team++){
      const path=g.paths[team],previous=active[team]
      if(!path&&!previous)continue
      if(path!==previous?.path){
        if(previous)previous.run.until=Math.min(previous.run.until,g.time)
        if(!path){active[team]=null;continue}
        const run={team,lane:path.lane,at:g.time,until:path.until,bends:[],heads:[]}
        runs.push(run)
        active[team]={path,run}
      }
      const {bends,heads}=active[team].run
      while(bends.length<path.points.length-1)bends.push({...path.points[bends.length]})
      const {x,y}=path.points.at(-1)
      if(heads.at(-3)===bends.length&&heads.at(-2)===x&&heads.at(-1)===y)continue
      if(heads.at(-4)===g.time)heads.length-=4
      heads.push(g.time,bends.length,x,y)
    }
  }
  return {capture,runs}
}

export function shadowPathsAt(runs,t){
  const paths=[null,null]
  if(runs)for(const {team,lane,at,until,bends,heads} of runs){
    if(t<at||t>=until)continue
    const i=floor(heads,t,4)
    const points=bends.slice(0,heads[i+1])
    const head={x:heads[i+2],y:heads[i+3]}
    // Match interpolated troop motion along a single leg. Never cut
    // across an upcoming bend or draw a turn before its sample.
    if(heads[i+5]===points.length){
      const f=(t-heads[i])/(heads[i+4]-heads[i])
      head.x+=(heads[i+6]-head.x)*f
      head.y+=(heads[i+7]-head.y)*f
    }
    points.push(head)
    paths[team]={team,lane,until,points}
  }
  return paths
}
