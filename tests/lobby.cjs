const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,touch] of [[1366,768,false],[320,568,true],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=sel=>touch?p.tap(sel):p.click(sel)
      const key=k=>p.keyboard.press(k)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/lobby-'+name+width+'.jpg'})
      }
      await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({
        prepick:{order:['Roaming','Jungle'],starters:{},fill:false}
      })))
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.waitForFunction(()=>document.fonts.status==='loaded'&&document.querySelector('#play img')?.naturalWidth===158)
      assert.match(await p.textContent('#prepick'),/Roaming.*Jungle/)
      await p.waitForTimeout(450)
      await capture('home')
      assert.deepEqual(await p.evaluate(()=>{
        const list=[...document.querySelectorAll('.lobby button,.lobby .brand,.lobby h1')]
        return list.filter(el=>{
          const r=el.getBoundingClientRect()
          return r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1||r.top<0||
            el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1||
            (el.tagName==='BUTTON'&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        }).map(el=>el.id||el.className)
      }),[],width+' lobby fit')
      await press('#difficulty [value="Hard"]')
      if(touch)await press('#solo')
      else await key('x')
      await p.waitForSelector('.draft #practice')
      assert.match(await p.textContent('.browse'),/Practice/)
      assert.equal(await p.locator('.roster button').count(),21)
      if(touch)await press('.roster button:has-text("Angela")')
      else await key('ArrowRight')
      assert.equal(await p.textContent('.bio h1'),'Angela')
      await p.waitForSelector('.stage canvas')
      await p.waitForFunction(()=>document.querySelector('.stage').getAttribute('aria-busy')!=='true')
      if(process.env.CAPTURE)await p.waitForTimeout(1200)
      await capture('hero')
      if(touch)await press('#practice')
      else await key('Enter')
      await p.waitForSelector('.practicePicker')
      if(touch)await press('.opponents [value="166"]')
      else{
        await key('Home')
        await key('ArrowDown')
        assert.equal(await p.evaluate(()=>document.activeElement.value),'106')
        await key('ArrowRight')
        await key('ArrowUp')
        assert.match(await p.textContent('.opponentName'),/Angela · Mirror/)
        await key('ArrowLeft')
      }
      assert.equal(await p.textContent('.opponentName'),'Arthur')
      await capture('opponent')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      if(touch)await press('.practicePicker .gold')
      else await key('Enter')
      await p.waitForFunction(()=>window.game?.practice&&game.time>.05)
      assert.deepEqual(await p.evaluate(()=>game.heroes.map(h=>h.hero.id)),[142,166])
      await press('#pause')
      await press('#leave')
      await p.waitForSelector('.draft #practice')
      assert.match(await p.textContent('.browse'),/Practice/)
      await press('.back')
      assert.equal(await p.textContent('#difficulty [aria-pressed=true]'),'Hard')
      if(touch)await press('#play')
      else await key('Enter')
      await p.waitForSelector('.ally')
      assert.match(await p.textContent('.confirm'),/Hard AI/)
      assert.deepEqual(errors,[])
      console.log(width,height,'Lobby, Practice matchup and return to 5v5 OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
