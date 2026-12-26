const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const {observeBars}=require('./bar-anchors.cjs')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const page=await browser.newPage({viewport:{width:740,height:320},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    await observeBars(page)
    if(process.env.CAPTURE&&!webgl)await page.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
        '$&;window.drawn=flat.actors.drawn')
      await route.fulfill({response,body})
    })
    await page.addInitScript(()=>{
      let seed=831
      Math.random=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#play')
    await page.tap('.roster button:has-text("Hou Yi")')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.g)return
        window.g=this
        Object.assign(g,{time:180,wave:Infinity})
        Object.assign(g.settings,{portraits:true,autoAttack:false,tapHealthBars:true,heroNames:'off',targetInfo:false,stickMode:'fixed'})
        Object.assign(g.player,{x:50,y:50})
        window.stack=g.heroes.slice(5)
        window.position=(x,y)=>{
          stack.forEach((e,i)=>Object.assign(e,{x:x+i*.18,y:y+i*.18,revealed:220,hp:e.max*(.21+.18*i)}))
          window.bars?.clear()
        }
        position(54,49)
      }
    })
    await page.tap('.confirm button')
    const painted=()=>page.waitForFunction(()=>window.g&&window.bars&&stack.every(u=>bars.has(u)))
    await painted()
    for(const [width,height] of [[740,320],[320,568],[568,320]]){
      await page.setViewportSize({width,height})
      for(const [x,y] of [[54,49],[51,50.2]]){
        await page.evaluate(([x,y])=>position(x,y),[x,y])
        await painted()
        // Choose the rear hero through the portrait, bypassing the front bar.
        const index=await page.evaluate(()=>{
          window.rear=stack.reduce((a,b)=>bars.get(a).y<bars.get(b).y?a:b)
          return stack.indexOf(rear)
        })
        const portrait=page.locator('#portraits button').nth(index)
        await portrait.tap()
        await page.waitForSelector('#portraits button[aria-pressed=true]')
        await page.evaluate(()=>bars.clear())
        await painted()
        assert.ok(await page.evaluate(()=>g.input.lock?.target===rear&&g.input.bufferedAttack?.target===rear))
        const point=await page.evaluate(()=>{
          const drawn=[...bars.keys()].filter(u=>stack.includes(u))
          return {...bars.get(rear),front:drawn.at(-1)===rear}
        })
        assert.ok(point.front)
        if(process.env.CAPTURE){
          if(!webgl)await page.waitForFunction(()=>window.drawn?.has(g.player)&&stack.every(u=>drawn.has(u)))
          const prefix=webgl?'3d-':''
          await page.screenshot({path:'.work/stacked-targets-'+prefix+width+'-'+x+'.png'})
        }
        await page.touchscreen.tap(point.x,point.y)
        assert.ok(await page.evaluate(()=>!g.input.lock&&!g.input.bufferedAttack))
        await page.waitForSelector('#portraits button[aria-pressed=true]',{state:'hidden'})
      }
      console.log(width,height,'portrait selection, bar priority and unlock in both crowds passed')
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
