const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome({canvas:process.env.CANVAS==='1'})
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const press=sel=>touch?page.tap(sel):page.click(sel)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(8000)
      await require('./watch-cast-areas.cjs')(page)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await press('.roster button:has-text("Lu Bu")')
      await press('#practice')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            Object.assign(this.player,{x:45.25,y:35})
            Object.assign(this.heroes[1],{x:49,y:30,revealed:100})
          }
          // Leave the cast clock at mid-swing while the second input is held.
          if(!this.player.halberdSlash||this.player.halberdSlash.at-this.time>.3||this.player.commonReady)tick.call(this,dt)
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          if((this.canvas.dataset.layer==='ground'||this.canvas.id==='overlay')&&image.src?.endsWith('/aim-zone.png')&&
             game.input.shape?.kind==='dash'&&game.player.halberdSlash){
            const [x,y,w,h]=args
            window.blink={x:x+w/2,y:y+h/2}
          }
          if(image.src?.endsWith('/aim-line.png')&&game.input.shape?.kind==='line')window.soulGuide=args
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
        await send('touchStart',{x,y,id:1})
        const finger={x:x+dx,y:y+dy,id:1}
        await send('touchMove',finger)
        return finger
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
      await page.waitForFunction(()=>window.blink?.x===3.75&&castMarks().some(m=>m.name==='aim-sector200.png'))
      const {arc,blink}=await page.evaluate(()=>({arc:castMarks().find(m=>m.name==='aim-sector200.png'),blink}))
      assert.ok(Math.hypot(arc.x-blink.x,arc.y-blink.y)<.01)
      assert.ok(arc.name==="aim-sector200.png"&&Math.abs(arc.angle+Math.PI/2)<.01&&Math.abs(arc.r-5.25)<.01)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/lu-flash-'+width+'.jpg'})
      if(touch)await send('touchEnd')
      else await page.keyboard.up('g')
      await page.waitForFunction(()=>game.player.commonReady>0&&!game.player.halberdSlash)
      assert.deepEqual(await page.evaluate(()=>[game.player.x,game.player.y,game.player.enchant>game.time,
        game.heroes[1].hp<game.heroes[1].max,game.input.preview]),[49,35,true,true,null])
      if(touch)await drag('.spell.s1',0,-42)
      else{
        await page.mouse.move(width/2,height/2-100)
        await page.keyboard.down('e')
      }
      await page.waitForFunction(()=>window.soulGuide)
      // The line texture's rails occupy its central two thirds.
      assert.deepEqual(await page.evaluate(()=>soulGuide),[-5.25,.5,10.5,7])
      if(touch)await send('touchEnd')
      else await page.keyboard.up('e')
      await page.waitForFunction(()=>game.player.shield>0)
      // Stop the second action between the launch and the delayed sweep.
      // Put a fresh target outside the arena but inside the Flash follow-up.
      assert.ok(await page.evaluate(()=>{
        const p=game.player
        Object.assign(p,{x:45,y:50,commonReady:0,enchant:0})
        Object.assign(game.heroes[1],{x:59,y:50,hp:20000,max:20000})
        return game.cast(p,2,{x:1,y:0,distance:5})
      }))
      await page.waitForFunction(()=>game.player.halberdSlash?.sweep&&game.player.halberdSlash.at-game.time<=.3)
      let flash,stick
      if(touch)flash=await drag('#common',42,0)
      else{
        await page.mouse.move(width/2+100,height/2)
        await page.keyboard.down('g')
      }
      await page.waitForFunction(()=>castMarks().some(m=>m.name==='aim-zone.png'&&Math.abs(m.r-5.3)<.01))
      const zone=await page.evaluate(()=>castMarks().find(m=>Math.abs(m.r-5.3)<.01))
      assert.ok(Math.hypot(zone.x-4,zone.y)<.01)
      // Flash still lands four units away. Only the wider sweep moves
      // with a held walk during the remaining fraction of a second.
      if(touch){
        const box=await page.locator('#stick').boundingBox()
        stick={x:box.x+box.width/2,y:box.y+box.height/2,id:2}
        await send('touchStart',flash,stick)
        await send('touchMove',flash,{...stick,x:stick.x+38})
      }else await page.keyboard.down('d')
      await page.waitForFunction(()=>castMarks().some(m=>Math.abs(m.r-5.3)<.01&&m.x>4.1))
      assert.deepEqual(await page.evaluate(()=>[game.player.x,game.player.arena.center.x]),[50,50])
      if(process.env.CAPTURE)await page.screenshot({path:'.work/steered-sweep-'+width+'.png'})
      if(touch)await send('touchMove',flash,stick)
      else await page.keyboard.up('d')
      await page.waitForFunction(()=>castMarks().some(m=>Math.abs(m.r-5.3)<.01&&Math.abs(m.x-4)<.01))
      if(touch)await send('touchEnd')
      else await page.keyboard.up('g')
      await page.waitForFunction(()=>game.player.commonReady>0&&!game.player.halberdSlash)
      assert.deepEqual(await page.evaluate(()=>[game.player.x,game.player.arena.center.x,game.heroes[1].hp<20000,
        game.player.enchant>game.time,game.heroes[1].launchedUntil>game.time]),[54,50,true,true,false])
      assert.deepEqual(errors,[])
      console.log(width,height,'Flash previews, Impaling Thrust, Souleater box and delayed sweep passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
