const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(15000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(7)')
      await press('#heroStats')
      await p.selectOption('#compareHero','')
      const row=name=>p.locator('.attributes tbody tr').filter({hasText:name}).locator('td').allTextContents()
      assert.deepEqual(await row('Move speed'),['385','+11.55','396.55'])
      assert.deepEqual(await row('Lifesteal'),['0%','+11.2%','11.2%'])
      assert.deepEqual(await row('Critical rate'),['20%','+7%','27%'])
      assert.deepEqual(await row('Critical damage'),['150%','+36%','186%'])
      await press('[aria-label="Close attributes"]')
      await press('.roster button:first-child')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {indexOf,refreshGear}=await import('./equipment.js')
        const {preset,bonuses}=await import('./arcana.js')
        Match.prototype.tick=function(dt){
          if(!window.started){
            window.started=[]
            this.wave=Infinity
            this.bot=this.defend=()=>{}
            const u=this.player
            Object.assign(u,{x:50,y:50,level:15,arcana:preset('Speed'),
              bag:[1136,1136,1136,1136,1136,1133].map(indexOf)})
            u.arcanaStats=bonuses(u.arcana)
            refreshGear(u)
            this.add(1,'minion',{x:52,y:50},1e7,0,0).skin='warrior1'
          }
          if(started.length>=10)return
          tick.call(this,dt)
          if(this.player.attackAt===this.time)started.push(this.time)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.started)
      const cdp=hasTouch&&!process.env.WEBKIT&&await p.context().newCDPSession(p)
      if(hasTouch){
        const box=await p.locator('#attack').boundingBox()
        const x=box.x+box.width/2,y=box.y+box.height/2
        if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]})
        else{
          await p.mouse.move(x,y)
          await p.mouse.down()
        }
      }else await p.keyboard.down('Space')
      await p.waitForFunction(()=>started.length===10)
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else if(hasTouch)await p.mouse.up()
      else await p.keyboard.up('Space')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=await p.locator('.pauseMenu dl').evaluate(dl=>{
        const values=Object.fromEntries([...dl.querySelectorAll('dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent]))
        return {...values,fits:dl.scrollWidth<=dl.clientWidth+1}
      })
      assert.equal(stats.fits,true)
      assert.equal(stats['Attack interval'],'0.33s')
      assert.equal(stats['Attack speed bonus'],'200%')
      assert.equal(stats['Critical rate'],'100%')
      assert.equal(stats['Critical damage'],'250%')
      const times=await p.evaluate(()=>started)
      for(const [i,t] of times.entries()){
        const late=t-times[0]-i/3
        assert.ok(late>=-1e-8&&late<=1/30+1e-8,JSON.stringify(times))
      }
      await p.locator('.pauseMenu dl dt').filter({hasText:'Critical damage'}).scrollIntoViewIfNeeded()
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/attack-limits-')+width+'.jpg'})
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'critical stats and held attack timing passed')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
