const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4180/'
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(url)
      await press('#equipment')
      await press('#editBuild')
      await press('[data-gear="1111"]')
      await p.selectOption('.build select','142')
      assert.match(await p.locator('.slots button').first().getAttribute('aria-label'),/Arcane Boots/)
      await p.reload()
      await press('#play')
      // Record warmups even when the build editor already cached the image.
      await p.evaluate(()=>{
        window.openingIcons=[]
        window.warmed=new Set()
        const proto=HTMLImageElement.prototype
        const src=Object.getOwnPropertyDescriptor(proto,'src')
        Object.defineProperty(proto,'src',{...src,set(value){
          if(this.fetchPriority==='low'&&!document.querySelector('#score b'))warmed.add(this)
          // The battlefield also uses an item icon for the revive marker.
          if(this.fetchPriority==='low'&&value.startsWith('assets/items/')&&!document.querySelector('#score b')){
            openingIcons.push(value)
          }
          src.set.call(this,value)
        }})
      })
      await press('.confirm button')
      await p.waitForSelector('#quick')
      assert.match(await p.getAttribute('#quick','aria-label'),/Iron Sword for 275/)
      const offers=await p.locator('#purchaseArea button:not([hidden]) img').evaluateAll(images=>
        images.map(img=>img.getAttribute('src')))
      assert.ok(offers.length>0)
      assert.deepEqual(await p.evaluate(()=>openingIcons),offers)
      // The button must reuse the loaded node. A fresh image pointing at
      // the same URL can still be blank when the first battle frame paints.
      const opening=p.locator('#quick img'+(hasTouch?',#directSignals img,#shareSkill img':''))
      assert.equal(await opening.count(),hasTouch?5:1)
      assert.ok(await opening.evaluateAll(list=>list.every(img=>warmed.has(img))))
      await opening.evaluateAll(list=>Promise.all(list.map(img=>img.decode())))
      if(hasTouch){
        const cdp=await p.context().newCDPSession(p)
        const center=async(selector,id)=>{
          const b=await p.locator(selector).boundingBox()
          return {x:b.x+b.width/2,y:b.y+b.height/2,id}
        }
        const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const stick=await center('#stick',1),buy=await center('#quick',2)
        await touch('touchStart',[stick])
        stick.y-=28
        await touch('touchMove',[stick])
        await touch('touchStart',[stick,buy])
        await touch('touchMove',[stick,{...buy,x:buy.x+30}])
        await touch('touchMove',[stick,buy])
        await touch('touchEnd',[buy])
        assert.match(await p.getAttribute('#quick','aria-label'),/Iron Sword for 275/)
        assert.ok(await p.isVisible('#quick'))
        await touch('touchStart',[stick,buy])
        const area=p.locator('#purchaseArea'),before=await area.boundingBox()
        await p.setViewportSize({width,height:height+96})
        await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
        assert.deepEqual(await area.boundingBox(),before)
        assert.deepEqual(await center('#quick',2),buy)
        // A real resize may take longer than the inspection deadline.
        // Complete the hold deliberately. quick-input.cjs covers a short
        // tap across a toolbar change with the input clock frozen.
        await p.waitForSelector('#quickInfo')
        assert.match(await p.innerText('#quickInfo'),/Iron Sword/)
        await touch('touchEnd',[buy])
        assert.ok(await p.isHidden('#quickInfo'))
        assert.ok(await area.evaluate(el=>!el.style.position))
        assert.match(await p.getAttribute('#quick','aria-label'),/Iron Sword for 275/)
        const fresh=await center('#quick',2)
        await touch('touchStart',[stick,fresh])
        await touch('touchEnd',[fresh])
        await p.waitForSelector('#quick',{state:'hidden'})
        assert.match(await p.locator('#stick img').evaluate(el=>el.style.transform),/translate/)
        await touch('touchEnd',[])
        await p.setViewportSize({width,height})
        await press('#shop')
      }else{
        await p.keyboard.down('w')
        await p.keyboard.press('v')
        await p.keyboard.up('w')
        await p.keyboard.press('b')
      }
      await p.waitForSelector('.inventory button')
      assert.equal(await p.locator('.inventory button').count(),1)
      assert.equal(await p.getAttribute('.inventory button','aria-label'),'Iron Sword')
      await press('#editBuild')
      await press('#resetBuild')
      assert.match(await p.locator('.slots button').first().getAttribute('aria-label'),/Resistance Boots/)
      await press('#resume')
      assert.deepEqual(errors,[])
      console.log(width,height,'OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
