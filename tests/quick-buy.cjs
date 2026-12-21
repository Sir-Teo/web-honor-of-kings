const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4180/'
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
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
      await press('.confirm button')
      await p.waitForSelector('#quick')
      assert.match(await p.getAttribute('#quick','aria-label'),/Iron Sword for 275/)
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
        await touch('touchEnd',[buy])
        await p.waitForSelector('#quick',{state:'hidden'})
        assert.match(await p.locator('#stick img').evaluate(el=>el.style.transform),/translate/)
        await touch('touchEnd',[])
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
