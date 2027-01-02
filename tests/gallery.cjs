const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function checkFavorites(browser,url){
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true})
  const a=await context.newPage(),b=await context.newPage()
  const open=async p=>{
    await p.goto(url)
    await p.tap('#heroes')
    await p.tap('.browse')
  }
  const favorite=(p,name)=>p.locator('.gallery input[aria-label="Favorite '+name+'"]')
  await open(a)
  await favorite(a,'Arthur').tap()
  await open(b)
  assert.ok(await favorite(b,'Arthur').isChecked())
  await favorite(a,'Arthur').tap()
  await favorite(a,'Angela').tap()
  await favorite(b,'Wukong').tap()
  await open(a)
  const saved=await a.locator('.gallery input:checked').evaluateAll(items=>items.map(item=>item.ariaLabel).sort())
  assert.deepEqual(saved,['Favorite Angela','Favorite Wukong'])
  await context.close()
  console.log('Two tabs kept independent favorite additions and removals after reload')
}

async function run(){
  const browser=await launch()
  try{
    const url=process.argv[2]||'http://127.0.0.1:4180/'
    await checkFavorites(browser,url)
    for(const [width,height] of [[1280,720],[320,568],[740,320],[390,844]]){
      const touch=width!==1280,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(6500)
      const press=s=>touch?p.tap(s):p.click(s)
      const view=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+name+width+'.jpg'})
      }
      await p.goto(url)
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {recordMatch}=await import('./history.js')
        for(const [id,winner] of [[142,0],[167,0],[167,0],[166,0],[166,1],[166,1]]){
          const g=new Match(heroes.find(h=>h.id===id))
          g.winner=winner
          g.time=300
          recordMatch(g)
        }
      })
      await press('#heroes')
      await p.waitForSelector('.heroTools .heart')
      if(touch)await press('.heroTools .heart')
      else await p.keyboard.press('f')
      assert.equal(await p.getAttribute('.heroTools .heart','aria-pressed'),'true')
      await press('.browse')
      await p.waitForFunction(()=>[...document.querySelectorAll('.gallery img')].every(i=>i.naturalWidth))
      await view('browse')
      const count=()=>p.locator('.gallery div button:visible').count()
      assert.equal(await count(),21)
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.gallery,.gallery div,.filters,.gallery small')].every(el=>el.scrollWidth<=el.clientWidth+1)))
      const sort=mode=>p.selectOption('.gallery header select',mode)
      const first=p.locator('.gallery article:visible').first()
      assert.equal(await p.locator('.gallery article .proficiency').count(),3)
      for(const [mode,name,stat] of [['games','Arthur','3 games'],['points','Arthur','40 pts'],['wins','Wukong','100% · 2/2']]){
        await sort(mode)
        assert.equal(await first.locator('b').textContent(),name)
        assert.equal(await first.locator('span').textContent(),stat)
        assert.ok(await p.locator('.gallery').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      }
      await view('browse-stats')
      await sort('recent')
      assert.equal(await first.locator('b').textContent(),'Arthur')
      await sort('name')
      assert.equal(await first.locator('b').textContent(),'Angela')
      await sort('default')
      const tabs=p.locator('.gallery nav button')
      for(const [i,key] of ['clash','jungle','mid','roam','farm'].entries()){
        if(touch)await tabs.nth(i+1).tap()
        else{
          if(!i)await tabs.first().focus()
          await p.keyboard.press('ArrowRight')
          assert.ok(await tabs.nth(i+1).evaluate(b=>b===document.activeElement))
        }
        const img=tabs.nth(i+1).locator('img')
        assert.equal(await img.getAttribute('src'),'assets/select-'+key+'-gold.png')
        assert.equal(await img.evaluate(async el=>{await el.decode();return el.naturalWidth}),109)
        assert.equal(await p.locator('.gallery nav img[src$="-gold.png"]').count(),1)
      }
      if(touch)await tabs.first().tap()
      else await p.keyboard.press('Home')
      assert.equal(await count(),21)
      await press('.gallery input[aria-label="Favorite Angela"]')
      await press('.gallery .filters button')
      assert.equal(await count(),2)
      await p.selectOption('.gallery .filters select','Mage')
      assert.equal(await count(),1)
      await p.locator('.gallery nav').getByText('Clash Lane').click()
      await press('.gallery p button')
      assert.equal(await count(),21)
      await p.locator('.gallery nav').getByText('Clash Lane').click()
      assert.equal(await count(),5)
      await press('.gallery [aria-label="Kaizer"]')
      assert.equal(await p.textContent('.bio h1'),'Kaizer')
      // Finish the selected hero's asset requests before navigating away.
      await p.waitForLoadState('networkidle')
      await p.reload()
      await press('#play')
      await view('draft-fav')
      if(touch)await press('.browse')
      else{
        await p.keyboard.press('/')
        await p.waitForSelector('.gallery input[type=search]:focus')
      }
      await press('.gallery .filters button')
      assert.equal(await count(),2)
      await press('.gallery input[aria-label="Favorite Angela"]')
      assert.equal(await count(),1)
      await press('.gallery .filters button')
      await sort('wins')
      await p.fill('.gallery [type=search]','o')
      assert.equal(await first.locator('b').textContent(),'Wukong')
      await p.keyboard.press('Enter')
      assert.equal(await p.textContent('.bio h1'),'Wukong')
      await press('.browse')
      await p.fill('.gallery [type=search]','LUBAN NO7')
      assert.equal(await count(),1)
      await p.keyboard.press('Enter')
      assert.equal(await p.textContent('.bio h1'),'Luban No.7')
      assert.equal(await p.locator('.roster .saved').count(),1)
      assert.deepEqual(errors,[])
      console.log(width,height,'Hero filters, favorite persistence, search and draft OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
