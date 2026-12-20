const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[844,390],[740,320],[390,844],[320,568]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      p.setDefaultTimeout(10000)
      const errors=[],images=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{
        if(r.ok()&&r.url().includes('/assets/select-'))images.push(r.url().split('/').pop())
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      const skills=p.locator('.bio .skills button')
      await p.waitForSelector('.bio .skills [aria-pressed=true]')
      if(touch)await skills.nth(1).tap()
      else await p.keyboard.press('e')
      await p.waitForSelector('.bio .skills button:nth-child(2)[aria-pressed=true]')
      const ring=await skills.evaluateAll(buttons=>buttons.map(b=>{
        const {x,y,width,height}=b.getBoundingClientRect()
        const style=getComputedStyle(b,'::before')
        return [b.contains(document.elementFromPoint(x+width/2,y+height/2)),
          style.backgroundImage.includes('select-active.png'),style.pointerEvents]
      }))
      ring.forEach((entry,i)=>assert.deepEqual(entry,[true,i===1,'none']))
      for(const s of ['.draft .confirm button','.draft .help','.draft .browse','#loadoutPick']){
        assert.ok(await p.locator(s).evaluate(b=>{
          const {x,y,width,height}=b.getBoundingClientRect()
          return x>=0&&x+width<=innerWidth&&y>=0&&y+height<=innerHeight&&
            b.contains(document.elementFromPoint(x+width/2,y+height/2))
        }),s+' '+width)
      }
      await p.waitForLoadState('networkidle')
      if(process.env.CAPTURE)await p.screenshot({path:`.work/selection-art${width}.jpg`})
      for(const key of ['active','skill','confirm','down','help','setup'])
        assert.ok(images.includes('select-'+key+'.png'),key+' '+width)
      await press('.draft .help')
      await p.waitForSelector('dialog[open]')
      assert.deepEqual(errors,[])
      console.log(width,'passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
