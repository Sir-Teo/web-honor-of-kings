const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(15000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Xiao Qiao")')
      await p.evaluate(async()=>{
        const {BufferGeometry}=await import('./lib/three.module.min.js')
        const setRange=BufferGeometry.prototype.setDrawRange
        BufferGeometry.prototype.setDrawRange=function(first,n){
          if(this.index?.count===2712&&this.attributes.skinIndex)window.bodyIndices=n
          setRange.call(this,first,n)
        }
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:42,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:50,y:50,hp:8000,max:8000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(this.player.fan?.x>=46&&window.capture)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(!hasTouch)await p.mouse.move(width*(.5+8/45),height*.5)
      await cast(1)
      await p.waitForFunction(()=>game.heroes[5].launchedUntil>game.time)
      await cast(2)
      await p.waitForFunction(()=>game.player.meteorUntil>game.time)
      await p.evaluate(()=>window.capture=true)
      await cast(0)
      await p.waitForFunction(()=>window.freeze&&window.bodyIndices===2400)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/fan'+width+'.jpg'})
      await p.evaluate(()=>window.capture=window.freeze=false)
      await p.waitForFunction(()=>!game.player.fan&&window.bodyIndices===2712)
      assert.ok(await p.evaluate(()=>game.heroes[5].hp<6900))
      await press('#pause')
      const menu=p.locator('.pauseMenu')
      assert.match(await menu.innerText(),/first hit/)
      assert.ok(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth))
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await menu.innerText(),/Encouraging Thoughts/)
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Xiao Qiao combo passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
