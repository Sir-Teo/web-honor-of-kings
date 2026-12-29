const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const skillGesture=require('./skill-gesture.cjs')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const sizes=webgl?[[740,320]]:[[320,568],[740,320],[1280,720]]
    for(const [width,height,mode] of [[740,320,'judgmentdash'],[740,320,'fandash'],[740,320,'oakdash'],[740,320,'oakleap'],[740,320,'slingdash'],[740,320,'souldash'],[740,320,'branddash'],[740,320,'clockdash'],[740,320,'clockfield'],[740,320,'note'],[740,320,'brand'],[740,320,'tempest'],[740,320,'thunder'],[740,320,'echo'],[740,320,'echocharge'],[740,320,'judgment'],[740,320,'lapse'],[740,320,'arrow'],[740,320,'afterglow'],[740,320,'ice'],[740,320,'fan'],[740,320,'storm'],...sizes]){
      const dash=mode?.endsWith('dash')||mode==='clockfield'
      const charge=mode==='echocharge'
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(webgl?45000:15000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>touch?p.tap(s):p.click(s)
      await p.addInitScript(leadAim=>localStorage.setItem('hok.preferences',JSON.stringify({holdSkillInfo:false,autoAttack:false,leadAim})),dash||mode==='ice'||mode==='lapse')
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#solo')
      await press('.roster button:has-text("'+(mode==='fandash'?'Xiao Qiao':mode==='oakdash'||mode==='oakleap'?'Consort Yu':mode==='slingdash'?'Gao':mode==='souldash'?'Daji':mode==='note'?'Cai Yan':mode==='branddash'||mode==='brand'||mode==='tempest'?'Kaizer':mode==='thunder'||mode==='echo'||charge||mode==='judgment'||mode==='judgmentdash'?'Devara':dash||mode==='lapse'?'Sun Bin':mode==='arrow'||mode==='afterglow'?'Hou Yi':mode==='ice'?'Wang Zhaojun':mode?'Xiao Qiao':'Daji')+'")')
      await press('#practice')
      await press(charge?'.opponents [value="166"]':dash?'.opponents [value="193"]':'.opponents [value="123"]')
      await p.evaluate(async mode=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        const proto=CanvasRenderingContext2D.prototype,{fillText}=proto
        window.labels=new Set()
        proto.fillText=function(label,...args){
          if(this.canvas.id==='overlay')labels.add(label)
          return fillText.call(this,label,...args)
        }
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          g.bot=g.defend=()=>{}
          const [u,v]=g.heroes
          const dash=mode?.endsWith('dash')||mode==='clockfield'
          Object.assign(u,{x:dash?44:46,y:50})
          Object.assign(v,{x:mode==='arrow'?58:mode==='lapse'||mode==='echo'?54:51,y:50,hp:10000,max:10000,revealed:10})
          window.step=n=>{while(n-->0)tick.call(g,1/30);labels.clear()}
          if(mode==='echocharge'){
            Object.assign(v,{x:54.5,charge:g.time+5})
            g.attack(v,g.add(u.team,'minion',{x:50.5,y:50},5000,0,1))
            window.leap=!!v.chargeDash
            return
          }
          window.leap=dash?g.cast(v,1,{x:0,y:1}):g.cast(v,2,{x:mode==='oakleap'||mode==='echo'||mode==='thunder'||mode==='note'||mode==='brand'||mode==='tempest'?-1:1,y:0,distance:mode==='oakleap'||mode==='judgment'||mode==='thunder'||mode==='note'||mode==='brand'||mode==='tempest'?2:5})
        }
      },mode)
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.leap)
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      if(dash){
        const blade=mode==='branddash',judgment=mode==='judgmentdash'
        const field=mode==='clockfield'
        const piercing=mode==='oakdash'||mode==='slingdash'||mode==='souldash'
        const button=p.locator(judgment||mode==='slingdash'?'.spell.s1':field?'.spell.s2':'.spell.s0')
        const hold=await skillGesture(p,button,true)
        const capture=state=>process.env.CAPTURE&&p.screenshot({path:'.work/'+mode+'-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
        await hold.down()
        await hold.move(42)
        await p.waitForFunction(()=>labels.has('Dash dodge'))
        assert.match(await button.getAttribute('aria-description'),/Kaizer dashes clear/)
        await capture('miss')
        await p.evaluate(()=>labels.clear())
        await hold.move(0)
        if(judgment){
          await p.waitForFunction(()=>document.querySelector('.spell.s1').dataset.blastHint?.startsWith('Kaizer · Hit in'))
          const caption=await p.innerText('#status span[data-shot-aim]')
          assert.ok(await p.locator('#status span[data-shot-aim]').evaluate(el=>{
            const style=getComputedStyle(el)
            return style.boxShadow!=='none'&&style.backgroundColor!=='rgba(0, 0, 0, 0)'
          }),'keep the entire blast countdown legible over the tower')
          assert.match(caption,/Hit in 0\.5s · \d+ HP · 0\.35s stun/)
          assert.ok((await button.getAttribute('aria-description')).includes('Kaizer · '+caption))
          await capture('hit')
          await hold.up()
          await p.waitForFunction(()=>!document.querySelector('.spell.s1').dataset.blastHint)
          assert.deepEqual(await p.evaluate(()=>{
            const v=g.heroes[1]
            step(14)
            const hp=v.hp
            step(1)
            return [hp,Math.ceil(v.hp),Math.round((v.stun-g.time)*1000)]
          }),[10000,Number(caption.match(/(\d+) HP/)[1]),350])
          assert.deepEqual(errors,[])
          console.log(width,height,webgl?'WebGL':'Canvas',mode,'dash dodge and smart tap',caption)
          await p.close()
          continue
        }
        await p.waitForFunction(()=>[...labels].some(label=>/ · −[0-9]+ HP$/.test(label)))
        const hint=await button.getAttribute('aria-description')
        if(mode==='fandash')assert.match(hint,/Kaizer · Both · −\d+ HP/)
        else if(mode==='oakdash')assert.match(hint,/Kaizer · Dash path · 100% · −\d+ HP/)
        else if(piercing)assert.match(hint,/Kaizer · Dash path · (Sling · )?\d+\.\d+s · −\d+ HP/)
        else assert.match(hint,blade?/Catch in .*cooldown refund · Kaizer · Dash path · −\d+ HP/:field?/Kaizer · Dash path · Silence · −\d+ HP/:/Kaizer · Dash path · Hit \+ blast · −\d+ HP/)
        await capture('hit')
        await hold.up()
        const [damage,silenced,caught]=await p.evaluate(n=>{
          step(n)
          return [g.heroes[1].taken,g.heroes[1].silence>g.time,g.player.brand>g.time]
        },mode==='fandash'?60:piercing||blade?36:field?32:116)
        assert.equal(Math.round(damage),Number(hint.match(/−(\d+) HP/)[1]))
        assert.equal(silenced,field)
        assert.equal(caught,blade)
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas',mode,'dash dodge and smart tap',hint)
        await p.close()
        continue
      }
      if(mode==='oakleap'){
        const button=p.locator('.spell.s0')
        const hold=await skillGesture(p,button,true)
        const capture=state=>process.env.CAPTURE&&p.screenshot({path:'.work/oakleap-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
        await hold.down()
        await hold.move(42)
        await p.waitForFunction(()=>labels.has('Takeoff dodge'))
        await capture('dodge')
        await p.evaluate(()=>step(30))
        await p.waitForFunction(()=>document.querySelector('.spell.s0').dataset.blastHint==='Lu Bu interrupts Oak Bolt')
        assert.match(await p.innerText('#status span'),/Lu Bu interrupts Oak Bolt/)
        await capture('stop')
        await p.evaluate(()=>{g.player.indomitable=10;labels.clear()})
        await p.waitForFunction(()=>[...labels].some(label=>/^100% · −/.test(label)))
        const hint=await button.getAttribute('aria-description')
        assert.match(hint,/Lu Bu · Landing · 100% · −\d+ HP/)
        await capture('land')
        await hold.up()
        const loss=await p.evaluate(()=>{step(32);return g.heroes[1].taken})
        assert.equal(Math.round(loss),Number(hint.match(/−(\d+) HP/)[1]))
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas',mode,'takeoff, interruption and landing',hint)
        await p.close()
        continue
      }
      if(mode==='note'){
        const button=p.locator('.spell.s1')
        const hold=await skillGesture(p,button,true)
        const capture=state=>process.env.CAPTURE&&p.screenshot({path:'.work/note-leap-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
        await p.evaluate(()=>step(12))
        await hold.down()
        await hold.move(42)
        await p.waitForFunction(()=>labels.has('Takeoff dodge'))
        assert.match(await button.getAttribute('aria-description'),/Lu Bu dodges Earworm/)
        await capture('dodge')
        await p.evaluate(()=>step(27))
        await p.waitForFunction(()=>document.querySelector('.spell.s1').dataset.noteHint==='Lu Bu interrupts Earworm')
        assert.match(await p.innerText('#status span'),/Lu Bu interrupts Earworm/)
        assert.ok(!await p.evaluate(()=>labels.has('Takeoff dodge')))
        await capture('stop')
        await p.evaluate(()=>{g.player.indomitable=10;labels.clear()})
        await p.waitForFunction(()=>[...labels].some(label=>/^1 · Landing · −/.test(label)))
        const hint=await button.getAttribute('aria-description')
        assert.match(hint,/Lu Bu · Landing · −[0-9]+ HP/)
        assert.match(await p.innerText('#status span'),/Stun · 0\.75s/)
        await capture('land')
        await hold.up()
        const [damage,stun]=await p.evaluate(()=>{step(13);return [g.heroes[1].taken,g.heroes[1].stun>g.time]})
        assert.equal(Math.round(damage),Number(hint.match(/−(\d+) HP/)[1]))
        assert.ok(stun)
        await p.waitForFunction(()=>!document.querySelector('.spell.s1').dataset.noteHint)
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Earworm takeoff dodge, interruption and landing stun')
        await p.close()
        continue
      }
      if(mode==='brand'){
        const button=p.locator('.spell.s0')
        const hold=await skillGesture(p,button,true)
        const capture=state=>process.env.CAPTURE&&p.screenshot({path:'.work/brand-leap-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
        await p.evaluate(()=>step(15))
        await hold.down()
        await hold.move(42)
        await p.waitForFunction(()=>labels.has('Takeoff dodge'))
        assert.match(await button.getAttribute('aria-description'),/Lu Bu dodges/)
        await capture('dodge')
        await p.evaluate(()=>step(25))
        await p.waitForFunction(()=>[...labels].some(label=>/^1 · Landing · −/.test(label)))
        const hint=await button.getAttribute('aria-description')
        assert.match(hint,/Catch in .*cooldown refund · Lu Bu · Landing · −[0-9]+ HP/)
        await capture('land')
        await hold.up()
        const [damage,caught]=await p.evaluate(()=>{step(18);return [g.heroes[1].taken,g.player.brand>g.time]})
        assert.equal(Math.round(damage),Number(hint.match(/−(\d+) HP/)[1]))
        assert.ok(caught)
        await p.waitForFunction(()=>!document.querySelector('.spell.s0').dataset.brandHint)
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Vortex Brand takeoff dodge, landing damage and catch')
        await p.close()
        continue
      }
      if(mode==='tempest'){
        const button=p.locator('.spell.s1')
        const hold=await skillGesture(p,button,true)
        const capture=state=>process.env.CAPTURE&&p.screenshot({path:'.work/tempest-leap-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
        await p.evaluate(()=>step(17))
        await hold.down()
        await hold.move(42)
        await p.waitForFunction(()=>labels.has('Takeoff dodge'))
        assert.match(await button.getAttribute('aria-description'),/Lu Bu dodges/)
        await capture('dodge')
        await p.evaluate(()=>step(15))
        await p.waitForFunction(()=>labels.has('Dash stops'))
        assert.match(await button.getAttribute('aria-description'),/Lu Bu interrupts dash/)
        assert.match(await p.innerText('#status span'),/Lu Bu interrupts dash/)
        await capture('stop')
        await p.evaluate(()=>{g.player.indomitable=10;labels.clear()})
        await p.waitForFunction(()=>[...labels].some(label=>/^Landing · 2 hits/.test(label)))
        const hint=await button.getAttribute('aria-description')
        assert.match(hint,/Lu Bu · Landing · 2 hits · −[0-9]+ HP/)
        assert.ok(!await p.evaluate(()=>labels.has('Dash stops')))
        await capture('land')
        await hold.up()
        const [hp,x]=await p.evaluate(()=>{step(22);return [g.heroes[1].hp,g.player.x]})
        assert.equal(Math.round(10000-hp),Number(hint.match(/−(\d+) HP/)[1]))
        assert.ok(Math.abs(x-50)<.01)
        await p.waitForFunction(()=>!document.querySelector('.spell.s1').dataset.dashHint)
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Blade Tempest dodge, launch interruption and landing hits')
        await p.close()
        continue
      }
      if(mode==='thunder'){
        const button=p.locator('.spell.s0')
        const hold=await skillGesture(p,button,true)
        const capture=state=>process.env.CAPTURE&&p.screenshot({path:'.work/thunder-leap-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
        await p.evaluate(()=>step(17))
        await hold.down()
        await hold.move(48)
        await p.waitForFunction(()=>labels.has('Takeoff dodge'))
        assert.match(await button.getAttribute('aria-description'),/Lu Bu dodges/)
        assert.match(await p.innerText('#status span'),/Lu Bu dodges/)
        await capture('dodge')
        await p.evaluate(()=>step(25))
        await p.waitForFunction(()=>document.querySelector('#status span').innerText.includes('Dash stops'))
        const text=await button.getAttribute('aria-description')
        assert.match(text,/Lu Bu stops dash.*Hit in 0\.10s.*Landing/)
        assert.ok(!await p.evaluate(()=>labels.has('Takeoff dodge')))
        await capture('land')
        await hold.up()
        const [hp,x,stopped]=await p.evaluate(()=>{
          step(6)
          return [g.heroes[1].hp,g.player.x,g.player.stun>g.time]
        })
        assert.equal(Math.round(10000-hp),Number(text.match(/−(\d+) HP/)[1]))
        assert.ok(stopped&&Math.abs(x-48)<.01)
        await p.waitForFunction(()=>!document.querySelector('.spell.s0').dataset.dashHint)
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Thunderblaze takeoff dodge, landing hit and shortened dash')
        await p.close()
        continue
      }
      if(mode==='echo'||charge){
        const button=p.locator('.spell.s2')
        const hold=await skillGesture(p,button,true)
        const capture=state=>process.env.CAPTURE&&p.screenshot({path:'.work/echo-'+(charge?'charge-':'leap-')+(webgl?'3d-':'')+state+'-'+width+'.png'})
        if(!charge)await p.evaluate(()=>step(18))
        await hold.down()
        await hold.move(-40)
        const show=async (delay,bolt)=>{
          const hint='Land in '+delay+'s · 1 in range'
          const detail=hint+(charge?'':' · Lu Bu lands in range')+(bolt?' · Next bolt on '+(charge?'Arthur':'Lu Bu'):'')
          await p.waitForFunction(s=>document.querySelector('.spell.s2').dataset.echoHint===s,detail)
          assert.ok((await button.getAttribute('aria-description')).includes(detail))
          assert.equal(await p.innerText('#status span'),hint)
        }
        await show('1.5',false)
        await capture('held')
        await hold.up()
        await p.evaluate(n=>step(n),charge?1:18)
        await show(charge?'1.5':'0.9',true)
        await capture('bolt')
        assert.deepEqual(await p.evaluate(charge=>{
          const v=g.heroes[1],u=g.player
          step(charge?7:8)
          const hp=v.hp
          step(1)
          const bolt=v.hp
          step(charge?35:17)
          const before=v.hp
          step(1)
          return [hp===10000,bolt<hp,before<bolt,v.hp<before,u.resolve]
        },charge),[true,true,true,true,charge?4:2])
        await p.waitForFunction(()=>!document.querySelector('.spell.s2').dataset.echoHint)
        assert.doesNotMatch(await button.getAttribute('aria-description')||'',/Next bolt|lands in range/)
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas',charge?'Millennium Echo catches Arthur during charge':'Millennium Echo skips flight and reconnects on landing')
        await p.close()
        continue
      }
      if(mode==='judgment'){
        const button=p.locator('.spell.s1')
        const hold=await skillGesture(p,button,true)
        const capture=state=>process.env.CAPTURE&&p.screenshot({path:'.work/judgment-leap-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
        await p.evaluate(()=>step(9))
        await hold.down()
        await hold.move(55)
        for(const [state,delay] of [['slowed','0.3'],['clear','0.5']]){
          if(state==='clear')await p.evaluate(()=>step(5))
          const hint='Blast in '+delay+'s · Lu Bu dodges'
          await p.waitForFunction(s=>labels.has('Takeoff dodge')&&document.querySelector('.spell.s1').dataset.blastHint===s,hint)
          assert.ok((await button.getAttribute('aria-description')).includes(hint))
          assert.ok((await p.innerText('#status span')).includes(hint))
          await capture(state)
        }
        await p.evaluate(()=>step(16))
        await p.waitForFunction(()=>document.querySelector('#status span').innerText.includes('Landing'))
        const caption=await p.innerText('#status span')
        assert.match(caption,/Hit in 0\.5s · \d+ HP · 0\.35s stun · Landing/)
        assert.ok((await button.getAttribute('aria-description')).includes('Lu Bu · '+caption))
        assert.ok(!await p.evaluate(()=>labels.has('Takeoff dodge')))
        await capture('land')
        await hold.up()
        await p.waitForFunction(()=>!document.querySelector('.spell.s1').dataset.blastHint)
        assert.deepEqual(await p.evaluate(()=>{
          const v=g.heroes[1]
          step(14)
          const hp=v.hp
          step(1)
          return [hp,Math.ceil(v.hp),Math.round((v.stun-g.time)*1000)]
        }),[10000,Number(caption.match(/(\d+) HP/)[1]),350])
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Judgment orb slowdown, takeoff dodge and landing stun')
        await p.close()
        continue
      }
      if(mode==='lapse'){
        const button=p.locator('.spell.s2')
        const hold=await skillGesture(p,button,true)
        const capture=state=>process.env.CAPTURE&&p.screenshot({path:'.work/lapse-leap-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
        await hold.down()
        await hold.move(55)
        await p.waitForFunction(()=>labels.has('Takeoff dodge'))
        const dodge='Field in 1.1s · Lu Bu dodges'
        assert.ok((await button.getAttribute('aria-description')).includes(dodge))
        assert.ok((await p.innerText('#status span')).includes(dodge))
        await capture('dodge')
        await p.evaluate(()=>step(12))
        const caption=await (await p.waitForFunction(()=>[...labels].find(s=>/^Silence · −\d+ HP$/.test(s)))).jsonValue()
        const land='Field in 1.1s · Landing'
        assert.ok((await button.getAttribute('aria-description')).includes(land+' · Lu Bu · '+caption))
        assert.ok((await p.innerText('#status span')).includes(land))
        await capture('land')
        await hold.up()
        await p.evaluate(()=>step(9))
        await p.waitForFunction(s=>labels.has(s),caption)
        await capture('flight')
        assert.deepEqual(await p.evaluate(()=>{
          const v=g.heroes[1]
          step(23)
          const before=v.hp
          step(1)
          return [before,Math.round(v.max-v.hp),v.silence>g.time,g.timeFields[0].x]
        }),[10000,Number(caption.match(/−(\d+)/)[1]),true,57])
        await p.waitForFunction(()=>!document.querySelector('.spell.s2').dataset.blastHint)
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','Time Lapse dodge, landing silence and field placement')
        await p.close()
        continue
      }
      if(mode==='arrow'){
        const button=p.locator('.spell.s2')
        const hold=await skillGesture(p,button,true)
        await hold.down()
        await hold.move(55)
        await p.waitForFunction(()=>labels.has('Takeoff dodge'))
        for(const [state,hint] of [['dodge','Lu Bu dodges'],['land','Landing']]){
          if(state==='land')await p.evaluate(()=>step(9))
          await p.waitForFunction(s=>document.querySelector('.spell.s2').dataset.blastHint?.includes(s),hint)
          assert.ok((await button.getAttribute('aria-description'))?.includes(hint))
          assert.ok((await p.innerText('#status span')).includes(hint))
          if(process.env.CAPTURE)await p.screenshot({path:'.work/arrow-leap-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
        }
        const remaining=Number((await p.innerText('#status span')).match(/(\d+) HP/)[1])
        await hold.up()
        await p.waitForFunction(()=>!document.querySelector('.spell.s2').dataset.blastHint)
        assert.deepEqual(await p.evaluate(()=>{
          const v=g.heroes[1]
          step(35)
          const before=v.hp
          step(1)
          return [before,Math.ceil(v.hp),v.stun>g.time]
        }),[10000,remaining,true])
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','arrow takeoff dodge and landing stun')
        await p.close()
        continue
      }
      if(mode==='ice'||mode==='afterglow'){
        const ice=mode==='ice'
        const button=p.locator('.spell.s1')
        const hold=await skillGesture(p,button,true)
        await hold.down()
        const check=async(state,caption)=>{
          const label=await (await p.waitForFunction(prefix=>[...labels].find(s=>
            typeof s==='string'&&s.startsWith(prefix)),caption)).jsonValue()
          const hint=(ice?'Prison 1.2s':'Afterglow 0.8s')+' · '+state
          assert.ok((await button.getAttribute('aria-description'))?.includes(hint))
          assert.ok((await p.innerText('#status span')).includes(hint))
          if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(ice?'prison':'afterglow')+'-leap-'+(webgl?'3d-':'')+(state==='Landing'?'land':'dodge')+'-'+width+'.png'})
          return label
        }
        await check('Lu Bu dodges','Takeoff dodge')
        await p.evaluate(n=>step(n),ice?9:22)
        if(!ice)await hold.move(100)
        const caption=await check('Landing',ice?'Freeze 2.5s · −':'Center · −')
        const loss=Number(caption.match(/−(\d+) HP/)[1])
        await hold.up()
        await p.evaluate(()=>step(9))
        await p.waitForFunction(s=>labels.has(s),caption)
        assert.deepEqual(await p.evaluate(ice=>{
          step(ice?27:14)
          const v=g.heroes[1]
          return [g.practice.recentHits.length,Math.round(v.max-v.hp),ice?v.frozen-g.time:g.time]
        },ice),[1,loss,ice?2.5:1.5])
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas',ice?'Prison dodge and landing freeze':'Afterglow dodge and landing hit')
        await p.close()
        continue
      }
      if(mode==='fan'){
        const button=p.locator('.spell.s0')
        const hold=await skillGesture(p,button,true)
        await hold.down()
        let loss
        // Keep the same aim. Only the contact clock and the leap change.
        for(const [i,pass] of ['Out','Takeoff dodge','Return','Both'].entries()){
          if(i)await p.evaluate(()=>step(4))
          const text=await (await p.waitForFunction(pass=>[...labels].find(s=>
            typeof s==='string'&&(s===pass||s.startsWith(pass+' · −'))),pass)).jsonValue()
          const hint='Lu Bu · '+text
          assert.ok((await button.getAttribute('aria-description'))?.includes(hint))
          assert.ok((await p.innerText('#status span')).includes(hint))
          if(pass==='Both')loss=Number(text.match(/−(\d+)/)[1])
          if(process.env.CAPTURE)await p.screenshot({path:'.work/fan-leap-'+(webgl?'3d-':'')+i+'-'+width+'.png'})
        }
        await hold.up()
        await p.waitForFunction(()=>!document.querySelector('.spell.s0').dataset.blastHint)
        assert.deepEqual(await p.evaluate(()=>{
          step(33)
          const v=g.heroes[1]
          return [g.practice.recentHits.length,Math.round(v.max-v.hp)]
        }),[2,loss])
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','both fan passes and takeoff dodge')
        await p.close()
        continue
      }
      if(mode==='storm'){
        await p.evaluate(()=>step(4))
        const button=p.locator('.spell.s2')
        const gesture=await skillGesture(p,button,true)
        await gesture.down()
        await p.waitForFunction(()=>labels.has('First meteor · Takeoff dodge'))
        const hint='Search 1/12 · Lu Bu dodges'
        assert.ok((await button.getAttribute('aria-description'))?.includes(hint))
        assert.ok((await p.innerText('#status span')).includes(hint))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/meteor-dodge-'+(webgl?'3d-':'')+width+'.png'})
        await gesture.up()
        await p.evaluate(()=>step(2))
        await p.waitForFunction(()=>document.querySelector('.spell.s2').dataset.searchHint==='Search 2/12 · No target')
        assert.ok(await p.evaluate(()=>g.fx.some(f=>f.kind==='meteor')))
        const wind=p.locator('.spell.s1')
        const hold=await skillGesture(p,wind,true)
        await hold.down()
        const dodge='Breeze 0.6s · Lu Bu dodges'
        await p.waitForFunction(s=>document.querySelector('.spell.s1').dataset.blastHint===s,dodge)
        assert.ok((await wind.getAttribute('aria-description'))?.includes(dodge))
        assert.ok((await p.innerText('#status span')).includes(dodge))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/breeze-dodge-'+(webgl?'3d-':'')+width+'.png'})
        await hold.up()
        assert.equal(await p.evaluate(()=>{step(22);return g.practice.recentHits.length}),0)
        await p.waitForFunction(()=>!document.querySelector('.spell.s1').dataset.blastHint)
        assert.deepEqual(errors,[])
        console.log(width,height,webgl?'WebGL':'Canvas','meteor search and Breeze dodge')
        await p.close()
        continue
      }
      // Keyboard aim follows the cursor left behind by the opponent picker.
      if(!touch)await p.mouse.move(width*.61,height/2)
      let loss
      for(const [slot,key] of [[2,'r'],[1,'e']]){
        const button=p.locator('.spell.s'+slot)
        const gesture=touch&&await skillGesture(p,button,true)
        if(touch)await gesture.down()
        else await p.keyboard.down(key)
        const label=await (await p.waitForFunction(slot=>[...labels].find(s=>slot===2?
          /^2 hearts · −(\d+) HP$/.test(s):s==='Takeoff dodges Charm'),slot)).jsonValue()
        if(slot===2)loss=Number(label.match(/−(\d+)/)[1])
        assert.ok((await button.getAttribute('aria-description'))?.includes(label))
        assert.ok((await p.innerText('#status span')).includes(label))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/heart-dodge-'+(webgl?'3d-':'')+key+'-'+width+'.png'})
        if(touch)await gesture.up()
        else await p.keyboard.up(key)
        await p.evaluate(()=>step(1))
        await p.waitForFunction(s=>!document.querySelector(s).dataset.heartHint,'.spell.s'+slot)
        assert.ok(!(await p.innerText('#status span')).includes(label))
      }
      assert.deepEqual(await p.evaluate(()=>{
        step(18)
        const v=g.heroes[1]
        return [g.practice.recentHits.length,Math.round(v.max-v.hp),g.dajiShots.length]
      }),[2,loss,0])
      assert.deepEqual(errors,[])
      console.log(width,height,webgl?'WebGL':'Canvas','Heartbreaker, Charm and live damage')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
