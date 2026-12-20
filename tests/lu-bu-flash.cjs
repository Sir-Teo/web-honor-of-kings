const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const press=sel=>touch?page.tap(sel):page.click(sel)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(8000)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await press('.roster button:has-text("Lu Bu")')
      await press('#practice')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            Object.assign(this.player,{x:44.25,y:35})
            Object.assign(this.heroes[1],{x:49,y:30,revealed:100})
          }
          // Leave the cast clock at mid-swing while the second input is held.
          if(!this.player.halberdSlash||this.player.halberdSlash.at-this.time>.3||this.player.commonReady)tick.call(this,dt)
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          const sector=image.src?.endsWith('/aim-sector180.png')
          if(this.canvas.id==='overlay'&&(sector||image.src?.endsWith('/aim-zone.png'))&&
             game.input.shape?.kind==='dash'&&game.player.halberdSlash){
            const m=this.getTransform(),[x,y,w,h]=args
            const center=m.transformPoint({x:x+w*(sector?16/288:.5),y:y+h/2})
            const zone={x:center.x,y:center.y,a:m.a,b:m.b,r:w*(sector?256/288:248/512),dx:x+w/2}
            if(sector)window.arc=zone
            else window.blink=zone
          }
          return draw.call(this,image,...args)
        }
      })
      await press('.practicePicker .gold')
      await page.waitForFunction(()=>window.game?.time>.05)
      const client=await page.context().newCDPSession(page)
      const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
      async function drag(selector,dx,dy){
        const rect=await page.locator(selector).boundingBox()
        const x=rect.x+rect.width/2,y=rect.y+rect.height/2
        await send('touchStart',{x,y})
        await send('touchMove',{x:x+dx,y:y+dy})
      }
      if(touch){
        await drag('.spell.s0',0,-42)
        await page.waitForFunction(()=>game.input.preview?.y<-.99)
        await send('touchEnd')
      }else{
        await page.mouse.move(width/2,height/2-100)
        await page.keyboard.press('q')
      }
      await page.waitForFunction(()=>game.player.halberdSlash?.at-game.time<=.3)
      if(touch)await drag('#common',42,0)
      else{
        await page.mouse.move(width/2+100,height/2)
        await page.keyboard.down('g')
      }
      await page.waitForFunction(()=>window.blink?.dx===4.75&&window.arc)
      const {arc,blink}=await page.evaluate(()=>({arc,blink}))
      assert.ok(Math.hypot(arc.x-blink.x,arc.y-blink.y)<.01)
      assert.ok(Math.abs(arc.a)<.01&&arc.b<0&&Math.abs(arc.r-6)<.01)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/lu-flash-'+width+'.jpg'})
      if(touch)await send('touchEnd')
      else await page.keyboard.up('g')
      await page.waitForFunction(()=>game.player.commonReady>0&&!game.player.halberdSlash)
      assert.deepEqual(await page.evaluate(()=>[game.player.x,game.player.y,game.player.enchant>game.time,
        game.heroes[1].hp<game.heroes[1].max,game.input.preview]),[49,35,true,true,null])
      assert.deepEqual(errors,[])
      console.log(width,height,'Flash preview and committed sweep match at the wall')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
