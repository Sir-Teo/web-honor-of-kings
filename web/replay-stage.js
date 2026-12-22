import {fieldPlayback} from './field-playback.js'
import {field} from './field.js'
import {settings} from './settings.js'
import {replayAudio} from './replay-audio.js'

export async function replayStage(root,report,track,progress,unavailable,signal){
  const {game,seek}=fieldPlayback(report,track,settings)
  root.innerHTML=`<canvas data-layer="world"></canvas><canvas data-layer="overlay"></canvas>
    <canvas hidden data-layer="mini" width="240" height="240"></canvas>
    <canvas hidden data-layer="aimInset" width="350" height="210"></canvas>`
  const view=await field(root,game,progress,undefined,signal)
  let width,height,pending,time=0,selected=0,muted=false,rate=1,playing=false
  const audio=track.sounds?.length?replayAudio(track.sounds,settings):null
  const button=audio&&document.createElement('button')
  if(button){
    button.className='trackAudio'
    button.setAttribute('aria-keyshortcuts','M')
    button.setAttribute('aria-label','Replay audio')
    button.innerHTML='<img src="assets/settings-volume.png" alt=""><span></span>'
    button.onclick=()=>{
      muted=!muted
      listen(rate,playing)
      button.focus({preventScroll:true})
    }
    root.append(button)
  }
  function listen(speed,running){
    if(!audio)return
    const enabled=settings.sound&&speed<=2
    const audible=enabled&&!muted
    if(rate!==speed||button.getAttribute('aria-pressed')!==String(audible)){
      button.disabled=!enabled
      button.setAttribute('aria-pressed',String(audible))
      button.lastElementChild.textContent=audible?'On':'Off'
      button.title=!settings.sound?'Game audio disabled in Settings':speed>2?'Audio available at 2× or slower':
        audible?'Mute replay (M)':'Enable replay audio (M)'
    }
    rate=speed
    playing=running
    if(!audible||!playing)audio.stop()
    else audio.update(time,speed,game.input.spectator,game.audioView)
  }
  let camera
  function draw(t,index,point){
    time=t;selected=index;camera=point
    if(!root.isConnected||!root.clientWidth||!root.clientHeight)return
    if(width!==root.clientWidth||height!==root.clientHeight){
      width=root.clientWidth;height=root.clientHeight
      view.resize()
      view.zoomBy(0)
      if(width/height<2.6)view.zoomBy(-265)
    }
    seek(t,index)
    if(point)game.input.camera={x:point.x,y:point.y,origin:point}
    view.positionCamera(0)
    view.render()
    return game.heroes
  }
  function refresh(){
    cancelAnimationFrame(pending)
    pending=requestAnimationFrame(()=>{
      try{draw(time,selected,camera)}
      catch(error){
        if(!unavailable)throw error
        unavailable(error)
      }
    })
  }
  // Canvas streams combat rigs as they enter the view. Redraw after the
  // rig arrives even if the viewer is paused on a single frame.
  game.onReplayAsset=refresh
  const observer=new ResizeObserver(refresh)
  observer.observe(root)
  return {draw,listen,dispose(){
    audio?.stop()
    observer.disconnect()
    game.onReplayAsset=null
    cancelAnimationFrame(pending)
    view.dispose()
  }}
}
