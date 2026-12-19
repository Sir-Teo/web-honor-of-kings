const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(8000)
      const press=s=>hasTouch?page.tap(s):page.click(s)
      if(width===320)await page.emulateMedia({reducedMotion:'reduce'})
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#commonPick')
      await press('[data-common="cleanse"]')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {disable}=await import('./rewards.js')
        const tags=await (await fetch('./assets/status.json')).json()
        const bars=await (await fetch('./assets/bars.json')).json()
        const context=CanvasRenderingContext2D.prototype,draw=context.drawImage
        context.drawImage=function(img,...args){
          if(img.src?.endsWith('/status.png')&&args[0]===tags.stun[0]+(args[2]===54?19:0)&&args[1]===tags.stun[1]){
            if(args[6]<25)window.compact=args[6]
            else window.badgeSize=args[6]
          }
          if(img.src?.endsWith('/bars.png')&&bars.Battle_Img_DurationTimeBar.every((n,i)=>args[i]===n))
            window.barWidth=args[6]
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=10
          const p=this.player
          Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
          disable(this,this.heroes[5],p,12)
          disable(this,this.heroes[5],p,14,'silence')
          this.spawnWave()
          const minion=this.units.find(u=>u.kind==='minion'&&u.team!==p.team)
          Object.assign(minion,{x:55,y:50})
          disable(this,p,minion,11.8)
        }
      })
      await press('.confirm button')
      await page.waitForFunction(()=>window.badgeSize&&window.compact)
      const [hero,unit]=await page.evaluate(()=>[badgeSize,compact])
      assert.equal(hero,width===320?72:26*1.46123)
      assert.equal(unit,width===320?16:16*1.46123)
      await page.evaluate(()=>game.time=11)
      await page.waitForFunction(()=>window.barWidth===32&&badgeSize===72&&compact===16)
      const blocked=sel=>page.getAttribute(sel,'data-blocked')
      assert.equal(await blocked('#attack'),'Stunned')
      assert.equal(await blocked('#common'),null)
      assert.equal(await blocked('.spell.s0'),'Stunned')
      assert.match(await page.getAttribute('.spell.s0','aria-description'),/^Stunned · Rank [0-6] of 6$/)
      assert.match(await page.locator('.spell.s0').evaluate(b=>getComputedStyle(b).filter),/grayscale/)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/control-'+width+'.jpg'})
      if(hasTouch){
        const cdp=await page.context().newCDPSession(page)
        const b=await page.locator('.spell.s0').boundingBox()
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]})
        await page.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Locked 3.0s'))
        if(process.env.CAPTURE)await page.screenshot({path:'.work/control-held-'+width+'.jpg'})
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }
      else{
        await page.keyboard.down('q')
        assert.match(await page.textContent('#castHint'),/Stunned · Locked 3.0s/)
      }
      assert.equal(await page.evaluate(()=>game.player.cd[0]),0)
      await page.evaluate(()=>game.time=12)
      await page.waitForSelector('.spell.s0[data-blocked="Silenced"]')
      assert.equal(await blocked('#attack'),null)
      if(hasTouch){
        await press('#common')
        await page.waitForSelector('.spell.s0:not([data-blocked])')
        await press('.spell.s0')
      }else{
        await page.waitForFunction(()=>document.querySelector('#castHint').textContent.includes('Silenced'))
        await page.evaluate(()=>game.time=14)
        await page.waitForFunction(()=>document.querySelector('#castHint').textContent.includes('Release to cast'))
        await page.keyboard.up('q')
      }
      await page.waitForFunction(()=>game.player.cd[0]>game.time)
      assert.deepEqual(errors,[])
      console.log(width,height,'Control bar, attack availability and skill release OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
