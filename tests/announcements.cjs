const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7500)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity;this.defend=()=>{}
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.evaluate(()=>{
        // Random drafts can include Wuyan or Wang Zhaojun. Absorbed
        // damage earns no assist, so start with an unshielded victim.
        game.heroes[5].shield=0
        game.hurt(game.heroes[1],game.heroes[5],300)
        game.hurt(game.player,game.heroes[5],1e6)
      })
      await p.waitForSelector('#announcement strong')
      assert.equal(await p.textContent('#announcement strong'),'First Blood')
      await p.waitForTimeout(260)
      assert.equal(await p.locator('.assistHeads img').count(),1)
      assert.equal(await p.getAttribute('.assistHeads img','alt'),await p.evaluate(()=>game.heroes[1].hero.name))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/first-notice'+width+'.jpg'})
      const overlaps=await p.evaluate(()=>{
        const r=s=>document.querySelector(s).getBoundingClientRect()
        const a=r('#announcement>div'),b=r('#announcement small')
        return ['#quick','#score','#status','#mini','#pause'].filter(s=>{
          const c=r(s)
          return c.left<a.right&&c.right>a.left&&c.top<b.bottom&&c.bottom>a.top
        })
      })
      assert.deepEqual(overlaps,[],width+'x'+height+' overlapping banner: '+overlaps)
      await p.evaluate(()=>{
        game.heroes[6].shield=0
        for(const ally of game.heroes.slice(1,5))game.hurt(ally,game.heroes[6],100)
        game.hurt(game.player,game.heroes[6],1e6)
      })
      await p.waitForFunction(()=>document.querySelector('#announcement strong')?.textContent==='Double Kill')
      await p.waitForTimeout(240)
      assert.equal(await p.locator('.assistHeads img').count(),4)
      assert.ok(await p.locator('.defeatNotice small').evaluate(el=>{
        const box=el.getBoundingClientRect(),status=document.querySelector('#status').getBoundingClientRect()
        return box.left>=0&&box.right<=innerWidth&&(!status.height||box.bottom<=status.top+1)
      }),width+' assist row')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/four-notice'+width+'.jpg'})
      if(hasTouch)await press('#score')
      else await p.keyboard.press('Tab')
      await p.waitForSelector('.you .bounty')
      assert.match(await p.textContent('.you .bounty'),/300/)
      await press('[data-panel="3"]')
      assert.equal(await p.locator('.combat-log li').count(),2)
      assert.match(await p.locator('.combat-log li').last().textContent(),/Assists/)
      const first=p.locator('.combat-log li').last()
      assert.match(await first.textContent(),/390g/)
      assert.match(await first.textContent(),/90 bonus/)
      assert.match(await first.textContent(),/150g/)
      if(process.env.PAYOUT_CAPTURE)await p.screenshot({path:process.env.PAYOUT_CAPTURE+width+'.jpg'})
      assert.ok(await p.evaluate(()=>document.querySelector('.report').scrollWidth<=innerWidth))
      assert.ok(await p.evaluate(()=>document.querySelector('.results').scrollWidth<=innerWidth))
      await press('#resume')
      await p.evaluate(()=>{
        const ally=game.heroes[1]
        ally.hp-=300
        game.player.common='heal'
        game.useCommon(game.player)
        game.hurt(ally,game.heroes[8],1e6)
      })
      await p.waitForFunction(()=>game.player.assists===1)
      await press('#score')
      await press('[data-panel="3"]')
      const assisted=await p.locator('.combat-log li').first().innerText()
      assert.match(assisted,/Support/)
      assert.match(assisted,/100g/)
      await press('#resume')
      await p.evaluate(()=>game.hurt(game.heroes[7],game.player,1e6))
      await p.waitForSelector('#announcement .red')
      assert.match(await p.textContent('#status'),/Respawn/)
      await p.waitForSelector('#announcement:empty',{state:'attached'})
      await p.evaluate(()=>{
        const tower=game.defenses.find(t=>t.team===1&&t.tier===3&&t.lane===1)
        const minion=game.add(0,'minion',tower,800,10,1)
        game.hurt(minion,tower,1e6)
      })
      await p.waitForSelector('#announcement .objective.blue')
      assert.equal(await p.textContent('#announcement strong'),'Enemy tower down')
      assert.match(await p.textContent('#announcement small'),/Minions · Mid Lane · Outer tower/)
      await p.waitForFunction(()=>[...document.querySelectorAll('#announcement img')].every(img=>img.naturalWidth))
      assert.deepEqual(await p.locator('#announcement img').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src'))),
        ['assets/notify-soldier.png','assets/notify-tower-red.png'])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/tower-notice'+width+'.jpg'})
      await press('#score')
      await press('[data-panel="2"]')
      assert.equal(await p.getAttribute('.timeline img','src'),'assets/notify-tower-red.png')
      assert.deepEqual(errors,[])
      console.log(width,height,'Kill banners, assists, combat log and expiry OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
