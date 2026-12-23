// Abort during both loading phases and verify that retry owns a fresh field.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const checkTerrainCancel=require('./check-terrain-cancel.cjs')
async function run(){
  const browser=await launch()
  try{
    for(const asset of ['terrain/ground.webp','warrior0.json','terrain/scene.bin']){
      const page=await browser.newPage({viewport:{width:980,height:580}})
      page.setDefaultTimeout(15000)
      // Count only the match's own map requests, not hero selection's.
      await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}))
      const errors=[]
      page.on('pageerror',err=>errors.push(err.message))
      page.on('console',msg=>{if(msg.type()==='error'&&/ReferenceError|TypeError/.test(msg.text()))errors.push(msg.text())})
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.evaluate(()=>{
        window.releases=0
        // Three installs dispose as an instance method. Count the canvas
        // context listener removals, including failures before the first draw.
        const remove=HTMLCanvasElement.prototype.removeEventListener
        HTMLCanvasElement.prototype.removeEventListener=function(type,...args){
          if(this.id==='world'&&type==='webglcontextlost')releases++
          return remove.call(this,type,...args)
        }
      })
      await page.click('#play')
      if(asset==='terrain/scene.bin'){
        // The layout is enough to select material textures. A stalled
        // mesh transfer must not hold up all of those requests.
        const material=page.waitForRequest(/\/terrain\/[a-f0-9]{16}\.webp$/)
        await checkTerrainCancel(page,'scene.bin',
          ()=>page.click('.confirm button'),async()=>{
            await material
            await page.click('.loading header button')
          })
        await page.waitForSelector('.confirm button')
        assert.equal(await page.evaluate(()=>releases),1)
        await page.click('.confirm button')
        await page.waitForSelector('#score b')
        assert.equal(await page.evaluate(()=>releases),1)
        assert.deepEqual(errors,[])
        await page.close()
        console.log(asset,'abort and reopen OK')
        continue
      }
      let release,attempts=0
      const wait=new Promise(resolve=>release=resolve)
      const filter='**/assets/'+asset
      await page.route(filter,async route=>{
        attempts++
        if(attempts===1)await wait
        if(attempts<=2)return route.fulfill({status:503,body:'Unavailable'})
        await route.continue()
      })
      const request=page.waitForRequest(filter)
      await page.click('.confirm button')
      await request
      await page.click('.loading header button')
      await page.waitForSelector('.confirm button')
      const abandoned=await page.evaluate(()=>releases)
      const response=page.waitForResponse(filter)
      release()
      await response
      assert.equal(abandoned,1,'leaving must dispose even while a file is pending')
      await page.click('.confirm button')
      await page.waitForSelector('.loading footer button')
      assert.equal(await page.locator('[data-layer=ground]').count(),0)
      assert.equal(await page.evaluate(()=>releases),2)
      await page.click('.loading footer button')
      await page.waitForSelector('#score b')
      assert.equal(await page.locator('[data-layer=ground]').count(),1)
      assert.equal(await page.evaluate(()=>releases),2)
      assert.equal(attempts,3)
      assert.deepEqual(errors,[])
      await page.close()
      console.log(asset,'cancel, error, retry OK')
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
