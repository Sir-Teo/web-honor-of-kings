const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>touch?p.tap(s):p.click(s)
      await p.addInitScript(advanced=>localStorage.setItem('hok.preferences',JSON.stringify({
        advanced,target:'near',autoAttack:false,portraits:false,chase:'off'
      })),!touch)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick,attack=Match.prototype.attack
        window.strikes=[]
        Match.prototype.attack=function(u,v){
          const result=attack.call(this,u,v)
          if(u===this.player&&u.attackAt===this.time)strikes.push(v.kind)
          return result
        }
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            Object.assign(this.player,{x:50,y:50})
            window.enemy=Object.assign(this.heroes[5],{x:52,y:50})
            window.minion=this.add(1,'minion',{x:49,y:50},5000,1,2)
            minion.skin='wizard1'
            this.lockTarget(minion)
          }
          if(this.input.attackPressed)this.player.next=this.time+.13
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>.1)
      if(touch)assert.ok(await p.isVisible('#stick'))
      assert.equal(await p.evaluate(()=>game.lockedTarget()===minion),true)
      await p.keyboard.press('Shift+Space')
      await p.waitForFunction(()=>strikes.length)
      assert.deepEqual(await p.evaluate(()=>strikes),['hero'])
      await p.waitForFunction(()=>game.player.busy<game.time)
      await p.keyboard.down('Shift')
      await p.keyboard.down('Space')
      await p.keyboard.up('Shift')
      await p.waitForSelector('.desktop #attack.held[data-key="Heroes"]')
      await p.waitForFunction(()=>strikes.length>=2&&game.input.focus===enemy)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/hero-only-'+width+'.jpg'})
      await p.evaluate(()=>{enemy.x=88})
      await p.waitForFunction(()=>!game.input.focus&&game.input.attackMode==='hero'&&game.player.next<game.time)
      assert.ok(await p.evaluate(()=>strikes.every(k=>k==='hero')&&game.lockedTarget()===minion))
      await p.keyboard.up('Space')
      await p.waitForSelector('#attack[data-key="Space"]:not(.held)')
      await p.keyboard.press('Space')
      await p.waitForFunction(()=>strikes.at(-1)==='minion')
      await p.keyboard.down('Shift')
      await p.keyboard.down('Space')
      await p.keyboard.up('Shift')
      await p.waitForFunction(()=>game.input.attackMode==='hero')
      await p.keyboard.press('x')
      await p.waitForFunction(()=>!game.input.attack&&!game.input.lock)
      await p.keyboard.up('Space')
      if(touch){
        await p.touchscreen.tap(340,130)
        await p.waitForSelector('#stick:visible')
        await p.waitForFunction(()=>game.player.busy<game.time)
        const count=await p.evaluate(()=>strikes.length)
        await press('#attack')
        await p.waitForFunction(n=>strikes.length>n,count)
        assert.equal(await p.evaluate(()=>strikes.at(-1)),'minion')
      }else{
        await p.keyboard.press('Escape')
        await p.click('.pauseMenu nav button:last-child')
        assert.match(await p.innerText('.keyList'),/Shift \+ Space/)
      }
      assert.deepEqual(errors,[])
      console.log(width,'Hero attack, tap buffer, held Shift release, lock, stop and layout passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
