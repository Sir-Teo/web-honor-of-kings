const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const cast={105:'Lian Po',117:'Wuyan',123:'Lu Bu',142:'Angela',169:'Hou Yi',193:'Kaizer'}
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[],shows=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
        if(r.url().endsWith('-show.json'))shows.push(r.url())
      })
      p.setDefaultTimeout(8000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      for(const [id,name] of Object.entries(cast)){
        const loaded=p.waitForResponse(r=>r.url().endsWith('/'+id+'-show.json'))
        await press('.roster button:has-text("'+name+'")')
        await loaded
        await p.waitForSelector('.stage canvas')
        await p.waitForTimeout(process.env.CAPTURE?1200:200)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/entry'+id+'-'+width+'.jpg'})
        const skill=p.waitForResponse(r=>r.url().endsWith('/'+id+'-spell1.json'))
        if(hasTouch)await press('.skills button:first-child')
        else await p.keyboard.press('q')
        await skill
        assert.equal(await p.textContent('.bio h1'),name)
      }
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.reload()
      await press('#play')
      await press('.roster button:has-text("Angela")')
      await p.waitForSelector('.stage canvas')
      await p.waitForTimeout(350)
      assert.equal(shows.length,6)
      assert.deepEqual(errors,[])
      console.log(width,height,'Six entrances, skill interrupts and reduced motion OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
