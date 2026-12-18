// Run against a local static server with Playwright and Chrome installed.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4180/'
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [n,width,height] of [[0,1280,720],[1,390,844],[2,844,390],[3,320,568],[4,768,1024],[5,1024,768],[6,375,812]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(!r.ok())errors.push(r.status()+' '+r.url())})
      p.setDefaultTimeout(6000)
      await p.goto(url)
      const hero=p.locator('.roster button').nth(n)
      await hero.tap()
      const name=await hero.textContent()
      assert.equal(await p.locator('.bio h1').textContent(),name)
      for(const skill of await p.locator('.skills button').all())await skill.tap()
      await p.tap('.confirm button')
      await p.waitForSelector('.loading',{state:'detached'})
      await p.waitForSelector('#score b')
      const cdp=await p.context().newCDPSession(p)
      async function center(selector,id){
        const b=await p.locator(selector).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id}
      }
      const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const stick=await center('#stick',1),skill=await center('.s0',2)
      await touch('touchStart',[stick])
      stick.y-=35
      await touch('touchMove',[stick])
      await touch('touchStart',[stick,skill])
      skill.y-=38
      await touch('touchMove',[stick,skill])
      assert.match(await p.locator('#stick img').evaluate(el=>el.style.transform),/translate/)
      await touch('touchEnd',[])
      await p.waitForSelector('.s0.cool')
      await p.tap('#shop')
      await p.tap('[data-buy="1"]')
      assert.match(await p.locator('dialog p').textContent(),/Iron Sword/)
      await p.tap('#resume')
      await p.tap('#score')
      assert.equal(await p.locator('.board>div').count(),10)
      assert.match(await p.locator(".board .you").textContent(),/gold.*0 . 0 . 0.*dmg/s)
      await p.tap('#resume')
      await p.setViewportSize({width:height,height:width})
      await p.tap('#pause')
      await p.tap('#replay')
      await p.waitForSelector('.loading',{state:'detached'})
      await p.tap('#pause')
      await p.tap('#leave')
      await p.waitForSelector('.roster')
      assert.deepEqual(errors,[])
      console.log(name,width,height,'OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
