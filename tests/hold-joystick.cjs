module.exports=async function holdControl(page,dx,dy,selector='#stick'){
  const b=await page.locator(selector).boundingBox()
  const x=b.x+b.width/2,y=b.y+b.height/2
  // WebKit has no held touch gesture in Playwright. Drag the control by pointer.
  if(page.context().browser().browserType().name()==='webkit'){
    // Keep the touch HUD active when the emulated drag starts. A
    // genuine mouse event would switch to desktop and hide the stick.
    await page.evaluate(()=>{
      for(const type of ['pointermove','pointerdown','pointerup']){
        window.addEventListener(type,e=>{
          if(e.pointerType==='mouse')Object.defineProperty(e,'pointerType',{value:'touch'})
        },{capture:true})
      }
    })
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+dx,y+dy)
    return ()=>page.mouse.up()
  }else{
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y:y+dy}]})
    return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
}
