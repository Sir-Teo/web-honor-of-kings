const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[568,320,true],[1024,768,true],[640,360,false]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      const errors=[]
      p.setDefaultTimeout(8000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const key=k=>p.keyboard.press(k)
      const capture=async label=>{
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+label+width+'.jpg'})
      }
      const visible=()=>p.waitForFunction(()=>{
        const grid=document.querySelector('.roster').getBoundingClientRect()
        const b=document.querySelector('.roster [aria-pressed=true]').getBoundingClientRect()
        return b.top>=grid.top-1&&b.bottom<=grid.bottom+1&&b.left>=grid.left-1&&b.right<=grid.right+1
      })
      const check=async()=>{
        const blocked=await p.evaluate(()=>[...document.querySelectorAll('.team button,.selectionTools button,.skills button,.confirm button,#skillDetails,#lanePick,#expandRoster,.libraryActions button')].filter(b=>{
          if(!b.offsetWidth)return false
          const r=b.getBoundingClientRect()
          return r.x<0||r.right>innerWidth+1||r.y<0||r.bottom>innerHeight+1||
            !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }).map(b=>b.id||b.outerHTML.slice(0,90)))
        assert.deepEqual(blocked,[],width+' controls covered '+blocked)
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.waitForSelector('#expandRoster')
      await p.evaluate(()=>document.fonts.ready)
      const grid=p.locator('.roster')
      const first=await grid.locator('button').first().boundingBox()
      const second=await grid.locator('button').nth(1).boundingBox()
      assert.ok(first.x<second.x&&first.y===second.y&&second.x+second.width<width*.25)
      assert.ok((await p.locator('.ally').first().boundingBox()).x>width*.75)
      assert.equal(await grid.evaluate(n=>n.scrollHeight>n.clientHeight&&n.scrollWidth===n.clientWidth),true)
      const names=await grid.locator('button span').allTextContents()
      for(const [k,n] of [['ArrowUp',20],['ArrowDown',0],['ArrowRight',1],['ArrowUp',19],['ArrowDown',1]]){
        await key(k)
        assert.equal(await p.textContent('.bio h1'),names[n])
        await visible()
      }
      if(!touch){
        await p.mouse.move(first.x+first.width/2,first.y+first.height/2)
        await p.mouse.wheel(0,200)
        await p.waitForFunction(()=>document.querySelector('.roster').scrollTop>50)
      }else if(browser.browserType().name()==='chromium'){
        const session=await p.context().newCDPSession(p)
        const x=first.x+first.width/2
        const swipe=(type,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x,y}]:[]})
        await swipe('touchStart',height*.8)
        for(let i=1;i<=6;i++)await swipe('touchMove',height*(.8-i*.08))
        await swipe('touchEnd')
        await p.waitForFunction(()=>document.querySelector('.roster').scrollTop>50)
        assert.equal(await p.textContent('.bio h1'),names[1])
        await session.detach()
      }
      await press('#expandRoster')
      await p.fill('.gallery [type=search]','Gao Changgong')
      await key('Enter')
      await p.waitForFunction(()=>document.querySelector('.bio h1').textContent==='Gao Changgong')
      await visible()
      assert.ok(await p.locator('.roster [aria-pressed=true]:focus').count())
      await p.waitForSelector('.stage[aria-busy=false]')
      assert.deepEqual(await grid.locator('button span').evaluateAll(labels=>labels.filter(s=>
        s.scrollHeight>s.clientHeight+1||s.scrollWidth>s.clientWidth+1).map(s=>s.textContent)),[])
      await capture('grid')
      await check()
      await p.setViewportSize({width:height,height:width})
      await p.waitForSelector('#expandRoster',{state:'hidden'})
      await visible()
      assert.equal(await grid.evaluate(n=>n.scrollWidth>n.clientWidth),true)
      await p.setViewportSize({width,height})
      await p.waitForSelector('#expandRoster')
      await visible()
      await press('#teamView')
      await p.waitForSelector('.teamMode')
      assert.equal(await p.isVisible('#expandRoster'),false)
      await visible()
      await press('#teamView')
      await visible()
      await press('.back')
      await press('#heroes')
      await press('.roster button:has-text("Wang Zhaojun")')
      await visible()
      await capture('library')
      await check()
      assert.deepEqual(errors,[])
      console.log(width,'grid, arrows, gallery, rotation, team and library passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
