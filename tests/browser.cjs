// Run against a local static server with Playwright and Chrome installed.
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4180/'
async function main(){
  const browser=await launchChrome({canvas:process.env.CANVAS==='1'})
  try{
    for(const [n,width,height] of [[0,1280,720],[1,390,844],[2,844,390],[3,320,568],[4,768,1024],[5,1024,768],[6,375,812],[7,915,412],[8,360,780],[9,375,812],[10,900,420],[11,720,360],[12,768,1024],[13,360,780],[14,390,844],[15,844,390],[16,375,812],[17,915,412],[18,390,844],[19,900,420],[20,390,844]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.status()+' '+r.url())})
      p.setDefaultTimeout(30000)
      await p.goto(url)
      await p.tap('#settings')
      await p.selectOption('[name=quality]',n%2?'eco':'high')
      await p.locator('[name=target][value=weak]').check()
      await p.tap('[name=auto]')
      await p.tap('.settings .gold')
      await p.tap('#equipment')
      await p.getByRole('button',{name:'Magic',exact:true}).tap()
      assert.equal(await p.locator('[data-order="1"]').count(),0)
      await p.getByRole('button',{name:'Physical',exact:true}).tap()
      await p.tap('[data-order="1"]')
      await p.tap('dialog .gold')
      await p.reload()
      await p.tap('#settings')
      assert.equal(await p.inputValue('[name=target]:checked'),'weak')
      assert.equal(await p.isChecked('[name=auto]'),false)
      await p.tap('.settings > [type=button]')
      await p.tap('#guide')
      await p.tap('dialog .gold')
      await p.tap('#heroes')
      if(n===18){
        await p.tap('.browse')
        await p.locator('.gallery nav').getByText('Clash Lane').tap()
        assert.equal(await p.locator('.gallery div button:visible').count(),5)
        await p.locator('.gallery div').getByText('Kaizer').tap()
      }else await p.locator('.roster button').nth(n).tap()
      const selected=await p.locator('.bio h1').textContent()
      assert.equal(await p.locator('.stats b').count(),4)
      await p.tap('.confirm button')
      await p.waitForSelector('.ally')
      await p.tap('.back')
      assert.equal(await p.locator('.profile').textContent(),selected)
      await p.tap('#play')
      const hero=p.locator('.roster button').nth(n)
      await hero.tap()
      const name=await hero.textContent()
      assert.equal(await p.locator('.bio h1').textContent(),name)
      const portraits=sel=>p.locator(sel).evaluateAll(nodes=>nodes.map(n=>n.src))
      const lineup=await portraits('.ally img')
      const iconCount=n===14?4:3
      assert.equal(await p.locator('.skills button:not(.passive) img').count(),iconCount)
      for(const skill of await p.locator('.skills button').all())await skill.tap()
      const passive=await p.textContent('#description b')
      assert.equal(await p.locator('#description small').textContent(),'Passive')
      assert.ok((await p.locator('#description p').textContent()).length>30)
      assert.equal(await p.locator('.passive img').count(),1)
      // Supply three levels' worth of XP in the test page to exercise upgrades.
      await p.evaluate(async()=>{
        const {xpNeeded}=await import('./skill-order.js')
        const opening=xpNeeded(1)+xpNeeded(2)+xpNeeded(3)
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time)this.player.xp=opening
          tick.call(this,dt)
        }
      })
      await p.tap('#commonPick')
      assert.equal(await p.locator('[data-common] img').count(),11)
      await p.tap('[data-common=cleanse]')
      await p.tap('.confirm button')
      await p.waitForSelector('.loading',{state:'detached'})
      await p.waitForSelector('#score b')
      assert.equal(await p.locator('.spell img,#shadow img').count(),iconCount)
      assert.equal(await p.textContent('#common'),'Purify')
      assert.match(await p.locator('#common').evaluate(el=>getComputedStyle(el).backgroundImage),/common-cleanse.png/)
      if(n)await p.tap('#common')
      else await p.keyboard.press('g')
      await p.waitForSelector('#common.cool')
      if(n===14){
        await p.tap('#shadow')
        await p.waitForSelector('#buffs .hiddenUntil')
      }
      const opensSecond=[0,2,3,6,11,13,15,18].includes(n)
      assert.equal(await p.locator('.spell.s1 i').textContent(),'Rank '+Number(opensSecond)+' of 6')
      await p.tap('.upgrade.s2')
      await p.waitForFunction(()=>document.querySelector('.spell.s2 i').textContent==='Rank 1 of 3')
      await p.keyboard.press(opensSecond?'1':'2')
      await p.waitForFunction(()=>['s0','s1'].every(s=>document.querySelector('.spell.'+s+' i').textContent==='Rank 1 of 6'))
      await p.tap('.upgrade.s0')
      await p.waitForFunction(()=>document.querySelector('.spell.s0 i').textContent==='Rank 2 of 6')
      assert.equal(await p.locator('.upgrade:visible').count(),0)
      const cdp=await p.context().newCDPSession(p)
      async function center(selector,id){
        const b=await p.locator(selector).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id}
      }
      const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const stick=await center('#stick',1),skill=await center('.spell.s0',2)
      await touch('touchStart',[stick])
      stick.y-=35
      await touch('touchMove',[stick])
      // Inspect steering just before the lift. A driver round trip during
      // the flick can turn it into a one-second hold on software renderers.
      await p.evaluate(()=>window.addEventListener('pointerup',()=>{
        window.steeringAtRelease=document.querySelector('#stick img').style.transform
      },{capture:true,once:true}))
      await Promise.all([
        touch('touchStart',[stick,skill]),
        touch('touchMove',[stick,{...skill,y:skill.y-38}]),
        touch('touchEnd',[])
      ])
      assert.match(await p.evaluate(()=>window.steeringAtRelease),/translate/)
      await p.waitForSelector('.s0.cool')
      await p.tap('#shop')
      assert.equal(await p.locator('.preferred').getAttribute('data-buy'),'1')
      await p.tap('[data-buy="1"]')
      assert.match(await p.locator('.equipment footer p').textContent(),/Iron Sword/)
      await p.tap('.inventory button')
      assert.equal(await p.locator('#sell').textContent(),'Sell +165')
      if(n===0){
        await p.tap('#sell')
        assert.equal(await p.locator('.inventory button').count(),0)
      }
      await p.tap('#resume')
      await p.tap('#score')
      assert.equal(await p.locator('.you .gear img').count(),n===0?0:1)
      assert.equal(await p.locator('.board>div').count(),10)
      assert.deepEqual(await portraits('.board:first-child>div>img'),lineup)
      assert.equal(new Set(await portraits('.board>div>img')).size,10)
      assert.match(await p.locator(".board .you").textContent(),/gold.*0 . 0 . 0.*dmg/s)
      await p.tap('#resume')
      await p.setViewportSize({width:height,height:width})
      await p.tap('#pause')
      assert.equal(await p.textContent('.abilityList article:first-child b'),passive)
      assert.match(await p.textContent('.abilityList article:nth-child(2) small'),/Rank 2/)
      await p.tap('.pauseMenu nav button:nth-child(2)')
      await p.waitForSelector('.pauseMenu dl:visible')
      assert.match(await p.textContent('.pauseMenu dl'),/Gold available/)
      await p.tap('.pauseMenu nav button:last-child')
      await p.waitForSelector('.keyList:visible')
      assert.equal(await p.locator('.pauseMenu').evaluate(el=>el.scrollWidth<=el.clientWidth),true)
      await p.tap('#replay')
      await p.waitForSelector('.loading',{state:'detached'})
      await p.tap('#pause')
      assert.equal(await p.textContent('#common'),'Purify')
      await p.tap('#leave')
      await p.waitForSelector('.roster')
      await p.tap('.back')
      await p.waitForSelector('#play')
      assert.deepEqual(errors,[])
      console.log(name,width,height,'OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
