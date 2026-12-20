const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(9000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',`
          window.seenMeshes??=new Set()
          window.shown=name=>scene.getObjectByName(name)?.visible
          for(const m of scene.children)if(m.visible)seenMeshes.add(m.name)
          renderer.render(scene,camera)`)
        await route.fulfill({response,body:body.replace('targets.forEach((e,i)=>ring','window.ordered=targets;targets.forEach((e,i)=>ring')})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Consort Yu")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.g=this
            this.wave=Infinity;this.bot=()=>{};this.defend=()=>{}
            Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],gold:2040})
            Object.assign(this.heroes[5],{x:56,y:50,hp:9000,max:9000,shield:0})
            window.observed={shots:0,charge:0,hit:false}
          }
          if(!window.freeze)tick.call(this,dt)
          if(!window.released&&this.oakBolts.some(b=>b.distance>=3))window.freeze=true
          if(this.player.vault)observed.shots=this.player.vault.bolts
          if(this.player.oak)observed.charge=this.player.oak.rate
          if(this.oakBolts.length)observed.hit=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await press('#shop')
      const buy=id=>press('.goods button:has(img[src$="/'+id+'.png"])')
      await buy(1116);await buy(1123)
      assert.match(await p.textContent('.goods button:has(img[src$="/1136.png"])'),/460 gold.*Storm Strike/s)
      await buy(1136)
      assert.equal(await p.locator('.inventory button').count(),1)
      await press('#resume')
      await press('#portraits button:visible')
      await cast(2)
      await p.waitForFunction(()=>g.player.vaultSpeed>g.time)
      assert.ok(await p.evaluate(()=>observed.shots===2&&g.player.x===50&&g.player.y===50))
      if(hasTouch){
        const session=await p.context().newCDPSession(p)
        const {x,y,width:w,height:h}=await p.locator('.spell.s0').boundingBox()
        const drag=(type,d)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:d==null?[]:[{x:x+w/2+d,y:y+h/2}]})
        await drag('touchStart',0)
        await drag('touchMove',22)
        await p.waitForFunction(()=>window.ordered?.[0]===g.heroes[5])
        await drag('touchEnd')
      }else{
        await p.mouse.move(width*.7,height/2)
        await p.keyboard.down('q')
        await p.waitForFunction(()=>window.ordered?.[0]===g.heroes[5])
        await p.keyboard.up('q')
      }
      await p.waitForFunction(()=>window.freeze&&observed.hit&&shown('Ray_a_0022')&&shown('tuowei00'))
      assert.ok(await p.evaluate(()=>shown('Glow_h_0000')&&!shown('ms_jian_zhuli_001')))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/yu-shot'+width+'.jpg'})
      await p.evaluate(()=>{window.released=true;window.freeze=false})
      await p.waitForFunction(()=>g.heroes[5].hp<7900)
      assert.equal(await p.evaluate(()=>observed.charge),1.4)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await p.textContent('.pauseMenu dl'),/Oak Bolt charge0.71sVaulting Shot bolts3/)
      await press('#resume')
      await cast(1)
      await p.waitForFunction(()=>g.player.winds>g.time&&shown('Circle_a_0006'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/yu-winds'+width+'.jpg'})
      await p.waitForFunction(()=>g.player.winds<=g.time&&!shown('Circle_a_0006'))
      const seen=await p.evaluate(()=>Array.from(seenMeshes))
      for(const name of ['ms_qiliu_zhuli_001','yuanhuan_ryan_0023','yuanhuan_ryan_0025','Ray_a_0002'])
        assert.ok(seen.includes(name),name)
      assert.deepEqual(errors,[])
      console.log(width,height,'gear, lock, vault, return and Oak Bolt OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
