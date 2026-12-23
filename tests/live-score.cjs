const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[568,320,true],[320,568,true],[844,390,true],[390,844,true],[320,260,true],[390,420,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=sel=>touch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.g=this;tick.call(this,dt)}
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.evaluate(async()=>{
        const {indexOf}=await import('./equipment.js')
        const [me,,dead,,,enemy,marked]=g.heroes
        g.score=[25,21]
        Object.assign(me,{level:15,kills:10,deaths:11,assists:12,bag:[0,1,2,3,4,indexOf(1239)],gold:101000,moonReady:g.time+60})
        Object.assign(enemy,{kills:108,deaths:118,assists:128})
        enemy.bag=[indexOf(1239)]
        enemy.moonReady=g.time+40
        me.ranks[2]=1;me.cd[2]=g.time+17;me.commonReady=g.time+55
        Object.assign(dead,{hp:0,deadUntil:g.time+30})
        enemy.commonReady=g.time+77;enemy.cd[2]=g.time+88
        g.ultimateReports=new Map([[marked,g.time+37]])
        g.spellReports=new Map([[marked,g.time+53]])
        g.objectives.push({name:'Tyrant',team:0,time:g.time,by:me.hero.name})
      })
      const cdp=touch&&!process.env.WEBKIT&&await p.context().newCDPSession(p)
      const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async(sel,id)=>{
        const r=await p.locator(sel).boundingBox()
        return {x:r.x+r.width/2,y:r.y+r.height/2,id}
      }
      const score=await center('#score',2)
      let right
      if(cdp){
        const stick=await center('#stick',1)
        await send('touchStart',stick)
        right={...stick,x:stick.x+60}
        await send('touchMove',right)
        await send('touchStart',right,score)
      }else if(touch){
        await p.mouse.move(score.x,score.y)
        await p.mouse.down()
      }else{
        await p.keyboard.down('d')
        await p.keyboard.down('Tab')
      }
      await p.waitForSelector('#liveScore')
      const initial=await p.evaluate(()=>[g.time,g.player.x])
      const rows=p.locator('.liveHero')
      assert.equal(await rows.count(),10)
      assert.deepEqual(await p.locator('#liveScore header em').allTextContents(),['25','21'])
      assert.equal(await p.locator('#liveScore header span:first-of-type b').first().textContent(),'1')
      assert.deepEqual((await p.locator('.liveYou .liveStats b').allTextContents()).slice(0,3),['10','11','12'])
      assert.equal(await p.locator('.liveYou i img:not([hidden])').count(),6)
      const timers=i=>rows.nth(i).locator('.liveSlots span b').allTextContents()
      assert.ok(Number(await p.locator('.liveYou i:last-of-type b').textContent())>0)
      assert.equal(await rows.nth(5).locator('i:first-of-type b').textContent(),'')
      assert.deepEqual(await timers(5),['',''])
      assert.ok((await timers(6)).every(t=>/^~\d+$/.test(t)))
      const seconds=Number(await rows.nth(2).locator('em').textContent())
      assert.ok(seconds>0&&seconds<=30)
      await p.locator('#liveScore img[src]').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())))
      await p.waitForFunction(t=>g.time>t+.35,initial[0])
      if(cdp||!touch)assert.ok(await p.evaluate(x=>g.input.move.x>.9&&g.player.x>x,initial[1]))
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/live-')+width+'.jpg'})
      const fits=async()=>assert.deepEqual(await p.evaluate(()=>{
        const layer=document.querySelector('#liveScore'),safe=layer.getBoundingClientRect()
        return [...layer.querySelectorAll('header,footer,.liveHero,.liveStats strong,.liveStats span,.liveSlots b,.liveValues span')].filter(el=>{
          const b=el.getBoundingClientRect()
          if(!b.width)return false
          const row=el.closest('.liveHero')?.getBoundingClientRect()||safe
          return b.left<safe.left-.5||b.top<row.top-.5||b.right>safe.right+.5||b.bottom>row.bottom+.5||
            b.top<safe.top-.5||b.bottom>safe.bottom+.5||el.scrollWidth>el.clientWidth+1
        }).map(el=>[el.className,el.textContent,el.scrollWidth,el.clientWidth])
      }),[])
      async function compact(){
        const size=await p.locator('.liveYou strong').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))
        assert.ok(size>=(width===320?9.5:12),'Hero name too small at '+width+' × '+height)
        await fits()
      }
      if(height===260||height===420)await compact()
      else await fits()
      const compare=async show=>{
        const y=score.y+(show?56:0)
        if(cdp)await send('touchMove',right,{...score,y})
        else if(touch)await p.mouse.move(score.x,y)
        else if(show)await p.keyboard.down('Shift')
        else await p.keyboard.up('Shift')
        await p.waitForSelector('.liveYou '+(show?'.liveValues':'.liveSlots'))
      }
      await compare(true)
      await fits()
      // The screen is still landscape, but side cutouts leave a nearly
      // square safe area. The held preview must reflow without a new tap.
      if(width===568){
        const inset=px=>p.evaluate(px=>{
          document.documentElement.style.setProperty('--safe-insets','0 '+px+'px')
        },px)
        await inset(54)
        await compact()
        await compare(false)
        await fits()
        await compare(true)
        await inset(0)
        await fits()
      }
      const report=()=>p.evaluate(async()=>{
        const {reportAttributes}=await import('./report-attributes.js')
        const names=['Max HP','Physical attack','Magic attack','Physical defense','Magic defense']
        return g.heroes.flatMap(u=>{
          const attrs=reportAttributes(u)
          return names.map(name=>String(Math.round(attrs.find(row=>row[0]===name)[2])))
        })
      })
      assert.deepEqual(await p.locator('.liveValues b').allTextContents(),await report())
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/live-')+'values'+width+'.jpg'})
      await p.evaluate(()=>{
        g.player.bag.pop()
        g.player.commonReady=g.time
        g.score[0]++
        g.spellReports.clear()
        g.heroes[2].deadUntil=g.time-1
      })
      // A HUD refresh can observe the updated score before the next 30 Hz
      // simulation step actually revives the ally.
      await p.waitForFunction(()=>g.heroes[2].hp>0&&
        document.querySelector('#liveScore header em').textContent==='26'&&
        !document.querySelectorAll('.livePortrait em')[2].textContent)
      assert.deepEqual(await p.locator('.liveValues b').allTextContents(),await report())
      await compare(false)
      assert.equal(await p.locator('.liveYou i:last-of-type b').textContent(),'')
      assert.equal(await p.locator('.liveYou i img:not([hidden])').count(),5)
      assert.equal((await timers(0))[0],'')
      assert.equal((await timers(6))[0],'')
      assert.equal(await rows.nth(2).locator('em').textContent(),'')
      if(cdp)await send('touchEnd')
      else if(touch)await p.mouse.up()
      else{
        await p.keyboard.up('Tab')
        await p.keyboard.up('d')
      }
      await p.waitForSelector('#liveScore',{state:'hidden'})
      assert.equal(await p.isVisible('dialog'),false)
      if(cdp){
        // Only the primary touch can produce a compatibility click.
        for(const end of ['touchEnd','touchCancel']){
          await send('touchStart',{...score,id:1})
          await p.waitForSelector('#liveScore:not(.showValues)')
          await send(end)
          await p.waitForSelector('#liveScore',{state:'hidden'})
          assert.equal(await p.isVisible('dialog'),false)
        }
      }else if(!touch){
        await p.keyboard.down('Tab')
        await p.waitForSelector('#liveScore')
        await p.keyboard.press('Escape')
        await p.keyboard.up('Tab')
        await p.waitForSelector('.pauseMenu')
        assert.equal(await p.isVisible('#liveScore'),false)
        await press('#resume')
      }
      if(touch)await press('#score')
      else await p.keyboard.press('Tab')
      await p.waitForSelector('.board .you')
      await press('#resume')
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'live scores, movement, timers, gear and quick report passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
