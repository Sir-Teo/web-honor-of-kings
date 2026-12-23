const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,260,true],[360,300,true],[390,320,true],[320,568,true],[390,844,true],[568,320,true],[640,360,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){window.game=this}
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      assert.deepEqual(await p.locator('.personalScore span').allTextContents(),['0','0','0'])
      await p.evaluate(()=>{
        game.time=754
        game.score=[25,21]
        Object.assign(game.player,{kills:10,deaths:11,assists:12})
      })
      await p.waitForFunction(()=>document.querySelector('#score time').textContent==='12:34')
      assert.deepEqual(await p.locator('#score b').allTextContents(),['25','21'])
      assert.deepEqual(await p.locator('.personalScore span').allTextContents(),['10','11','12'])
      assert.match(await p.getAttribute('#score','aria-description'),/10 kills, 11 deaths, 12 assists/)
      const bounds=()=>p.locator('#score').evaluate(el=>{
        const a=el.getBoundingClientRect()
        const fits=sel=>[...document.querySelectorAll(sel)].every(child=>{
          const b=child.getBoundingClientRect()
          return b.left>=a.left&&b.right<=a.right&&b.top>=a.top&&b.bottom<=a.bottom
        })
        const clear=['#pause','#allies','#mini','#expandMap','#portraits button:not([hidden])'].every(sel=>{
          const b=document.querySelector(sel)?.getBoundingClientRect()
          return !b?.width||b.right<=a.left||b.left>=a.right||b.bottom<=a.top||b.top>=a.bottom
        })
        return clear&&fits('#score b,#score time,.personalScore span')&&
          [...el.querySelectorAll('.teamScore,.personalScore')].every(n=>n.scrollWidth<=n.clientWidth+1)
      })
      assert.ok(await bounds(),width+' score layout')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/scorehud'+width+'.jpg'})
      // Even a long practice session should leave the gear unobstructed.
      await p.evaluate(()=>{
        game.score=[100,100]
        Object.assign(game.player,{kills:100,deaths:100,assists:100})
      })
      await p.waitForFunction(()=>document.querySelector('.personalScore span').textContent==='100')
      assert.ok(await bounds(),width+' three-digit scores')
      if(width===320&&height===568){
        const inset=n=>p.evaluate(n=>{
          const style=document.documentElement.style
          style.setProperty('--safe-insets','0px '+n+'px')
          style.setProperty('--safe-width','calc(100vw - '+2*n+'px)')
          return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))
        },n)
        for(const n of [16,32,0]){
          await inset(n)
          assert.ok(await bounds(),n+'px cutouts obscured the clock or score')
        }
      }
      await p.evaluate(()=>{
        game.score=[25,21]
        Object.assign(game.player,{kills:10,deaths:11,assists:12})
      })
      await p.waitForFunction(()=>document.querySelector('.personalScore span').textContent==='10')
      assert.equal(await p.locator('#score .threeDigits').count(),0)
      await p.evaluate(()=>{
        const [player,ally,dead,,,enemy,marked]=game.heroes
        player.ranks[2]=1
        player.cd[2]=game.time+16
        player.commonReady=game.time+29
        player.bag=[0,1,2,3,4,5]
        ally.ranks[2]=1
        Object.assign(dead,{hp:0,deadUntil:game.time+15})
        enemy.commonReady=game.time+77
        enemy.cd[2]=game.time+88
        game.ultimateReports=new Map([[marked,game.time+37]])
        game.spellReports=new Map([[marked,game.time+53]])
      })
      if(hasTouch){
        // A key or trackpad can restore the desktop controls. The first
        // tap must still hit the score the player saw at touch-down.
        const controls=()=>p.locator('#score,#pause').evaluateAll(els=>els.map(el=>{
          const {x,y,width,height}=el.getBoundingClientRect()
          return [x,y,width,height]
        }))
        const original=await controls()
        await p.keyboard.press('d')
        assert.ok(await p.isVisible('main.desktop'))
        assert.ok(await bounds(),width+' desktop score overlaps another control')
        assert.deepEqual(await controls(),original,width+' score moved on keyboard handoff')
      }
      await press('#score')
      await p.waitForSelector('.board .you')
      assert.match(await p.textContent('.board .you .kda'),/10 \/ 11 \/ 12/)
      await p.locator('.board img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
      const skills=i=>p.locator('[data-player="'+i+'"] .boardSkills span').allTextContents()
      assert.deepEqual(await skills(0),['29s','16s'])
      assert.deepEqual(await skills(1),['Ready','Ready'])
      assert.equal(await p.textContent('[data-player="2"] .boardRespawn'),'15')
      assert.deepEqual(await skills(6),['~53s','~37s'])
      assert.equal((await skills(5)).length,1)
      assert.doesNotMatch((await skills(5))[0],/77|88|Ready/)
      assert.ok(await p.locator('.boardSkills').evaluateAll(rows=>rows.every(el=>el.scrollWidth<=el.clientWidth+1)))
      assert.ok(await p.locator('.boards').evaluate(el=>{
        const [blue,red]=el.querySelectorAll('.board')
        const a=blue.getBoundingClientRect(),b=red.getBoundingClientRect()
        const report=el.closest('.report')
        return (a.right<=b.left||a.bottom<=b.top)&&report.scrollWidth<=report.clientWidth+1&&
          [...el.querySelectorAll('.board,header,[data-player],.identity,.boardLoadout,.gear,.kda')].every(n=>
            n.scrollWidth<=n.clientWidth+1)
      }),width+' team reports overflow')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/scoreboard'+width+'.jpg'})
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Live score and personal KDA passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
