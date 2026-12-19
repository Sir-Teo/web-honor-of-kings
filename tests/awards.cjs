const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[568,320,true],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {recordMatch}=await import('./history.js')
        const g=new Match(heroes[0]),u=g.player
        for(const v of g.heroes.slice(5)){
          g.time++
          g.hurt(u,v,1e6)
        }
        for(const tower of g.defenses.filter(t=>t.team&&t.lane===1).reverse())g.hurt(u,tower,1e6)
        g.hurt(u,g.bases[1],1e6)
        Object.assign(u,{bag:[0,1,2,3,4,5],taken:2000,assists:4})
        recordMatch(g)
      })
      await p.reload()
      await press('#history')
      await press('.matchRow')
      await p.waitForFunction(()=>document.querySelectorAll('.you .honors img').length===7&&
        [...document.querySelectorAll('.honors img')].every(i=>i.naturalWidth))
      const fits=selector=>p.evaluate(s=>[...document.querySelectorAll(s)].every(el=>el.scrollWidth<=el.clientWidth+1),selector)
      assert.ok(await fits('.boards,.board,.boardLoadout,.honors,.gear'))
      assert.equal(await p.locator('.you .gear img').count(),6)
      await press('.board:last-child .mvp')
      assert.match(await p.innerText('.matchAwards'),/Losing team/)
      assert.equal(await p.locator('.matchAwards img[src$="award-defeat.png"]').count(),1)
      await press('.heroReport [aria-label="Close hero report"]')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/honors'+width+'.jpg'})
      await press('.you .honors img[alt="Penta Kill"]')
      await p.waitForSelector('.heroReport .matchAwards')
      assert.equal(await p.locator('.matchAwards .won').count(),6)
      assert.match(await p.innerText('.matchAwards'),/Winning team/)
      assert.match(await p.innerText('.matchAwards'),/Penta Kill\s*00:05/)
      assert.ok(await fits('.heroReport,.heroReport nav,.matchAwards,.matchAwards table'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/medals'+width+'.jpg'})
      if(hasTouch)await press('.heroReport [aria-label="Next hero"]')
      else await p.keyboard.press('ArrowRight')
      assert.match(await p.innerText('.matchAwards'),/No awards/)
      await press('.heroReport [aria-label="Close hero report"]')
      await press('.you .gear img[data-slot="1"]')
      await p.waitForSelector('.heroReport .matchEquipment')
      await press('.heroReport nav button:text-is("Awards")')
      await p.waitForSelector('.matchAwards')
      assert.deepEqual(errors,[])
      console.log(width,height,'saved awards, team comparison, hero navigation and equipment passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
