// The camera clamps near the edge of the map. Project the last sighting
// independently so the pin stays over the ground the hero left.
export function placeSightPin(view,pin,spot){
  const hide=!spot
  if(pin.hidden!==hide){
    pin.hidden=hide
    view.invalidateHud()
  }
  if(!spot)return
  const center=view.cameraCenter()
  const [x,y]=view.cameraSpan.project(spot.x-center.x,spot.y-center.y)
  const left=Math.round(x)+'px',top=Math.round(y)+'px'
  if(pin.style.left!==left||pin.style.top!==top){
    pin.style.left=left
    pin.style.top=top
    view.invalidateHud()
  }
}
