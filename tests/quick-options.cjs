const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true],[320,568,true],[844,390,false],[1024,768,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(15000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.settings.autoBuy=true
          this.player.preorder=1124
          this.player.gold=575
          tick.call(this,.01)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#quickAlt.ordered')
      await p.waitForSelector('#quick[data-seconds]')
      assert.equal(await p.getAttribute('#quick','aria-label'),'Buy Iron Sword for 275 gold')
      assert.equal(await p.getAttribute('#quickAlt','aria-label'),'Buy Origin Crystal for 300 gold')
      assert.equal(await p.getAttribute('#quickAlt','data-seconds'),null)
      // The desktop joystick retains geometry for the first finger drag
      // on a hybrid device. Only the touch layout may receive hits on it.
      assert.equal(await p.isVisible('#stick'),touch)
      if(!touch)assert.equal(await p.locator('#stick').evaluate(el=>getComputedStyle(el).pointerEvents),'none')
      const covered=await p.evaluate(touch=>{
        const buttons=['quick','quickAlt','shop','mini'].map(id=>document.getElementById(id))
        if(touch)buttons.push(document.getElementById('stick'))
        const status=document.querySelector('#status')
        return buttons.filter(el=>{
          const {x,y,width:w,height:h}=el.getBoundingClientRect()
          const obstacles=innerHeight>=innerWidth?[...buttons,status]:buttons
          return !el.contains(document.elementFromPoint(x+w/2,y+h/2))||obstacles.some(other=>{
            if(el===other)return false
            const r=other.getBoundingClientRect()
            return r.left<x+w&&r.right>x&&r.top<y+h&&r.bottom>y
          })
        }).map(el=>el.id)
      },touch)
      assert.deepEqual(covered,[],width+' × '+height)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/quick-options'+width+'.jpg'})
      if(touch&&browser.browserType().name()==='chromium'){
        const cdp=await p.context().newCDPSession(p)
        const point=async(s,id)=>{
          const b=await p.locator(s).boundingBox()
          return {x:b.x+b.width/2,y:b.y+b.height/2,id}
        }
        const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const stick=await point('#stick',1),alt=await point('#quickAlt',2)
        await send('touchStart',stick)
        stick.y-=20
        await send('touchMove',stick)
        await send('touchStart',stick,alt)
        await send('touchEnd',alt)
        await p.waitForFunction(()=>g.player.bag.length===1&&g.input.move.y<0)
        await send('touchEnd')
      }else if(touch)await press('#quickAlt')
      else await p.keyboard.press('Shift+v')
      await p.waitForFunction(()=>g.player.bag.length===1)
      assert.equal(await p.evaluate(()=>g.player.autoOrder),null)
      assert.ok(!(await p.isVisible('#quickAlt')))
      assert.equal(await p.innerText('#shop b'),'275')
      if(!touch){
        // A new quote appears under the pointer between press and release.
        const r=await p.locator('#quick').boundingBox()
        await p.mouse.move(r.x+18,r.y+r.height/2)
        await p.mouse.down()
        await p.evaluate(()=>g.player.gold=500)
        await p.waitForSelector('#quick[aria-label*="Meteor"]')
        await p.mouse.up()
        assert.equal(await p.evaluate(()=>g.player.bag.length),1)
        await p.evaluate(()=>g.player.gold=275)
        await p.waitForSelector('#quick[aria-label*="Iron Sword"]')
        await p.keyboard.press('v')
      }else await press('#quick')
      await p.waitForFunction(()=>g.player.bag.length===2)
      await p.evaluate(()=>g.player.gold=185)
      await p.waitForSelector('#quick[aria-label="Buy Meteor for 185 gold"]')
      assert.ok(!(await p.isVisible('#quickAlt')))
      await press('#quick')
      await p.waitForFunction(()=>!g.player.preorder&&g.player.bag.length===1)
      const receipt=await p.evaluate(async()=>{
        const {items}=await import('./equipment.js')
        return g.player.buildLog.map(b=>[items[b.item].id,b.gold])
      })
      assert.deepEqual(receipt,[[1218,-300],[1111,-275],[1124,-185]])
      await p.evaluate(async()=>{
        const {preorder,purchase,indexOf}=await import('./equipment.js')
        const player=g.player
        player.gold=1000
        purchase(player,indexOf(1426))
        player.roamClock=player.bootReady
        player.gold=0
        preorder(player,1423)
      })
      await p.waitForSelector('#quick.exchange')
      assert.match(await p.getAttribute('#quick','aria-label'),/at no cost/)
      await press('#quick')
      assert.deepEqual(await p.evaluate(()=>[g.player.boots,g.player.gold,g.player.buildLog.at(-1).action]),[1423,0,'swap'])
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js'),{settings}=await import('./settings.js')
        const player=g.player
        settings.builds[player.hero.id]=[1423,1124,1221,1212,1212,1212]
        player.gold=5000
        for(let i=0;i<4;i++)purchase(player,indexOf(1212))
        player.gold=820
      })
      await p.waitForSelector('#shop.blocked')
      assert.match(await p.getAttribute('#shop','aria-label'),/Inventory full · Large Rod/)
      assert.match(await p.locator('#shop b').evaluate(el=>getComputedStyle(el,'::after').backgroundImage),/shop-blocked.png/)
      assert.equal(await p.isVisible('#quick'),false)
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'blocked-'+width+'.jpg'})
      await press('#shop')
      assert.match(await p.innerText('#blockedOrder'),/Large Rod/)
      await press('#blockedOrder')
      assert.match(await p.innerText('.recipe .recipeInfo'),/Inventory full/)
      assert.equal(await p.evaluate(()=>g.player.bag.length),6)
      await press('#recipeBack')
      await press('.inventory button:last-child')
      await press('#sell')
      assert.equal(await p.isVisible('#blockedOrder'),false)
      await press('#resume')
      await p.waitForSelector('#quick[aria-label*="Large Rod"]')
      assert.equal(await p.isVisible('#shop.blocked'),false)
      assert.deepEqual(errors,[])
      console.log(width,'two offers, movement, shortcut, individual charges and component credit passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
