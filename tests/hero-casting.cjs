const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}})
    p.setDefaultTimeout(9000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    const scope='[name=wheelHero]',slot=i=>'[name=castSlot'+i+']'
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences'))?.castByHero)
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.click('#settings')
    await p.selectOption(scope,'538')
    assert.ok(await p.isDisabled(slot(1)))
    await p.selectOption(scope,'166')
    await p.selectOption(slot(0),'press')
    await p.selectOption(slot(1),'press')
    await p.selectOption(slot(3),'release')
    await p.selectOption(scope,'142')
    assert.equal(await p.inputValue(slot(0)),'inherit')
    await p.click('form.settings .gold')
    await p.reload()
    assert.deepEqual(await saved(),{166:{0:'press',1:'press',3:'release'}})
    await p.click('#play')
    const inspect=async name=>{
      await p.click('.roster button:has-text("'+name+'")')
      await p.keyboard.press('e')
      await p.keyboard.press('d')
      await p.waitForSelector('.castOptions')
    }
    await inspect('Ying')
    assert.match(await p.innerText('.castOptions'),/Hold E to charge/)
    assert.equal(await p.locator('.castOptions button').count(),0)
    await p.keyboard.press('Escape')
    await inspect('Arthur')
    assert.equal(await p.getAttribute('[data-cast="press"]','aria-pressed'),'true')
    await p.click('[data-cast="click"]')
    assert.deepEqual(await saved(),{166:{0:'press',1:'click',3:'release'}})
    await p.keyboard.press('Escape')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        if(!window.game){
          window.game=this
          this.player.ranks=[1,1,1]
          this.bot=()=>{}
          window.casts=[]
          const cast=this.cast
          this.cast=function(u,i,...rest){
            if(u===this.player)casts.push(i)
            return cast.call(this,u,i,...rest)
          }
        }
        tick.call(this,dt)
      }
    })
    await p.click('.confirm button')
    await p.waitForFunction(()=>window.game?.time>0)
    await p.mouse.move(782,370)
    await p.keyboard.down('q')
    assert.deepEqual(await p.evaluate(()=>casts),[0])
    await p.keyboard.up('q')
    await p.keyboard.press('e')
    await p.waitForFunction(()=>game.input.preview)
    assert.deepEqual(await p.evaluate(()=>casts),[0])
    await p.mouse.click(782,370)
    // Whirling Strike waits for an active Valiant Charge dash to land.
    // Check that the simulation spent the cooldown, not just the input.
    await p.waitForFunction(()=>!game.player.chargeDash&&game.player.cd[1]>game.time)
    assert.deepEqual(await p.evaluate(()=>casts),[0,1])
    await p.click('#pause')
    await p.click('.pauseMenu nav button:nth-child(3)')
    assert.equal(await p.inputValue(scope),'166')
    await p.selectOption(slot(2),'press')
    assert.match(await p.textContent('.keyList'),/R on key press/)
    assert.equal((await saved())[166][2],'press')
    await p.click('#resume')
    await p.keyboard.down('r')
    assert.deepEqual(await p.evaluate(()=>casts),[0,1,2])
    await p.keyboard.up('r')
    assert.deepEqual(errors,[])
    console.log('Per-hero casting, charge protection, persistence and live changes passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
