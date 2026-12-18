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
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)','window.actor=models.get(player);renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Gao")')
      if(hasTouch)await press('.skills button[title="Shadow"]')
      else await p.keyboard.press('t')
      assert.equal(await p.innerText('#description b'),'Shadow')
      if(!hasTouch){
        await p.keyboard.press('p')
        assert.match(await p.innerText('#description small'),/Passive/)
      }
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:54,y:50,hp:10000,max:10000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(this.player.double&&window.capture)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(!hasTouch)await p.mouse.move(width*.6,height*.5)
      if(hasTouch)await press('#shadow')
      else await p.keyboard.press('t')
      await p.waitForFunction(()=>window.actor?.fadeOpacity===.36&&document.querySelector('#buffs').textContent.includes('Revealed in'))
      await cast(1)
      await p.waitForFunction(()=>game.heroes[5].dagger)
      await p.evaluate(()=>window.capture=true)
      await cast(0)
      await p.waitForFunction(()=>window.freeze&&actor.double.visible)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gao'+width+'.jpg'})
      await p.evaluate(()=>window.capture=window.freeze=false)
      await cast(2)
      await p.waitForFunction(()=>game.player.x>57&&!game.player.strike)
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Gao shadow combo passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
