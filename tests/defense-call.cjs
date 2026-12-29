const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height,touch] of [[720,480,false],[320,568,true],[740,320,true],[1280,720,false],[390,844,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      const errors=[]
      page.setDefaultTimeout(25000)
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?page.tap(s):page.click(s)
      const capture=async name=>{
        if(process.env.CAPTURE)await page.screenshot({path:'.work/defense-'+name+'-'+width+'.png'})
      }
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          const [p,a,b,c,d]=g.heroes
          const tower=g.defenses.find(t=>!t.team&&t.lane===1&&t.tier===3)
          g.time=60
          g.wave=Infinity
          g.settings.autoBuy=false
          g.settings.avatarGold=true
          // Leave the nearest teammate in retreat. Send the rest along mid.
          for(const [u,gap] of [[p,-6],[a,7],[b,10],[c,13],[d,2]]){
            const off=(tower.range+gap)*Math.SQRT1_2
            Object.assign(u,{x:tower.x-off,y:tower.y+off,speed:4,nextShop:100,level:4,ranks:[1,2,1]})
          }
          d.retreat=true
          d.hp=d.max*.1
          tower.underAttackUntil=62
          Object.assign(window,{a,b,c,tower,step:n=>{while(n-->0)tick.call(g,1/30)}})
        }
      })
      await press('.confirm button')
      await page.waitForSelector('#defendAlert')
      if(touch)await press('#defendAlert')
      else await page.keyboard.press('Shift+i')
      await page.waitForSelector('#scoreMessage b')
      const [one,two,three]=await page.evaluate(()=>[a,b,c].map(u=>u.hero.name))
      const expectReply=text=>page.waitForFunction(t=>document.querySelector('#scoreMessage b').textContent===t,text)
      await expectReply(one+' ~2s · '+two+' ~3s')
      const responders=page.locator('#allies .teammate[data-signal=gather]')
      assert.equal(await responders.count(),2)
      assert.deepEqual(await page.locator('#scoreMessage .callMember').allTextContents(),[one+' ~2s',two+' ~3s'])
      await page.evaluate(()=>step(31))
      await expectReply(one+' ~1s · '+two+' ~2s')
      assert.match(await responders.first().getAttribute('aria-label'),/Defend Mid Lane outer tower · Walking ~1s/)
      await capture('call')
      // Cover a long portrait label when the walker also has both shield
      // types and an incoming heal on a narrow desktop.
      if(width===720){
        await page.evaluate(()=>{
          Object.assign(a,{hp:3700,max:5000,shield:1000,shieldUntil:80,veil:500,
            vanguardAt:80,flux:{until:80,damage:6000,rate:.25,speed:0}})
        })
        await page.waitForFunction(()=>document.querySelector('#allies .teammate span').textContent.includes('magic shield'))
      }
      const cdp=await page.context().newCDPSession(page)
      const input=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      if(touch){
        const r=await responders.first().boundingBox()
        await input('touchStart',[{x:r.x+r.width/2,y:r.y+r.height/2}])
      }else await page.keyboard.down('7')
      await page.waitForFunction(()=>g.input.camera===a)
      const peek=page.locator(touch?'#allyPeek small':'#allies .watching span')
      assert.match(await peek.textContent(),touch?/Mid outer ~1s/:/Defend Mid Lane outer tower · Walking ~1s/)
      if(width===720)assert.match(await peek.textContent(),/magic shield · \d+ HP expected/)
      const bounds=()=>page.evaluate(touch=>{
        const issues=[]
        for(const s of ['#scoreMessage',touch?'#allyPeek':'#allies .watching span']){
          const el=document.querySelector(s),r=el.getBoundingClientRect()
          if(!r.width||r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||el.scrollWidth>el.clientWidth+1)issues.push(s)
          for(const other of document.querySelectorAll('#combat button,#stick,#quick,#defendAlert,#allies .teammate,#mini')){
            if(getComputedStyle(other).visibility==='hidden')continue
            const t=other.getBoundingClientRect()
            if(t.width&&t.left<r.right&&t.right>r.left&&t.top<r.bottom&&t.bottom>r.top)issues.push(s+' over '+(other.id||other.className))
          }
        }
        return issues
      },touch)
      await capture('peek')
      assert.deepEqual(await bounds(),[],width+' walking')
      await page.evaluate(()=>{b.hp=b.max*.1;step(30)})
      await page.waitForFunction(([one,three])=>document.querySelector('#scoreMessage b').textContent.startsWith(one+' nearby · '+three+' ~'),[one,three])
      assert.equal(await responders.count(),2)
      assert.match(await peek.textContent(),touch?/At Mid outer/:/Defend Mid Lane outer tower · nearby/)
      assert.deepEqual(await bounds(),[],width+' takeover')
      await page.evaluate(()=>step(70))
      await page.waitForSelector('#scoreMessage',{state:'hidden'})
      assert.match(await peek.textContent(),touch?/At Mid outer/:/Defend Mid Lane outer tower · nearby/)
      if(touch)await input('touchEnd',[])
      else await page.keyboard.up('7')
      await page.waitForFunction(()=>!g.input.camera)
      // Objectives retains the actual defenders after the brief radio
      // reply has faded. Replacing a responder must retire the old name.
      await press('#score')
      await press('[data-panel="2"]')
      const team=page.locator('.structure-report .defenseTeam')
      await team.waitFor()
      await team.scrollIntoViewIfNeeded()
      const detail=await team.innerText()
      assert.match(detail,/Defend Mid Lane outer tower · 3s left/)
      assert.ok(detail.includes(one)&&detail.includes(three)&&!detail.includes(two),detail)
      assert.equal(await page.locator('.markedDefense').count(),1)
      assert.ok(await team.evaluate(el=>[el,el.closest('table'),...el.children].every(n=>n.scrollWidth<=n.clientWidth+1)))
      await capture('team')
      // The open scoreboard refreshes every 0.2 seconds.
      await page.evaluate(()=>{tower.hp=0;step(6)})
      await team.waitFor({state:'hidden'})
      assert.equal(await page.locator('.markedDefense').count(),0)
      await press('#resume')
      await page.waitForFunction(()=>!document.querySelector('#allies [data-signal=gather]'))
      if(touch){
        // Compare both channel types at the same post. The narrow card
        // must distinguish the routes without losing the countdown.
        for(const spell of [false,true]){
          await page.evaluate(async spell=>{
            const {sendSignal}=await import('./signals.js')
            const {cancelPortal}=await import('./portal.js')
            const post=g.defenses.find(d=>!d.team&&d.lane===2&&d.tier===3)
            cancelPortal(g,a)
            g.time+=1
            Object.assign(g.portal,{open:!spell,owner:spell?null:a,ready:0})
            g.sprite.deadUntil=g.time+60
            for(const u of g.heroes.slice(1,5))Object.assign(u,{x:8,y:88,common:'flash'})
            Object.assign(a,g.sprite.spawn,{lane:0,common:spell?'teleport':'flash',commonReady:0,lastFight:0})
            Object.assign(g.heroes[5],{x:post.x+1,y:post.y,revealed:g.time+10})
            if(!sendSignal(g,'objective',post))throw Error('Defend Farm failed')
            step(1)
          },spell)
          const card=page.locator('#allies .teammate').first()
          const r=await card.boundingBox()
          await input('touchStart',[{x:r.x+r.width/2,y:r.y+r.height/2}])
          await page.waitForFunction(()=>g.input.camera===a)
          assert.equal(await peek.innerText(),spell?'Farm TP ~2s':'Farm Portal ~3s')
          assert.ok(await peek.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
          await capture(spell?'teleport':'portal')
          assert.deepEqual(await bounds(),[],width+' travel')
          if(spell){
            await page.evaluate(()=>{g.call.objective.hp=0;step(1)})
            await page.waitForFunction(()=>!document.querySelector('#allies [data-signal=gather]'))
            assert.match(await peek.textContent(),/Ult/)
            assert.doesNotMatch(await peek.textContent(),/Farm/)
          }
          await input('touchEnd',[])
          await page.waitForFunction(()=>!g.input.camera)
        }
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Defend, ETA, peek, replacement and tower loss passed')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
