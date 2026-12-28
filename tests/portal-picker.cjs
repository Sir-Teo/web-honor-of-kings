const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,mode){
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(13000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  if(canvas)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      return name.startsWith('webgl')?null:get.call(this,name,...args)
    }
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const map=p.locator('#portalMap canvas')
  const expect=async(lane,name)=>{
    await p.waitForFunction(([lane,name])=>document.querySelector('.travelLane').textContent===lane&&
      document.querySelector('.travelTarget strong').textContent===name,[lane,name])
  }
  await p.goto(url)
  await press('#play')
  await press('.roster button:has-text("Arthur")')
  await press('#commonPick')
  await press('[data-common=teleport]')
  await press('.confirm button')
  await p.waitForSelector('#score time')
  const show=()=>touch?press('#common'):p.keyboard.press('g')
  await show()
  await map.waitFor()
  await expect('Clash Lane','Outer tower')
  const fit=async()=>{
    const layout=await p.evaluate(()=>[...document.querySelectorAll('#portalMap canvas,.travelPanel,.travelPanel button,.travelTarget')].map(el=>{
      const {left,top,right,bottom}=el.getBoundingClientRect()
      return [el.className,left,top,innerWidth-right,innerHeight-bottom,el.clientWidth-el.scrollWidth,el.clientHeight-el.scrollHeight]
    }))
    for(const [name,...rect] of layout)assert.ok(rect.every(n=>n>=-1),width+' '+name+' '+rect)
  }
  await fit()
  if(process.env.CAPTURE)await p.screenshot({path:'.work/travel-'+width+'.jpg'})
  if(mode==='march'){
    // Wait for the first real wave in the built game. No simulation
    // hooks or test-only match setup are needed for this selection.
    await p.waitForFunction(()=>+document.querySelector('.travelIndex').textContent.split('/')[1]>10,null,{timeout:24000})
    await press('.travelNav [data-dir="1"]')
    await expect('Clash Lane','Melee minion')
    await p.waitForSelector('#portalMap b[data-estimate]')
    assert.match(await p.innerText('#portalMap b'),/2s/)
    await fit()
    if(process.env.CAPTURE)await p.screenshot({path:'.work/portal-wave-'+width+'.jpg'})
    await press('.travelGo')
  }else if(mode==='keys'){
    await p.keyboard.press('ArrowUp')
    await expect('Home','Crystal')
    await p.keyboard.press('ArrowDown')
    await p.keyboard.press('ArrowDown')
    await expect('Mid Lane','Outer tower')
    await p.keyboard.press('ArrowLeft')
    await expect('Mid Lane','Inner tower')
    await p.keyboard.press('Escape')
    await map.waitFor({state:'hidden'})
    await show()
    await expect('Clash Lane','Outer tower')
    await p.keyboard.down('w')
    await p.keyboard.press('Enter')
    await p.waitForFunction(()=>document.querySelector('#portalMap b').textContent.startsWith('Release'))
    assert.ok(await map.isVisible()&&await p.isDisabled('.travelGo'))
    assert.doesNotMatch(await p.innerText('.travelKeys'),/Enter/)
    await expect('Clash Lane','Outer tower')
    await p.keyboard.up('w')
    await p.waitForSelector('.travelGo:enabled')
    assert.match(await p.innerText('.travelKeys'),/Enter to go/)
    await p.keyboard.press('ArrowRight')
    await expect('Mid Lane','High ground tower')
    // A movement and attack tap completed between ticks before Enter
    // cannot leak into the first tick of a successful channel.
    await p.evaluate(()=>{
      for(const [key,code] of [['w','KeyW'],[' ','Space'],['Enter','Enter']]){
        for(const type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{key,code,bubbles:true,cancelable:true}))
      }
    })
  }else if(mode==='step'){
    await press('.travelNav [data-dir="-1"]')
    await expect('Clash Lane','Inner tower')
    await press('.travelNav [data-dir="1"]')
    await expect('Clash Lane','Outer tower')
    await press('.travelGo')
  }else{
    const box=await map.boundingBox()
    const point=(x,y)=>({x:box.x+box.width*x/100,y:box.y+box.height*y/100,id:1})
    const cdp=touch&&process.env.WEBKIT!=='1'?await p.context().newCDPSession(p):null
    const down=({x,y,id})=>cdp?cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id}]}):
      p.mouse.move(x,y).then(()=>p.mouse.down())
    const move=({x,y,id})=>cdp?cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y,id}]}):p.mouse.move(x,y)
    const up=()=>cdp?cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):p.mouse.up()
    await down(point(39.3,58.1))
    await expect('Mid Lane','Outer tower')
    await move(point(47.5,94.9))
    await expect('Farm Lane','Inner tower')
    await move(point(50,103))
    await up()
    await expect('Destination','No target selected')
    assert.ok(await map.isVisible()&&await p.isDisabled('.travelGo'))
    await fit()
    await down(point(32,70.4))
    await expect('Mid Lane','Inner tower')
    await move(point(73.4,95.3))
    await expect('Farm Lane','Outer tower')
    await up()
  }
  await map.waitFor({state:'hidden'})
  await p.waitForSelector('#common[aria-label="Cancel Teleport"]')
  await p.waitForSelector('#common[aria-label="Teleport"]')
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',mode,'OK')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const args of [[1280,720,'keys'],[320,568,'step'],[740,320,'drag'],[390,844,'drag'],
      [568,320,'step'],[1024,680,'drag'],[375,667,'march']])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
