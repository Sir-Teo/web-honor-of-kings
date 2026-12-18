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
      await press('.roster button:has-text("Daji")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:42,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:50,y:50,hp:8000,max:8000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(this.heroes[5].stacksMagic===3&&this.dajiShots.filter(s=>s.i===2).length>=2&&window.capture)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForFunction(()=>Array.from(document.querySelectorAll('.spell img')).filter(img=>img.naturalWidth).length===3)
      if(!hasTouch)await p.mouse.move(width*.7,height*.5)
      await cast(1)
      await p.waitForFunction(()=>game.heroes[5].stacksMagic===1)
      await p.evaluate(()=>window.capture=true)
      await cast(2)
      await p.waitForFunction(()=>window.freeze)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/hearts'+width+'.jpg'})
      await p.evaluate(()=>window.capture=window.freeze=false)
      await p.waitForFunction(()=>game.heroes[5].stacksMagic===3&&!game.dajiShots.length)
      const before=await p.evaluate(()=>game.heroes[5].hp)
      await cast(0)
      await p.waitForFunction(hp=>game.heroes[5].hp<hp,before)
      await press('#pause')
      const menu=p.locator('.pauseMenu')
      assert.match(await menu.innerText(),/−44 magic defense per stack/)
      const damage=await p.evaluate(()=>Math.round(325+.75*(game.player.magic||0)))
      assert.ok((await menu.innerText()).includes(damage+' damage per heart'))
      assert.ok(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth))
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Daji combo passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
