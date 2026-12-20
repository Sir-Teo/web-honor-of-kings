import {fieldPlayback} from './field-playback.js'
import {field} from './field.js'
import {settings} from './lobby.js'

export async function replayStage(root,report,track,progress,unavailable){
  const {game,seek}=fieldPlayback(report,track,settings)
  root.innerHTML=`<canvas data-layer="world"></canvas><canvas data-layer="overlay"></canvas>
    <canvas hidden data-layer="mini" width="240" height="240"></canvas>
    <canvas hidden data-layer="aimInset" width="350" height="210"></canvas>`
  const view=await field(root,game,progress)
  let width,height,pending,time=0,selected=0
  function draw(t,index){
    time=t;selected=index
    if(!root.isConnected||!root.clientWidth||!root.clientHeight)return
    if(width!==root.clientWidth||height!==root.clientHeight){
      width=root.clientWidth;height=root.clientHeight
      view.resize()
      view.zoomBy(0)
      if(width/height<2.6)view.zoomBy(-265)
    }
    seek(t,index)
    view.positionCamera(0)
    view.render()
    return game.heroes
  }
  function refresh(){
    cancelAnimationFrame(pending)
    pending=requestAnimationFrame(()=>{
      try{draw(time,selected)}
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
  return {draw,dispose(){
    observer.disconnect()
    game.onReplayAsset=null
    cancelAnimationFrame(pending)
    view.dispose()
  }}
}
