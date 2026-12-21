const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[568,320],[320,568],[390,844],[844,390]]){
      const hasTouch=width<1000,p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const start=async()=>{
        await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
        await press('#play')
        await press('.roster button:has-text("Angela")')
        await p.waitForSelector('#heroCards')
      }
      const use='.cardPicker footer button',third='[data-card="3014208"]'
      await start()
      if(process.env.CAPTURE)await p.screenshot({path:'.work/cards-select'+width+'.jpg'})
      if(hasTouch)await press('#heroCards')
      else await p.keyboard.press('u')
      await p.waitForSelector(third)
      await p.waitForFunction(()=>[...document.querySelectorAll('.cardOptions img')].every(i=>i.naturalWidth))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/cards-'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.cardPicker button')].every(b=>{
        const {left,top,right,bottom}=b.getBoundingClientRect()
        return left>=0&&top>=0&&right<=innerWidth&&bottom<=innerHeight
      })),width+' clipped controls')
      await press(third)
      await press('.cardPicker header button')
      assert.equal(await p.evaluate(()=>localStorage.getItem('hok.card.142')),null)
      await press('#heroCards')
      if(hasTouch){await press(third);await press(use)}
      else{await p.keyboard.press('ArrowLeft');await p.keyboard.press('Enter')}
      await start()
      await press('#heroCards')
      assert.equal(await p.getAttribute(third,'aria-pressed'),'true')
      const xiao='.cardPicker nav [aria-label="Xiao Qiao"]'
      await press(xiao)
      await p.waitForSelector('.cardPicker [data-card="0"] canvas')
      await press('[data-card="3010604"]')
      await press(use)
      await press('#heroCards')
      assert.equal(await p.getAttribute(third,'aria-pressed'),'true')
      await press(xiao)
      await p.waitForSelector('.cardPicker [data-card="0"] canvas')
      await press('[data-card="0"]')
      await press(use)
      assert.equal(await p.evaluate(()=>localStorage.getItem('hok.card.106')),null)
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
