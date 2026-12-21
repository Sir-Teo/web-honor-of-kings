const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[740,320]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#commonPick')
      await press('[data-common=stun]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.defend=this.bot=()=>{}
            this.wave=Infinity
            Object.assign(this.player,{x:50,y:50})
            for(const h of this.heroes.slice(5,8))Object.assign(h,{x:52,y:50})
          }
          tick.call(this,dt)
          const [p,a,,,,v]=this.heroes
          if(v.stun>this.time&&v.hp)this.hurt(a,v,1e6,false,true)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>0)
      if(hasTouch)await press('#common')
      else await p.keyboard.press('g')
      await p.waitForFunction(()=>document.querySelector('#status span').textContent.includes('Key crowd control'))
      assert.equal(await p.innerText('#shop b'),'472')
      await press('#score')
      await press('[data-panel="3"]')
      const panel=p.locator('.combat-log .payouts')
      assert.match(await panel.innerText(),/172g\s*\(60g key crowd control\)/)
      assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/key-control-'+width+'.jpg'})
      assert.deepEqual(errors,[])
      console.log(width,height,'Stun assist, key crowd control bonus and Combat breakdown OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
