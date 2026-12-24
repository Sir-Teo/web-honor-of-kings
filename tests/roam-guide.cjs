const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const gesture=require('./skill-gesture.cjs')

async function check(browser,width,height,canvas){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:canvas?'reduce':'no-preference'})
  p.setDefaultTimeout(9000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const shot=label=>process.env.CAPTURE?p.screenshot({path:'.work/roam-guide-'+label+width+'.jpg'}):null
  if(canvas)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:get.call(this,type,...args)
    }
  })
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Cai Yan")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),{indexOf,purchase}=await import('./equipment.js')
      const tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.game)return
        window.game=this
        this.bot=this.defend=()=>{}
        this.time=20
        this.wave=Infinity
        const [p,a,b]=this.heroes
        Object.assign(p,{gold:3000})
        if(!purchase(p,indexOf(1721)))throw Error('Rescue purchase')
        for(const [i,h] of [p,a,b].entries())Object.assign(h,{x:48+3*i,y:50,hp:900+i*100,max:5000,
          mana:100,maxMana:1000,vanguardAt:50,level:1,heroCombat:0})
        window.step=n=>{while(n-->0)tick.call(this,1/30)}
        window.switchGear=()=>{
          if(!purchase(p,indexOf(1747)))throw Error('Starburst swap')
          p.max=5000
          p.hp=900
          p.maxMana=1000
          p.mana=100
        }
      }
    })
    await press('.confirm button')
    const button=p.locator('#roam')
    await button.waitFor()
    const cover='#allies .teammate[data-coverage]'
    const covered=p.locator(cover)
    const tap=await gesture(p,button,touch)
    if(touch)await tap.down()
    else await button.hover()
    await p.waitForFunction(s=>document.querySelectorAll(s).length===2,cover)
    assert.deepEqual(await covered.locator('.allyGain').allTextContents(),['+740','+740'])
    assert.match(await covered.first().getAttribute('aria-description'),/740 shield for 4s/)
    await shot('shield')
    if(touch){await tap.move(-32);await tap.up()}
    else await p.mouse.move(10,10)
    await p.waitForSelector(cover,{state:'detached'})
    assert.equal(await p.evaluate(()=>game.roaming[0].ready),0)
    await p.evaluate(()=>switchGear())
    await p.waitForSelector('#roam[aria-label=Starburst]')
    const hold=await gesture(p,button,touch)
    await hold.down()
    await p.waitForSelector(cover+'[data-coverage=Starburst]')
    assert.equal(await covered.count(),1)
    assert.equal(await covered.locator('.allyGain').textContent(),'+1500')
    assert.match(await covered.getAttribute('aria-description'),/1500 HP · 250 MP over 10 pulses/)
    await p.evaluate(()=>game.heroes[1].x=59)
    await p.waitForSelector('#allies .teammate:nth-child(2)[data-coverage=Starburst]')
    await shot('link')
    await hold.up()
    await p.waitForSelector(cover,{state:'detached'})
    assert.equal(await p.evaluate(()=>game.player.link?.ally===game.heroes[2]),true)
    await p.evaluate(()=>step(15))
    await p.waitForSelector('#buffs [data-effect=starburst][data-timer="×9"]')
    await p.waitForFunction(()=>document.querySelector('#allies .teammate:nth-child(2)').getAttribute('aria-label').includes('1350 HP expected'))
    await shot('cast')
    await press('#pause')
    await press('.pauseMenu nav button:nth-child(2)')
    assert.match(await p.innerText('.pauseMenu dl'),/Starburst ×9\s+1350 HP · 225 MP expected/)
    await press('#resume')
    await p.evaluate(()=>{game.heroes[2].x=60.1;step(1)})
    await p.waitForSelector('#buffs [data-effect=starburst]',{state:'detached'})
    assert.ok(await p.evaluate(()=>!game.player.link))
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas reduced':'WebGL','Rescue cancel, Starburst target, charge and break passed')
  }catch(e){await shot('error');throw e}
  finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[320,568,true],[844,390]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
