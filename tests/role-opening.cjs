const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true],[390,844,true]]){
      for(const hero of ['Ying','Lian Po']){
        const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
        const errors=[]
        p.on('pageerror',e=>errors.push(e.message))
        p.setDefaultTimeout(12000)
        const press=s=>touch?p.tap(s):p.click(s)
        await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
        await press('#play')
        await press('.roster button:has-text("'+hero+'")')
        await p.evaluate(async()=>{
          const {Match}=await import('./game.js')
          // Exercise the live HUD while only the test supplies income.
          Match.prototype.tick=function(){window.game=this}
        })
        await press('.confirm button')
        await p.waitForFunction(()=>window.game!=null)
        const income=gold=>p.evaluate(v=>game.player.gold=v,gold)
        const buy=async(name,cost)=>{
          await income(cost)
          await p.waitForFunction(label=>document.querySelector('#quick').getAttribute('aria-label')===label,
            'Buy '+name+' for '+cost+' gold')
          if(touch)await press('#quick')
          else await p.keyboard.press('v')
          await p.waitForFunction(()=>game.player.gold===0)
          await p.waitForSelector('#quick',{state:'hidden'})
        }
        const jungle=hero==='Ying'
        await buy(jungle?'Hunting Knife':'Knowledge Gem',jungle?250:300)
        if(!jungle)await buy('Ruby',300)
        const next=jungle?'Relentless Blade':'Guardian',cost=jungle?450:250
        await income(cost-1)
        await press('#shop')
        await press('#shopPresets')
        const plan=p.locator('.shopPresets section button[aria-pressed=true]')
        assert.match(await plan.innerText(),new RegExp('Save for · '+next+' · '+cost+' gold'))
        assert.equal(await plan.locator('img').count(),6)
        await press('[aria-label="Close presets"]')
        await press('#resume')
        await buy(next,cost)
        const before=await p.evaluate(()=>game.player.speed)
        await buy('Boots of Speed',250)
        const equipped=await p.evaluate(()=>({count:game.player.bag.length,speed:game.player.speed}))
        assert.equal(equipped.count,2)
        assert.ok(equipped.speed>before)
        assert.deepEqual(errors,[])
        console.log(width,hero,next,'and boots',before,'to',equipped.speed)
        await p.close()
      }
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
