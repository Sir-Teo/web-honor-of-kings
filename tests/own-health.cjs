const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height] of [[740,320],[320,568],[568,320]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(webgl?60000:25000)
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.autoBuy=g.settings.autoAttack=false
            g.time=60
            Object.assign(p,{x:47,y:50,hp:3000,max:3000,shield:100,shieldUntil:65})
            Object.assign(g.heroes[1],{x:14,y:86})
            window.allyPoint=()=>{
              const {x,y}=view.cameraCenter(),u=g.heroes[1]
              return view.cameraSpan.project(u.x-x,u.y-y)
            }
            window.advance=()=>frame(last+200)
          }`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.tap('#play')
      await page.tap('.roster button:has-text("Angela")')
      await page.tap('.confirm button')
      await page.waitForFunction(()=>!!window.advance)
      const send=await require('./send-touch.cjs')(page)
      const point=async(selector,id,x=.5,y=.5)=>{
        const box=await page.locator(selector).boundingBox()
        return {id,x:box.x+x*box.width,y:box.y+y*box.height}
      }
      const step=(damage=0)=>page.evaluate(damage=>{
        const {player:u,input}=game
        if(damage)game.hurt(game.heroes[5],u,damage,false,true)
        advance()
        return {hp:u.hp,x:u.x,move:input.move.x,watching:input.camera===game.heroes[1],
          pan:!!input.camera,remote:Math.hypot(game.audioView.x-u.x,game.audioView.y-u.y)>25}
      },damage)
      const self=page.locator('#selfHealth'),peek=page.locator('#allyPeek')
      async function readout(){
        assert.ok(await self.isVisible(),width+' off-camera health')
        const issues=await self.evaluate(el=>{
          const r=el.getBoundingClientRect(),issues=[]
          if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||
            el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)issues.push('bounds')
          if(getComputedStyle(el).pointerEvents!=='none')issues.push('captures input')
          const controls='#allyPeek,#allies button,#mini,#expandMap,#pause,#score,#shop,#quick,#quickAlt,#quickPlan,#stick,#combat button,#quickSignals button,#directSignals button'
          for(const other of document.querySelectorAll(controls)){
            if(getComputedStyle(other).visibility==='hidden')continue
            const b=other.getBoundingClientRect()
            if(b.width&&b.height&&r.left<b.right&&b.left<r.right&&r.top<b.bottom&&b.top<r.bottom)
              issues.push(other.id||other.className||other.parentElement.id)
          }
          return issues
        })
        assert.deepEqual(issues,[],width+' self health placement')
        return (await self.innerText()).replace(/\s+/g,' ')
      }
      await step()
      assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      assert.ok(await self.isHidden())
      const origin=await point('#stick',1),thumb={...origin,x:origin.x+33}
      await send('touchStart',origin)
      await send('touchMove',thumb)
      const ally=await point('#allies button:first-child',2)
      await send('touchStart',thumb,ally)
      const held=await step()
      assert.ok(held.watching&&held.remote&&held.move>.9)
      const box=await peek.boundingBox()
      assert.ok(box)
      // The first contact costs only shield. The next spends the remaining
      // shield and takes exactly 900 HP while both fingers stay down.
      assert.equal((await step(60)).hp,3000)
      const guarded=await readout()
      assert.match(guarded,/You 100%/)
      assert.doesNotMatch(guarded,/Hit/)
      const hit=await step(940)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/own-health-'+(webgl?'3d-':'')+width+'.png'})
      assert.ok(hit.watching&&hit.remote&&hit.move>.9&&hit.x>held.x)
      assert.equal(hit.hp,2100)
      const text=await readout()
      assert.match(text,/You 70%/)
      assert.match(text,/Hit −900/)
      assert.match(await peek.innerText(),/100% HP/)
      assert.deepEqual(await peek.boundingBox(),box)
      // At the south edge, the old follow position put the ally behind
      // the bottom controls even though the portrait stayed in view.
      const [x,y]=await page.evaluate(()=>allyPoint())
      assert.ok(x>0&&x<width&&y>0&&y<height*.67,JSON.stringify({width,height,x,y}))
      assert.equal(await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest('button'),[x,y]),false)
      await send('touchEnd',ally)
      const back=await step()
      assert.ok(!back.pan&&!back.remote&&back.move>.9&&back.x>hit.x)
      assert.ok(await self.isHidden()&&await peek.isHidden())
      await send('touchEnd',thumb)

      const map=await point('#mini',3,.85,.15)
      await send('touchStart',map)
      const distant=await step()
      assert.ok(distant.pan&&distant.remote&&!distant.move)
      assert.match(await readout(),/You 70%/)
      // Each frame advances 200 ms. Three have elapsed since the hit.
      await page.evaluate(()=>{for(let i=0;i<6;i++)advance()})
      assert.match(await readout(),/Hit −900/)
      assert.ok((await step()).remote)
      const cleared=await readout()
      assert.match(cleared,/2100 HP/)
      assert.doesNotMatch(cleared,/Hit/)
      const death=await step(1e6)
      assert.ok(!death.hp&&!death.pan)
      assert.ok(await self.isHidden())
      await send('touchEnd',map)
      assert.deepEqual(errors,[])
      console.log(width,height,webgl?'WebGL':'Canvas','Off-camera health, shield, hit, steering, return and death OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
