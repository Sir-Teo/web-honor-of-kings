const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hero,hasTouch] of [[1280,720,'Arthur',false],[320,568,'Dian Wei',true],[740,320,'Dian Wei',true],[320,568,'Angela',true],
      [740,320,'Gao Changgong',true],[360,740,'Ying',true],[640,320,'Ying',true],
      [360,780,'Sun Bin',true],[720,320,'Sun Bin',true],
      [320,568,'Kaizer',true],[320,568,'Cai Yan',true],[640,320,'Cai Yan',true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      const state=()=>p.evaluate(()=>{
        const {ranks,points,mana,cd}=game.player
        return {time:game.time,ranks,points,mana,cd}
      })
      const fits=()=>p.locator('.abilityList').evaluate(el=>el.scrollWidth<=el.clientWidth+1)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("'+hero+'")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.wave=Infinity
            this.bot=this.defend=()=>{}
            this.settings.auto=false
            Object.assign(this.player,{ranks:[2,1,1],points:1,level:5,haste:.85,magic:120,azure:60})
            if(this.player.hero.id===129)Object.assign(this.player,{level:8,ranks:[3,3,1],slow:60,outburst:60,intensity:.5})
            if(this.player.hero.id===153)Object.assign(this.player,{level:15,points:0,ranks:[6,6,3]})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Stats")')
      const reduction=p.locator('.pauseMenu dl div').filter({hasText:/^Cooldown reduction/})
      assert.equal(await reduction.locator('dd').textContent(),hero==='Sun Bin'?'40%':'35%')
      if(hero==='Dian Wei')assert.match(await p.innerText('.pauseMenu dl'),/Outburst healing.*14% lifesteal · 21 HP per hit/s)
      await press('.pauseMenu nav button:has-text("Skills")')
      const start=await state()
      assert.ok(await fits())
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ranks-list-'+width+'.jpg'})
      const n=hero==='Gao Changgong'?4:3
      assert.equal(await p.locator('.rankToggle').count(),n)
      const tags=p.locator('.skillRows .skillTags')
      assert.equal(await tags.count(),n+3)
      assert.equal(await tags.last().locator('em').first().innerText(),'Heal')
      assert.deepEqual(await tags.nth(n+1).locator('em').allTextContents(),['Channel','Return'])
      if(n===4)assert.deepEqual(await p.locator('.skillRows .skillTags').nth(3).locator('em').allTextContents(),['Stealth','Speed'])
      for(let i=0;i<n;i++){
        if(hasTouch||!i)await press('.rankToggle[data-slot="'+i+'"]')
        else await p.keyboard.press('qer'[i])
        await p.waitForSelector('.liveRanks table')
        const row=p.locator('.liveRanks [aria-current=true]')
        if(hero==='Kaizer')assert.match(await row.innerText(),[
          /18% bounce slow.*HP on return.*18% attack and move speed/s,
          /per slash .*isolated.*on dash .*isolated/s,
          /blast damage.*per burn.*60 blocked per hit/s
        ][i])
        if(width<=440){
          const stats=await row.locator('td').nth(1).boundingBox()
          const effect=await row.locator('td').last().boundingBox()
          assert.ok(effect.y>=stats.y+stats.height-1)
          assert.ok(effect.width>=(await row.boundingBox()).width-1)
        }
        if(hero==='Arthur'&&i===2)assert.match(await row.innerText(),/16% max HP · 85 per burn · 350 ms to hit · Up to 5 burns/)
        if(hero==='Dian Wei'&&i===2){
          assert.match(await row.innerText(),/true damage · Includes \+1 Rage · 594 ms to hit · 30% slow/)
          const changes=p.locator('.liveRanks tbody tr').nth(1).locator('strong')
          assert.equal(await changes.count(),2)
          assert.equal(await changes.last().innerText(),'45% slow')
          if(process.env.CAPTURE)await p.screenshot({path:'.work/dian-ranks-'+width+'.png'})
        }
        if(hero==='Cai Yan')assert.match(await row.innerText(),[
          /96 HP per pulse.*48 for minions/s,
          /328 first hit.*82 repeat hit/s,
          /144 HP per pulse.*236 both defenses/s
        ][i])
        if(hero==='Sun Bin')assert.match(await row.innerText(),[
          /264 on hit.*762 explosion damage.*18% slow/s,
          /130 move speed.*7.5% cooldown reduction.*25% damage restored/s,
          /554 on impact.*1662 after 5s/s
        ][i])
        if(hero==='Ying'&&i===2)assert.match(await row.innerText(),/per dash.*per stab.*30% damage reduction.*spin damage.*per burn tick/s)
        assert.equal(await row.locator('th').innerText(),(i===3?start.ranks[2]+1:start.ranks[i])+' · Now')
        assert.equal(await p.locator('.liveRanks tbody tr').count(),[6,6,3,4][i])
        const box=await row.boundingBox(),pane=await p.locator('.abilityList').boundingBox()
        const head=await p.locator('.liveRanks thead').boundingBox()
        const title=await p.locator('.rankTitle').boundingBox()
        assert.ok(head.y>=title.y+title.height-1&&box.y>=head.y+head.height-1)
        assert.ok(box.y+box.height<=pane.y+pane.height+1)
        if(i===3)assert.match(await row.innerText(),/24s.*Ultimate rank 3/)
        else{
          const cooldown=await p.evaluate(i=>+game.cooldown(game.player,i).toFixed(2),i)
          const cell=row.locator('td').nth(1)
          assert.equal(await cell.evaluate(el=>el.firstChild.textContent),cooldown+'s')
          const mana=await cell.locator('.rankMana').allTextContents()
          if(hero==='Dian Wei'&&i===0)assert.deepEqual(mana,['60 MP'])
          if(hero==='Angela'&&i===1)assert.deepEqual(mana,['60 MP'])
        }
        if(process.env.CAPTURE&&(!i||i===3))await p.screenshot({path:'.work/live-ranks-'+width+'-'+i+'.jpg'})
        assert.ok(await fits())
        assert.deepEqual(await state(),start)
        if(hasTouch){
          await p.locator('.liveRanks p').scrollIntoViewIfNeeded()
          await press('.rankTitle button')
          assert.ok(await p.isVisible('.skillRows'))
        }
      }
      if(!hasTouch){
        await p.keyboard.press('Backspace')
        assert.ok(await p.isVisible('.skillRows'))
        await press('.pauseMenu nav button:nth-child(3)')
        await press('.keyEditor summary')
        await p.getByLabel('Skill 1 key',{exact:true}).selectOption('W')
        await press('.pauseMenu nav button:first-child')
        await p.keyboard.press('q')
        assert.ok(await p.isVisible('.skillRows'))
        await p.keyboard.press('w')
        assert.equal(await p.innerText('.rankTitle b'),'Valiant Charge')
        await p.keyboard.press('ArrowRight')
        assert.ok(await p.isVisible('.pauseMenu dl'))
      }
      assert.deepEqual(await state(),start)
      await press('#resume')
      await p.waitForFunction(t=>game.time>t,start.time)
      assert.deepEqual(errors,[])
      console.log(width,hero,'OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
