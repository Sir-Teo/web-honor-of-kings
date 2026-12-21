const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true],[390,844,true]]){
      for(const [hero,opening,next,cost] of [
        ['Ying',[['Hunting Knife',250]],'Relentless Blade',450],
        ['Wukong',[['Hunting Knife',250],['Relentless Blade',450],['Boots of Speed',250]],'Shadow Boots',450],
        ['Lian Po',[['Knowledge Gem',300],['Ruby',300]],'Guardian',250],
        ['Kaizer',[['Boots of Speed',250]],'Resistance Boots',450]
      ]){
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
        for(const [item,price] of opening)await buy(item,price)
        await income(cost-1)
        await press('#shop')
        await press('#shopPresets')
        const plan=p.locator('.shopPresets section button[aria-pressed=true]')
        assert.match(await plan.innerText(),new RegExp('Save for · '+next+' · '+cost+' gold'))
        assert.equal(await plan.locator('img').count(),6)
        await press('[aria-label="Close presets"]')
        await press('#resume')
        const before=await p.evaluate(()=>game.player.speed)
        await buy(next,cost)
        if(hero==='Kaizer')await buy('Meteor',760)
        else if(hero!=='Wukong')await buy('Boots of Speed',250)
        const equipped=await p.evaluate(()=>({count:game.player.bag.length,speed:game.player.speed}))
        assert.equal(equipped.count,2)
        assert.ok(equipped.speed>before)
        if(hero==='Wukong'||hero==='Ying'){
          if(hero==='Ying')await buy('Resistance Boots',450)
          const [first,second]=hero==='Wukong'?['Eternity Blade','Shadow Ripper']:["Dragon's Rage",'Axe of Torment']
          const price=async name=>p.evaluate(async name=>(await import('./equipment.js')).items.find(item=>item.name===name).price,name)
          await buy(first,await price(first))
          await buy(second,await price(second))
          assert.equal(await p.evaluate(()=>game.player.jungle.tier),2)
          await buy('Rapacious Bite',1460)
          assert.equal(await p.evaluate(()=>game.player.jungle.tier),3)
        }
        assert.deepEqual(errors,[])
        console.log(width,hero,next,before,'to',equipped.speed)
        await p.close()
      }
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
