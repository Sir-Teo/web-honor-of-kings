// Drive the real battle loop on either side of a deadline that falls
// between two slower HUD refreshes. Exercise both the dock and touch arc.
const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.drawTick){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            settings.autoAttack=false
            settings.skillDecimals=true
            g.time=34.2
            const at=g.time+1/30
            Object.assign(p,{x:50,y:50,ranks:[1,1,1],commonReady:at,commonDuration:60,
              recoveryReady:at,activeItem:1239,moonReady:at,cd:[0,at+5,0],cdDuration:[0,7,0]})
            window.drawTick=n=>frame(last+n*1000/tickRate)
          }`)
        await route.fulfill({response,body})
      })
      await page.goto('http://127.0.0.1:4180/')
      const press=s=>touch?page.tap(s):page.click(s)
      await press('#play')
      await press('.roster button:has-text("Angela")')
      await press('.confirm button')
      await page.waitForFunction(()=>window.drawTick)
      const rows=await page.evaluate(()=>{
        const el=s=>document.querySelector(s)
        const text=s=>el(s).firstChild?.textContent||''
        const read=()=>[text('#common'),text('#recovery'),text('#moon'),text('.spell.s1'),
          text('.spell.s0'),el('.spell.s0').classList.contains('empty'),
          ['#common','#recovery','#moon'].map(s=>el(s).classList.contains('recharging'))]
        const rows=[read()]
        game.player.mana=0
        drawTick(1)
        rows.push(read())
        game.player.mana=game.player.maxMana
        drawTick(0)
        rows.push(read())
        game.player.commonReady=game.time+1.2
        game.player.recoveryReady=game.time+60
        game.player.moonReady=game.time+75
        drawTick(0)
        rows.push(read())
        return rows
      })
      assert.deepEqual(rows,[
        ['0.1','1','1','6','',false,[true,true,true]],
        ['Flash','','','5.0','MP',true,[false,false,false]],
        ['Flash','','','5.0','',false,[false,false,false]],
        ['1.2','60','75','5.0','',false,[true,true,true]]
      ])
      const changed=await page.evaluate(()=>{
        const observer=new MutationObserver(()=>{})
        for(const b of document.querySelectorAll('.rankedSkill,#common,#recovery,#recall,#moon'))
          observer.observe(b,{attributes:true,childList:true,characterData:true,subtree:true})
        for(let i=0;i<6;i++)drawTick(0)
        const changes=observer.takeRecords().map(r=>[r.target.id||r.target.className,r.attributeName])
        observer.disconnect()
        return changes
      })
      assert.deepEqual(changed,[])
      const recovery=await page.evaluate(()=>{
        const check=()=>[document.querySelector('#recovery').classList.contains('active'),
          document.querySelector('#buffs').textContent.includes('Recovery')]
        game.player.recoverUntil=game.time+5
        drawTick(0)
        const active=check()
        game.player.recoverUntil=0
        drawTick(0)
        return [active,check()]
      })
      assert.deepEqual(recovery,[[true,true],[false,false]])
      const queue=await page.evaluate(()=>{
        const b=document.querySelector('.spell.s1')
        const read=()=>[b.hasAttribute('data-queued'),b.firstChild.textContent,b.style.getPropertyValue('--sweep')]
        const before=read()
        game.input.bufferedSkill={i:1}
        drawTick(0)
        const queued=read()
        game.input.bufferedSkill=null
        drawTick(0)
        return [before,queued,read()]
      })
      const sweep=queue[0][2]
      assert.match(sweep,/turn$/)
      assert.deepEqual(queue,[[false,'5.0',sweep],[true,'Queued',sweep],[false,'5.0',sweep]])
      if(touch){
        const hold=await page.evaluate(()=>{
          const button=document.querySelector('.spell.s0')
          const tip=document.querySelector('#skillTip')
          const {x,y,width,height}=button.getBoundingClientRect()
          const send=type=>button.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:9,
            pointerType:'touch',button:0,clientX:x+width/2,clientY:y+height/2}))
          button.setPointerCapture=()=>{}
          send('pointerdown')
          for(let i=0;i<4;i++)drawTick(6)
          drawTick(5.97) // 999 ms, with a full HUD refresh just before the deadline.
          const before=tip.hidden
          drawTick(.06)
          const after=[tip.hidden,game.input.preview,game.input.cancel]
          send('pointerup')
          drawTick(1)
          return [before,after,tip.hidden,game.player.cd[0]]
        })
        assert.deepEqual(hold,[true,[false,null,true],true,0])
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'combat buttons match the exact tick and stay stable between ticks')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
