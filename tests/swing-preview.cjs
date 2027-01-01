const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const leap=process.env.SWING_LEAP==='1'
const hammer=process.env.HAMMER_CROSSING==='1'

const slam=process.env.SLAM_CROSSING==='1'
const cleave=process.env.CLEAVE_CROSSING==='1'
const ying=process.env.YING_CROSSING==='1'
const dash=process.env.DASH_CROSSING
const crossing=!!(leap||hammer||slam||cleave||dash||ying)
const hero=ying?'Ying':dash==='sword'||leap?'Kaizer':cleave?'Dian Wei':slam?'Liu Shan':hammer?'Wuyan':'Wukong'
const source=cleave?'Cleave':slam?'Overcharge':hammer?'Hammer':'Swing'

async function check(browser,width,height){
  const touch=width<1000,canvas=width===568
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  p.setDefaultTimeout(leap?180000:12000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=name=>process.env.CAPTURE?p.screenshot({path:'.work/sweep-'+name+width+'.jpg'}):null
  if(!canvas)await require('./watch-actor.cjs')(p)
  await p.addInitScript(({canvas,slam,cleave})=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      }
    }
    const ctx=CanvasRenderingContext2D.prototype,{fillText,drawImage,clearRect}=ctx
    ctx.clearRect=function(...args){
      if(this.canvas===window.labels)window.warning=null
      if(this.canvas===window.missLayer)window.miss=false
      if(this.canvas===window.floorLayer)window.strip=null
      return clearRect.apply(this,args)
    }
    ctx.fillText=function(text,...args){
      if(text===(slam?'Likely miss · +1 hero':'Likely miss')){window.miss=true;window.missLayer=this.canvas}
      if(['Isolated · ×1.5','Hit on landing','Attack interrupted'].includes(text))
        window.swingLabel=text
      if(/^Reflect · /.test(text)){window.warning=text;window.labels=this.canvas}
      return fillText.call(this,text,...args)
    }
    ctx.drawImage=function(image,...args){
      if(image.src?.endsWith(slam||cleave?'/aim-zone.png':'/aim-line.png')){
        window.strip=args
        window.floorLayer=this.canvas
      }
      return drawImage.call(this,image,...args)
    }
  },{canvas,slam,cleave})
  if(leap)await p.route('**/game.js',async route=>{
    const response=await route.fetch()
    const teams=[[193,169,110,112,118],[109,123,167,105,142]]
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      JSON.stringify(teams)+'.map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("'+hero+'")')
    await p.evaluate(async ({crossing,hammer,slam,cleave,dash,ying})=>{
      const {Match}=await import('./game.js')
      const {startCountersiege}=await import('./countersiege.js')
      const tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.game)return
        window.game=this
        this.bot=this.defend=()=>{}
        this.wave=Infinity
        window.step=()=>tick.call(this,1/30)
        this.time=120
        const [v,other]=this.heroes.slice(5).filter(e=>![117,152,105].includes(e.hero.id))
        window.u=Object.assign(this.player,{x:50,y:50,empowered:125,critCharge:0})
        window.foe=Object.assign(v,{x:54,y:50,revealed:130})
        window.wearer=Object.assign(other,{x:54,y:51.45,revealed:130})
        if(crossing){
          this.sample=()=>false
          Object.assign(this.settings,{leadAim:true,autoAttack:false,shotWarnings:true})
          Object.assign(u,{empowered:cleave||dash?125:0,baseSpeed:0,hammer:hammer?125:0,slam:slam?125:0,earth:130,shield:0,nextShop:Infinity})
          u.ranks[0]=1
          Object.assign(v,{x:dash?54:cleave?54.8:52,nextShop:Infinity})
          Object.assign(other,{x:dash?54:cleave?52.8:52,y:ying?53.2:dash?52.5:cleave?55.75:54.2,nextShop:Infinity})
          window.track=(e,dx,dy)=>e.observed={x:e.x,y:e.y,life:e.life,at:120,dx,dy,speed:5}
          track(other,0,-1)
          this.walkSpeed=()=>5
          this.bot=e=>{if(e===other)this.walk(other,{x:0,y:-1},1/30)}
        }
        this.lockHero(v)
        startCountersiege(this,other)
        window.rings=()=>world.children.filter(m=>m.visible&&m.name==='Melee target')
        window.area=()=>world.children.find(m=>m.visible&&m.name===(slam||cleave?'Cast area zone0':'Cast area line0'))
      }
    },{crossing,hammer,slam,cleave,dash,ying})
    await press('.confirm button')
    const cdp=touch&&!process.env.WEBKIT&&await p.context().newCDPSession(p)
    let stick,attack
    const steer=async sign=>{
      if(cdp){
        const move={...stick,y:stick.y+40*sign}
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:attack?[move,attack]:[move]})
        return move
      }
      await p.keyboard.up(sign>0?'w':'s')
      await p.keyboard.down(sign>0?'s':'w')
    }
    if(ying){
      await p.waitForFunction(()=>window.game)
      if(cdp){
        const box=await p.locator('#stick').boundingBox()
        stick={id:2,x:box.x+box.width/2,y:box.y+box.height/2}
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stick]})
      }
      await steer(1)
    }
    if(leap){
      await p.waitForFunction(()=>window.game)
      await p.evaluate(async()=>{
        const {landing}=await import('./lu-bu.js')
        const {attackRate}=await import('./attack-speed.js')
        const {meleeTiming}=await import('./melee.js')
        const g=game
        g.bot=()=>{}
        g.settings.leadAim=false
        Object.assign(wearer,{
          x:54,y:51,hp:6000,max:6000,revealed:130,ranks:[1,1,1],nextShop:Infinity,counterUntil:0})
        if(!g.cast(wearer,2,{x:-1,y:0,distance:2}))throw Error('leap')
        const contact=meleeTiming[193].contact/(1000*attackRate(u,g.time))
        window.ticks=Math.round(landing*30)-Math.ceil(contact*30-1e-8)-1
        for(let i=0;i<ticks-1;i++)step()
      })
      const box=await p.locator('#attack').boundingBox()
      const x=box.x+box.width/2,y=box.y+box.height/2
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]})
      else{
        await p.mouse.move(x,y)
        await p.mouse.down()
      }
      const cue=(label,description)=>p.waitForFunction(([label,description])=>window.swingLabel===label&&
        document.querySelector('#attack').getAttribute('aria-description')?.includes(description),[label,description])
      await cue('Isolated · ×1.5','Isolated target')
      if(!canvas)await p.waitForFunction(()=>!rings().length)
      await capture('isolated')
      await p.evaluate(()=>{
        game.input.attack=game.input.attackPressed=false
        step()
        game.input.attack=true
      })
      await cue('Attack interrupted','Lu Bu interrupts attack')
      await p.evaluate(()=>u.indomitable=130)
      await cue('Hit on landing','Lu Bu hit on landing')
      if(!canvas)await p.waitForFunction(()=>rings().length===1&&rings()[0].position.x===wearer.halberd.to.x)
      await capture('landing')
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await p.mouse.up()
      await p.waitForFunction(()=>!document.querySelector('#attack').dataset.swingHint)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','isolation, launch and landing OK')
      return
    }
    const amount=await (await p.waitForFunction(name=>window.game&&window.warning?.endsWith('HP · '+name)&&
      parseInt(warning.split('~')[1]),source)).jsonValue()
    if(touch){
      const box=await p.locator('#attack').boundingBox()
      const x=box.x+box.width/2,y=box.y+box.height/2
      if(cdp){
        attack={x,y,id:1}
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:stick?[{...stick,y:stick.y+40},attack]:[attack]})
      }else{
        await p.mouse.move(x,y)
        await p.mouse.down()
      }
      await p.waitForFunction(()=>game.input.attack)
    }else{
      await p.keyboard.down('Control')
      await p.waitForFunction(()=>game.input.movePreview?.target===foe)
    }
    if(canvas)await p.waitForFunction(()=>window.strip?.length)
    else await p.waitForFunction(()=>area()&&rings().length===1&&rings()[0].position.z===wearer.y)
    if(cleave){
      await capture('cleave')
      await p.evaluate(()=>game.settings.leadAim=false)
      await p.waitForFunction(()=>!window.warning)
      if(!canvas)await p.waitForFunction(()=>!rings().length)
      await p.evaluate(()=>{
        game.settings.leadAim=true
        Object.assign(wearer,{hiddenUntil:130,revealed:0})
      })
      await p.waitForFunction(()=>!window.warning)
      await p.evaluate(()=>{wearer.hiddenUntil=0;wearer.revealed=130})
      await p.waitForFunction(()=>window.warning?.endsWith('HP · Cleave'))
      // Charge has ended. The field gets one final scan before it expires.
      const before=await p.evaluate(()=>{
        const hp=u.hp,other=wearer.hp
        for(let i=0;i<11;i++)step()
        return {hp,other,early:wearer.hp!==other,charging:!!u.dianMotion}
      })
      assert.ok(!before.early&&!before.charging)
      if(!canvas)await p.waitForFunction(()=>area()&&rings().length===1&&rings()[0].position.z===wearer.y)
      await capture('cleave-late')
      const result=await p.evaluate(({hp,other})=>{
        step()
        const hit=wearer.hp<other
        step()
        return {hit,loss:Math.round(hp-u.hp)}
      },before)
      assert.deepEqual(result,{hit:true,loss:amount})
      if(!canvas)await p.waitForFunction(()=>!rings().length)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','cleave charge, lead, stealth, final scan and reflection OK')
      return
    }
    if(crossing){
      await capture(ying?'ying':dash||(slam?'slam':'crossing'))
      if(ying){
        // Keep the target still. Only the player's steering changes.
        await steer(-1)
        await p.waitForFunction(()=>game.input.attack&&game.input.move.y<0&&!window.warning)
        if(!canvas)await p.waitForFunction(()=>!rings().length)
        await capture('ying-turn')
        await steer(1)
        await p.waitForFunction(()=>window.warning?.endsWith('HP · Swing'))
      }
      await p.evaluate(dash=>{
        if(!dash)foe.x=u.x+u.range-.05
        if(dash)track(foe,0,-1)
        else track(foe,1,0)
        foe.observed.speed=dash?15:8
      },dash)
      // The hammer depends on its lock. A slam still lands in its
      // original circle and can draw reflection from the bystander.
      await p.waitForFunction(slam=>window.miss&&!!window.warning===slam,slam)
      if(!canvas)await p.waitForFunction(slam=>rings().length===Number(slam),slam)
      await capture(dash?dash+'-escape':slam?'slam-escape':'escaping')
      await p.evaluate(dash=>{
        foe.x=dash?54:52
        foe.observed=null
        Object.assign(wearer,{hiddenUntil:130,revealed:0})
      },dash)
      await p.waitForFunction(()=>!window.miss&&!window.warning)
      if(!canvas)await p.waitForFunction(()=>!rings().length)
      await p.evaluate(()=>{wearer.hiddenUntil=0;wearer.revealed=130})
      await p.waitForFunction(name=>window.warning?.endsWith('HP · '+name),source)
      const result=await p.evaluate(ticks=>{
        const hp=u.hp,other=wearer.hp
        step()
        game.input.attack=false
        for(let i=0;i<ticks;i++)step()
        const before=wearer.hp
        step()
        const hit=wearer.hp<before
        step()
        return {early:other!==before,hit,loss:Math.round(hp-u.hp)}
      },ying?5:dash?8:slam?14:13)
      assert.deepEqual(result,{early:false,hit:true,loss:amount})
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',ying?'Ying':dash||source,'entry, escape, stealth, contact and reflection OK')
      return
    }
    await capture('aim')
    await p.evaluate(()=>wearer.y=55)
    await p.waitForFunction(()=>!window.warning)
    if(!canvas)await p.waitForFunction(()=>!rings().length)
    await p.evaluate(()=>wearer.y=51.45)
    if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    else if(touch)await p.mouse.up()
    else await p.keyboard.up('Control')
    await p.waitForFunction(()=>!game.input.movePreview&&window.warning?.endsWith('HP · Swing'))
    if(canvas)await p.waitForFunction(()=>!window.strip)
    else await p.waitForFunction(()=>!area())
    await p.evaluate(()=>{wearer.revealed=0;wearer.hiddenUntil=130})
    await p.waitForFunction(()=>!window.warning)
    if(!canvas)await p.waitForFunction(()=>!rings().length)
    await p.evaluate(()=>{wearer.revealed=130;wearer.hiddenUntil=0})
    await p.waitForFunction(()=>window.warning?.endsWith('HP · Swing'))
    const loss=await p.evaluate(()=>{
      const before=u.hp
      game.attack(u,foe)
      for(let n=0;n<18;n++)step()
      return Math.round(before-u.hp)
    })
    assert.equal(loss,amount)
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL','staff landing, extra target, stealth and reflection OK')
  }catch(error){
    await capture('error')
    throw error
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of crossing?[[568,320],[320,568],[844,390]]:[[1280,720],[568,320],[320,568],[844,390]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
