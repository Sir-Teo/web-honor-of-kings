// Measure real draw timestamps alongside the live simulation. Leave the
// scheduler, bots, recording, terrain and renderer on their normal paths.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function measure(page,touch){
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  const press=s=>touch?page.tap(s):page.click(s)
  await press('#play')
  await press('.roster button:has-text("Luban No.7")')
  await page.evaluate(async()=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    Match.prototype.tick=function(dt){
      const result=tick.call(this,dt)
      window.matchSeconds=this.time
      return result
    }
  })
  await press('.confirm button')
  await page.waitForFunction(()=>window.matchSeconds>=1)
  const sample=await page.evaluate(async()=>{
    const {tickRate}=await import('./match-clock.js')
    return new Promise(resolve=>{
      let start,first,last,frames=0,longest=0
      function measure(t){
        if(start==null){
          start=last=t
          first=window.matchSeconds
        }else{
          longest=Math.max(longest,t-last)
          last=t
          frames++
        }
        const wall=(t-start)/1000
        if(wall<8)return requestAnimationFrame(measure)
        const elapsed=window.matchSeconds-first
        resolve({wall,elapsed,driftTicks:(elapsed-wall)*tickRate,fps:frames/wall,longest})
      }
      requestAnimationFrame(measure)
    })
  })
  console.log(touch?'Touch':'Desktop',sample)
  assert.deepEqual(errors,[])
  // Sampling may straddle a tick. Allow one additional tick for a
  // callback observed before the renderer at one end of the interval.
  assert.ok(Math.abs(sample.driftTicks)<=2,'Live clock drift exceeds two ticks')
}

async function run(){
  const browser=await launch()
  try{
    for(const touch of [false,true]){
      const viewport=touch?{width:844,height:390}:{width:1280,height:720}
      const page=await browser.newPage({viewport,hasTouch:touch})
      await measure(page,touch)
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
