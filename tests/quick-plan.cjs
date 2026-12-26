const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height,layout,practice=false){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  page.setDefaultTimeout(25000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?page.tap(s):page.click(s)
  const shot=name=>process.env.CAPTURE&&page.screenshot({path:'.work/quick-plan-'+name+'-'+width+'.png'})
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press(practice?'#solo':'#play')
    await press('.roster button:has-text("Arthur")')
    if(practice){
      await press('#practice')
      await press('.opponents [value="109"]')
    }
    await page.evaluate(async layout=>{
      const {Match}=await import('./game.js')
      const {editMatchBuild}=await import('./loadouts.js')
      const {purchase,indexOf,preorder}=await import('./equipment.js')
      const tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.game)return
        window.game=this
        window.u=this.player
        this.bot=this.defend=()=>{}
        this.wave=Infinity
        this.time=29
        Object.assign(this.settings,{shopLayout:layout,autoBuy:false,autoAttack:false})
        window.plan=ids=>editMatchBuild(u,this.settings,ids)
        window.step=n=>{while(n-->0)tick.call(this,1/30)}
        window.buy=id=>purchase(u,indexOf(id))
        window.order=id=>preorder(u,id)
        plan([1121,1311,1212,1425,1333,1122])
        Object.assign(u,{gold:100.5,x:49,y:51})
      }
    },layout)
    await press(practice?'.practicePicker .gold':'.confirm button')
    const next=page.locator('#quickPlan'),offer=page.locator('#quick')
    const waitFor=async text=>{
      await page.waitForSelector('#quickPlan[aria-label*="'+text+'"]')
      assert.ok(await offer.isHidden())
      assert.ok(await next.evaluate(b=>{
        const r=b.getBoundingClientRect(),shop=document.querySelector('#shop').getBoundingClientRect()
        return b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1&&r.left>=shop.right&&
          r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.width>=40&&r.height>=40&&
          document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b
      }),'the recipe button fits and can be tapped')
    }
    const inspect=async(name,key=false)=>{
      if(key)await page.keyboard.press('Shift+b')
      else await press('#quickPlan')
      await page.waitForSelector('#recipeBack')
      assert.ok((await page.innerText('.goods .recipeInfo')).includes(name))
      assert.equal(await page.isVisible('.equipment header time'),!practice)
    }
    await waitFor('Iron Sword · Need 175 gold')
    await shot('saving')
    if(!touch){
      await page.keyboard.press('v')
      assert.equal(await page.evaluate(()=>u.gold),100.5)
    }
    await inspect('Iron Sword',!touch)
    assert.ok(await page.isDisabled('#buyPart'))
    assert.equal(await page.evaluate(()=>u.bag.length),0)
    await shot('recipe')
    await press('#recipeBack')
    assert.ok(await page.evaluate(()=>{
      const b=document.activeElement,r=b.getBoundingClientRect()
      return b.matches('[data-recipe],[data-look]')&&r.width>0&&r.bottom<=innerHeight
    }))
    await press('#resume')
    if(practice)return console.log(width,height,layout,'practice recipe passed')
    const toggle=async()=>{
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      await press('[name=showNextItem]')
      await press('#resume')
    }
    await toggle()
    await next.waitFor({state:'hidden'})
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).showNextItem),false)
    await page.evaluate(()=>u.gold=275)
    await offer.waitFor()
    await page.evaluate(()=>u.gold=100.5)
    await offer.waitFor({state:'hidden'})
    assert.ok(await next.isHidden())
    await toggle()
    await waitFor('Need 175 gold')
    await page.evaluate(()=>u.gold=272.5)
    await waitFor('Need 3 gold')
    const box=await next.boundingBox(),point={id:1,x:box.x+16,y:box.y+box.height/2}
    const send=touch&&await sendTouch(page)
    const hold=async()=>{
      if(touch)await send('touchStart',point)
      else{await page.mouse.move(point.x,point.y);await page.mouse.down()}
    }
    const lift=()=>touch?send('touchEnd'):page.mouse.up()
    // A different recipe can have the same first component and price.
    await hold()
    await page.evaluate(()=>order(1124))
    await waitFor('Builds into Meteor')
    await lift()
    assert.equal(await page.locator('dialog[open]').count(),0)
    await page.evaluate(()=>order(null))
    await waitFor('Builds into Storm Sword')
    await hold()
    await page.evaluate(()=>step(30))
    await offer.waitFor()
    await lift()
    assert.deepEqual(await page.evaluate(()=>[u.gold,u.bag.length,!!document.querySelector('dialog[open]')]),[275.5,0,false])
    assert.ok(await next.isHidden())
    if(!touch){
      await inspect('Iron Sword',true)
      assert.ok(await page.isEnabled('#buyPart'))
      await press('#resume')
      await page.keyboard.press('v')
    }else await press('#quick')
    await waitFor('Iron Sword · Need 275 gold')
    await page.evaluate(()=>u.gold=275)
    await offer.waitFor()
    await press('#quick')
    await waitFor('Storm Sword · Need 300 gold')
    await page.evaluate(()=>{u.gold=227;order(1121)})
    await waitFor('Storm Sword · Need 73 gold')
    await page.waitForSelector('#quickPlan.ordered')
    await shot('upgrade')
    await inspect('Storm Sword')
    assert.match(await page.innerText('.goods .recipeInfo'),/Component credit · 550 gold/)
    assert.equal(await page.innerText('#preorder'),'Cancel order')
    await press('#resume')
    await page.evaluate(()=>{
      order(null)
      u.gold=5000
      for(let i=0;i<4;i++)if(!buy(1212))throw Error('cannot fill inventory')
      plan(Array(6).fill(1311))
      u.gold=300
    })
    await waitFor('Ruby · Inventory full')
    await shot('full')
    await inspect('Ruby')
    assert.equal(await page.innerText('#buyPart'),'Replace…')
    await press('#resume')
    await page.evaluate(()=>plan([1111,1111,1212,1212,1212,1212]))
    await next.waitFor({state:'hidden'})
    assert.ok(await offer.isHidden())
    assert.equal(await page.evaluate(()=>u.buildLog.length),6)
    console.log(width,height,layout,'recipe, income during press, credit, full bag and complete build passed')
  }catch(error){
    console.log(width,layout,errors,await page.locator('#purchaseArea').evaluateAll(a=>a.map(el=>el.innerText)))
    await shot('error')
    throw error
  }finally{
    await page.close()
    assert.deepEqual(errors,[])
  }
}
;(async()=>{
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const args of [[1280,720,'detailed'],[320,568,'classic'],[740,320,'compact'],[390,844,'classic',true]]){
      await check(browser,...args)
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
