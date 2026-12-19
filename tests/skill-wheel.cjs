const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[1280,720],[320,568],[740,320],[390,844]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const scope='[name=wheelHero]',mode='[name=skillWheel]',range='[name=skillRadius]'
      const saved=()=>p.evaluate(()=>localStorage.getItem('hok.preferences'))
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const before=await saved()
      await press('#settings')
      await p.selectOption(scope,'152')
      await p.selectOption(mode,'precise')
      await press('form.settings > [type=button]')
      assert.equal(await saved(),before)
      await press('#settings')
      await p.selectOption(mode,'quick')
      await p.selectOption(scope,'152')
      assert.equal(await p.inputValue(mode),'inherit')
      await p.selectOption(mode,'custom')
      await p.locator(range).press('End')
      await p.locator(range).press('ArrowLeft')
      assert.match(await p.innerText('.aimSample output'),/174%/)
      await press('form.settings .gold')
      const config=JSON.parse(await saved())
      assert.equal(config.skillWheel,'quick')
      assert.deepEqual(config.aimByHero[152],{mode:'custom',radius:174})
      await p.reload()
      await press('#play')
      await press('.roster button:nth-child(10)')
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const checkWheel=async multiplier=>{
        if(!hasTouch)return
        const b=await p.locator('.spell.s0').boundingBox()
        const cdp=await p.context().newCDPSession(p)
        const touch=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dy==null?[]:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2+dy}]})
        await touch('touchStart',0)
        await touch('touchMove',-24)
        await p.waitForSelector('#skillWheel:visible')
        const actual=(await p.locator('#skillWheel').boundingBox()).width/2
        const expected=await p.locator('.spell.s0').evaluate((el,m)=>el.clientWidth*m,multiplier)
        assert.ok(Math.abs(actual-expected)<.1)
        await touch('touchCancel')
        await cdp.detach()
      }
      await checkWheel(1.74)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      assert.equal(await p.inputValue(scope),'152')
      assert.equal(await p.inputValue(range),'174')
      await p.locator('.wheelSettings').evaluate(el=>el.scrollIntoView({block:'center'}))
      assert.ok(await p.evaluate(()=>['.liveSettings','.wheelSettings','.aimSample'].every(s=>{
        const el=document.querySelector(s)
        return el.scrollWidth<=el.clientWidth+1
      })))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/wheelSettings'+width+'.jpg'})
      const slider=await p.locator(range).boundingBox()
      await p[hasTouch?'touchscreen':'mouse'][hasTouch?'tap':'click'](slider.x+slider.width*.3,slider.y+slider.height*.5)
      assert.ok(JSON.parse(await saved()).aimByHero[152].radius<110)
      await p.selectOption(mode,'inherit')
      assert.deepEqual(JSON.parse(await saved()).aimByHero,{})
      await press('#resume')
      await checkWheel(.78)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'Wheel settings, inheritance, persistence and input OK')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
