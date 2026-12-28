const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(webgl?45000:20000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const press=s=>touch?p.tap(s):p.click(s)
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Consort Yu")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {disable}=await import('./rewards.js')
      const tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.g)return
        const g=window.g=this
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.time=60
        Object.assign(g.settings,{holdSkillInfo:false,autoAttack:false,skillLabels:true})
        Object.assign(g.player,{x:50,y:50,ranks:[1,1,1],level:4})
        const foe=window.foe=Object.assign(g.heroes[5],{x:55,y:50,revealed:100})
        window.advance=n=>{while(n--)tick.call(g,1/30)}
        if(!g.cast(g.player,0,{x:1,y:0}))throw Error('Oak Bolt did not start')
        disable(g,foe,g.player,60.1)
        disable(g,foe,g.player,60.2,'silence')
      }
    })
    await press('.confirm button')
    await p.waitForFunction(()=>!!window.g?.player.oak)
    assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    const slot=p.locator('.spell.s2')
    const gesture=await skillGesture(p,slot,touch)
    if(!touch){
      const hint=p.locator('#castHint')
      await p.mouse.move(width*.65,height*.5)
      await p.keyboard.down('r')
      await p.waitForFunction(()=>g.input.castTarget===foe)
      assert.match(await hint.innerText(),/Release to queue · 0\.2s/)
      await p.keyboard.press('Escape')
      await p.keyboard.up('r')
      await p.evaluate(()=>{g.settings.clickCast=true})
      await gesture.down()
      await p.waitForFunction(()=>g.input.castTarget===foe)
      assert.match(await hint.innerText(),/Release to aim/)
      await gesture.up()
      assert.match(await hint.innerText(),/Left-click to queue · 0\.2s/)
      await p.keyboard.press('Escape')
      assert.equal(await hint.textContent(),'')
      await p.evaluate(()=>{g.settings.clickCast=false})
    }
    await gesture.down()
    await p.waitForFunction(()=>g.input.castTarget===foe)
    const prompt=await p.evaluate(()=>[...document.querySelectorAll('#buffs .caption,#castHint,#status span')].map(el=>el.textContent).join(' '))
    assert.match(prompt,/Release to queue · 0\.2s/)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/interrupt-hold-'+width+'.png'})
    await gesture.up()
    await p.waitForSelector('.spell.s2[data-queued]')
    assert.equal(await slot.locator('span').first().getAttribute('data-queue-wait'),'0.2s')
    assert.match(await slot.getAttribute('aria-description'),/Stunned · 0\.2s remaining/)
    await p.evaluate(()=>advance(3))
    await p.waitForFunction(()=>document.querySelector('.s2').firstChild.dataset.queueWait==='0.1s')
    assert.match(await slot.getAttribute('aria-description'),/Silenced · 0\.1s remaining/)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/interrupt-queue-'+width+'.png'})
    await p.evaluate(()=>advance(2))
    assert.ok(await p.evaluate(()=>g.input.bufferedSkill?.i===2&&!g.player.oak&&!g.player.cd[2]))
    await p.evaluate(()=>advance(1))
    await p.waitForSelector('.spell.s2[data-queued]',{state:'detached'})
    assert.ok(await p.evaluate(()=>g.player.vault?.target===foe&&g.player.vault.start===60.2&&!g.oakBolts.length))
    assert.deepEqual(errors,[])
    console.log(width,'held prompt, countdown, silence and release passed')
  }finally{await p.close()}
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl})
  try{for(const size of [[740,320],[320,568],[1280,720]])await check(browser,...size)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
