// Keep an actual minimap pointer down as a life ends or starts. Clearing
// the camera alone won't stop a later move from the same pointer.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(12000)
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.autoAdvance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.autoAttack=g.settings.autoBuy=false
            p.gold=10000
            window.autoAdvance=steps=>{
              while(steps>0){
                const batch=Math.min(steps,8)
                frame(last+batch*1000/tickRate)
                steps-=batch
              }
              const {x,y}=g.audioView
              return {x,y,pan:!!g.input.camera,alive:!!p.hp,reviving:!!p.sanctuary}
            }
          }`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>touch?page.tap(s):page.click(s)
      await press('#play')
      await press('.confirm button')
      await page.waitForSelector('#score time')
      const advance=(n=1)=>page.evaluate(n=>autoAdvance(n),n)
      const cdp=touch&&await page.context().newCDPSession(page)
      const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const lift=()=>touch?send('touchEnd'):page.mouse.up()
      async function point(x,y){
        const b=await page.locator('#mini').boundingBox()
        return {id:1,x:b.x+b.width*x,y:b.y+b.height*y}
      }
      async function hold(){
        const p=await point(.72,.28)
        if(touch)await send('touchStart',p)
        else{await page.mouse.move(p.x,p.y);await page.mouse.down()}
        const view=await advance()
        assert.ok(view.pan&&view.x>60&&view.y<40,'fresh minimap press must pan the view')
      }
      async function checkReturn(steps,expected,label){
        assert.deepEqual(await advance(steps),expected,label)
        const p=await point(.3,.7)
        if(touch)await send('touchMove',p)
        else await page.mouse.move(p.x,p.y)
        assert.deepEqual(await advance(),expected,label+' · old drag resumed')
        await lift()
      }

      // Use the actual camera bounds at spawn and the portrait offset at mid.
      const home=await advance(2)
      await page.evaluate(()=>{Object.assign(game.player,{x:50,y:50})})
      const mid=await advance(2)
      assert.ok(!mid.pan&&mid.alive&&mid.x===50&&home.x<mid.x)
      for(const sanctuary of [true,false]){
        if(sanctuary)assert.ok(await page.evaluate(async()=>{
          const {purchase,indexOf}=await import('./equipment.js')
          return !!purchase(game.player,indexOf(1337))
        }))
        await hold()
        await page.evaluate(()=>{game.hurt(game.heroes[5],game.player,1e6,false,true)})
        await checkReturn(1,{...mid,alive:false,reviving:sanctuary},'defeat')
        // A new pan during the countdown is allowed. Cross the deadline
        // inside one batch, while the second pointer is still held.
        const remaining=await page.evaluate(()=>Math.round((game.player.deadUntil-game.time)*30))
        await advance(remaining-3)
        await hold()
        await checkReturn(3,sanctuary?mid:home,sanctuary?'in-place revival':'fountain respawn')
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'held minimap drag released at defeat, revival and respawn')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
