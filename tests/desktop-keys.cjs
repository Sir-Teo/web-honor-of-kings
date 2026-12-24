const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Keyboard and mouse state that used to go stale: a still cursor after a
// menu, Enter on a focused button, held keys that change their character,
// and channels started while another input is held.
async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(20000)
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.click('#play')
    await p.click('.roster button:has-text("Lian Po")')
    await p.click('#commonPick')
    await p.click('[data-common=teleport]')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),{settings}=await import('./settings.js')
      settings.quickCast=true
      window.aims=[]
      const tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        if(!window.game){
          window.game=this
          this.bot=()=>{};this.wave=Infinity;this.time=710
          Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],level:4,gold:0})
          const cast=this.cast
          this.cast=function(u,i,aim,...rest){
            if(u===this.player)aims.push(aim&&{x:aim.x,y:aim.y})
            return cast.call(this,u,i,aim,...rest)
          }
        }
        tick.call(this,dt)
      }
    })
    await p.click('.confirm button')
    await p.waitForFunction(()=>window.game?.time>710.1)
    const until=fn=>p.waitForFunction(fn)
    const wait=s=>p.evaluate(s=>{window.mark=game.time+s},s).then(()=>until(()=>game.time>=mark))
    const key=(type,key,code)=>p.evaluate(([type,key,code])=>{
      dispatchEvent(new KeyboardEvent(type,{key,code,bubbles:true}))
    },[type,key,code])

    // The cursor stays put while each panel opens and closes.
    await p.mouse.move(1000,330)
    for(const open of ['b','Tab','F2']){
      await p.keyboard.press(open)
      if(open==='Tab')await p.waitForTimeout(500)
      else await p.waitForSelector('dialog[open]')
      await p.keyboard.press('Escape')
      await until(()=>!document.querySelector('dialog').open)
      // The browser finds what is under the cursor on its next frames.
      await p.evaluate(async()=>{for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)})
      await p.waitForTimeout(200)
      await p.evaluate(()=>{Object.assign(game.player,{x:50,y:50,busy:0});game.player.cd.fill(0);aims.length=0})
      await p.keyboard.press('q')
      await until(()=>aims.length)
      assert.ok(await p.evaluate(()=>aims[0]?.x>.9),open+' lost the cursor')
      await wait(1)
    }

    // A held key would cancel Teleport and spend its cooldown.
    for(const held of ['d',' ']){
      await p.evaluate(()=>Object.assign(game.player,{x:50,y:50,commonReady:0}))
      await p.keyboard.down(held)
      await p.keyboard.press('g')
      await until(()=>/^Release/.test(document.querySelector('#portalMap b').textContent))
      const box=await p.locator('#portalMap canvas').boundingBox()
      const at=await p.evaluate(()=>{const v=game.defenses.find(v=>v.team===0&&v.hp&&v.lane===2);return [v.x,v.y]})
      await p.mouse.click(box.x+box.width*at[0]/100,box.y+box.height*at[1]/100)
      assert.ok(await p.evaluate(()=>!game.player.teleport&&!(game.player.commonReady>game.time)))
      await p.keyboard.up(held)
      await until(()=>/^Choose/.test(document.querySelector('#portalMap b').textContent))
      await p.keyboard.press('Escape')
    }

    // Keyup can report another character, and macOS can drop it entirely.
    const still=async label=>{
      await wait(.3)
      const x=await p.evaluate(()=>game.player.x)
      await wait(.4)
      assert.equal(await p.evaluate(()=>game.player.x),x,label)
    }
    const walks=async(letter,code)=>{
      await p.evaluate(()=>Object.assign(game.player,{x:50,y:50,busy:0}))
      await key('keydown',letter,code)
      await until(()=>game.player.x>50.3)
    }
    await walks('d','KeyD');await key('keyup','∂','KeyD');await still('Option')
    await walks('d','KeyD');await key('keyup','Meta','MetaLeft');await still('Command')
    await walks('в','KeyD');await key('keyup','в','KeyD');await still('Cyrillic')
    await key('keydown','8','Digit8')
    await until(()=>game.input.camera)
    await key('keyup','*','Digit8')
    await until(()=>!game.input.camera)

    // Enter opens chat and never repeats the purchase that kept focus.
    await p.evaluate(()=>{game.player.gold=9000})
    await p.waitForSelector('#quick:not([hidden])')
    await p.click('#quick')
    await until(()=>game.player.bag.length===1)
    await p.evaluate(()=>{const u=game.player;u.hp=0;u.deadUntil=game.time+60})
    await p.waitForTimeout(400)
    await p.locator('#quick').focus()
    await p.keyboard.press('Enter')
    await p.waitForTimeout(300)
    assert.equal(await p.evaluate(()=>game.player.bag.length),1)
    assert.deepEqual(errors,[])
    console.log('still cursor, held keys, Teleport and Enter OK')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
