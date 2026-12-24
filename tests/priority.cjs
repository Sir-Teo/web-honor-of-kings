// Exercise the actual radio group and real game targeting on a frozen lane.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      const priority=p.getByRole('radiogroup',{name:'Basic Attack Target Priority'})
      const control=key=>p.locator('[name=target][value='+key+']')
      const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).target)
      const choose=async key=>{
        const label=control(key).locator('..').locator('span')
        if(touch)await label.tap()
        else await label.click()
        assert.ok(await control(key).isChecked())
      }
      const check=async mode=>{
        // Lobby panels load asynchronously, including when reopened.
        await priority.waitFor()
        assert.equal(await priority.locator('input:checked').count(),1)
        assert.ok(await control(mode).isChecked())
        assert.equal(await priority.getByRole('radio').count(),3)
        assert.ok(await priority.evaluate(el=>[el,...el.querySelectorAll('label,span')].every(n=>
          n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().right<=innerWidth+1)))
      }
      const capture=async label=>{
        await priority.evaluate(el=>el.scrollIntoView({block:'center'}))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/pick-'+label+'-'+browser.browserType().name()+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(()=>localStorage.setItem('hok.preferences',JSON.stringify({target:'default'})))
      await p.reload()
      await press('#settings')
      await press('[aria-controls=optionsAttack]')
      await check('weak')
      await capture('base')
      await press('.targetPriority summary')
      assert.match(await p.innerText('.targetPriority details'),/500 of 5,000/)
      await choose('absolute')
      await check('absolute')
      await capture('help')
      await press('form.settings > [type=button]')
      assert.equal(await read(),'default')
      await press('#settings')
      await check('weak')
      await choose('absolute')
      await press('form.settings .gold')
      assert.equal(await read(),'absolute')
      await p.reload()
      await press('#play')
      await press('.roster button:has-text("Wang Zhaojun")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          Object.assign(this.player,{x:50,y:50})
          Object.assign(this.heroes[5],{x:55,y:50,hp:500,max:5000,revealed:60})
          Object.assign(this.heroes[6],{x:50,y:54,hp:300,max:1000,revealed:60})
          this.add(1,'minion',{x:49,y:50},1,10,1).skin='wizard1'
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game&&document.querySelector('#score b'))
      const picks=()=>p.evaluate(()=>[game.attackTarget(),game.attackMoveScan().target,game.resolveCast(game.player,0).target].map(e=>game.heroes.indexOf(e)))
      assert.deepEqual(await picks(),[6,6,6])
      if(touch)await press('#pause')
      else await p.keyboard.press('Escape')
      await press('.pauseMenu nav button:nth-child(3)')
      await press('[aria-controls=optionsAttack]')
      await check('absolute')
      await choose('near')
      await check('near')
      await capture('live')
      assert.equal(await read(),'near')
      assert.deepEqual(await picks(),[-1,-1,-1])
      await control('near').press('ArrowLeft')
      assert.equal(await read(),'absolute')
      await control('absolute').press('ArrowLeft')
      await check('weak')
      assert.equal(await read(),'weak')
      await press('.pauseMenu nav button:last-child')
      assert.match(await p.innerText('.keyList'),/Lowest Health Percentage/)
      await press('#resume')
      assert.deepEqual(await picks(),[5,5,5])
      // Keep manual selection, the Ctrl preview and spell aim separate.
      await p.evaluate(()=>{game.heroes[5].immune=game.time+2})
      assert.deepEqual(await picks(),[5,6,5])
      await p.evaluate(()=>{game.player.hits=2})
      assert.deepEqual(await picks(),[5,5,5])
      await p.evaluate(()=>{game.heroes[5].invulnerable=game.time+1})
      assert.deepEqual(await picks(),[5,6,6])
      assert.deepEqual(errors,[])
      console.log(width,height,'target priority, help, migration, input, live selection and saved settings passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
