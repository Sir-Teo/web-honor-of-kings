const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const quality=width===740?'eco':'standard'
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      await p.addInitScript(quality=>localStorage.setItem('hok.preferences',JSON.stringify({quality})),quality)
      const errors=[],winter=new Set()
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.on('request',r=>{
        const name=r.url().split('/').pop()
        if(/^winter.*[.](json|png)$/.test(name))winter.add(name)
      })
      p.setDefaultTimeout(8000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      // Exercise the equipment visuals in a match without the ice mage.
      await p.route('**/heroes.js',async route=>{
        const r=await route.fetch()
        await route.fulfill({response:r,body:(await r.text()).replace('const pool=heroes.slice()',
          'const pool=heroes.filter(h=>h.id!==152)')})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.time=30;this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
          }
          if(this.heroes[5].frozen>this.time&&window.hold)return
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>30)
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        game.player.gold=20000
        purchase(game.player,indexOf(1724))
      })
      await press('#shop')
      await press('.equipment nav button:has-text("Defense")')
      const buy=id=>'.goods button[data-buy]:has(img[src$="/'+id+'.png"])'
      for(const id of [1328,1341,1350,1351]){
        await p.waitForFunction(s=>document.querySelector(s+' img')?.naturalWidth===64,buy(id))
      }
      assert.ok(await p.isDisabled(buy(1350)))
      await press(buy(1328))
      assert.match(await p.textContent(buy(1350)),/1170 gold/)
      await press(buy(1341))
      const bind=async name=>{
        await press('.inventory [aria-label="'+name+'"]')
        await press('#bindItem')
        assert.ok(await p.isDisabled('#bindItem'))
        const box=await p.locator('#sell').boundingBox()
        assert.ok(box.x+box.width<=width&&box.y+box.height<=height)
        await press('#resume')
      }
      await bind('Frigid Charge')
      await p.waitForSelector('#moon.paired[aria-label=Impact]')
      await p.evaluate(()=>{
        window.hold=true
        Object.assign(game.player,{x:50,y:50})
        Object.assign(game.heroes[5],{x:52,y:50,exposed:200})
      })
      const activate=()=>hasTouch?press('#moon'):p.keyboard.press('n')
      assert.ok(!winter.has('winter-flakes.png'),'no ice slow before Impact')
      await activate()
      await p.waitForFunction(()=>game.heroes[5].frozen>game.time)
      assert.ok(await p.evaluate(()=>!game.heroes.some(u=>u.hero.id===152)))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ice-active'+width+'.jpg'})
      await p.evaluate(()=>window.hold=false)
      await press('#shop')
      await bind('Blood Rage')
      await p.waitForSelector('#moon[aria-label="Blood Fury"]:not(.cool)')
      await activate()
      await p.waitForSelector('#buffs span:has-text("Blood Fury")')
      await p.waitForFunction(()=>game.player.furyShield>0&&game.player.hp<game.player.max)
      await p.waitForFunction(()=>/Blood Fury · [0-3]\.\ds · [1-9]\d* shield/.test(
        document.querySelector('#buffs [data-effect=bloodUntil]')?.getAttribute('aria-label')))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/blood-active'+width+'.jpg'})
      // Freeze the clock at six seconds, one tick longer and exactly ready.
      // Subtracting these two grid times directly gives 6.000000000000007.
      await p.evaluate(()=>{
        game.tick=()=>{}
        game.time=1804/30
        Object.assign(game.player,{iceReady:1984/30,impactReady:1985/30,bloodReady:game.time})
      })
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      for(const [name,value] of [['Impact','7s'],['Blood Fury','Ready'],['Ice Armor','6s']]){
        const row=p.locator('.pauseMenu dl > div').filter({has:p.getByText(name,{exact:true})})
        assert.equal(await row.locator('dd').innerText(),value,name)
      }
      assert.deepEqual(errors,[])
      // The pre-freeze slow loads snowflakes outside Eco mode.
      const expected=['winter-ice.png','winter-shard.json']
      if(quality!=='eco')expected.unshift('winter-flakes.png')
      // Lian Po's magma effect also shares the cracked ground texture.
      if(await p.evaluate(()=>game.heroes.some(u=>u.hero.id===105)))expected.unshift('winter-cracks.png')
      assert.deepEqual([...winter].sort(),expected)
      console.log(width,height,'Impact freeze without Wang Zhaojun, Blood Fury and cooldowns OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
