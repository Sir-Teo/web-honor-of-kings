import {coversStrike} from './strike-shapes.js'

// As a weapon rotates, membership only changes where a target crosses
// an edge. Partition the full turn there, including the two disjoint
// ranges that can reach a target with just the corners of a box.
export const turn=2*Math.PI
function boundaries(cuts,area,origin,p){
  const x=p.x-origin.x,y=p.y-origin.y,d=Math.hypot(x,y)
  if(d<1e-8)return
  const angle=Math.atan2(y,x)
  function pair(offset){
    cuts.push((angle+offset+turn)%turn,(angle-offset+turn)%turn)
  }
  if(area.cos!=null){pair(Math.acos(area.cos));return}
  // Only cut where the target crosses an actual edge segment. Its
  // extension beyond a corner can split a valid window into tiny pieces.
  const {lo,hi,width}=area
  for(const edge of [lo,hi]){
    if(d>Math.abs(edge)&&d*d<=edge*edge+width*width)pair(Math.acos(edge/d))
  }
  if(d>width){
    const forward=Math.sqrt(d*d-width*width)
    const edge=Math.asin(width/d)
    if(forward>=lo&&forward<=hi)pair(edge)
    if(-forward>=lo&&-forward<=hi)pair(Math.PI-edge)
  }
}

export const facing=angle=>({x:Math.cos(angle),y:Math.sin(angle)})
export const margin=Math.PI/180

// Reserve one degree of turning room on each side of each hit before
// combining targets. An unrelated graze must not split a safe interval.
export function windows(cuts,area,origin,p,pad=margin){
  const edges=[],ranges=[]
  boundaries(edges,area,origin,p)
  if(!edges.length){
    // The target can be inside a claw for every heading, or closer
    // than Souleater's near edge for every heading.
    return coversStrike(area,origin,{x:1,y:0},p)&&coversStrike(area,origin,{x:-1,y:0},p)?[[0,turn]]:[]
  }
  edges.sort((a,b)=>a-b)
  for(let i=0;i<edges.length;i++){
    const from=edges[i]+pad,to=(edges[i+1]??edges[0]+turn)-pad
    if(to<=from||!coversStrike(area,origin,facing((from+to)/2),p))continue
    if(to-from>=turn)return [[0,turn]]
    const left=(from+turn)%turn,right=to%turn
    cuts.push(left,right)
    ranges.push([left,right])
  }
  return ranges
}

export function contains(ranges,angle){
  for(const [from,to] of ranges){
    // The interval can wrap past zero.
    if(from<=to?angle>=from&&angle<=to:angle>=from||angle<=to)return true
  }
  return false
}

// Merge the angular spans of successive contact boxes before taking
// their midpoints. A body inside the box over several frames counts once.
export function sweepWindows(origin,steps,points,offset=0){
  const pieces=[]
  for(let i=0;i<steps.length;i++){
    if(!points[i+offset])continue
    for(const [a,b] of windows([],steps[i],origin,points[i+offset],0)){
      if(a<=b)pieces.push([a,b])
      else pieces.push([a,turn],[0,b])
    }
  }
  pieces.sort((a,b)=>a[0]-b[0])
  const merged=[]
  for(const pair of pieces){
    const last=merged.at(-1)
    if(last&&pair[0]<=last[1]+1e-8)last[1]=Math.max(last[1],pair[1])
    else merged.push(pair)
  }
  if(merged.length>1&&merged[0][0]===0&&merged.at(-1)[1]===turn)
    merged[0][0]=merged.pop()[0]-turn
  return merged
}
