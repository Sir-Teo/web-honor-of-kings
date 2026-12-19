const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.waitForSelector('.stage canvas')
      let release
      const gate=new Promise(resolve=>release=resolve)
      await p.route('**/142-idle.json',async route=>{await gate;await route.continue()})
      const pending=p.waitForResponse('**/142-idle.json')
      await press('.roster button:has-text("Angela")')
      await p.waitForFunction(()=>{
        const img=document.querySelector('.stage[aria-busy=true] img[alt="Angela"]')
        return img?.naturalWidth&&getComputedStyle(img).opacity==='1'
      })
      if(process.env.CAPTURE)await p.screenshot({path:'.work/draft-loading'+width+'.jpg'})
      await press('.roster button:has-text("Hou Yi")')
      await p.waitForSelector('.stage[aria-busy=false] canvas')
      await p.evaluate(()=>{
        window.changes=0
        new MutationObserver(()=>changes++).observe(document.querySelector('.stage'),{childList:true})
      })
      release()
      await (await pending).finished()
      await p.waitForTimeout(300)
      assert.equal(await p.evaluate(()=>changes),0)
      assert.equal(await p.textContent('.bio h1'),'Hou Yi')
      await press('.roster button:has-text("Angela")')
      await p.waitForSelector('.stage[aria-busy=false] canvas')
      assert.equal(await p.textContent('.bio h1'),'Angela')
      assert.deepEqual(errors,[])
      console.log(width,'delayed draft art, superseded preview and reselect OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
