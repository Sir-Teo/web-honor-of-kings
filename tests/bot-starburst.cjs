const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const shot=label=>process.env.CAPTURE?p.screenshot({path:'.work/bot-starburst-'+label+width+'.jpg'}):null
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Hou Yi")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),{purchase,indexOf}=await import('./equipment.js')
      const tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.game)return
        window.game=this
        const g=this,p=g.player,u=g.heroes.find(h=>h.team===p.team&&h.hero.lane==='Roaming')
        g.time=300
        g.wave=Infinity
        g.defend=()=>{}
        g.bot=(a,dt)=>{if(a===u)g.heroBot(a,dt)}
        Object.assign(u,{x:60,y:94,step:4,gold:3000,common:'flash',commonReady:800,nextShop:800,cd:[800,800,800]})
        if(!purchase(u,indexOf(1747)))throw Error('Cannot buy Starspring')
        Object.assign(p,{x:52.2,y:94,max:8000,hp:1400,maxMana:1000,mana:100})
        window.support=u
        window.pulses=[]
        window.walk=n=>{
          for(let i=0;i<n;i++){
            g.input.move={x:p.x>41?-1:0,y:0}
            tick.call(g,1/30)
            if(p.starPulse&&p.starPulse.at!==pulses.at(-1))pulses.push(p.starPulse.at)
          }
          return [p.x,u.x,pulses.length,u.hero.name]
        }
      }
    })
    await press('.confirm button')
    await p.waitForFunction(()=>window.game)
    const [x,supportX,n,name]=await p.evaluate(()=>walk(69))
    assert.ok(x<45&&supportX<53)
    assert.equal(n,4)
    const badge=p.locator('#buffs [data-effect=starburst]')
    const portrait=p.locator('#allies [data-tether=linked]')
    await p.waitForSelector('#buffs [data-effect=starburst][data-timer="×6"]')
    assert.match(await portrait.getAttribute('aria-label'),/Starburst ×6/)
    await shot('follow')
    await press('#pause')
    await press('.pauseMenu nav button:nth-child(2)')
    const stats=await p.innerText('.pauseMenu dl')
    assert.ok(stats.includes(name))
    assert.match(stats,/Last pulse\s+\d+ HP · 25 MP/)
    assert.doesNotMatch(stats,/Starburst charges/)
    await press('#resume')
    const [end,escort,count]=await p.evaluate(()=>walk(88))
    assert.equal(count,10)
    assert.ok(end<=41&&escort-end<=8)
    await badge.waitFor({state:'detached'})
    await portrait.waitFor({state:'detached'})
    assert.deepEqual(await p.evaluate(()=>[support.stars,!!game.player.roam,!!support.link]),[1,false,false])
    await shot('last')
    assert.deepEqual(errors,[])
    console.log(width,height,name,'followed the player through all ten pulses')
  }catch(e){await shot('error');throw e}
  finally{await p.close()}
}
;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[844,390],[320,568]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
