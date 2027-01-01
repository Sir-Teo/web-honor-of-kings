const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[740,320],[390,844]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    placeUnitBars(otherBars,occupied,w,h)',`
          const bar=sorted.find(entry=>entry.u===player)
          const k=bar?.heroScale // HP and level badge, without the brief level-up flash
          window.heroBox=bar&&{x:bar.x,left:bar.x-149*k,right:bar.x+97*k,top:bar.y-17*k,bottom:bar.y+43*k}
          $&`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wang Zhaojun")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game){
            if(this.time<600.65&&document.querySelector('#announcement strong'))tick.call(this,1/30)
            return
          }
          window.game=this
          window.advance=n=>{while(n--)tick.call(this,1/30)}
          this.time=599.95
          this.bot=this.defend=()=>{};this.wave=Infinity
          tick.call(this,.05)
          const b=this.bosses[0],u=this.player
          Object.assign(u,b.spawn,{common:'smite'})
          const before=u.gold
          // Leave exactly 1,200 HP for Smite regardless of boss defenses.
          this.hurt(this.heroes[5],b,b.hp-1200,false,true)
          window.beforeSmite=b.hp
          this.useCommon(u,{smiteUnit:b})
          window.reward=u.gold-before
          for(let i=0;i<9;i++)tick.call(this,1/30)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game&&document.querySelector('#score b'))
      assert.equal(await p.evaluate(()=>beforeSmite),1200)
      assert.equal(await p.evaluate(()=>reward),111)
      await p.waitForFunction(()=>document.querySelector('#announcement strong')?.textContent==='Crucial Kill Theft')
      assert.match(await p.textContent('#announcement small'),/Wang Zhaojun · Shadow Overlord \+60g/)
      await p.waitForFunction(()=>game.time>=600.65&&[...document.querySelectorAll('#announcement img')].every(i=>i.naturalWidth))
      assert.ok(await p.locator('#announcement .objective').evaluate(e=>+getComputedStyle(e).opacity>.95))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/pit-steal'+width+'.jpg'})
      assert.ok(await p.locator('#announcement small').evaluate(e=>{
        const r=e.getBoundingClientRect()
        return r.left>=0&&r.right<=innerWidth&&e.scrollWidth<=e.clientWidth+1
      }),'announcement fits at '+width)
      const overlap=await p.evaluate(()=>{
        const bar=window.heroBox
        if(!bar||!document.querySelector('#summon').offsetWidth)return 'missing bar or controls'
        for(const id of ['#summon','#announcement','#announcement small','#status']){
          const r=document.querySelector(id).getBoundingClientRect()
          if(r.width&&bar.left<r.right-1&&bar.right>r.left+1&&bar.top<r.bottom-1&&bar.bottom>r.top+1)
            return {id,bar,panel:r.toJSON()}
        }
      })
      assert.equal(overlap,undefined,'Covered hero health at '+width+': '+JSON.stringify(overlap))
      await press('#summon button:nth-of-type(2)')
      await p.waitForFunction(()=>document.querySelector('#summon').hidden)
      await p.evaluate(()=>advance(210))
      await p.waitForFunction(()=>!document.querySelector('#announcement').children.length&&
        Math.abs(heroBox.x-innerWidth/2)<1)
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await p.locator('.timeline li').filter({hasText:'Shadow Overlord'}).innerText(),/Steal \+60g/)
      await p.locator('.timeline li').filter({hasText:'Shadow Overlord'}).scrollIntoViewIfNeeded()
      if(process.env.CAPTURE)await p.screenshot({path:'.work/pit-log'+width+'.jpg'})
      assert.ok(await p.locator('.timeline').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'timeline fits at '+width)
      await p.evaluate(async()=>{
        const {snapshot,restoreReport}=await import('./history.js')
        const {scoreboard}=await import('./match-ui.js')
        const dialog=document.querySelector('.results').closest('dialog')
        game.winner=0
        const saved=restoreReport(JSON.parse(JSON.stringify(snapshot(game))))
        scoreboard(dialog,{...saved,settings:game.settings},{back:()=>{}})
      })
      await press('[data-panel="1"]')
      await press('.metric-tabs button:text-is("Lead")')
      assert.match(await p.textContent('.leadEvents'),/Shadow Overlord · Wang Zhaojun · Steal \+60g/)
      assert.deepEqual(errors,[])
      console.log(width,height,'Smite steal bonus, banner, objective log and gold chart passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
