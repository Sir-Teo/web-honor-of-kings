const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

function forceCanvas(){
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...args){
    return type.startsWith('webgl')?null:get.call(this,type,...args)
  }
}

// Use the public moving-target drill. Hold one enemy attack clip after
// the model arrives and check that the running pose survives promotion.
async function opponent(browser){
  const page=await browser.newPage({viewport:{width:740,height:320},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(forceCanvas)
  let release,waiting=false
  const gate=new Promise(done=>release=done)
  try{
    await page.route('**/assets/167-atk1.json',async route=>{
      waiting=true
      await gate
      await route.continue()
    })
    await page.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',`$&
        const opponent=game.heroes.find(u=>u.hero.id===167)
        window.enemyFrame={drawn:flat.actors.drawn.has(opponent),ready:models.get(opponent),staged:arrivals.get(opponent)}`)
      await route.fulfill({response,body})
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    for(const selector of ['#solo','.roster button:has-text("Arthur")','#practice','.opponents [value="167"]',
      '.practicePicker .gold','#training','.practiceSpeed [aria-keyshortcuts="1"]','[data-targets]',
      '[data-motion=strafe]','[data-formation=solo]'])await page.tap(selector)
    await page.waitForSelector('#practiceStep:visible')
    await page.evaluate(()=>{for(let i=0;i<4;i++)document.querySelector('#practiceStep').click()})
    await page.waitForFunction(()=>window.enemyFrame?.drawn&&enemyFrame.staged?.last==='Run')
    assert.ok(waiting)
    const model=await page.evaluateHandle(()=>enemyFrame.staged)
    assert.ok(await page.evaluate(()=>!enemyFrame.ready&&!enemyFrame.staged.clips.Atk1))
    if(process.env.CAPTURE)await page.screenshot({path:'.work/entry-opponent.jpg'})
    release()
    await page.waitForFunction(()=>enemyFrame.drawn&&enemyFrame.ready?.clips.Atk1)
    assert.ok(await page.evaluate(body=>!enemyFrame.staged&&enemyFrame.ready===body&&body.last==='Run',model))
    assert.deepEqual(errors,[])
    console.log('Canvas draws a strafing opponent before the attack track arrives and keeps the same model')
  }finally{
    release()
    await page.close()
  }
}

async function run(){
  const browser=await launch()
  try{
    await opponent(browser)
    for(const [width,height,id] of [[844,390,110],[390,844,537],[1280,720,166],[740,320,193]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000})
      const errors=[],requests=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',r=>requests.push(r.url().split('/').at(-1)))
      page.setDefaultTimeout(10000)
      await page.addInitScript(forceCanvas)
      let startCombat,resume,attempts=0
      // The initial walk-only stage lasts until the attack set is ready.
      const attack=new Promise(done=>startCombat=done)
      await page.route('**/assets/'+id+'-atk1.json',async route=>{
        await attack
        await route.continue()
      })
      const hold=new Promise(done=>resume=done)
      await page.route(/\/(?:\d+|legacy)-(?:dead|stun)(?:_suit)?\.json$/,async route=>{
        await hold
        if(route.request().url().endsWith('/'+id+'-dead.json')&&++attempts===1&&width===390){
          await route.abort()
        }else await route.continue()
      })
      await page.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',`
          flat.actors.paint(ctx,models,screen,s,t)
          window.drawn=new Set(flat.actors.drawn)
          window.ready=models
          window.current=arrivals.get(player)
          window.frame=t`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.click('#play')
      await page.evaluate(async id=>{
        const {Match}=await import('./game.js')
        const {heroes}=await import('./heroes.js')
        const pick=heroes.find(h=>h.id===id)
        document.querySelector('.roster button:nth-child('+(heroes.indexOf(pick)+1)+')').click()
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          window.allies=this.heroes.filter(u=>u.team===this.player.team)
          this.time=1
        }
      },id)
      await page.click('.confirm button')
      await page.waitForFunction(()=>window.game&&window.drawn)
      assert.equal(await page.evaluate(()=>game.player.hero.id),id)
      await page.waitForFunction(()=>allies.every(u=>drawn.has(u))&&drawn.has(game.bases[0])&&
        [...drawn].some(u=>u?.kind==='tower'&&u.team===0))
      assert.ok(await page.evaluate(()=>!ready.has(game.player)&&current.last==='Idle'))
      const body=await page.evaluateHandle(()=>current)
      if(process.env.CAPTURE)await page.screenshot({path:(process.env.BOW_CAPTURE||'.work/entry-')+id+'-spawn.jpg'})
      await page.evaluate(()=>{
        Object.assign(game.player,{x:7,y:93,moving:true,runDistance:4,runYaw:.4})
        game.time=2
      })
      await page.waitForFunction(()=>frame===2&&current?.last==='Run')
      assert.ok(await page.evaluate(()=>drawn.has(game.player)&&current.position.x===7&&current.position.z===93))
      const before=requests.filter(f=>f===id+'-run.json').length
      startCombat()
      await page.waitForFunction(()=>allies.every(u=>ready.has(u)&&drawn.has(u)))
      // No hero's stun or defeat clips have arrived. Both loading slots
      // must still pass to newly visible units, including the enemy.
      await page.evaluate(()=>{
        window.enemy=game.heroes[5]
        Object.assign(enemy,{x:game.player.x+2,y:game.player.y-1,revealed:30})
        Object.assign(game.player,{moving:false,legacyUntil:game.player.hero.id===537?30:0,
          armorUntil:game.player.hero.id===193?10:0})
        game.time=3
        game.attack(game.player,enemy)
        game.time=3.1
      })
      await page.waitForFunction(()=>frame===3.1&&ready.has(enemy)&&drawn.has(enemy))
      assert.ok(await page.evaluate(b=>b===ready.get(game.player)&&drawn.has(game.player)&&
        !b.clips.Dead&&!b.clips.Stun&&b.last===game.player.action+(b.suit?'_Suit':'')&&b.last.startsWith('Atk'),body))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/entry-'+id+'-swing.png'})
      await page.evaluate(()=>{
        game.player.stun=6
        game.time=3.2
      })
      await page.waitForFunction(()=>frame===3.2)
      assert.ok(await page.evaluate(()=>drawn.has(game.player)&&ready.get(game.player).last==='Idle'))
      await page.evaluate(()=>{
        Object.assign(enemy,{hp:0,defeat:{at:game.time,visible:true}})
        game.time=3.3
      })
      await page.waitForFunction(()=>frame===3.3)
      assert.ok(await page.evaluate(()=>!drawn.has(enemy)&&!ready.get(enemy).visible))
      resume()
      await page.waitForFunction(()=>allies.every(u=>ready.get(u)?.clips.Dead)&&
        ready.get(game.player).last===(game.player.hero.id===193?'Stun_Suit':'Stun')&&
        ready.get(enemy).last==='Dead'&&drawn.has(enemy))
      assert.ok(await page.evaluate(b=>ready.get(game.player)===b&&!current,body))
      assert.equal(before,1)
      assert.equal(requests.filter(f=>f===id+'-run.json').length,1)
      assert.equal(attempts,width===390?2:1)
      assert.deepEqual(errors,[])
      console.log(width,id,'opening walk, combat, enemy streaming, late stun and defeat on the same models passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
