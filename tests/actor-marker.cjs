const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    const page=await browser.newPage({viewport:{width:630,height:120}})
    const errors=[],requests=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(new URL('actor-marker.js',process.argv[2]||'http://127.0.0.1:4180/').href)
    await page.route('**/assets/notify-*.png',route=>{
      const file=route.request().url().split('/').at(-1)
      requests.push(file)
      return file==='notify-wild.png'?route.continue():route.abort()
    })
    const coverage=await page.evaluate(async()=>{
      const {actorMarker}=await import('./actor-marker.js')
      const canvas=document.createElement('canvas')
      canvas.width=630
      canvas.height=120
      document.body.replaceChildren(canvas)
      document.body.style.margin='0'
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      const units=[
        [{kind:'hero',hero:{name:'Scout'},team:0},.75,'#abf876'],
        [{kind:'minion',team:1},.75,'#ff9283'],
        [{kind:'minion',team:1,siege:true},1,'#ff9283'],
        [{kind:'tower',team:0},1.05,'#85cbff'],
        [{kind:'golem',team:2,buff:'azure'},1,'#63baff'],
        [{kind:'golem',team:2,buff:'crimson'},1,'#ff8849'],
        [{team:2,wild:{name:'Boar'},buff:'boar'},1,'#f2ce81'],
        [{team:2,boss:true,buff:'tyrant'},1.6,'#edbaff'],
        [{kind:'base',team:1},1.35,'#ff9283']
      ]
      window.loaded=0
      const paint=actorMarker(()=>window.loaded++)
      ctx.fillStyle='#192c42'
      ctx.fillRect(0,0,canvas.width,canvas.height)
      // Sample inside the rim so an empty disc cannot pass. The first
      // draw is synchronous, before a request can finish or fail.
      window.draw=()=>{
        const result=[]
        for(const [i,[u,scale,color]] of units.entries()){
          for(const [y,r] of [[36,24],[92,11]]){
            const x=i*70+35
            paint(ctx,u,x,u.kind==='tower'||u.kind==='base'?y:y+r*.55,r/scale,color)
            const d=Math.floor(r*.62)
            const data=ctx.getImageData(x-d,y-d,2*d,2*d).data
            result.push(data.filter((n,j)=>j%4===0&&n>50).length/(4*d*d))
          }
        }
        return result
      }
      return draw()
    })
    assert.ok(coverage.every(n=>n>.08),JSON.stringify(coverage))
    if(process.env.CAPTURE)await page.locator('canvas').screenshot({path:'.work/actor-markers.png'})
    await page.waitForFunction(()=>window.loaded===1)
    const after=await page.evaluate(()=>draw())
    // A successful shared portrait replaces all three camp glyphs.
    // Failed requests retain their glyphs without another download.
    assert.deepEqual(after.slice(0,8),coverage.slice(0,8))
    assert.deepEqual(after.slice(14),coverage.slice(14))
    for(const i of [8,10,12])assert.notEqual(after[i],coverage[i])
    assert.equal(requests.filter(n=>n==='notify-wild.png').length,1)
    assert.equal(new Set(requests).size,requests.length)
    assert.deepEqual(errors,[])
    console.log('Nine marker silhouettes at two sizes, missing images and shared portrait replacement passed')
  }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
