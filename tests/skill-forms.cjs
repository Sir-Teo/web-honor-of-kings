const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Drive the real simulation one tick at a time so a slow browser can
// inspect both sides of the short Spin/Sweep transition.
async function run(){
  const browser=await launch()
  try{
    for(const hero of ['Ying','Devara','Garuda','Angela']){
      const touch=hero==='Devara'
      const viewport=touch?{width:390,height:844}:{width:1280,height:720}
      const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch})
      page.setDefaultTimeout(9000)
      const errors=[]
      page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=selector=>touch?page.tap(selector):page.click(selector)
      const key=k=>page.keyboard.press(k)
      const waitFor=(selector,text)=>page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[selector,text])
      const image=async(selector,name)=>{
        const img=page.locator(selector+' img').first()
        await img.evaluate(el=>el.decode())
        assert.equal(await img.getAttribute('src'),'assets/skills/'+name+'.png')
      }
      const advance=n=>page.evaluate(n=>advanceTicks(n),n)
      const capture=async label=>{
        if(process.env.CAPTURE)await page.screenshot({path:'.work/form-'+label+'-'+(process.env.WEBKIT||0)+'.jpg'})
      }
      const slot=hero==='Devara'?0:2,button='.spell.s'+slot
      const checkPause=async(title,icon,part)=>{
        await press('#pause')
        await press('.pauseMenu nav button:has-text("Skills")')
        const row='.skillRows article:nth-child('+(slot+2)+')'
        assert.equal(await page.textContent(row+' b'),title)
        const detail=await page.textContent(row+' small')
        assert.ok(detail.includes(part),detail)
        await image(row,icon)
        assert.ok(await page.locator('.abilityList').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
        await capture(hero+'-pause')
        await press('#resume')
      }
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("'+hero+'")')
      await page.evaluate(async slot=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.wave=Infinity
          this.bot=this.defend=()=>{}
          this.settings.autoAttack=false
          Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],level:4,points:0})
          window.advanceTicks=n=>{for(let i=0;i<n;i++)tick.call(this,1/30)}
          if(!this.cast(this.player,slot,{x:1,y:0}))throw Error('Initial cast failed')
          advanceTicks(({538:18,537:9,110:42,142:21})[this.player.hero.id])
          this.player.mana=0
          if(slot===0)Object.assign(this.player,{resolve:6,legacyUntil:5})
        }
      },slot)
      await press('.confirm button')
      await page.waitForSelector(button+'.extra:not(.empty):not(.recharging)')
      const timer=await page.locator(button).evaluate(el=>{
        const style=getComputedStyle(el,'::before')
        return {
          sprite:style.backgroundImage.includes('skill-recast.png'),
          radial:style.maskImage.includes('conic-gradient'),
          inset:parseFloat(getComputedStyle(el).getPropertyValue('--recast-inset')),
          left:parseFloat(el.style.getPropertyValue('--recast'))||0,
          ready:!!el.querySelector('.skillReady')
        }
      })
      assert.equal(timer.sprite,slot===2)
      assert.equal(timer.ready,false)
      if(slot===2){
        assert.ok(timer.radial&&timer.left>0&&timer.left<=100)
        assert.ok(Math.abs(timer.inset-50*(1-111/78))<.001)
      }
      if(!touch){
        await page.mouse.move(540,160)
        await key('F4')
        for(let i=0;i<3;i++)await key('ArrowRight')
        await waitFor('#skillTip small','Recast · 0 MP')
        assert.ok(await page.isVisible('#skillTip'))
        const action={Ying:'spin',Angela:'stop the beam',Garuda:'scatter the arrows'}[hero]
        assert.ok((await page.textContent('#skillTip')).includes('Release R to '+action))
        assert.ok(await page.locator('#skillTip').evaluate(el=>{
          const r=el.getBoundingClientRect()
          return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1
        }))
        await capture(hero)
      }
      if(hero==='Ying'){
        // Repeated paints between simulation ticks should leave the follow-up ring alone.
        const writes=await page.evaluate(async()=>{
          const style=document.querySelector('.spell.s2').style
          const set=style.setProperty
          let count=0
          style.setProperty=function(key,...args){
            if(key==='--recast')count++
            return set.call(this,key,...args)
          }
          try{
            for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
            return count
          }finally{delete style.setProperty}
        })
        assert.equal(writes,0)
        await image(button,'538-2-circle')
        await image('#skillTip','538-2-circle')
        await waitFor('#skillTip b','Roaring Sun · Spin')
        await key('Escape')
        await key('Enter')
        await page.waitForSelector('[data-share="r"][aria-label="Share Roaring Sun · Spin"]')
        await advance(24)
        await page.waitForSelector('[data-share="r"][aria-label="Share Roaring Sun · Sweep"]')
        await image(button,'538-2-sweep')
        await key('r')
        await waitFor('#scoreMessage b','Roaring Sun · Sweep · Active')
        await image('#scoreMessage','538-2-sweep')
        const damage=await page.evaluate(()=>Math.round(180+.6*game.player.bonus.attack))
        await checkPause('Roaring Sun · Sweep','538-2-sweep',damage+' damage')
        // A marked opponent with the same active skill must still show
        // only the base icon and the player's estimated cooldown.
        await page.evaluate(()=>{
          const foe=game.heroes[5]
          const {hero,star}=foe
          window.restoreEnemy=()=>Object.assign(foe,{hero,star})
          Object.assign(foe,{hero:game.player.hero,star:game.player.star})
          game.ultimateReports=new Map([[foe,game.time+32]])
        })
        await press('#score')
        const mine='.board .you .boardSkills span:last-child'
        const enemy='.board [data-player="5"] .boardSkills span:last-child'
        await page.waitForSelector(mine)
        await image(mine,'538-2-sweep')
        assert.equal(await page.getAttribute(mine,'title'),'Ultimate · Roaring Sun · Sweep · Active')
        await image(enemy,'538-2')
        assert.equal(await page.textContent(enemy),'~32s')
        await key('Escape')
        await page.keyboard.down('Tab')
        await page.waitForSelector('#liveScore')
        const live='.liveYou .liveSlots span:nth-child(2)'
        await image(live,'538-2-sweep')
        assert.equal(await page.getAttribute(live+' img','alt'),'Roaring Sun · Sweep · Active')
        await image('#liveScore section:nth-child(2) .liveHero .liveSlots span:nth-child(2)','538-2')
        await page.evaluate(()=>restoreEnemy())
        await advance(78)
        await page.waitForSelector(live+':not(.recast) img[src$="538-2.png"]')
        await page.keyboard.up('Tab')
        await page.waitForSelector(button+'.recharging[aria-label="Starburn"]')
        await image(button,'538-2')
      }else if(hero==='Devara'){
        await page.waitForSelector('#attack.empowered')
        assert.match(await page.locator('#attack').evaluate(b=>b.style.backgroundImage),/537-passive\.png/)
        await image(button,'537-0-legacy')
        await image('.spell.s1','537-1-legacy')
        await capture(hero)
        await checkPause('Thunderblaze · Legacy','537-0-legacy','Free cast · 6 Resolve')
        await page.evaluate(()=>{game.player.resolve=0})
        await page.waitForSelector(button+'.recharging[aria-label="Thunderblaze · Legacy"]')
        await advance(168)
        await page.waitForSelector('#attack:not(.empowered)')
        await page.waitForSelector(button+'[aria-label="Thunderblaze"]')
        assert.equal(await page.locator('#attack').evaluate(b=>b.style.backgroundImage),'')
        await image(button,'537-0')
        await image('.spell.s1','537-1')
      }else{
        const volley=hero==='Garuda'
        const title=volley?'Wings of Judgment · Burst':'Stop Blazing Brilliance'
        assert.equal(await page.textContent('#skillTip b'),title)
        assert.equal(await page.getAttribute(button,'aria-label'),title)
        if(volley){
          await waitFor('#skillTip small','78 arrows left')
          await advance(9)
          const count=await page.evaluate(()=>game.player.volley.left)
          assert.ok(count<78)
          await waitFor('#skillTip small',count+' arrows left')
        }
        await advance(170)
        await page.waitForSelector(button+'.recharging:not(.extra)')
        await waitFor('#skillTip small',volley?'100 MP':'90 MP')
        assert.equal(await page.textContent('#skillTip b'),volley?'Wings of Judgment':'Blazing Brilliance')
      }
      assert.deepEqual(errors,[])
      await page.close()
      console.log(hero,'live form, icon and cooldown passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
