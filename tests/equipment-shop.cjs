const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(){
  const canvas=process.env.CANVAS==='1'
  const browser=canvas?await launch.launchChrome({canvas}):await launch()
  const terrain=canvas?/\/terrain\/battlefield(-low)?\.webp$/:/\/terrain\/scene\.bin$/
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true]]){
      const viewport={width,height}
      const page=await browser.newPage({viewport,hasTouch})
      page.setDefaultTimeout(12000)
      const errors=[],icons=new Set()
      let beforeTerrain
      page.on('request',r=>{
        if(r.url().includes('/assets/items/'))icons.add(r.url())
        if(terrain.test(r.url()))beforeTerrain??=icons.size
      })
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?page.tap(s):page.click(s)
      const inspect=id=>press(`.goods article:has(img[src$="/${id}.png"]) .gearLook`)
      const screenshot=async label=>{
        if(process.env.CAPTURE)await page.screenshot({path:`.work/shop-${browser.browserType().name()}-${width}-${label}.jpg`})
      }
      const checkBounds=async(right,portrait=false)=>{
        const bounds=await page.evaluate(()=>{
          const $=s=>document.querySelector(s)
          const box=s=>$(s).getBoundingClientRect()
          const overflow=[]
          for(const e of document.querySelectorAll('dialog[open],.equipment,.equipment header,.equipment nav,.equipment footer,.inventory,.goods,.gearDetail,.recipeInfo,.gearLook,.equipment article')){
            if(e.clientWidth&&e.scrollWidth>e.clientWidth+1)overflow.push(e.className+' '+e.scrollWidth+'/'+e.clientWidth)
          }
          const {x,y,right,bottom}=box('.equipment')
          const catalog=box('.goods'),nav=box('.equipment nav'),side=box('.gearDetail')
          return {overflow,inside:x>=0&&y>=0&&right<=innerWidth+1&&bottom<=innerHeight+1,
            left:nav.right<=catalog.x+1&&catalog.right<=side.x+1,
            right:side.right<=catalog.x+1&&catalog.right<=nav.x+1,
            portrait:side.width===0&&nav.bottom<=catalog.y+1,
            side:side.height,available:$('.gearDetail .recipeInfo')?.clientHeight}
        })
        assert.deepEqual(bounds.overflow,[])
        assert.ok(bounds.inside&&bounds[portrait?'portrait':right?'right':'left'],JSON.stringify(bounds))
        if(!portrait)assert.ok(bounds.available>90,JSON.stringify(bounds))
      }
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      async function open(first=false){
        await press('#play')
        await page.evaluate(async()=>{
          const {Match}=await import('./game.js'),tick=Match.prototype.tick
          Match.prototype.tick=function(dt){
            if(!window.game){
              window.game=this
              this.wave=Infinity
              this.bot=this.defend=()=>{}
              this.player.gold=10000
            }
            tick.call(this,dt)
          }
        })
        await press('.confirm button')
        await page.waitForSelector('#score b')
        if(first){
          await page.waitForSelector('#quick img')
          assert.ok(beforeTerrain<=12,'Equipment queued ahead of the map '+beforeTerrain)
        }
        if(hasTouch)await press('#shop')
        else await page.keyboard.press('b')
        await page.waitForSelector('.battleShop')
        await page.evaluate(()=>document.fonts.ready)
      }
      await open(true)
      const count=await page.evaluate(async()=>{
        const {items}=await import('./equipment.js')
        await Promise.all([...document.querySelectorAll('.goods img')].map(img=>img.decode()))
        return items.length
      })
      assert.equal(icons.size,count,'opening All must load every catalog icon')
      await checkBounds(false)
      await press('.equipment nav button:has-text("Defense")')
      await inspect(1323)
      assert.equal(await page.locator('.inventory button').count(),0)
      await press('.takeGear')
      await press('.inventory button:first-child')
      assert.ok(await page.isVisible('#sell'))
      await inspect(1335)
      assert.ok(!await page.isVisible('#sell'))
      assert.match(await page.innerText('.gearDetail'),/Component credit/)
      assert.match(await page.innerText('.takeGear'),/1220/)
      await press('.queueGear')
      const item=await page.evaluate(()=>game.player.preorder)
      assert.equal(item,1335)
      await press('#swapShop')
      await checkBounds(true)
      assert.equal(await page.getAttribute('#swapShop','aria-pressed'),'true')
      await screenshot('credit')
      await press('.viewTree')
      assert.ok(await page.isVisible('.recipeTree'))
      await press('#recipeBack')
      await checkBounds(true)
      await press('.takeGear')
      assert.equal(await page.locator('.inventory button').count(),1)
      assert.match(await page.innerText('.gearOwned'),/Sell for/)
      assert.ok(!await page.evaluate(()=>game.player.preorder))
      if(hasTouch){
        await page.setViewportSize({width:320,height:568})
        await checkBounds(true,true)
        assert.ok(!await page.isVisible('#swapShop'))
        await page.setViewportSize({width:600,height:300})
        await checkBounds(true)
        await page.waitForFunction(()=>{
          const grid=document.querySelector('.goods').getBoundingClientRect()
          const item=document.querySelector('.goods .viewing').getBoundingClientRect()
          return item.top>=grid.top-1&&item.bottom<=grid.bottom+1
        })
        await screenshot('compact')
        await page.setViewportSize(viewport)
      }
      await press('#editBuild')
      assert.ok(!await page.isVisible('.gearDetail'))
      // Short landscape screens must keep Back and a row of goods
      // accessible under the live status, even with five-digit gold.
      if(hasTouch){
        await page.setViewportSize({width:440,height:260})
        await page.evaluate(()=>game.player.gold=15000)
        await page.waitForFunction(()=>/^\d{5} gold/.test(document.querySelector('.equipment header strong').textContent))
        assert.ok(await page.evaluate(()=>{
          const dialog=document.querySelector('dialog[open]').getBoundingClientRect()
          return document.querySelector('.goods').clientHeight>=50&&
            [...document.querySelectorAll('.slots button,#resetBuild,#editBuild,#shopPresets,#resume')].every(b=>{
              const r=b.getBoundingClientRect()
              return r.left>=dialog.left&&r.right<=dialog.right&&r.bottom<=dialog.bottom&&
                b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
            })
        }))
      }
      await press('#editBuild')
      if(hasTouch){
        for(const mode of ['compact','detailed','classic']){
          await press('#shopLayout')
          await press('#shopLayouts [data-layout='+mode+']')
          assert.ok(await page.evaluate(()=>document.querySelector('.goods').clientHeight>=50&&
            [...document.querySelectorAll('.shopState,.equipment header,.shopCatalog,.gearDetail')].every(el=>
              el.scrollWidth<=el.clientWidth+1)),mode)
        }
        await page.setViewportSize(viewport)
      }
      await checkBounds(true)
      await press('#resume')
      await page.reload()
      await open()
      await checkBounds(true)
      await press('#swapShop')
      await checkBounds(false)
      assert.deepEqual(errors,[])
      console.log(width,'equipment layouts, inspection, purchase, credit, preorder, sale safety and persistence passed')
      await page.close()
    }
  }finally{await browser.close()}
}
check().catch(error=>{console.error(error);process.exitCode=1})
