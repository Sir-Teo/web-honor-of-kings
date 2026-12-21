const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[740,320]]){
      const touch=width<1000
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
      page.setDefaultTimeout(9000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {recordMatch}=await import('./history.js')
        const g=new Match(heroes[0])
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.time=75
        const [p,a,b,,,,x,y,z]=g.heroes
        for(const h of g.heroes)Object.assign(h,{x:50,y:50,shield:0})
        p.common='stun'
        g.useCommon(p)
        g.hurt(x,a,50,false,true)
        g.hurt(y,b,50,false,true)
        g.hurt(z,p,900,false,true)
        for(const target of [z,y,x])g.hurt(p,target,target===x?1e6:100,false,true)
        for(let i=0;i<151;i++)g.tick(1/30)
        g.winner=0
        recordMatch(g)
      })
      await page.reload()
      await press('#history')
      await press('.matchRow')
      await press('.board .you .identity')
      await press('.heroReport nav button:text-is("Awards")')
      const fits=s=>page.locator(s).evaluateAll(els=>els.length&&els.every(el=>el.scrollWidth<=el.clientWidth+1))
      const awards=await page.innerText('.matchAwards')
      assert.match(awards,/Perfect crowd control/)
      assert.match(awards,/Key initiation/)
      assert.match(awards,/Perfect teamfight damage/)
      assert.ok(await fits('.matchAwards,.matchAwards .playTitle~div'))
      await press('.heroReport [aria-label="Close hero report"]')
      await press('[data-panel="3"]')
      const report=await page.innerText('.teamRewards')
      assert.match(report,/Teamfight rewards · 01:20/)
      assert.match(report,/Perfect damage taken · 90%\s*\+120g/)
      assert.match(report,/Perfect teamfight damage · 100%\s*\+120g/)
      assert.ok(await fits('.teamRewards,.teamRewards>div,.combat-log,.payouts'))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/teamfight-'+width+'.jpg'})
      assert.deepEqual(errors,[])
      console.log(width,'saved control and teamfight rewards, Awards and Combat OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
