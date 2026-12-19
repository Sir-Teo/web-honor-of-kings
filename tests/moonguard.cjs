const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(4)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.time=30;this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>30)
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        game.player.gold=9000
        purchase(game.player,indexOf(1724))
      })
      await press('#shop')
      await press('.equipment nav button:has-text("Magic")')
      const buy=id=>'.goods button[data-buy]:has(img[src$="/'+id+'.png"])'
      assert.ok(await p.isDisabled(buy(1242)))
      await press(buy(1239))
      assert.match(await p.textContent(buy(1242)),/1260 gold/)
      await press('#resume')
      await p.waitForSelector('#moon.paired')
      await p.waitForSelector('#roam')
      const overlaps=await p.evaluate(()=>{
        const a=document.querySelector('#moon').getBoundingClientRect()
        return [...document.querySelectorAll('.battle button:not(#moon)')].filter(b=>{
          const r=b.getBoundingClientRect()
          return r.width&&r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top
        }).map(b=>b.id||b.className)
      })
      assert.deepEqual(overlaps,[])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/moon-'+width+'.jpg'})
      if(hasTouch){
        const cdp=await p.context().newCDPSession(p)
        const center=async(selector,id)=>{
          const b=await p.locator(selector).boundingBox()
          return {x:b.x+b.width/2,y:b.y+b.height/2,id}
        }
        const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const stick=await center('#stick',1),rescue=await center('#moon',2)
        await touch('touchStart',[stick])
        stick.y-=28
        await touch('touchMove',[stick])
        await touch('touchStart',[stick,rescue])
        await touch('touchEnd',[rescue])
        await p.waitForSelector('#moon.cool')
        assert.match(await p.locator('#stick img').evaluate(el=>el.style.transform),/translate/)
        await touch('touchEnd',[])
      }
      else await p.keyboard.press('n')
      await p.waitForSelector('#moon.cool')
      assert.ok(await p.evaluate(()=>game.player.moonUntil>game.time))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/moon-active'+width+'.jpg'})
      await p.waitForFunction(()=>game.time>=game.player.moonUntil)
      await press('#roam')
      await p.waitForSelector('#roam.cool')
      assert.deepEqual(errors,[])
      console.log(width,height,'Moonguard and roaming active OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
