const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(8000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      const open=()=>hasTouch?press('#loadoutPick'):p.keyboard.press('b')
      const slot=n=>press('.loadouts nav button:nth-child('+n+')')
      const edit=kind=>press('[data-edit='+kind+']')
      const closeChild=()=>p.waitForSelector('body>dialog:nth-of-type(2)',{state:'detached'})
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await open()
      await slot(2)
      await edit('order')
      assert.equal(await p.isDisabled('[data-rank="2"]'),true)
      assert.equal(await p.textContent('[data-rank="2"] small'),'Lv. 4')
      assert.equal(await p.getAttribute('[data-level="1"]','data-skill'),'1')
      if(hasTouch)await press('[data-rank="0"]')
      else await p.keyboard.press('q')
      assert.equal(await p.getAttribute('[data-level="1"]','data-skill'),'0')
      await press('.orderEditor [data-recommend]')
      assert.equal(await p.getAttribute('[data-level="1"]','data-skill'),'1')
      assert.equal(await p.getAttribute('[data-level="2"]','data-skill'),'0')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/order-plan'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>{
        const d=document.querySelector('.orderEditor').parentNode
        return d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1
      }))
      await press('.orderEditor .gold')
      await closeChild()
      await press('.loadouts .gold')
      await p.reload()
      await press('#play')
      await open()
      await edit('order')
      assert.equal(await p.getAttribute('[data-level="1"]','data-skill'),'1')
      await press('[data-rank="0"]')
      await press('.orderEditor header button')
      await closeChild()
      await press('.loadouts header [aria-label=Cancel]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game)
      assert.deepEqual(await p.evaluate(()=>game.player.ranks),[0,1,0])
      await p.evaluate(()=>{game.player.xp=220})
      await p.waitForSelector('.upgrade.s0.suggested')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/order-hud'+width+'.jpg'})
      if(width===740){
        const cdp=await p.context().newCDPSession(p)
        const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const center=async(selector,id)=>{
          const b=await p.locator(selector).boundingBox()
          return {x:b.x+b.width/2,y:b.y+b.height/2,id}
        }
        const stick=await center('#stick',1)
        await touch('touchStart',stick)
        stick.x+=24
        await touch('touchMove',stick)
        await touch('touchStart',stick,await center('.upgrade.s0',2))
        await touch('touchEnd')
      }else if(hasTouch)await press('.upgrade.s0')
      else await p.keyboard.press('1')
      assert.deepEqual(await p.evaluate(()=>game.player.ranks),[1,1,0])
      assert.deepEqual(errors,[])
      console.log(width,height,'Skill order and upgrade OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
