const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function checkCards(browser){
  const p=await browser.newPage({hasTouch:true,isMobile:true})
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  for(const [width,height] of [[320,568],[360,640],[390,844],[541,320],[568,320],[640,320],[740,320],[844,390],[1280,720]]){
    await p.setViewportSize({width,height})
    const clipped=await p.evaluate(async()=>{
      const {editLoadouts}=await import('./loadout-ui.js')
      const {heroes}=await import('./heroes.js')
      const {settings}=await import('./settings.js')
      const dialog=document.querySelector('dialog')
      const issues=[]
      for(const hero of heroes){
        editLoadouts(dialog,hero,settings,()=>{})
        await document.fonts.ready
        const body=dialog.querySelector('.setupBody')
        const controls=dialog.querySelectorAll('.loadouts,header,footer,.setupBody,button,.kitItems,nav,.kitItems>*,strong,small')
        if([dialog,body].some(el=>el.scrollHeight>el.clientHeight+1)||
           [...controls].some(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1))issues.push(hero.name)
        dialog.close()
      }
      return issues
    })
    assert.deepEqual(clipped,[],`Loadout overflow at ${width}×${height}`)
  }
  await p.close()
}

async function run(){
  const canvas=process.env.CANVAS==='1'
  const browser=canvas?await launch.launchChrome({canvas}):await launch()
  try{
    await checkCards(browser)
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(8000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      const open=()=>hasTouch?press('#loadoutPick'):p.keyboard.press('b')
      const slot=n=>press('.loadouts nav button:nth-child('+n+')')
      const edit=kind=>press('[data-edit='+kind+']')
      const closeChild=()=>p.waitForSelector('body>dialog:nth-of-type(2)',{state:'detached'})
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await open()
      if(hasTouch)await slot(2)
      else{
        await p.waitForSelector('.loadouts')
        await p.keyboard.press('3')
        await p.keyboard.press('ArrowLeft')
        assert.equal(await p.getAttribute('.loadouts nav button:nth-child(2)','aria-pressed'),'true')
      }
      await edit('spell')
      await press('[data-common="execute"]')
      await closeChild()
      await edit('arcana')
      await p.selectOption('.arcEditor select','Tank')
      await press('.arcEditor [data-save]')
      await closeChild()
      await edit('build')
      await press('[data-gear="1111"]')
      await press('#done')
      await closeChild()
      assert.match(await p.innerText('[data-edit=build]'),/Iron Sword/)
      assert.match(await p.innerText('[data-edit=arcana]'),/Fate ×10/)
      assert.match(await p.innerText('[data-edit=spell]'),/Execute/)
      if(width===320)assert.ok(await p.evaluate(()=>{
        const body=document.querySelector('.setupBody')
        return body.scrollHeight<=body.clientHeight+1
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/setup'+width+'.jpg'})
      await press('.loadouts .gold')
      await p.reload()
      await press('#heroes')
      assert.match(await p.innerText('#loadoutPick'),/Loadout 2/)
      await open()
      await slot(1)
      assert.match(await p.innerText('[data-edit=spell]'),/Flash/)
      await slot(2)
      await press('.loadouts [data-reset]')
      assert.match(await p.innerText('[data-edit=spell]'),/Flash/)
      await press('.loadouts header [aria-label=Cancel]')
      await press('.confirm button')
      assert.match(await p.innerText('#commonPick'),/Execute/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/prepare'+width+'.jpg'})
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('.confirm button')
      // Software WebGL can take several seconds to render the first match frame.
      const loading={timeout:60000}
      await p.waitForSelector('#quick',loading)
      await p.waitForFunction(()=>window.game?.time>0,null,loading)
      assert.equal(await p.evaluate(()=>game.player.common),'execute')
      assert.equal(await p.evaluate(()=>game.player.arcana[0]),10)
      assert.match(await p.getAttribute('#quick','aria-label'),/Iron Sword for 275/)
      assert.deepEqual(errors,[])
      console.log(width,height,'Loadout changes, cancel, reload and battle OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
