const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(10)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,hits:2,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:55,y:50,hp:20000,max:20000})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForSelector('#attack.empowered')
      if(hasTouch)await press('.spell.s2')
      else{
        await p.mouse.move(770,360)
        await p.keyboard.press('r')
      }
      await p.waitForFunction(()=>game.fx.some(f=>f.kind==='winter')&&game.heroes[5].frostEnd>game.time)
      if(process.env.ICE_CAPTURE)await p.screenshot({path:process.env.ICE_CAPTURE+width+'.jpg'})
      await p.evaluate(()=>{game.player.busy=0;game.attack(game.player,game.heroes[5])})
      await p.waitForFunction(()=>!document.querySelector('#attack').classList.contains('empowered'))
      assert.equal(await p.evaluate(()=>game.player.hits),3)
      assert.deepEqual(errors,[])
      console.log(width,height,'Winter Is Here and icicles OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
