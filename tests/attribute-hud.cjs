const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch,canvas] of [[1280,720,false,false],[740,320,true,false],[320,568,true,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:canvas?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(13000)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(kind,...args){
          return kind.startsWith('webgl')?null:get.call(this,kind,...args)
        }
      })
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Daji")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {castDaji}=await import('./daji.js')
        const {chill}=await import('./zhaojun.js')
        const atlas=await (await fetch('./assets/bars.json')).json()
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,fill=proto.fillText
        window.paint={}
        proto.drawImage=function(img,...args){
          if(img.dataset?.particle==='attribute'&&img.width===128)paint.flash=true
          if(img.src?.endsWith('/bars.png')){
            const rect=String(args.slice(0,4))
            if(rect===String(atlas.Battle_spelldefense_reduce))paint.defense=args.slice(4)
            if(rect===String(atlas.Battle_attackspeed_reduce))paint.slow=args.slice(4)
            if(rect===String(atlas.Battle_MonsterIcon))paint.aggro=args.slice(4)
            if(rect===String(atlas.Battle_greenHp_v44))paint.me=true
          }
          return draw.call(this,img,...args)
        }
        proto.fillText=function(str,x,y,...args){
          const [l,t,w]=paint.defense||[]
          if(/^[123]$/.test(str)&&x>l+w/2&&x<l+w&&y>t+w/2&&y<t+w)paint.count=Number(str)
          return fill.call(this,str,x,y,...args)
        }
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          g.time=90
          window.me=Object.assign(g.player,{x:50,y:50,level:8})
          chill({level:15},me,g.time)
          window.enemy=Object.assign(g.heroes[5],{x:54,y:50,stun:91,charmEnd:91})
          Object.assign(g.heroes[6],{x:54,y:50.4})
          window.strike=(v=enemy)=>{
            castDaji(g,me,0,{start:me,v:{x:1,y:0},hit:()=>true})
            g.dajiShots.pop().impact(v)
          }
          strike()
        }
      })
      await press('.confirm button')
      const frost=p.locator('#buffs [data-effect="chill"]')
      await frost.waitFor({state:'visible'})
      assert.equal(await frost.getAttribute('data-timer'),'2.0s')
      if(!hasTouch){
        await p.keyboard.press('F3')
        const panel=p.locator('#effectInfo')
        for(let i=0;i<10&&await panel.getAttribute('data-effect')!=='chill';i++)await p.keyboard.press('ArrowRight')
        assert.match(await panel.innerText(),/Movement speed −25%.*Attack speed −53%/)
        await p.keyboard.press('Escape')
      }
      for(const n of [1,2,3]){
        if(n>1)await p.evaluate(()=>{paint={};strike()})
        await p.waitForFunction(n=>paint.count===n&&paint.slow,n)
        await p.evaluate(()=>{g.time+=.12;paint={}})
        await p.waitForFunction(reduced=>paint.me&&paint.defense&&(reduced||paint.flash),canvas)
        const paint=await p.evaluate(()=>window.paint)
        assert.equal(!!paint.flash,!canvas)
        const [x,y,size]=paint.defense
        assert.ok(size>=20&&x>=0&&x+size<=width&&y>=0&&y+size<=height,JSON.stringify(paint))
      }
      await p.waitForSelector('#buffs [data-effect="chill"][data-timer="1.7s"]')
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/attr-')+width+'.jpg'})
      for(const mode of ['capped','hidden','visible','expired']){
        await p.evaluate(mode=>{
          if(mode==='capped'){g.time+=.8;strike()}
          if(mode==='hidden'){enemy.hiddenUntil=100;enemy.revealed=0}
          if(mode==='visible')enemy.hiddenUntil=0
          if(mode==='expired')g.time=enemy.captivated
          paint={}
        },mode)
        await p.waitForFunction(()=>paint.me)
        const state=await p.evaluate(()=>paint)
        assert.equal(!!state.defense,mode==='visible'||mode==='capped',mode)
        assert.equal(!!state.flash,false,mode)
        if(mode==='expired')assert.ok(!state.slow)
      }
      await p.evaluate(()=>{
        const b=g.bosses[0]
        Object.assign(b,{hp:b.max-500,x:50,y:54,deadUntil:0,aggro:me})
        strike(b)
        paint={}
      })
      await p.waitForFunction(()=>paint.count===1&&paint.aggro)
      const {defense,aggro}=await p.evaluate(()=>paint)
      assert.ok(defense[0]>aggro[0]+aggro[2]||defense[0]+defense[2]<aggro[0])
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'Captivate counter, pulse, crowding, concealment and expiry passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
