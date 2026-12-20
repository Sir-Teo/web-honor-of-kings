// Hold the terrain request to inspect real loading progress, then end a match
// through the simulation's structure damage path in both directions.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,winningTeam] of [[844,390,0],[320,568,1],[1280,720,1],[390,844,0]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      let release
      const hold=new Promise(resolve=>release=resolve)
      await p.route('**/scene.bin',async route=>{await hold;await route.continue()})
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.match=this;tick.call(this,dt)}
      })
      await p.tap('.confirm button')
      await p.waitForFunction(()=>document.querySelector('.loading progress')?.value>0)
      assert.equal(await p.locator('.lineup article').count(),10)
      assert.ok(await p.evaluate(()=>{
        const rect=sel=>document.querySelector(sel).getBoundingClientRect()
        return rect('.lineup').bottom<=rect('.versus').top&&rect('.versus').bottom<=rect('.versus+.lineup').top&&rect('.loading footer').bottom<=innerHeight
      }))
      release()
      await p.waitForSelector('#score b')
      await p.tap('#score')
      assert.equal(await p.locator('[data-panel="0"]').evaluate(el=>getComputedStyle(el,'::after').content),'none')
      await p.tap('[data-panel="2"]')
      await p.waitForSelector('.empty-log')
      await p.tap('#resume')
      await p.evaluate(team=>{
        const g=window.match,u=g.heroes.find(h=>h.team===team)
        g.hurt(u,g.heroes.find(h=>h.team!==team),1e6)
        for(const d of g.defenses.filter(d=>d.team!==team&&d.lane===1).reverse())g.hurt(u,d,1e6)
        g.hurt(u,g.bases[1-team],1e6)
      },winningTeam)
      await p.locator('.results header').getByAltText(winningTeam?'Defeat':'Victory',{exact:true}).waitFor()
      assert.equal(await p.locator('#endBanner').count(),0)
      await p.locator(".results>header>div img").evaluate(img=>img.decode())
      assert.equal(await p.locator('.mvp').count(),2)
      assert.equal(await p.innerText('.proficiencyGain b'),winningTeam?'+10':'+20')
      await p.tap('.proficiencyGain')
      await p.waitForSelector('.profitReport[open]')
      assert.equal(await p.innerText('.tierGain small'),winningTeam?'10 points':'20 points')
      assert.equal(await p.locator('.profitReport [data-axis]').count(),5)
      await p.tap('.profitReport header button')
      await p.waitForSelector('.profitReport',{state:'detached'})
      assert.ok(await p.isVisible('#lobby'))
      assert.equal(await p.locator('#resume').count(),0)
      assert.ok(await p.evaluate(()=>{
        const header=document.querySelector('.results>header')
        const bounds=header.getBoundingClientRect()
        const title=header.querySelector('div img'),text=header.querySelector('small').getBoundingClientRect()
        const parts=Array.from(header.children,e=>e.getBoundingClientRect())
        return title.naturalWidth===222&&title.getBoundingClientRect().bottom<=text.top&&
          text.left>=bounds.left&&text.right<=bounds.right&&text.bottom<=bounds.bottom&&
          parts.length===5&&header.lastElementChild.matches('.reportMvp')&&
          parts.every((box,i)=>box.left>=bounds.left&&box.right<=bounds.right&&(!i||parts[i-1].right<=box.left))
      }))
      await p.tap('[data-panel="1"]')
      for(let i=0;i<4;i++){
        await p.tap('[data-stat="'+i+'"]')
        assert.equal(await p.locator('meter').count(),10)
        if(i===2)assert.match(await p.locator('.measure').allTextContents().then(a=>a.join(' ')),/100\.0%/)
      }
      await p.tap('[data-panel="2"]')
      assert.equal(await p.locator('.timeline li').count(),4)
      assert.match(await p.locator('.timeline li').first().textContent(),/Crystal/)
      await p.tap('[data-panel="3"]')
      assert.match(await p.textContent('.combat-log li'),/First Blood/)
      await p.keyboard.press('Escape')
      await p.waitForSelector('#lobby')
      if(winningTeam){
        await p.tap('#replay')
        await p.waitForSelector('#score b')
        assert.equal(await p.evaluate(()=>window.match.winner),null)
        await p.tap('#pause');await p.tap('#leave');await p.tap('.back')
      }else await p.tap('#lobby')
      await p.waitForSelector('#play')
      assert.deepEqual(errors,[])
      console.log(width,height,winningTeam?'Defeat':'Victory','OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
