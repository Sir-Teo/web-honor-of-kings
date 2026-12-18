const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({hasTouch:true})
    page.setDefaultTimeout(6500)
    await page.addInitScript(()=>{
      window.played=[];window.stopped=0
      const p=AudioBufferSourceNode.prototype,start=p.start,stop=p.stop
      p.start=function(...args){window.played.push(this.buffer.duration);return start.apply(this,args)}
      p.stop=function(...args){window.stopped++;return stop.apply(this,args)}
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#play')
    await page.waitForFunction(()=>played.length>0)
    await page.tap('.back')
    await page.waitForFunction(()=>stopped>0)
    await page.tap('#settings')
    await page.uncheck('[name=sound]')
    await page.tap('.settings .gold')
    await page.reload()
    await page.tap('#play')
    await page.locator('.roster button').nth(1).tap()
    await page.waitForSelector('.stage canvas')
    assert.deepEqual(await page.evaluate(()=>played),[])
    await page.tap('.back')
    await page.tap('#settings')
    assert.equal(await page.isChecked('[name=sound]'),false)
    await page.check('[name=sound]')
    await page.tap('.settings .gold')
    await page.tap('#play')
    await page.tap('.confirm button')
    await page.waitForSelector('#score b')
    await page.tap('.spell.s0')
    await page.waitForFunction(()=>played.some(d=>Math.abs(d-1.85)<.02))
    const before=await page.evaluate(()=>stopped)
    await page.tap('#pause')
    assert.ok(await page.evaluate(()=>stopped)>before)
    console.log('Playback, stop, saved mute and Angela skill audio OK')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
