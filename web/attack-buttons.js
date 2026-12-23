import {attackButtons as art,skillRegion,attackFlash as flash} from './assets/attack-buttons.js'
import {skillAnchors} from './assets/skill-anchors.js'
import {roundedLift} from './pointer-samples.js'

const {diameter,attack}=skillAnchors
export const buttonWidth=mode=>art[mode].size*art[mode].scale/diameter

// The clickable socket and the artwork have different centers on AtkBtn.
// All positions are relative to the same corner as the three skill sockets.
export function attackButton(mode,id,label){
  const {center,offset,size,normal,pressed,fade,mask}=art[mode]
  const style=[
    '--button-x:'+(.75+(attack[0]-center[0])/diameter),
    '--button-y:'+(.75+(center[1]-attack[1])/diameter),
    '--button-size:'+buttonWidth(mode),
    '--face-x:'+100*offset[0]/size+'%',
    '--normal:'+normal/255,'--pressed:'+pressed/255,'--fade:'+fade+'ms',
    '--flash:url(assets/'+mask+')'
  ].join(';')
  const extra=mode==='basic'?'':' class="aux" data-attack="'+mode+'"'
  return '<button id="'+id+'"'+extra+' style="'+style+'" aria-label="'+label+'">'+
    '<b aria-hidden="true"></b>'+(extra?'<span class="attackLight" aria-hidden="true"></span>':'')+
    '<em aria-hidden="true"></em></button>'
}

// Called only on free battlefield touches. A visible button, joystick,
// portrait or skill always takes its own press. In overlapping active
// regions, compare distance from the original circle, not the center.
export function combatRegions(buttons,skills){
  const regions=Object.entries(buttons).map(([mode,button])=>({button,...art[mode]}))
  for(const button of skills)regions.push({button,...skillRegion})
  return (x,y)=>{
    let nearest=null,gap=Infinity
    for(const {button,origin,active,size} of regions){
      if(!button.isConnected)continue
      const {left,top,width,height}=button.getBoundingClientRect()
      if(!width||!height)continue
      const unit=width/size,d=Math.hypot(x-left-width/2,y-top-height/2)
      if(d>active*unit||d-origin*unit>=gap)continue
      nearest=button
      gap=d-origin*unit
    }
    return nearest
  }
}

// A slide must enter the visible face. Expanded press regions would
// otherwise switch filters in the gaps between buttons.
const slideDistance=8
function insideFace({cx,cy,r},x,y,margin=0){
  return r>0&&(x-cx)**2+(y-cy)**2<=(r+margin)**2
}

// A toolbar can move another button directly under the thumb, or
// close enough for a slight nudge to reach it. Compare both layouts
// at the last touch position to separate that shift from finger travel.
function movedUnderThumb(face,previous,x,y){
  const margin=insideFace(face,x,y)?0:slideDistance
  return insideFace(face,x,y,margin)&&(!previous||!insideFace(previous,x,y,margin))
}

export function attackSlide(buttons,e){
  let x=e.clientX,y=e.clientY,lastX=x,lastY=y,regions,resizeX,resizeY
  const moved=()=> (lastX-x)**2+(lastY-y)**2>=slideDistance**2
  return {
    // The browser may report every frame of a toolbar animation, even
    // with unchanged bounds. Keep the distance traveled by a slow thumb.
    resize(){resizeX=lastX;resizeY=lastY},
    at(event,current){
      if(roundedLift(event,lastX,lastY))return
      lastX=event.clientX
      lastY=event.clientY
      if(!moved())return
      if(!regions||resizeX!=null){
        const previous=regions
        regions=Object.entries(buttons).map(([mode,button])=>{
          const {left,top,width,height}=button.getBoundingClientRect()
          return {mode,button,cx:left+width/2,cy:top+height/2,r:Math.min(width,height)*.42}
        })
        if(resizeX!=null){
          if(regions.some((face,i)=>face.mode!==current&&movedUnderThumb(face,previous?.[i],resizeX,resizeY))){
            x=resizeX
            y=resizeY
          }
          resizeX=resizeY=null
          if(!moved())return
        }
      }
      for(const face of regions){
        const {mode,button}=face
        if(mode===current||!insideFace(face,lastX,lastY))continue
        if(!button.contains(document.elementFromPoint(lastX,lastY)))continue
        x=lastX
        y=lastY
        return mode
      }
    }
  }
}

function frames({width:[from,to]}){
  // Colors, opacity and size have independent key times. Omitting a
  // property at intermediate keys lets the browser interpolate each track.
  const keys=flash.rgb.map(([offset,...rgb])=>({offset,backgroundColor:'rgb('+rgb.join(',')+')'}))
  for(const [offset,opacity] of flash.alpha)keys.push({offset,opacity})
  keys.push({offset:0,transform:'scale('+from+')'},{offset:1,transform:'scale('+to+')'})
  return keys.sort((a,b)=>a.offset-b.offset)
}

export function attackFeedback(buttons,reduced,signal){
  const animations=new Map()
  function press(mode){
    // WebKit can dispatch a press after the CSS query has changed but
    // before notifying existing MediaQueryList instances.
    if(matchMedia(reduced.media).matches)return
    const key=mode==='hero'?'basic':mode,button=buttons[key]
    if(!button.isConnected||button.hasAttribute('data-blocked'))return
    let pulse=animations.get(key)
    if(!pulse){
      pulse=button.querySelector('em').animate(frames(art[key]),flash.ms)
      animations.set(key,pulse)
    }else{
      pulse.currentTime=0
      pulse.play()
    }
  }
  function clear(){
    for(const pulse of animations.values())pulse.cancel()
    animations.clear()
  }
  reduced.addEventListener('change',clear,{signal})
  return {press,clear}
}
