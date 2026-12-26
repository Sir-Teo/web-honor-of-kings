const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(6000)
    const send=await sendTouch(p)
    const center=async selector=>{
      const {x,y,width,height}=await p.locator(selector).boundingBox()
      return {x:x+width/2,y:y+height/2,id:1}
    }
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Daji")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      // Freeze the fight, leaving aiming, input dispatch and casting live.
      Match.prototype.tick=function(){
        if(window.g)return
        const g=window.g=this
        g.time=45
        Object.assign(g.player,{x:50,y:50,ranks:[1,1,1],level:4,azure:144,crimson:144})
        g.heroes.slice(5).forEach((e,i)=>Object.assign(e,{x:52+i,y:50,revealed:144}))
        Object.assign(g.settings,{holdSkillInfo:false,autoBuy:false,edgeCancel:false})
      }
    })
    await p.tap('.confirm button')
    await p.waitForSelector('#portraits button:last-child')
    const mana=await p.evaluate(()=>g.player.mana)
    const resize=async(width,height)=>{
      await p.setViewportSize({width,height})
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    }
    const checkCaption=async()=>{
      const hint=p.locator('#skillWheel b')
      assert.equal(await hint.innerText(),'Release to cancel')
      assert.ok(await hint.evaluate(el=>{
        const r=el.getBoundingClientRect(),safe=document.querySelector('#battleControls').getBoundingClientRect()
        return r.width>0&&r.height>0&&r.left>=safe.left&&r.right<=safe.right&&r.top>=safe.top&&r.bottom<=safe.bottom
      }),JSON.stringify(p.viewportSize()))
    }
    const hold=async(width,height,next,delay)=>{
      await resize(width,height)
      await p.evaluate(ms=>g.settings.cancelDelay=ms,delay)
      const skill=await center('.spell.s1')
      await send('touchStart',skill)
      if(height>next){
        await send('touchMove',await center('#portraits button:last-child'))
        await p.waitForSelector('#portraits button:last-child.chosen')
      }else await send('touchMove',{...skill,x:skill.x-38})
      await p.waitForSelector('#cancelCast')
      const cancel=await center('#cancelCast')
      await send('touchMove',cancel)
      await p.waitForSelector('#cancelCast:is(.waiting,.active)')
      await resize(width,next)
      assert.deepEqual(await center('#cancelCast'),cancel)
      // A tiny correction used to select the portrait that slid under Cancel.
      await send('touchMove',{...cancel,x:cancel.x-8,y:cancel.y-5})
      await p.waitForFunction(()=>g.input.cancel&&!document.querySelector('#portraits .chosen'))
      await checkCaption()
      const reachable=await p.evaluate(()=>{
        const c=document.querySelector('#cancelCast').getBoundingClientRect()
        return [...document.querySelectorAll('#portraits button')].filter(button=>{
          const b=button.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
          return Math.hypot(x-c.x-c.width/2,y-c.y-c.height/2)>c.width*.65+b.width/2&&
            document.elementFromPoint(x,y)===button
        }).length
      })
      assert.equal(reachable,5,`${width}×${height} to ${next} obscured a portrait`)
    }
    for(const [width,height,next,delay=0] of [
      [640,320,440],[540,320,395,200],[568,410,320],[844,390,298],[740,320,275],
      [568,380,270],[480,320,265],[440,320,255],[375,322,254]
    ]){
      await hold(width,height,next,delay)
      await send('touchEnd')
      assert.ok(await p.evaluate(mana=>!g.input.preview&&!g.player.cd[1]&&g.player.mana===mana&&
        !g.input.bufferedSkill&&!g.input.order&&!g.lockedHero()&&!document.querySelector('#portraits').style.translate,mana))
    }
    // Toolbar changes can carry either line of the message stack across
    // a pinned Cancel circle. Keep steering while the second thumb aims.
    for(const [width,height,next] of [[320,568,468],[375,640,500],[390,640,536],[320,720,514]]){
      await resize(width,height)
      await p.evaluate(()=>{
        g.notice('Defend Mid Lane high ground tower')
        g.scoreMessage={text:'Keep fighting! We can turn this around.',image:'assets/cheer-punch.png',until:90}
      })
      await p.waitForSelector('#scoreMessage')
      const messages=()=>p.evaluate(()=>['#status>span','#scoreMessage'].map(sel=>{
        const {left,top,right,bottom}=document.querySelector(sel).getBoundingClientRect()
        return {left,top,right,bottom}
      }))
      const home=await messages()
      const stick=await center('#stick'),turn={...stick,x:stick.x+28}
      const skill={...await center('.spell.s1'),id:2}
      await send('touchStart',stick)
      await send('touchMove',turn)
      await send('touchStart',turn,skill)
      await send('touchMove',turn,{...skill,x:skill.x-32})
      await p.waitForSelector('#cancelCast')
      const cancel={...await center('#cancelCast'),id:2}
      await send('touchMove',turn,cancel)
      await p.waitForFunction(()=>g.input.cancel&&g.input.move.x>.9)
      assert.deepEqual(await messages(),home)
      await resize(width,next)
      await checkCaption()
      if(process.env.CAPTURE&&width===320)await p.screenshot({path:'.work/cancel-portrait-'+next+'.png'})
      const radius=(await p.locator('#cancelCast').boundingBox()).width*.65
      const [notice,report]=await messages()
      assert.ok(report.bottom<=notice.top)
      for(const line of [notice,report]){
        assert.ok(line.left>=0&&line.bottom>line.top&&line.right<=cancel.x-radius,
          JSON.stringify({width,next,line,cancel,radius}))
      }
      assert.deepEqual(await center('#cancelCast'),{...cancel,id:1})
      await send('touchEnd',cancel)
      assert.ok(await p.evaluate(mana=>!g.input.aiming&&!g.input.cancel&&g.input.move.x>.9&&
        g.player.mana===mana&&!g.player.cd[1],mana))
      await send('touchEnd')
    }
    // Drag out of Cancel to aim deliberately at the relocated portrait.
    await hold(568,320,410,0)
    await send('touchMove',await center('#portraits button:first-child'))
    await p.waitForFunction(()=>document.querySelector('#portraits button:first-child.chosen')&&
      g.input.castTarget===g.heroes[5]&&!g.input.cancel)
    await send('touchEnd')
    assert.ok(await p.evaluate(mana=>g.player.cd[1]>g.time&&g.player.mana===mana-g.player.hero.cost[1],mana))
    // In a short landscape window a small swipe toward the field used
    // to land in Cancel before it even reached the edge of the ultimate.
    await p.evaluate(()=>{
      g.settings.autoSkills=false
      Object.assign(g.player,{points:4,level:12})
    })
    await p.waitForSelector('.upgrade.s2')
    for(const [width,height] of [[320,239],[320,260],[360,270],[480,260],[568,260],[740,260],[844,290]]){
      await resize(width,height)
      const stick=await center('#stick'),turn={...stick,x:stick.x+28}
      const skill={...await center('.spell.s2'),id:2}
      const flick={...skill,x:skill.x-14,y:skill.y-12}
      await send('touchStart',stick)
      await send('touchMove',turn)
      for(const abort of [true,false]){
        await p.evaluate(()=>{
          // Advance past the prior cast lock in this frozen match.
          g.time++
          Object.assign(g.player,{cd:[0,0,0],busy:0,mana:g.player.maxMana,action:'Idle'})
        })
        await send('touchStart',turn,skill)
        await send('touchMove',turn,flick)
        await p.waitForSelector('#cancelCast')
        const problems=await p.evaluate(()=>{
          const c=document.querySelector('#cancelCast').getBoundingClientRect()
          const issues=[]
          for(const el of document.querySelectorAll('.spell,.upgrade,#shareSkill,#portraits button')){
            const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
            if(!b.width)continue
            const distance=Math.hypot(x-c.x-c.width/2,y-c.y-c.height/2)
            if(distance<c.width*.65+b.width/2||!el.contains(document.elementFromPoint(x,y)))
              issues.push(el.id||el.className||el.parentElement.id)
          }
          return issues
        })
        assert.deepEqual(problems,[],width+'×'+height)
        const end=abort?{...await center('#cancelCast'),id:2}:flick
        if(abort)await send('touchMove',turn,end)
        await p.waitForFunction(abort=>g.input.cancel===abort&&g.input.move.x>.9,abort)
        await send('touchEnd',end)
        assert.ok(await p.evaluate(abort=>{
          const u=g.player
          return !g.input.aiming&&g.input.move.x>.9&&(u.cd[2]>g.time)===!abort&&
            u.mana===u.maxMana-(abort?0:u.hero.cost[2])
        },abort),JSON.stringify({width,height,abort}))
      }
      await send('touchEnd')
    }
    assert.deepEqual(errors,[])
    console.log('Cancel, protected release and retargeting across toolbar changes OK')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
