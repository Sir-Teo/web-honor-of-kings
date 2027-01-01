const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.world=scene;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(4)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.time=30;this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#quick')
      assert.match(await p.getAttribute('#quick','aria-label'),/Knowledge Gem for 300/)
      if(hasTouch)await press('#quick')
      else await p.keyboard.press('v')
      await p.waitForFunction(()=>game.player.roam?.tier===1)
      const gap=width===320?2:hasTouch?1:0
      await p.evaluate(gap=>game.heroes[5].level=1+gap,gap)
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Stats")')
      const stats=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.pauseMenu dl div')].map(row=>
        [row.querySelector('dt').textContent,row.querySelector('dd').textContent])))
      assert.equal(stats['Roaming farm share'],await p.evaluate(()=>+(25+game.time/48).toFixed(2)+'%'))
      assert.match(stats['Gold if paid now'],/ \+5$/)
      assert.equal(Object.entries(stats).find(([key])=>/^Income in \d+s$/.test(key))?.[1],
        ['+3g · +2 XP','+3g · +2.2 XP','+3g · +2.8 XP'][gap])
      assert.equal(Object.entries(stats).find(([key])=>/^Guerrilla in [123]s$/.test(key))?.[1],['+5 XP','+5.5 XP','+7 XP'][gap])
      await press('#resume')
      await p.evaluate(()=>game.player.gold=2000)
      if(hasTouch)await press('#shop')
      else await p.keyboard.press('b')
      await press('.equipment nav button:nth-last-child(2)')
      assert.equal(await p.locator('.goods [data-buy]').count(),11)
      assert.equal(await p.locator('.goods [data-buy]').filter({hasText:'Share 60% of Healing Dew'}).count(),11)
      assert.equal(await p.locator('.goods [data-buy]').filter({hasText:'25%–50%'}).count(),11)
      const blade=p.locator('.goods [data-buy]').filter({hasText:'Guardian · Redemption'}).first()
      assert.match(await blade.textContent(),/1780 gold/)
      if(hasTouch)await blade.tap()
      else await blade.click()
      assert.equal(await p.evaluate(()=>game.player.roam.tier),3)
      assert.ok(await p.evaluate(()=>document.querySelector('.equipment nav').scrollWidth<=document.querySelector('.equipment').clientWidth))
      await press('#resume')
      await p.waitForSelector('#roam')
      assert.equal(await p.getAttribute('#roam','aria-label'),'Rescue')
      const overlaps=await p.evaluate(()=>{
        const a=document.querySelector('#roam').getBoundingClientRect()
        return [...document.querySelectorAll('.battle button:not(#roam)')].filter(b=>{
          const r=b.getBoundingClientRect()
          return r.width&&r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top
        }).map(b=>b.id||b.className)
      })
      assert.deepEqual(overlaps,[])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/roam'+width+'.jpg'})
      if(hasTouch){
        const cdp=await p.context().newCDPSession(p)
        const center=async(selector,id)=>{
          const b=await p.locator(selector).boundingBox()
          return {x:b.x+b.width/2,y:b.y+b.height/2,id}
        }
        const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const stick=await center('#stick',1),rescue=await center('#roam',2)
        await touch('touchStart',[stick])
        stick.y-=28
        await touch('touchMove',[stick])
        await touch('touchStart',[stick,rescue])
        await touch('touchEnd',[rescue])
        await p.waitForSelector('#roam.cool')
        assert.match(await p.locator('#stick img').evaluate(el=>el.style.transform),/translate/)
        await touch('touchEnd',[])
      }
      else await p.keyboard.press('y')
      await p.waitForSelector('#roam.cool')
      assert.ok(await p.evaluate(()=>game.heroes.filter(h=>h.rescue>0).length>1))
      await p.waitForSelector('#buffs [data-effect=rescue]')
      assert.match(await p.getAttribute('#buffs [data-effect=rescue]','aria-label'),/Rescue · \d+ shield/)
      await p.waitForFunction(()=>world.children.filter(m=>m.name==='raylang_guanyu_m37_sea_01'&&m.visible).length>1)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/rescue-'+width+'.jpg'})
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        const ally=game.heroes[1]
        ally.gold=300
        purchase(ally,indexOf(1701))
      })
      await p.waitForSelector('#roam',{state:'hidden'})
      await press('#shop')
      await p.locator('.inventory .roamInactive').evaluate(async el=>{
        const icon=new Image()
        icon.src=getComputedStyle(el,'::after').backgroundImage.split('"')[1]
        await icon.decode()
      })
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gear-warning-'+width+'.jpg'})
      await press('.inventory .roamInactive')
      assert.match(await p.textContent('.equipment footer p'),/Inactive · Guardian/)
      await press('#viewOwned')
      const inactive=p.locator('.recipeInfo:visible').first()
      await inactive.waitFor()
      assert.match(await inactive.textContent(),/has priority/)
      assert.equal(await inactive.locator('.gearMsg').textContent(),'Inactive')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/inactive-'+width+'.jpg'})
      await press('#resume')
      const score=await p.locator('#score').boundingBox()
      await p.mouse.move(score.x+score.width/2,score.y+score.height/2)
      await p.mouse.down()
      await p.waitForSelector('.liveYou i.roamInactive')
      const warning=p.locator('.liveYou i.roamInactive')
      assert.match(await warning.locator('img').getAttribute('alt'),/Inactive/)
      assert.match(await warning.evaluate(el=>getComputedStyle(el,'::after').backgroundImage),/shop-blocked.png/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/roam-score-'+width+'.jpg'})
      await p.evaluate(async()=>{
        const {sell}=await import('./equipment.js')
        sell(game.heroes[1],0)
      })
      await p.waitForSelector('.liveYou i.roamInactive',{state:'detached'})
      await p.mouse.up()
      await p.waitForSelector('#roam')
      assert.equal(await p.getAttribute('#roam','aria-label'),'Rescue')
      assert.deepEqual(errors,[])
      console.log(width,height,'Roam quick buy, upgrade and Rescue OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
