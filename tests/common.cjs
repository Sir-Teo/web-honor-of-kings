const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch,key] of [[1280,720,false,'sprint'],[320,568,true,'frenzy'],[740,320,true,'disrupt']]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      if(hasTouch)await press('#commonPick')
      else await p.keyboard.press('g')
      await p.waitForFunction(()=>document.querySelectorAll('[data-common] img').length===11&&
        [...document.querySelectorAll('[data-common] img')].every(i=>i.naturalWidth))
      assert.ok(await p.locator('.spellbook div').evaluate(el=>el.scrollWidth<=el.clientWidth))
      if(hasTouch)await press('[data-common='+key+']')
      else{
        await p.keyboard.press('ArrowDown')
        await p.keyboard.press('ArrowDown')
        assert.equal(await p.evaluate(()=>document.activeElement.dataset.common),key)
        await p.keyboard.press('Enter')
      }
      const choice=()=>p.getAttribute('#commonPick img','src')
      const path='assets/skills/common-'+key+'.png'
      assert.equal(await choice(),path)
      await press('.roster button:nth-child(2)')
      assert.equal(await choice(),'assets/skills/common-flash.png')
      await p.reload()
      await press('#play')
      assert.equal(await choice(),path)
      // Disrupt requires a live structure in range. The spawn point
      // is outside the allied crystal's cast radius.
      if(key==='disrupt')await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.tower){
            window.tower=this.defenses.find(d=>d.team===this.player.team&&d.tier===3&&d.lane===1)
            Object.assign(this.player,{x:tower.x+3,y:tower.y+3})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      let cdp
      if(hasTouch){
        cdp=await p.context().newCDPSession(p)
        const {x,y,width:w,height:h}=await p.locator('#common').boundingBox()
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+w/2,y:y+h/2}]})
      }else await p.hover('#common')
      await p.waitForSelector('#skillTip')
      assert.equal(await p.getAttribute('#skillTip img','src'),path)
      assert.equal(await p.innerText('#skillTip small'),(key==='frenzy'?60:90)+'s cooldown · Ready')
      assert.match(await p.innerText('#skillTip span'),hasTouch?/Lift to close/:/Hold G to aim/)
      if(hasTouch){
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await p.waitForSelector('#skillTip',{state:'hidden'})
        assert.ok(!await p.isVisible('#common.cool'))
        await press('#common')
      }else await p.keyboard.press('g')
      await p.waitForSelector('#common.cool')
      if(key!=='disrupt')assert.match(await p.innerText('#buffs'),new RegExp(key,'i'))
      else assert.ok(await p.evaluate(()=>tower.disruptUntil>0))
      assert.deepEqual(errors,[])
      console.log(width,height,key,'selection, persistence and activation OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
