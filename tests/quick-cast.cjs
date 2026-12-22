const groundPoint=require('./ground-point.cjs')
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,index] of [[1350,720,10],[1024,640,5],[740,320,10],[320,568,10]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      const pref='[name=quickCast]'
      assert.equal(await p.isChecked(pref),false)
      await press(pref)
      await press('form.settings .gold')
      await p.reload()
      await press('#play')
      await press('.roster button:nth-child('+index+')')
      await press('#commonPick')
      await press('[data-common=sprint]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(window.game!==this){
            window.game=this
            this.bot=()=>{}
            this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
            window.casts=[]
            for(const method of ['cast','useCommon']){
              const fn=this[method]
              this[method]=function(u,...args){
                if(u===this.player)casts.push(method)
                return fn.call(this,u,...args)
              }
            }
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>0)
      assert.equal(await p.evaluate(()=>game.settings.quickCast),true)
      if(hasTouch){
        const cdp=await p.context().newCDPSession(p)
        const b=await p.locator('.spell.s0').boundingBox()
        const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        await touch('touchStart',[{x:b.x+b.width/2,y:b.y+b.height/2}])
        await p.waitForFunction(()=>game.input.preview)
        assert.deepEqual(await p.evaluate(()=>casts),[])
        await touch('touchEnd',[])
        await p.waitForFunction(()=>game.scouts.length===1)
      }else if(index===5){
        await p.keyboard.down('e')
        await p.waitForFunction(()=>game.player.chargingAt!=null&&game.input.shape.reach>5)
        assert.deepEqual(await p.evaluate(()=>casts),[])
        await p.keyboard.up('e')
        await p.waitForFunction(()=>game.player.cd[1]>game.time)
      }else{
        await p.mouse.move(...groundPoint(width,height,3,-2))
        await p.keyboard.down('Shift')
        await p.keyboard.down('q')
        await p.waitForFunction(()=>game.input.preview)
        await p.keyboard.press('Escape')
        await p.keyboard.up('q')
        await p.keyboard.up('Shift')
        assert.deepEqual(await p.evaluate(()=>casts),[])
        await p.keyboard.down('q')
        await p.waitForFunction(()=>game.scouts.length===1)
        const target=await p.evaluate(()=>game.scouts[0])
        assert.ok(Math.hypot(target.x-53,target.y-48)<.05)
        await p.keyboard.down('q')
        await p.keyboard.up('q')
        // Hovering a portrait before pressing a key overrides the nearer enemy once.
        await p.evaluate(()=>{
          game.player.cd[0]=0
          game.player.busy=0
          Object.assign(game.heroes[5],{x:52,y:50,revealed:100})
          Object.assign(game.heroes[6],{x:50,y:55,revealed:100})
        })
        await p.hover('#portraits button:nth-child(2)')
        await p.keyboard.press('q')
        // Wang Zhaojun reveals the area on spell release, after the windup.
        await p.waitForFunction(()=>game.scouts.length===2)
        assert.ok(await p.evaluate(()=>game.scouts.at(-1).y===55&&!game.lockedHero()))
        await p.keyboard.down('g')
        assert.ok(await p.evaluate(()=>game.player.sprintUntil>game.time))
        await p.keyboard.up('g')
        assert.deepEqual(await p.evaluate(()=>casts),['cast','cast','useCommon'])
        await press('#pause')
        await press('.pauseMenu nav button:nth-child(3)')
        await press(pref)
        await press('#resume')
        await p.keyboard.down('e')
        await p.waitForFunction(()=>game.input.preview)
        assert.deepEqual(await p.evaluate(()=>casts),['cast','cast','useCommon'])
        await p.keyboard.up('e')
        assert.deepEqual(await p.evaluate(()=>casts),['cast','cast','useCommon','cast'])
      }
      assert.deepEqual(errors,[])
      console.log(width,height,hasTouch?'Touch release':index===5?'Ying charge':'Quick cast, preview and live settings','OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
