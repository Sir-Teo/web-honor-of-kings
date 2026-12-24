const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const touch of [false,true]){
      const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:touch,isMobile:touch})
      p.setDefaultTimeout(9000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const key=k=>p.keyboard.press(k)
      const center=async(s,id)=>{
        const r=await p.locator(s).boundingBox()
        return {id,x:r.x+r.width/2,y:r.y+r.height/2}
      }
      const shot=async label=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+label+'.jpg'})
      }
      const advance=async(dt=1.1)=>{
        await p.evaluate(dt=>g.time+=dt,dt)
        await p.waitForFunction(()=>!document.querySelector('#shareSkill').classList.contains('cooling'))
      }
      const report=async text=>{
        await p.waitForFunction(text=>document.querySelector('#scoreMessage b').textContent.endsWith(text),text)
        await p.locator('#scoreMessage img').evaluate(i=>i.decode())
        assert.ok(await p.isVisible('#scoreMessage'))
        assert.ok(!await p.isVisible('#shareLayer'))
        assert.deepEqual(await p.evaluate(()=>[g.player.busy,g.player.ranks,g.player.mana,g.player.recoveryReady,g.player.shadowReady||0]),
          [0,[1,1,0],100,0,0])
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Gao Changgong")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.time=30
          Object.assign(this.player,{x:50,y:50,level:4,mana:100,ranks:[1,1,0],cd:[36.5,0,0]})
          for(const [i,u] of this.heroes.slice(5).entries())Object.assign(u,{x:52+i,y:50,revealed:1000})
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#portraits button:nth-child(5):visible',{timeout:30000})
      const radio=async(width,height)=>{
        if(touch){
          await p.setViewportSize({width,height})
          await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
        }
        const open=()=>touch?press('#shareSkill'):key('Enter')
        await open()
        await p.waitForSelector('.battleChat:visible')
        const problems=await p.evaluate(()=>{
          const panel=document.querySelector('.battleChat'),r=panel.getBoundingClientRect()
          const hits=[...document.querySelectorAll('[data-share],#shareSkill,#stick,#mini')].filter(el=>{
            const b=el.getBoundingClientRect()
            return b.width&&b.right>r.left&&b.left<r.right&&b.top<r.bottom&&b.bottom>r.top
          }).map(b=>b.id||b.dataset.share)
          if(r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth)hits.push('edges')
          if(panel.contains(document.elementFromPoint(innerWidth/2,innerHeight/2)))hits.push('center')
          if(panel.scrollWidth>panel.clientWidth+1||panel.scrollHeight>panel.clientHeight+1)hits.push('overflow')
          return hits
        })
        await shot('orders'+width)
        assert.deepEqual(problems,[],width+' '+problems)
        // Two laners are nearer. The third ally can immediately cover
        // the caller with a roaming aura. Restore this layout after the call.
        await p.evaluate(()=>{
          const allies=g.heroes.slice(1,5)
          const support=allies.find(u=>u.hero.lane==='Roaming')
          const saved=allies.map(({x,y,roam})=>({x,y,roam}))
          let distance=1
          for(const u of allies){
            u.x=g.player.x-(u===support?7:distance++)
            u.y=g.player.y
          }
          support.roam={tier:2,aura:'Guardian'}
          window.checkSupport=()=>{
            const chosen=g.call.responders.has(support)&&g.call.responders.size===2
            allies.forEach((u,i)=>Object.assign(u,saved[i]))
            return chosen
          }
        })
        if(touch)await press('[data-order="protect"]')
        else await key('1')
        await p.waitForFunction(()=>g.call?.heroTarget===g.player&&g.call.at===g.time)
        assert.ok(await p.evaluate(()=>checkSupport()))
        assert.ok(!await p.isVisible('#shareLayer'))
        const stamp=await p.evaluate(()=>g.call.at)
        await advance()
        await open()
        if(touch)await press('[data-order="missing"]')
        else await key('4')
        assert.equal(await p.evaluate(()=>g.signalReport?.type),'missing')
        assert.equal(await p.evaluate(()=>g.call.at),stamp)
        await advance()
        await open()
        if(touch)await press('[data-radio-tab=history]')
        else await key('ArrowRight')
        const text=await p.textContent('.radioHistory')
        assert.match(text,/Protect Gao Changgong/)
        assert.match(text,/Enemy missing/)
        await shot('history'+width)
        if(touch)await press('.radioClose')
        else await key('Escape')
        assert.deepEqual(await p.evaluate(()=>g.player.ranks),[1,1,0])
      }
      if(!touch){
        await key('Enter')
        await key('q')
        await report('7s')
        await key('Enter')
        assert.ok(!await p.isVisible('#shareLayer'))
        await advance()
        await key('Enter')
        await key('r')
        await report('Locked')
        await advance()
        const from=await center('#shareSkill'),to=await center('.spell.s0')
        await p.mouse.move(from.x,from.y)
        await p.mouse.down()
        await p.mouse.move(to.x,to.y,{steps:6})
        await p.waitForSelector('[data-share=q].selected')
        await shot('desktop')
        await p.evaluate(()=>g.time+=6)
        await p.waitForFunction(()=>document.querySelector('.shareHint').textContent.endsWith('Ready'))
        await p.mouse.up()
        await report('Ready')
        await advance()
        await key('Enter')
        await key('Escape')
        assert.ok(!await p.isVisible('#shareLayer'))
        assert.ok(!await p.isVisible('dialog'))
        await p.evaluate(()=>g.settings.keyboard='azerty')
        await key('Enter')
        await key('a')
        await report('Split · Ready')
        await advance()
        await p.evaluate(()=>{g.player.gold+=1000})
        await key('Enter')
        await key('Tab')
        await report('Ahead by 1,000')
        assert.ok(!await p.isVisible('dialog'))
        const start=async(x,y)=>{
          const chat=await center('#shareSkill')
          await p.mouse.move(chat.x,chat.y)
          await p.mouse.down()
          await p.mouse.move(x,y,{steps:4})
        }
        await advance()
        await start(640,360)
        await p.waitForFunction(()=>document.querySelector('.shareHint').textContent==='Protect Gao Changgong')
        await p.mouse.up()
        assert.ok(await p.evaluate(()=>g.call.heroTarget===g.player))
        await advance()
        await radio(1280,720)
        await advance()
        const mini=await p.locator('#mini').boundingBox()
        await start(mini.x+mini.width*.54,mini.y+mini.height*.5)
        await p.waitForFunction(()=>document.querySelector('.shareHint').textContent.startsWith('Attack '))
        await shot('target')
        await p.mouse.up()
        assert.ok(await p.evaluate(()=>g.call.heroTarget===g.heroes[7]))
        await advance()
        await start(500,275)
        await p.waitForFunction(()=>document.querySelector('.shareHint').textContent==='Release here to cancel')
        await p.mouse.up()
        assert.ok(await p.evaluate(()=>g.call.heroTarget===g.heroes[7]&&g.shareReady<g.time))
      }else{
        for(const [width,height] of [[320,568],[568,320],[740,320],[844,390],[390,844],[1024,768]]){
          await p.setViewportSize({width,height})
          await p.waitForFunction(()=>!document.querySelector('dialog[open]'))
          await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
          const blocked=await p.evaluate(()=>{
            const chat=document.querySelector('#shareSkill'),r=chat.getBoundingClientRect()
            const list=[...document.querySelectorAll('#portraits button,.spell,#attackTower,#shadow,[data-ping],#pause,#shareSkill')]
            const overlaps=(a,b)=>Math.hypot(a.left+a.width/2-b.left-b.width/2,a.top+a.height/2-b.top-b.height/2)<(a.width+b.width)/2-1
            return list.filter(b=>{
              const s=b.getBoundingClientRect()
              return s.left<0||s.right>innerWidth||s.top<0||s.bottom>innerHeight||
                !b.contains(document.elementFromPoint(s.left+s.width/2,s.top+s.height/2))||
                b!==chat&&overlaps(s,r)||b.matches('#portraits button')&&overlaps(s,document.querySelector('.s2.spell').getBoundingClientRect())
            }).map(b=>b.outerHTML.slice(0,82))
          })
          await shot('base'+width)
          assert.deepEqual(blocked,[],width+' '+blocked)
          await press('#shareSkill')
          await p.waitForSelector('[data-share=h]')
          await shot('tap'+width)
          await press('[data-share=h]')
          await report('Recovery · Ready')
          await advance()
          await press('#shareSkill')
          await press('[data-share=t]')
          await report('Shadow · Ready')
          await advance()
          await press('#shareSkill')
          await press('[data-share=tab]')
          await report('Team gold · Even')
          assert.ok(!await p.isVisible('dialog'))
          await advance()
          await radio(width,height)
          await advance()
          if(process.env.WEBKIT)continue
          const client=await p.context().newCDPSession(p)
          const gesture=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
          if(width===320){
            await press('#shareSkill')
            const rect=await p.locator('.radioList').boundingBox()
            const finger={id:1,x:rect.x+rect.width/2,y:rect.y+rect.height-15}
            await gesture('touchStart',finger)
            for(let i=0;i<6;i++)await gesture('touchMove',{...finger,y:finger.y-15*(i+1)})
            await gesture('touchEnd')
            await p.waitForFunction(()=>document.querySelector('.radioList').scrollTop>20)
            assert.ok(await p.isVisible('.battleChat'))
            await press('.radioClose')
          }
          const stick=await center('#stick',1),call=await center('#shareSkill',2),aim=await center('.spell.s1',2)
          stick.x+=24
          await gesture('touchStart',stick)
          await gesture('touchStart',stick,call)
          await gesture('touchMove',stick,aim)
          await p.waitForSelector('[data-share=e].selected')
          assert.ok(!await p.isVisible('.battleChat'))
          await shot('drag'+width)
          await gesture('touchEnd',aim)
          await report('Sling · Ready')
          assert.ok(await p.evaluate(()=>g.input.move.x>.8))
          await gesture('touchEnd')
          await advance()
          await gesture('touchStart',call)
          await gesture('touchMove',aim)
          await gesture('touchCancel')
          await p.waitForSelector('#shareLayer',{state:'hidden'})
          assert.ok(await p.evaluate(()=>g.shareReady<g.time))
          const r=await p.locator('#mini').boundingBox()
          const target={id:2,x:r.x+r.width*.57,y:r.y+r.height*.5}
          await gesture('touchStart',stick)
          await gesture('touchStart',stick,call)
          await gesture('touchMove',stick,target)
          await p.waitForFunction(()=>document.querySelector('.shareHint').textContent.startsWith('Attack '))
          assert.ok(!await p.isVisible('.battleChat'))
          await gesture('touchEnd',target)
          assert.ok(await p.evaluate(()=>g.call?.heroTarget===g.heroes[9]&&g.input.move.x>.8&&!g.input.camera))
          await gesture('touchEnd')
          await advance()
          await client.detach()
        }
        await p.evaluate(()=>{
          g.settings.touchLayouts={landscape:{all:{skill0:{x:.58,y:.55,size:130}}}}
          window.dispatchEvent(new Event('resize'))
        })
        await press('#shareSkill')
        const custom=await center('[data-share=q]'),skill=await center('.spell.s0')
        assert.ok(Math.hypot(custom.x-skill.x,custom.y-skill.y)<1)
        await press('[data-share=q]')
        await report('Split · Ready')
        await advance()
        await p.evaluate(()=>{
          const r=document.querySelector('#shareSkill').getBoundingClientRect()
          g.settings.touchLayouts.landscape.all.skill0={x:(r.x+r.width/2)/innerWidth,y:(r.y+r.height/2)/innerHeight}
          window.dispatchEvent(new Event('resize'))
        })
        await p.waitForSelector('#shareSkill',{state:'hidden'})
        assert.ok(await p.locator('.spell.s0').evaluate(el=>{
          const r=el.getBoundingClientRect()
          return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }))
        await press('#recovery')
        await p.waitForFunction(()=>g.player.recoveryReady>g.time)
      }
      assert.deepEqual(errors,[])
      console.log(touch?'Tap, responsive layout and touch':'Keyboard, remap and mouse','skill reports passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
