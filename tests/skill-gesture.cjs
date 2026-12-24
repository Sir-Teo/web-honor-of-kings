// Hold a skill button still for tap aim, then optionally drag horizontally.
module.exports=async function skillGesture(p,button,hasTouch){
  const box=await button.boundingBox()
  const x=box.x+box.width/2,y=box.y+box.height/2
  let down,up,move
  if(!hasTouch){
    down=async()=>{await p.mouse.move(x,y);await p.mouse.down()}
    up=()=>p.mouse.up()
    move=dx=>p.mouse.move(x+dx,y)
  }else if(process.env.WEBKIT==='1'){
    const finger=(type,dx=0)=>button.evaluate((el,{x,y,type})=>{
      const capture=el.setPointerCapture
      el.setPointerCapture=()=>{}
      try{el.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:92,pointerType:'touch',isPrimary:true,
        bubbles:true,button:0,buttons:type==='up'?0:1,clientX:x,clientY:y}))}finally{el.setPointerCapture=capture}
    },{x:x+dx,y,type})
    // The game samples pointerup for a final flick. Keep the finger
    // where the last drag left it, just as touchEnd does in Chrome.
    let offset=0
    down=()=>{offset=0;return finger('down')}
    up=()=>finger('up',offset)
    move=dx=>{offset=dx;return finger('move',dx)}
  }else{
    const cdp=await p.context().newCDPSession(p)
    const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    down=()=>send('touchStart',{id:1,x,y})
    up=()=>send('touchEnd')
    move=dx=>send('touchMove',{id:1,x:x+dx,y})
  }
  return {down,move,up}
}
