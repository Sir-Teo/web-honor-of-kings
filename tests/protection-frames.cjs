const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const near=(a,b)=>assert.ok(Math.abs(a-b)<.02,a+' compared to '+b)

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
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {indexOf,refreshGear}=await import('./equipment.js')
        const atlas=await (await fetch('./assets/bars.json')).json()
        const sprites=new Map(Object.entries({
          sanctuary:'Battle_SoulFore_Fuhuojia',destiny:'Battle_SoulFore_Mingdao',mana:'Battle_SoulFore_ChiRe',
          health:'Battle_greenHp_v44',general:'bl_base_shield_1',veil:'bl_base_shield_2',
          heal:'Battle_Hp_recovery',level:'Battle_Experience'
        }).map(([name,key])=>[String(atlas[key]),name]))
        window.paint={}
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(img,...args){
          if(img.src?.endsWith('/bars.png')){
            const key=sprites.get(String(args.slice(0,4)))
            if(key)paint[key]=args.slice(4)
          }
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.time=90
          const setup=(u,x,y,bag)=>{
            Object.assign(u,{x,y,level:12,bag:bag.map(indexOf),shield:0,xp:150})
            refreshGear(u)
            u.hp=u.max
          }
          window.me=this.player
          window.ally=this.heroes[1]
          window.enemy=this.heroes[5]
          setup(me,50,50,[1337,1335])
          setup(enemy,54,50,[1127])
          setup(ally,46,51,[1227])
          Object.assign(me,{hp:me.max*.38,shield:me.max*.13,veil:me.max*.22,
            flux:{until:92,damage:me.max*.56,speed:130}})
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>paint.sanctuary&&paint.destiny&&paint.mana&&paint.level&&paint.heal)
      const {level,sanctuary,health,general,veil,heal}=await p.evaluate(()=>paint)
      near(sanctuary[0]+sanctuary[2]/2,level[0]+level[2]/2)
      near(sanctuary[1]+sanctuary[3]*39/80,level[1]+level[3]/2)
      const span=health[2]/.38
      near(general[0],health[2]);near(general[2],.13*span)
      near(veil[0],.51*span);near(veil[2],.22*span)
      near(heal[0],.73*span);near(heal[2],.14*span)
      if(!hasTouch){
        const widths=await p.locator('#vitals .health i').evaluateAll(nodes=>nodes.map(n=>
          n.getBoundingClientRect().width/n.parentElement.getBoundingClientRect().width))
        assert.equal(widths.length,4)
        widths.forEach((value,i)=>near(value,[.38,.13,.22,.14][i]))
      }
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/protect-')+width+'.jpg'})
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=await p.locator('.pauseMenu dl').evaluate(dl=>Object.fromEntries(
        [...dl.querySelectorAll('dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent])))
      const max=await p.evaluate(()=>me.max)
      assert.equal(stats['General shield'],String(Math.ceil(max*.13)))
      assert.equal(stats['Magic-only shield'],String(Math.ceil(max*.22)))
      assert.equal(stats['Time Flux healing'],Math.round(max*.14)+' HP expected')
      await press('#resume')
      await p.evaluate(()=>{
        me.hp=me.max
        me.reviveReady=g.time+1
        ally.manaShieldReady=g.time+1
        enemy.hiddenUntil=g.time+5
        enemy.revealed=0
        window.paint={}
      })
      await p.waitForFunction(()=>paint.veil)
      const full=await p.evaluate(()=>paint)
      near(full.veil[0]+full.veil[2],span)
      for(const key of ['heal','sanctuary','mana','destiny'])assert.equal(full[key],undefined,key)
      await p.evaluate(()=>{
        g.time++
        enemy.hiddenUntil=0
        window.paint={}
      })
      await p.waitForFunction(()=>paint.sanctuary&&paint.destiny&&paint.mana)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'protection badges, expiry, hidden enemy, shield strips and recovery passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
