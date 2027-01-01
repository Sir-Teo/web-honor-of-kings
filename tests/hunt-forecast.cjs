const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const gesture=require('./skill-gesture.cjs')

const roar=process.env.ROAR==='1'
const wildfire=process.env.WILDFIRE==='1'
const star=process.env.STAR==='1'
const cloud=process.env.CLOUD==='1'
const moon=process.env.MOON==='1'
const punch=process.env.PUNCH==='1'
const crossing=process.env.EXCALIBUR_DASH==='1'
const excalibur=process.env.EXCALIBUR==='1'||crossing
const whirlSeal=process.env.WHIRL_SEAL==='1'||excalibur
const cudgel=process.env.CUDGEL==='1'
const vault=process.env.VAULT==='1'
const millennium=process.env.MILLENNIUM==='1'
const blaze=process.env.THUNDERBLAZE==='1'
const burstRam=process.env.BURST_RAM==='1'
const tremor=process.env.TREMOR==='1'
const magma=process.env.MAGMA==='1'
const cleave=process.env.CLEAVE==='1'
const dian=process.env.DIAN==='1'
const halberd=process.env.HALBERD==='1'
const hammer=process.env.HAMMER==='1'
const mech=process.env.MECH==='1'
const tempest=process.env.TEMPEST==='1'
const warrior=process.env.WARRIOR==='1'
const swing=process.env.SWING==='1'
const strike=process.env.STRIKE==='1'
const split=process.env.SPLIT==='1'
const globalShot=process.env.SPLASH==='1'
const volley=process.env.VOLLEY==='1'
const judgment=process.env.JUDGMENT==='1'
const noteDash=process.env.NOTE_DASH==='1'
const note=noteDash||process.env.NOTE==='1'
const bombLeap=process.env.BOMB_LEAP==='1'
const bombFury=process.env.BOMB_FURY==='1'
const bombSword=process.env.BOMB_SWORD==='1'
const bombNote=process.env.BOMB_NOTE==='1'
const bombMixed=process.env.BOMB_MIXED==='1'
const bombVolley=bombMixed||bombNote||process.env.BOMB_VOLLEY==='1'
const bombCatch=process.env.BOMB_CATCH==='1'
const bombDash=bombCatch||bombVolley||bombSword||bombFury||bombLeap||process.env.BOMB_DASH==='1'
const time=bombDash||process.env.TIME==='1'
const qiao=process.env.QIAO==='1'
const beam=process.env.BEAM==='1'
const fireSlide=process.env.FIRE_SLIDE==='1'
const fireNimbus=process.env.FIRE_NIMBUS==='1'
const fireDash=fireNimbus||fireSlide||process.env.FIRE_DASH==='1'
const fireGuard=fireDash||process.env.FIRE_GUARD==='1'
const angela=beam||fireGuard||process.env.ANGELA==='1'
const thunder=process.env.THUNDER==='1'
const daji=process.env.DAJI==='1'

async function check(browser,width,height,canvas){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:width===390?'reduce':'no-preference'})
  const errors=[]
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>{if(!errors.length)console.error(e.message);errors.push(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.addInitScript(({canvas,eco})=>{
    localStorage.setItem('hok.preferences',JSON.stringify({holdSkillInfo:false,quality:eco?'eco':'high'}))
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      }
    }
  },{canvas,eco:width===844})
  const press=s=>touch?page.tap(s):page.click(s)
  try{
    // Load the allied portraits and rigs before casting.
    await page.route('**/game.js',async route=>{
      const response=await route.fetch()
      const teams=[[167,judgment?537:note?184:time?118:qiao?106:angela?142:thunder?537:daji?109:169,174,110,112],[time?109:118,152,153,105,angela?109:142]]
      if(vault||cudgel)teams[0].splice(0,2,538,167)
      if(wildfire||roar||moon||cloud||star)teams[0][1]=538
      if(magma||tremor||burstRam)teams[0][1]=105
      if(dian||cleave)teams[0][1]=129
      if(halberd)teams[0][1]=123
      if(hammer)teams[0][1]=117
      if(mech)teams[0][1]=114
      if(whirlSeal)teams[0][1]=166
      if(crossing)teams[1][0]=537
      if(fireGuard)teams[1][0]=fireNimbus?167:fireSlide?117:fireDash?(width===320?538:105):166
      if(bombNote)teams[0][3]=184
      if(noteDash||bombDash)teams[1][0]=bombCatch||bombVolley?167:bombSword?166:bombFury?129:bombLeap?123:width===320?537:166
      if(tempest||warrior||swing)teams[0][1]=193
      if(punch||blaze||millennium)teams[0][1]=537
      const body=(await response.text()).replace('matchTeams(pick,pool)',
        JSON.stringify(teams)+'.map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
      await route.fulfill({response,body})
    })
    if(bombVolley&&!bombMixed&&canvas)await page.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('box.right+=dx\n    }\n    occupied.push(box)',`box.right+=dx
        const caster=heroes.find(b=>b.u===window.g?.heroes[1])
        if(center===window.relay)window.fuseLayout={box,body:caster?.body}
      }
      occupied.push(box)`)
      await route.fulfill({response,body})
    })
    if(bombLeap&&canvas&&width===740)await page.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('placeUnitBars(otherBars,occupied,w,h)',`$&
        window.airborneBar=sorted.find(b=>b.u===window.relay)?.bounds`)
      await route.fulfill({response,body})
    })
    if(strike)await page.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('placeUnitBars(otherBars,occupied,w,h)',`$&
        window.towerLayout=otherBars.filter(b=>b.u.kind==='tower'&&b.bounds&&b.x>w*.8&&b.y>h*.4).map(b=>{
          const r=b.bounds
          return r.left>0&&r.right<w&&r.top>0&&r.bottom<h&&
            !barControls.some(c=>r.left<c.right&&r.right>c.left&&r.top<c.bottom&&r.bottom>c.top)
        })`)
      await route.fulfill({response,body})
    })
    if(bombDash||noteDash||fireGuard||whirlSeal||tempest||millennium||tremor||magma||hammer||wildfire&&width===740||roar||star||(moon||cloud)&&width===320||split||globalShot&&width===740)await page.route('**/health.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('function clearBars(){',
        '$& window.barBoxes=targets;window.pickBar=pickBar')
      await route.fulfill({response,body})
    })
    await require('./flight-fixture.js').serveFlightFixture(page)
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press(vault||cudgel?'.roster button:has-text("Ying")':'.roster button:has-text("Wukong")')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      const {purchase,indexOf}=await import('./equipment.js')
      const {interruptBarrage}=await import('./luban.js')
      const {startHunt}=await import('./hunting.js')
      const {Scene}=await import('./lib/three.module.min.js')
      const add=Scene.prototype.add
      window.layers=[]
      Scene.prototype.add=function(...items){
        for(const m of items)if(m.name?.startsWith('Smite ')||m.name==='chengjiedaomesh_xjj_01')layers.push(m)
        return add.apply(this,items)
      }
      window.active=()=>layers.filter(m=>m.visible).map(m=>m.name).sort()
      const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,fill=proto.fillText,rect=proto.fillRect,draw=proto.drawImage
      const [sx,sy]=(await fetch('assets/bars.json').then(r=>r.json())).Battle_redHp_deductionHigh
      proto.clearRect=function(...a){
        if(this.canvas.id==='overlay'){window.labels=[];window.timers=[];window.shading=[];window.incoming=[];window.enemyLevel=null;window.willIcon=null;window.resistBox=null;window.golemBox=null;window.cheetahBox=null}
        return clear.apply(this,a)
      }
      proto.fillText=function(text,x,y,...a){
        if(this.canvas.id==='overlay'&&/^(?:Cheetah · )?4118$/.test(text)){
          const m=this.getTransform(),cx=m.e/m.a+x,half=this.measureText(text).width/2
          window.cheetahBox={text,left:cx-half,right:cx+half}
        }
        if(this.canvas.id==='overlay'&&(text==='Resist'||String(text).startsWith('Azure Golem · '))){
          const m=this.getTransform(),cx=m.e/m.a+x,cy=m.f/m.d+y
          if(text==='Resist')window.resistBox={left:cx-53,right:cx+19,top:cy-16,bottom:cy+10}
          else{
            const half=this.measureText(text).width/2
            window.golemBox={left:cx-half,right:cx+half,top:cy-12,bottom:cy+3}
          }
        }
        if(typeof text==='number'&&this.canvas.id==='overlay'&&window.barBoxes?.at(-1)?.u===window.g?.heroes[5]&&
          text===window.g?.heroes[5].level){
          const m=this.getTransform()
          window.enemyLevel={left:m.e/m.a,x:m.e/m.a+x,y:m.f/m.d+y}
        }
        if(this.canvas.id==='overlay'&&this.textAlign==='left'&&text==='0.5s')
          timers.push({x,y,w:this.measureText(text).width})
        if(this.canvas.id==='overlay'&&/HP to Smite|Close in for Smite|Hunter → Smite|Hunter KO|(?:Swing|Punch|Wildfire|Spin|Sweep|Spear burn|Moonslash|Cloudchaser|Starburn(?: stab| return)?) (?:→|KO)|(?:Shark Cannon|Sun Arrow|Volley|Burst|Beam|Judgment|Earworm(?: bounce| repeat)?|Time Bomb|Bomb burst|Time Lapse|Lapse burst|Fan(?: return)?|Breeze|Meteor|Fireballs) (?:→|KO)|Cinders (?:→|KO)|Wish (?:→|KO)|Echo (?:→|KO)|Afterglow|Sling|(?:Split|Shadow|Strike) (?:→|KO)|Soul Impact →|Strike a Pose →|Heartbreaker (?:→|KO)|Oak Bolt|Feathers →|Strafe →|Smite now|Bond ends/.test(text))
          labels.push({x,y,text,w:this.measureText(text).width+10})
        if(this.canvas.id==='overlay'&&/^(?:Blade Tempest|Armor (?:blast|burn)|Mech spin|Slam|Robo Smash|Magma Slam|Tremor Smash|Burst Ram|Thunderblaze|Furious Advance|Golden Cudgel|Whirl|Seal|Echo (?:bolt|landing)|Cleave|Outburst|Leap of Fury|Fury|Thrust|Halberd sweep|Shock and Awe|Hurricane(?: edge)?) (?:→|KO)/.test(text))
          labels.push({x,y,text,w:this.measureText(text).width+10})
        return fill.call(this,text,x,y,...a)
      }
      proto.fillRect=function(x,y,w,h){
        if(this.canvas.id==='overlay'&&this.fillStyle==='#89ebff'&&h===2)incoming.push(w)
        return rect.call(this,x,y,w,h)
      }
      proto.drawImage=function(img,...a){
        if(this.canvas.id==='overlay'&&img.src?.endsWith('/spear-will.png')){
          const [,,,,left,top,w,h]=a
          window.willIcon={left,top,right:left+w,bottom:top+h}
        }
        if(this.canvas.id==='overlay'&&img.src?.endsWith('/bars.png')&&a[0]===sx&&a[1]===sy)shading.push(a[6])
        return draw.call(this,img,...a)
      }
      Match.prototype.tick=function(){
        if(window.g)return
        window.g=this
        this.time=260
        this.defend=this.bot=this.playerActions=()=>{}
        this.wave=Infinity
        window.u=this.player
        if(!purchase(u,indexOf(1511)))throw Error('Hunting Knife')
        window.v=this.camps[0]
        this.golem(v,0)
        Object.assign(u,v.spawn,{x:v.x-4})
        Object.assign(v,{hp:1900.1,aggro:u,next:Infinity})
        window.sun=()=>{
          const a=Object.assign(g.heroes[1],{x:v.x,y:v.y+3,ranks:[1,1,1]})
          Object.assign(v,{aggro:a,hp:1700})
          if(!g.cast(a,1,{x:0,y:-1,distance:3}))throw Error('Afterglow')
        }
        window.round=()=>{
          Object.assign(v,v.spawn,{aggro:g.heroes[1],hunters:null,hp:1700})
          const a=Object.assign(g.heroes[4],{x:v.x+6,y:v.y,barrage:true})
          g.attack(a,v)
          step(3)
          interruptBarrage(g,a)
        }
        window.hunt=()=>startHunt(g,u,v)
        window.step=n=>{while(n-->0)tick.call(g,1/30)}
      }
    })
    await press('.confirm button')
    await page.waitForFunction(()=>window.v?.hp)
    const button=page.locator('#common')
    const {down,up}=await gesture(page,button,touch)
    async function cue(text,shade=true){
      await page.waitForFunction(({text,shade})=>labels.length===1&&labels[0].text===text&&
        (shade===null||shading.length===Number(shade)),{text,shade})
      const {x,y,w}=await page.evaluate(()=>labels[0])
      assert.ok(x>w/2&&x<width-w/2&&y>9&&y<height-9)
      const description=await button.getAttribute('aria-description')
      assert.ok(description.includes(text),description)
      assert.match(description,/^Azure Golem · /)
    }
    const positions=()=>page.evaluate(()=>{
      const ally=barBoxes.find(b=>b.u===g.heroes[1])
      const self=barBoxes.find(b=>b.u===u),camp=barBoxes.find(b=>b.u===v)
      const clear=(a,b)=>a.bottom<=b.top||a.top>=b.bottom||a.right<=b.left||a.left>=b.right
      return {row:ally.top,separate:clear(ally,self)&&clear(ally,camp),
        badge:!!willIcon&&clear(willIcon,ally)&&clear(willIcon,camp)&&clear(willIcon,self),
        target:pickBar((camp.left+camp.right)/2,(camp.top+camp.bottom)/2,true)?.u===v}
    })
    async function checkCampBars(){
      if(canvas)assert.ok(await page.evaluate(mixed=>{
        const bars=barBoxes.filter(b=>b.u===u||b.u===v||b.u===g.heroes[5]||b.u===g.heroes[1]||
          mixed&&b.u===g.heroes[3])
        const clear=(a,b)=>a.bottom<=b.top||a.top>=b.bottom||a.right<=b.left||a.left>=b.right
        return bars.length===(mixed?5:4)&&golemBox&&bars.every((a,i)=>clear(a,golemBox)&&
          bars.slice(i+1).every(b=>clear(a,b))&&(a.u.team===u.team||pickBar((a.left+a.right)/2,(a.top+a.bottom)/2,true)?.u===a.u))
      },bombMixed),'the opponent, ally and player leave the golem name and both hostile taps clear')
    }
    async function checkResist(){
      if(!canvas)return
      const {separate,target}=await positions()
      assert.ok(separate&&target,'Ally and player bars leave the golem tappable')
      assert.ok(await page.evaluate(()=>{
        const bars=barBoxes.filter(b=>b.u===v||b.u===u||b.u===g.heroes[1])
        const clear=(a,b)=>a.bottom<=b.top||a.top>=b.bottom||a.right<=b.left||a.left>=b.right
        return golemBox&&resistBox&&clear(golemBox,resistBox)&&bars.every(b=>clear(golemBox,b))&&
          bars.filter(b=>b.u!==g.heroes[1]).every(b=>clear(resistBox,b))
      }),'Resist clears the golem name, number and both health bars')
    }
    if(wildfire){
      const far=width===320
      await page.evaluate(far=>{
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x-(far?10:7),stacks:3,willUntil:g.time+5})
        Object.assign(v,v.spawn,{aggro:null,hp:1850,moving:false})
        g.attack(a,v)
        window.fire=g.queue.find(job=>job.fn.wildfire).fn.wildfire
        for(let n=0;n<33&&!fire.origin;n++)step(1)
        if(!fire.origin||fire.seen.has(v))throw Error('Wildfire release')
        if(!far)a.stun=g.time+1
      },far)
      await down()
      await cue('Wildfire → Smite · '+(far?'0.20s':'0.07s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),far?5:1)
      await cue('Wildfire → Smite · 0.03s')
      assert.ok(await page.evaluate(()=>v.hp===1850&&!fire.seen.has(v)))
      if(!far){
        const {separate,target}=await positions()
        assert.ok(separate&&target)
      }
      if(process.env.CAPTURE)await page.screenshot({path:'.work/wildfire-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>fire.seen.has(v)&&v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Wildfire and Smite secured')
      return
    }
    if(moon){
      const first=width===320
      await page.evaluate(first=>{
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x-3,ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:first?1650:1800,moving:false})
        if(!g.cast(a,0,{x:1,y:0}))throw Error('Moonslash')
      },first)
      await down()
      await cue('Moonslash → Smite · '+(first?'0.10s':'0.4s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      if(!first){
        await page.evaluate(()=>step(3))
        await cue('Moonslash → Smite · 0.3s')
        assert.ok(await page.evaluate(()=>v.hp>1600&&v.hp<1800&&v.stun>g.time))
      }
      await page.evaluate(n=>step(n),first?2:7)
      await cue('Moonslash → Smite · 0.03s')
      const before=first&&await positions()
      if(first)assert.ok(before.separate&&before.target)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/moon-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      if(first){
        // The first Spear Will tile appears after 154 ms. The bar
        // must stay put from the earlier windup through the reveal.
        await page.evaluate(()=>step(3))
        await page.waitForFunction(()=>!!window.willIcon)
        assert.deepEqual(await positions(),{row:before.row,separate:true,badge:true,target:true})
        if(process.env.CAPTURE)await page.screenshot({path:'.work/spear-smite-320.png'})
      }
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Moonslash',first?'first cut':'second cut','and Smite secured')
      return
    }
    if(cloud){
      const trail=width===320
      await page.evaluate(trail=>{
        const a=Object.assign(g.heroes[1],{x:v.x+(trail?2:-6),y:v.y+(trail?0:2),ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:1650,moving:false})
        if(!g.cast(a,1,{x:trail?-1:1,y:0}))throw Error('Cloudchaser')
      },trail)
      await down()
      await cue('Cloudchaser → Smite · '+(trail?'0.20s':'0.4s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),trail?5:10)
      await cue('Cloudchaser → Smite · 0.03s')
      assert.ok(await page.evaluate(()=>v.hp===1650&&!g.heroes[1].cloudStrike.seen.has(v)))
      if(trail){
        await page.waitForFunction(()=>!!window.willIcon)
        const {separate,badge,target}=await positions()
        assert.ok(separate&&badge&&target)
      }
      if(process.env.CAPTURE)await page.screenshot({path:'.work/cloud-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>g.heroes[1].cloudStrike.seen.has(v)&&v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Cloudchaser',trail?'trail':'slash','and Smite secured')
      return
    }
    if(star){
      const back=width===740
      await page.evaluate(back=>{
        const a=Object.assign(g.heroes[1],{x:v.x-(back?3:6),y:v.y,ranks:[1,1,1]})
        // Both casts land the last stab. Extra health keeps the return decisive.
        Object.assign(v,v.spawn,{aggro:null,hp:back?2200:2100,moving:false})
        if(!g.cast(a,2,{x:1,y:0}))throw Error('Starburn')
      },back)
      const name=back?'Starburn return':'Starburn stab'
      await down()
      await cue(name+' → Smite · '+(back?'1.1s':'1.0s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),back?32:27)
      await cue(name+' → Smite · 0.03s')
      assert.ok(await page.evaluate(()=>v.hp>1600&&v.hp<1700&&g.heroes[1].star.hit!=null))
      await page.waitForFunction(()=>!!(willIcon&&resistBox&&golemBox))
      const {separate,badge,target}=await positions()
      assert.ok(separate&&badge&&target)
      assert.ok(await page.evaluate(()=>{
        const boxes=[willIcon,resistBox,golemBox,...barBoxes.filter(b=>b.u===v||b.u===u)]
        return boxes.every((a,i)=>boxes.slice(i+1).every(b=>a.bottom<=b.top||a.top>=b.bottom||
          a.right<=b.left||a.left>=b.right))
      }))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/star-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',name,'and Smite secured')
      return
    }
    if(roar){
      const spin=width===320
      await page.evaluate(spin=>{
        const a=Object.assign(g.heroes[1],{x:50,y:48,ranks:[1,1,1]})
        v.aggro=null
        if(!g.cast(a,2,{x:1,y:0}))throw Error('Starburn')
        step(spin?15:42)
        Object.assign(a,v.spawn,{x:v.spawn.x-(spin?1:3)})
        Object.assign(v,v.spawn,{aggro:null,hp:1850,moving:false,next:Infinity})
        if(!g.cast(a,2,{x:1,y:0}))throw Error('Roaring Sun')
      },spin)
      await down()
      await cue('Spear burn → Smite · '+(spin?'0.7s':'0.4s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),spin?20:11)
      await cue('Spear burn → Smite · 0.03s')
      assert.ok(await page.evaluate(()=>v.hp>1600&&v.hp<1650))
      await page.waitForFunction(()=>!!window.willIcon)
      const {separate,badge,target}=await positions()
      assert.ok(separate&&badge&&target,JSON.stringify({separate,badge,target}))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/roar-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',spin?'Spin':'Sweep','burn and Smite secured')
      return
    }
    if(blaze){
      const tip=width===740
      await page.evaluate(tip=>{
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x-(tip?7.02:5),ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:1750,moving:false})
        u.x=v.x+3
        if(!g.cast(a,0,{x:1,y:0}))throw Error('Thunderblaze')
      },tip)
      await down()
      await cue('Thunderblaze → Smite · '+(tip?'0.20s':'0.10s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),tip?5:2)
      await cue('Thunderblaze → Smite · 0.03s')
      assert.ok(await page.evaluate(()=>v.hp===1750&&!g.heroes[1].lightningDash.seen.has(v)))
      if(canvas){
        const box=await page.evaluate(()=>window.cheetahBox)
        assert.equal(box?.text,tip?'Cheetah · 4118':'4118')
        assert.ok(box.left>=0&&box.right<=width,JSON.stringify(box))
      }
      if(process.env.CAPTURE)await page.screenshot({path:'.work/thunderblaze-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Thunderblaze and Smite secured')
      return
    }
    if(millennium){
      const landing=width===740
      await page.evaluate(landing=>{
        step(1)
        Object.assign(v,v.spawn,{aggro:null,hp:1750,moving:false})
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x-(landing?8:1),ranks:[1,1,1]})
        if(!g.cast(a,2,{x:1,y:0}))throw Error('Millennium Echo')
      },landing)
      const name=landing?'Echo landing':'Echo bolt'
      await down()
      await cue(name+' → Smite · '+(landing?'1.5s':'0.3s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),landing?44:8)
      await cue(name+' → Smite · 0.03s')
      assert.ok(await page.evaluate(()=>v.hp<1750&&v.hp>1600&&g.heroes[1].thunderCast.struck.has(v)))
      await checkResist()
      if(process.env.CAPTURE)await page.screenshot({path:'.work/millennium-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',name,'and Smite secured')
      return
    }
    if(vault){
      const tip=width===740
      await page.evaluate(tip=>{
        Object.assign(v,v.spawn,{aggro:null,hp:1750,moving:false})
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x-(tip?5.9:3),ranks:[1,1,1]})
        if(!g.cast(a,1,{x:1,y:0}))throw Error('Furious Advance')
      },tip)
      await down()
      await cue('Furious Advance → Smite · '+(tip?'0.3s':'0.13s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),tip?7:3)
      await cue('Furious Advance → Smite · 0.03s')
      assert.ok(await page.evaluate(()=>v.hp===1750&&!!g.heroes[1].sweepDash))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/vault-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length&&!!g.heroes[1].leap))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Furious Advance and Smite secured')
      return
    }
    if(tempest){
      const launch=width===740
      await page.evaluate(launch=>{
        Object.assign(v,v.spawn,{aggro:null,hp:launch?1920:1750,moving:false})
        u.x=v.x+3
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x-(launch?5:3),ranks:[1,1,1]})
        if(!g.cast(a,1,{x:1,y:0}))throw Error('Blade Tempest')
      },launch)
      await down()
      await cue('Blade Tempest → Smite · '+(launch?'0.5s':'0.20s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),launch?14:5)
      await cue('Blade Tempest → Smite · 0.03s')
      assert.ok(await page.evaluate(launch=>incoming.length===1&&(launch?v.hp<1920&&v.hp>1600:v.hp===1750),launch))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/tempest-smite-'+width+'.png'})
      if(canvas){
        const {separate,target}=await positions()
        assert.ok(separate&&target,'The Azure Golem stays selectable between player and Kaizer')
        assert.ok(await page.evaluate(()=>{
          const clear=(a,b)=>a.bottom<=b.top||a.top>=b.bottom||a.right<=b.left||a.left>=b.right
          const camp=barBoxes.find(b=>b.u===v)
          return golemBox&&barBoxes.every(b=>clear(golemBox,b)&&(b===camp||clear(camp,b)))
        }),'The golem name and HP clear the combat bars')
      }
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(launch=>v.hp>0&&v.hp<=1600&&!incoming.length&&(v.launchedUntil>g.time)===launch,launch))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Blade Tempest',launch?'launch':'slash','and Smite secured')
      return
    }
    if(cudgel){
      const late=width===740
      await page.evaluate(late=>{
        Object.assign(v,v.spawn,{aggro:null,hp:1750,moving:false})
        u.x=v.x+3
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x-(late?4.55:4),ranks:[1,1,1]})
        if(!g.cast(a,2,{x:1,y:0}))throw Error('Golden Cudgel')
        step(2)
        if(late)v.aggro=a
      },late)
      await down()
      await cue('Golden Cudgel → Smite · '+(late?'0.20s':'0.10s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),late?5:2)
      await cue('Golden Cudgel → Smite · 0.03s')
      assert.ok(await page.evaluate(late=>v.hp===1750&&(!late||v.x<v.spawn.x-.6),late))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/cudgel-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length&&v.launchedUntil>g.time))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Golden Cudgel and Smite secured')
      return
    }
    if(whirlSeal){
      const seal=width===740
      await page.evaluate(({seal,excalibur,crossing})=>{
        Object.assign(v,v.spawn,{aggro:null,hp:seal?1650:1750,moving:false})
        u.x=v.x+3
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x-(crossing?4:excalibur?3.5:seal?4.1:3.7),ranks:[1,1,1]})
        if(seal){
          Object.assign(g.heroes[5],{x:a.x,y:a.y+(crossing?2.2:0),revealed:g.time+5,ranks:[1,1,1]})
          a.x-=3
        }
        if(!g.cast(a,seal?2:1,{x:1,y:0}))throw Error('Arthur field')
        if(seal&&!excalibur)step(11)
        if(!excalibur)v.aggro=a
      },{seal,excalibur,crossing})
      const name=seal?'Seal':'Whirl'
      // Excalibur also draws the enemy hero’s recent damage strip.
      // Count the golem’s cyan forecast independently in this scene.
      await down()
      if(crossing){
        await cue('50 HP to Smite')
        await page.evaluate(()=>{
          step(5)
          if(!g.cast(g.heroes[5],0,{x:1,y:0}))throw Error('Thunderblaze')
        })
      }
      await cue(name+' → Smite · '+(crossing?'0.20s':excalibur?'0.4s':seal?'0.20s':'0.10s'),seal?null:true)
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),crossing?5:excalibur?10:seal?5:2)
      await cue(name+' → Smite · 0.03s',seal?null:true)
      assert.equal(await page.evaluate(()=>incoming.length),1)
      if(excalibur)assert.ok(await page.evaluate(()=>g.heroes[1].excalibur&&v.hp===1650&&!g.pulseFields.length))
      else assert.ok(await page.evaluate(seal=>v.hp===(seal?1650:1750)&&v.x<v.spawn.x-.2,seal))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/'+(crossing?'excalibur-dash':excalibur?'excalibur':'arthur')+'-smite-'+width+'.png'})
      if(seal&&canvas){
        assert.ok((await positions()).target,'the raised sword stays on the Azure Golem')
        assert.ok(await page.evaluate(()=>{
          const camp=barBoxes.find(b=>b.u===v)
          return golemBox&&golemBox.top>=2&&barBoxes.every(b=>!b.u.hero||camp.bottom<=b.top||
            camp.left>=b.right||camp.right<=b.left)
        }),'the golem HP and countdown clear all three heroes')
        if(crossing)assert.ok(await page.evaluate(()=>{
          const foe=barBoxes.find(b=>b.u===g.heroes[5])
          const mid=(foe.top+foe.bottom)/2
          return barBoxes.every(b=>b===foe||foe.bottom<=b.top||foe.top>=b.bottom||
            foe.left>=b.right||foe.right<=b.left)&&
            [foe.left+8,foe.right-5].every(x=>pickBar(x,mid,true)?.u===foe.u)
        }),'Devara’s level and HP are both tappable beside Wukong while aiming Smite')
      }
      await page.evaluate(()=>step(1))
      await cue('Smite now',seal?null:false)
      assert.ok(await page.evaluate(seal=>v.hp>0&&v.hp<=1600&&!incoming.length&&(v.launchedUntil>g.time)===seal,seal))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',crossing?'Excalibur on Thunderblaze':excalibur?'Excalibur':name,'and Smite secured')
      return
    }
    if(burstRam){
      const tip=width===740
      await page.evaluate(tip=>{
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x-(tip?6.5:4),ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:1750,moving:false})
        if(!g.cast(a,0,{x:1,y:0}))throw Error('Burst Ram')
      },tip)
      await down()
      await cue('Burst Ram → Smite · '+(tip?'0.4s':'0.20s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),tip?10:5)
      await cue('Burst Ram → Smite · 0.03s')
      assert.ok(await page.evaluate(()=>v.hp===1750&&!g.heroes[1].sweepDash.seen.has(v)))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/burst-ram-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length&&
        v.launchedUntil>g.time&&g.heroes[1].sweepDash.seen.has(v)))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Burst Ram and Smite secured')
      return
    }
    if(tremor){
      const finish=width===740
      await page.evaluate(finish=>{
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x-4,ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:finish?2350:1960,moving:false})
        if(!g.cast(a,2,{x:1,y:0,distance:3}))throw Error('Tremor Smash')
        if(finish)step(36)
      },finish)
      await down()
      await cue('Tremor Smash → Smite · '+(finish?'1.4s':'1.2s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),finish?40:35)
      await cue('Tremor Smash → Smite · 0.03s')
      assert.equal(await page.evaluate(()=>Math.round(v.hp)),finish?1906:1812)
      await checkResist()
      if(process.env.CAPTURE)await page.screenshot({path:'.work/tremor-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      assert.equal(await page.evaluate(()=>v.launchedUntil>g.time),finish)
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Tremor Smash and Smite secured')
      return
    }
    if(magma){
      const wall=width===320
      await page.evaluate(wall=>{
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x+(wall?5:-5),ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:wall?1800:1850,moving:false})
        u.x=v.x+(wall?-4:1)
        if(!g.cast(a,1))throw Error('Magma Slam')
      },wall)
      await down()
      await cue('Magma Slam → Smite · 1.0s')
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(()=>step(29))
      await cue('Magma Slam → Smite · 0.03s')
      assert.equal(await page.evaluate(()=>v.hp),wall?1800:1850)
      if(canvas){
        const {separate,target}=await positions()
        assert.ok(separate&&target,'both heroes clear the Smite bar and the golem remains tappable')
        assert.ok(await page.evaluate(()=>{
          const chat=document.querySelector('#shareSkill').getBoundingClientRect()
          const bars=barBoxes.filter(b=>b.u===v||b.u===u)
          if(golemBox)bars.push(golemBox)
          return resistBox&&[chat,...bars].every(b=>b.bottom<=resistBox.top||b.top>=resistBox.bottom||
            b.right<=resistBox.left||b.left>=resistBox.right)
        }),'Resist clears team chat, player HP and the golem readout')
      }
      if(process.env.CAPTURE)await page.screenshot({path:'.work/magma-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Magma Slam and Smite secured')
      return
    }
    if(dian||cleave){
      const leap=width===740
      await page.evaluate(({leap,cleave})=>{
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x+(leap?5:cleave?2.75:3.5),ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:1850,moving:false})
        if(!g.cast(a,cleave?0:leap?2:1,{x:-1,y:0,distance:5}))throw Error('Dian Wei')
        if(cleave){
          g.attack(a,v)
          if(a.dianMotion?.charge!==leap)throw Error('Cleave range')
        }
      },{leap,cleave})
      const label=cleave?'Cleave':leap?'Leap of Fury':'Outburst'
      await down()
      await cue(label+' → Smite · '+(cleave?'0.10s':leap?'0.6s':'0.3s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),cleave?2:leap?17:7)
      await cue(label+' → Smite · 0.03s')
      assert.equal(await page.evaluate(()=>v.hp),1850)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/'+(cleave?'cleave':'dian')+'-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',label,'and Smite secured')
      return
    }
    if(halberd){
      const sweep=width===740
      await page.evaluate(sweep=>{
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x+(sweep?5:3.5),ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:2050,moving:false})
        if(!g.cast(a,sweep?2:0,{x:-1,y:0,distance:2}))throw Error('Lu Bu')
        if(sweep)step(35)
      },sweep)
      const label=sweep?'Halberd sweep':'Thrust'
      await down()
      await cue(label+' → Smite · '+(sweep?'1.0s':'0.7s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),sweep?27:19)
      await cue(label+' → Smite · 0.03s')
      assert.equal(await page.evaluate(()=>v.hp),2050)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/halberd-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',label,'and Smite secured')
      return
    }
    if(hammer){
      const edge=width===740
      await page.evaluate(edge=>{
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x+(edge?3.25:2.5),ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:edge?1900:2050,moving:false})
        if(!g.cast(a,edge?2:1,{x:-1,y:0}))throw Error('Wuyan')
      },edge)
      const label=edge?'Hurricane edge':'Shock and Awe'
      await down()
      await cue(label+' → Smite · '+(edge?'0.4s':'0.8s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),edge?11:21)
      await cue(label+' → Smite · 0.03s')
      assert.equal(await page.evaluate(()=>v.hp),edge?1900:2050)
      const {separate,target}=await positions()
      assert.ok(separate&&target,'both hero strips clear the Smite target and each other')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/hammer-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',label,'and Smite secured')
      return
    }
    if(mech){
      const spin=width===740
      await page.evaluate(spin=>{
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x+(spin?2:3),ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:spin?2000:1850,moving:false})
        if(!g.cast(a,spin?2:1,{x:-1,y:0}))throw Error('Liu Shan')
      },spin)
      const label=spin?'Mech spin':'Robo Smash'
      await down()
      await cue(label+' → Smite · '+(spin?'1.1s':'0.3s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),spin?32:8)
      await cue(label+' → Smite · 0.03s')
      assert.ok(await page.evaluate(spin=>spin?v.hp>1600&&v.hp<1800&&g.heroes[1].mechSpin.count===1:v.hp===1850,spin))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/mech-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',label,'and Smite secured')
      return
    }
    if(warrior){
      const blast=width===320
      await page.evaluate(blast=>{
        const a=Object.assign(g.heroes[1],v.spawn,{x:v.x+(blast?4:2),y:v.y+1,ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:blast?1650:1840,moving:false})
        if(!g.cast(a,2))throw Error('Invincible Warrior')
      },blast)
      const label=blast?'Armor blast':'Armor burn'
      await down()
      await cue(label+' → Smite · '+(blast?'1.0s':'1.5s'))
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(n=>step(n),blast?29:44)
      await cue(label+' → Smite · 0.03s')
      assert.ok(await page.evaluate(blast=>v.hp>1600&&v.hp<1670&&g.heroes[1].warrior.count===Number(!blast),blast))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/warrior-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',label,'and Smite secured')
      return
    }
    if(swing||punch){
      // Portrait locks the monster. In landscape the attack has to clip
      // it while the real lock remains on the defender.
      const ticks=await page.evaluate(({direct,punch})=>{
        const a=Object.assign(g.heroes[1],{x:50,y:50,ranks:[1,1,1]})
        if(!punch){
          if(!g.cast(a,1,{x:1,y:0}))throw Error('Blade Tempest')
          step(21)
        }
        Object.assign(v,v.spawn,{aggro:null,hp:1650,moving:false})
        Object.assign(a,v.spawn,{x:v.x+(punch?2:5)})
        if(punch&&!direct){a.thunderHit=g.time+1;a.y+=1.6}
        const lock=direct?v:Object.assign(g.heroes[5],{x:v.x,y:a.y,revealed:g.time+1})
        g.attack(a,lock)
        if(punch){
          if(!a.thunderWindup?.melee||a.thunderWindup.v!==lock)throw Error('Missing punch')
          return Math.ceil((a.thunderWindup.at-g.time)*30-1e-8)
        }
        if(a.tempestDash?.shot?.v!==lock)throw Error('Missing empowered swing')
        return 9
      },{direct:width===320,punch})
      const action=punch?'Punch':'Swing',time=punch?(ticks/30).toFixed(2)+'s':'0.3s'
      await cue(action+' → Smite · '+time,null)
      await down()
      await cue(action+' → Smite · '+time)
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(()=>{v.hp=100})
      await cue(action+' KO · '+time,false)
      assert.equal(await page.evaluate(()=>incoming.length),0)
      await page.evaluate(n=>{v.hp=1650;step(n-1)},ticks)
      await cue(action+' → Smite · 0.03s')
      assert.ok(await page.evaluate(()=>v.hp===1650&&!!(g.heroes[1].tempestDash||g.heroes[1].thunderWindup)))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/'+(punch?'punch':'tempest')+'-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length&&!g.heroes[1].tempestDash&&!g.heroes[1].thunderWindup))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',action,width===320?'direct':'splash','and Smite secured')
      return
    }
    if(strike){
      assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(!canvas))
      await page.evaluate(()=>{
        const a=Object.assign(g.heroes[7],v.spawn,{x:v.spawn.x-6,team:u.team,ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:Object.assign(g.heroes[1],v.spawn),hp:1700,moving:false})
        if(!g.cast(a,2,{x:1,y:0}))throw Error('Strike')
      })
      await down()
      await cue('Strike → Smite · 0.6s')
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(()=>step(15))
      await cue('Strike → Smite · 0.03s')
      assert.deepEqual(await page.evaluate(()=>towerLayout),[true])
      if(process.env.CAPTURE)await page.screenshot({path:'.work/strike-smite-'+width+'.png'})
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.equal(await page.evaluate(()=>incoming.length),0)
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,'Strike, Smite secured')
      return
    }
    if(split){
      assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(!canvas))
      async function stack(){
        const layout=await page.evaluate(()=>{
          const ally=barBoxes.find(b=>b.u===g.heroes[7])
          const self=barBoxes.find(b=>b.u===u)
          const camp=barBoxes.find(b=>b.u===v)
          const x=(camp.left+camp.right)/2,y=(camp.top+camp.bottom)/2
          return {
            clear:camp.bottom<ally.top&&ally.bottom<self.top,
            selectable:pickBar(x,y,true)?.u===v,
            allyClear:pickBar(x,(ally.top+ally.bottom)/2,true)==null
          }
        })
        assert.deepEqual(layout,{clear:true,selectable:true,allyClear:true})
      }
      await page.evaluate(()=>{
        const a=Object.assign(g.heroes[7],v.spawn,{team:u.team,ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:a,hp:1700,moving:false})
        if(!g.cast(a,0,{x:-1,y:0}))throw Error('Split')
      })
      await down()
      await cue('Split → Smite · 0.20s')
      await stack()
      assert.equal(await page.evaluate(()=>incoming.length),1)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/split-smite-'+width+'.png'})
      await page.evaluate(()=>step(5))
      await cue('Split → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      await page.evaluate(()=>{v.hp=1700;step(2)})
      await cue('Shadow → Smite · 0.17s')
      await stack()
      assert.equal(await page.evaluate(()=>incoming.length),1)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/shadow-smite-'+width+'.png'})
      await page.evaluate(()=>step(4))
      await cue('Shadow → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,'Split, Shadow, Smite secured')
      return
    }
    if(globalShot&&width===740){
      // Keep Smite held while the blocker gains control immunity.
      // The arrow can no longer cancel Recall before the cannon arrives.
      await page.evaluate(()=>{
        const a=Object.assign(g.heroes[1],{x:v.x-6,y:v.y,ranks:[1,1,1]})
        const c=Object.assign(g.heroes[4],{x:v.x-10,y:v.y,ranks:[1,1,1]})
        Object.assign(v,v.spawn,{hp:1630,aggro:null,moving:false})
        Object.assign(g.heroes[5],{x:v.x,y:v.y,hp:5000,revealed:270})
        if(!g.cast(a,2,{x:1,y:0}))throw Error('Arrow')
        step(3)
        if(!g.cast(c,1,{x:1,y:0}))throw Error('Cannon')
        step(6)
        window.front=Object.assign(g.heroes[6],{x:v.x-4,y:v.y,hp:5000,max:5000,revealed:270,immune:270,indomitable:0,recall:Math.round(g.time*30+2)/30})
      })
      await down()
      await cue('30 HP to Smite')
      await page.evaluate(()=>front.indomitable=270)
      await cue('Shark Cannon → Smite · 0.4s')
      const expected=await page.evaluate(async()=>{
        const {smiteWindow}=await import('./hunt-forecast.js')
        const {smitePreview}=await import('./common.js')
        return smiteWindow(g,smitePreview(g,u,{smiteUnit:v})).remaining
      })
      await page.evaluate(()=>step(2))
      await page.waitForFunction(()=>front.x===front.spawn.x)
      await cue('Shark Cannon → Smite · 0.3s')
      const layout=await page.evaluate(()=>{
        const boxes=barBoxes.filter(b=>b.u.hero),camp=barBoxes.find(b=>b.u===v)
        const player=boxes.find(b=>b.u===u),enemy=g.heroes[5]
        const covers=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
        return {
          heroes:boxes.length,
          separate:enemyLevel.left>player.right,
          badge:pickBar(enemyLevel.x,enemyLevel.y,true)?.u===enemy,
          original:pickBar(enemyLevel.left-8,enemyLevel.y,true)?.u===enemy,
          clear:boxes.every(b=>!covers(camp,b)),
          allies:boxes.filter(b=>b.u.team===u.team&&b.u!==u&&boxes.every(a=>a===b||!covers(a,b))).length,
          target:pickBar((camp.left+camp.right)/2,(camp.top+camp.bottom)/2,true)?.u===v
        }
      })
      assert.deepEqual(layout,{heroes:4,separate:true,badge:true,original:true,clear:true,allies:2,target:true})
      if(process.env.CAPTURE)await page.screenshot({path:'.work/recall-smite-'+width+'.jpg'})
      await page.evaluate(()=>step(7))
      await cue('Shark Cannon → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      const actual=await page.evaluate(()=>v.hp)
      assert.ok(Math.abs(actual-expected)<1e-6)
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Arrow, Recall and Shark Cannon into Smite passed')
      return
    }
    if(globalShot){
      const rocket=width===320||width===844
      const name=rocket?'Shark Cannon':'Sun Arrow',delay=rocket?'0.17s':'0.3s'
      await page.evaluate(rocket=>{
        const a=Object.assign(g.heroes[rocket?4:1],{x:v.x-6,y:v.y,ranks:[1,1,1]})
        Object.assign(v,v.spawn,{hp:1630,aggro:null,moving:false})
        window.blocker=Object.assign(g.heroes[5],{x:v.x,y:v.y,hp:5000,revealed:270})
        if(!g.cast(a,rocket?1:2,{x:1,y:0}))throw Error('Global shot')
        step(rocket?5:8)
      },rocket)
      await down()
      await cue('30 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue(name+' → Smite · '+delay)
      assert.equal(await page.evaluate(()=>incoming.length),1)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/global-smite-'+width+'.png'})
      await page.evaluate(()=>{v.hp=20})
      await cue(name+' KO · '+delay,false)
      await page.evaluate(()=>{v.hp=1630;blocker.y+=4})
      await cue('30 HP to Smite')
      await page.evaluate(rocket=>{blocker.y=v.y;step(rocket?4:7)},rocket)
      await cue(name+' → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',name,'launch, KO warning and Smite release passed')
      return
    }
    if(volley){
      await page.evaluate(()=>{
        const a=Object.assign(g.heroes[3],{x:v.x-6,y:v.y,ranks:[1,1,1]})
        Object.assign(v,v.spawn,{hp:1630,aggro:null,moving:false})
        if(!g.cast(a,2,{x:1,y:0,distance:6}))throw Error('Volley')
        step(25)
      })
      await down()
      await cue('30 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue('Volley → Smite · 0.20s')
      assert.equal(await page.evaluate(()=>incoming.length),1)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/volley-smite-'+width+'.png'})
      await page.evaluate(()=>{v.hp=20})
      await cue('Volley KO · 0.20s',false)
      if(width===320||width===844){
        await page.evaluate(()=>{
          v.hp=1630
          u.xp=112
          window.blocker=Object.assign(g.heroes[5],{x:v.x-3,y:v.y})
          step(1)
        })
        await cue('30 HP to Smite')
        await page.evaluate(()=>{blocker.hp=1;step(1)})
        await cue('Volley → Smite · 0.17s')
        assert.ok(await page.evaluate(()=>blocker.hp===1&&v.hp===1630))
        if(process.env.CAPTURE)await page.screenshot({path:'.work/volley-blocker-'+width+'.png'})
        // The nearby level-one KO grants the last 48 XP. Level 2 raises Smite to 1700
        // before the next arrow reaches the monster.
        await page.evaluate(()=>step(1))
        await cue('Smite now',false)
        assert.ok(await page.evaluate(()=>!blocker.hp&&u.level===2&&v.hp===1630&&!incoming.length))
      }else{
        await page.evaluate(()=>{v.hp=1630;step(5)})
        await cue('Volley → Smite · 0.03s')
        await page.evaluate(()=>step(1))
        await cue('Smite now',false)
        assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      }
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Volley launch, KO warning and Smite release passed')
      return
    }
    if(judgment){
      const early=width===320||width===844
      const ticks=early?9:15
      await page.evaluate(distance=>{
        const a=Object.assign(g.heroes[1],{x:v.x-distance,y:v.y,ranks:[1,1,1]})
        Object.assign(v,v.spawn,{hp:1750,aggro:null,moving:false})
        if(!g.cast(a,1,{x:1,y:0,distance}))throw Error('Judgment')
      },early?4:6)
      await down()
      await cue('150 HP to Smite')
      await page.evaluate(()=>step(1))
      const left=early?'0.3s':'0.5s'
      await cue('Judgment → Smite · '+left)
      // Move back without letting a nearer camp take the tap.
      await page.evaluate(()=>{
        window.neighbors=g.camps.filter(m=>m!==v&&m.hp).map(m=>[m,m.hp])
        for(const [m] of neighbors)m.hp=0
        u.x=v.x-6
      })
      await cue('Close in for Smite · '+left)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/judgment-range-smite-'+width+'.png'})
      assert.equal(await page.evaluate(()=>incoming.length),0)
      await page.evaluate(()=>{
        u.x=v.x-4
        for(const [m,hp] of neighbors)m.hp=hp
      })
      await cue('Judgment → Smite · '+left)
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(()=>{v.hp=80})
      await cue('Judgment KO · '+left,false)
      assert.equal(await page.evaluate(()=>incoming.length),0)
      await page.evaluate(n=>{v.hp=1750;step(n)},ticks-6)
      await cue('Judgment → Smite · 0.17s')
      assert.ok(await page.evaluate(()=>g.judgments[0].detonate&&v.hp===1750))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/judgment-smite-'+width+'.png'})
      await page.evaluate(()=>step(4))
      await cue('Judgment → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&v.stun>g.time&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Judgment',ticks,'ticks, KO warning and Smite release passed')
      return
    }
    if(noteDash){
      const rush=width===320
      await page.evaluate(rush=>{
        Object.assign(u,{x:v.x,y:v.y+3.5})
        Object.assign(v,v.spawn,{hp:1750,aggro:null,moving:false})
        const a=Object.assign(g.heroes[1],{x:v.x-6,y:v.y,ranks:[1,1,1]})
        window.relay=Object.assign(g.heroes[5],{
          x:v.x-3,y:v.y+(rush?0:2.5),ranks:[1,1,1],revealed:g.time+5
        })
        if(!g.cast(a,1,{x:1,y:0,distance:6}))throw Error('Earworm')
        step(6)
      },rush)
      await down()
      await cue(rush?'Earworm bounce → Smite · 0.7s':'Earworm → Smite · 0.3s')
      await page.evaluate(rush=>{
        if(rush){
          if(!g.cast(relay,0,{x:0,y:1}))throw Error('Thunderblaze')
        }else{
          const lock=Object.assign(g.add(0,'minion',{x:relay.x,y:relay.y-5.5},5000,0,1),{
            lane:2,skin:'warrior1',speed:0
          })
          relay.charge=relay.indomitable=g.time+3
          g.attack(relay,lock)
          if(!relay.chargeDash)throw Error('Charge')
        }
      },rush)
      const label=rush?'Earworm':'Earworm bounce'
      await cue(label+' → Smite · '+(rush?'0.3s':'0.7s'))
      assert.ok(await page.evaluate(()=>incoming.length===1&&v.hp===1750&&g.notes[0].contacts===0))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/earworm-dash-smite-'+width+'.png'})
      await checkCampBars()
      if(canvas&&width>=1000)assert.ok(await page.evaluate(()=>{
        const notice=document.querySelector('#status').getBoundingClientRect()
        return notice.height>0&&(notice.bottom<=golemBox.top||notice.top>=golemBox.bottom)
      }),'the arrival notice clears the camp name and health')
      await page.evaluate(n=>step(n),rush?8:20)
      await cue(label+' → Smite · 0.03s')
      assert.equal(await page.evaluate(()=>v.hp),1750)
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',label,'dash interception, countdown and Smite release passed')
      return
    }
    if(note){
      await page.evaluate(()=>{
        const a=Object.assign(g.heroes[1],{x:v.x-6,y:v.y,ranks:[1,1,1]})
        Object.assign(v,v.spawn,{hp:1750,aggro:null,moving:false})
        if(!g.cast(a,1,{x:1,y:0,distance:6}))throw Error('Earworm')
        step(5)
      })
      await down()
      await cue('150 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue('Earworm → Smite · 0.3s')
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(()=>{
        window.relay=Object.assign(g.add(1,'minion',{x:v.x-3,y:v.y},1500,0,0),
          {skin:'warrior1',lane:2,speed:0})
        step(4)
      })
      await cue('Earworm bounce → Smite · 0.5s')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/earworm-bounce-smite-'+width+'.png'})
      await page.evaluate(()=>{v.hp=100})
      await cue('Earworm bounce KO · 0.5s',false)
      assert.equal(await page.evaluate(()=>incoming.length),0)
      await page.evaluate(()=>{v.hp=1850;step(15)})
      const first=await page.evaluate(()=>v.hp)
      assert.ok(first>1600&&first<1850)
      await page.evaluate(()=>step(15))
      await cue('Earworm repeat → Smite · 0.4s')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/earworm-repeat-smite-'+width+'.png'})
      await page.evaluate(()=>step(11))
      await cue('Earworm repeat → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(first=>Math.abs(v.hp-(first-(1850-first)/4))<1e-8&&!incoming.length,first))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Earworm, bounce, repeat, KO warning and Smite release passed')
      return
    }
    if(bombCatch){
      const combo=width===740
      await page.evaluate(combo=>{
        Object.assign(u,{x:v.x,y:v.y+3.5})
        Object.assign(v,v.spawn,{hp:combo?2200:1650,aggro:null,moving:false})
        const a=Object.assign(g.heroes[1],{x:v.x-6,y:v.y,ranks:[1,1,1]})
        window.relay=Object.assign(g.heroes[5],{x:v.x-3,y:v.y,revealed:g.time+5,annul:0})
        if(combo){
          if(!g.cast(a,0,{x:1,y:0}))throw Error('Time Bomb')
          step(21)
          if(!relay.bomb)throw Error('Missing bomb carrier')
        }
        if(!g.cast(a,combo?2:0,{x:1,y:0,distance:6}))throw Error('Missing Sun Bin shot')
        step(8)
        relay.hp=10
      },combo)
      await down()
      // Heroes precede the golem in this match. The carrier's blast
      // lands before the same-tick field hit crosses the threshold.
      const impact=combo?'Time Lapse':'Bomb burst'
      await cue(impact+' → Smite · 0.07s')
      assert.ok(await page.evaluate(combo=>incoming.length===1&&v.hp===(combo?2200:1650)&&!!relay.bomb===combo,combo))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/bomb-catch-smite-'+width+'.png'})
      await checkCampBars()
      await page.evaluate(()=>step(1))
      await cue(impact+' → Smite · 0.03s')
      assert.ok(await page.evaluate(()=>relay.hp===10))
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(combo=>!relay.hp&&!relay.bomb&&v.hp===(combo?1340:1190),combo))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Sun Bin intercept KO, blast and Smite release passed')
      return
    }
    if(bombVolley){
      // Delaying the throw two ticks lets the first arrows hit before it.
      const first=bombMixed&&width===740
      await page.evaluate(({note,mixed,first})=>{
        Object.assign(u,{x:v.x,y:v.y+3.5})
        Object.assign(v,v.spawn,{hp:1650,aggro:null,moving:false})
        window.relay=Object.assign(g.heroes[5],{
          x:v.x-3,y:v.y,revealed:g.time+5,annul:0
        })
        const a=Object.assign(g.heroes[1],{x:relay.x,y:relay.y+7,ranks:[1,1,1]})
        const caster=Object.assign(g.heroes[3],{x:v.x-6,y:v.y,ranks:[1,1,1]})
        if(mixed){
          if(!g.cast(caster,2,{x:1,y:0,distance:6}))throw Error('Volley')
          step(first?13:11)
          if(!g.cast(a,0,{x:0,y:-1}))throw Error('Time Bomb')
          step(15)
          relay.hp=230
          return
        }
        if(!g.cast(a,0,{x:0,y:-1}))throw Error('Time Bomb')
        step(22)
        if(!relay.bomb)throw Error('Missing bomb carrier')
        if(!g.cast(caster,note?1:2,{x:1,y:0,distance:6}))throw Error('Missing projectile')
        step(note?6:26)
        relay.hp=10
      },{note:bombNote,mixed:bombMixed,first})
      await down()
      await cue(bombNote?'Bomb burst → Smite · 0.13s':first?'Bomb burst → Smite · 0.07s':'Bomb burst → Smite · 0.10s')
      assert.ok(await page.evaluate(mixed=>incoming.length===1&&v.hp===1650&&
        (mixed?!relay.bomb&&relay.hp===230:relay.bomb.until>g.time+1),bombMixed))
      const route=bombMixed?'mixed':bombNote?'note':'volley'
      if(process.env.CAPTURE)await page.screenshot({path:'.work/bomb-'+route+'-smite-'+width+'.png'})
      await checkCampBars()
      if(canvas&&!bombMixed)assert.ok(await page.evaluate(()=>{
        const {box,body}=window.fuseLayout
        const bar=barBoxes.find(b=>b.u===g.heroes[1])
        const clear=b=>box.right<=b.left||box.left>=b.right||box.bottom<=b.top||box.top>=b.bottom
        return body&&bar&&clear(body)&&clear(bar)
      }),'the ground fuse clears Sun Bin and his level dial')
      await page.evaluate(n=>step(n),bombNote?3:first?1:2)
      await cue('Bomb burst → Smite · 0.03s')
      assert.ok(await page.evaluate(first=>relay.hp>0&&!!relay.bomb!==first&&v.hp===1650,first))
      if(bombMixed){
        // The match roster has Arcana and base resistance. Only the
        // first projectile should have landed by this point.
        const {hp,expected}=await page.evaluate(async first=>{
          const {defenseMultiplier}=await import('./mitigation.js')
          const caster=g.heroes[first?3:1],magic=caster.magic||0
          const power=first?54+.1*magic:200+.2*magic
          return {hp:relay.hp,expected:230-power*defenseMultiplier(caster,relay,g.time,true)}
        },first)
        assert.ok(Math.abs(hp-expected)<1e-6,`carrier HP ${hp}, expected ${expected}`)
        await checkCampBars()
      }
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>!relay.hp&&v.hp===1190))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',route,'carrier KO, early Time Bomb and Smite release passed')
      return
    }
    if(bombDash){
      const rush=width===320
      const age=bombFury?(rush?8:15):bombLeap?(rush?22:30):8
      const distance=bombSword?(rush?4:4.5):bombFury?(rush?4:5.5):bombLeap?6:6.5
      await page.evaluate(({age,distance})=>{
        Object.assign(u,{x:v.x,y:v.y+3.5})
        Object.assign(v,v.spawn,{hp:450,aggro:null,moving:false})
        const a=Object.assign(g.heroes[1],{x:v.x-10,y:v.y,ranks:[1,1,1]})
        window.relay=Object.assign(g.heroes[5],{
          x:v.x-distance,y:v.y,ranks:[1,1,1],revealed:g.time+5
        })
        if(!g.cast(a,0,{x:1,y:0}))throw Error('Time Bomb')
        step(20)
        if(!relay.bomb)throw Error('Missing bomb carrier')
        step(Math.round((relay.bomb.until-g.time)*30)-age)
      },{age,distance})
      await down()
      await cue('Smite now',false)
      await page.evaluate(({age,rush,distance,sword})=>{
        if(sword){
          const d=Math.hypot(distance,3.5)
          if(!g.cast(relay,2,{x:distance/d,y:3.5/d,distance:d})||relay.excalibur?.target!==u)throw Error('Excalibur')
        }else if(relay.hero.id===129){
          // The short leap returns to its origin. Only the retreat
          // carries the fuse into the camp on this release.
          if(rush)Object.assign(g.add(0,'minion',{x:relay.x-.5,y:relay.y},5000,0,1),{
            lane:2,skin:'warrior1',speed:0
          })
          if(!g.cast(relay,2,{x:rush?-1:1,y:0,distance:rush?.5:distance}))throw Error('Fury')
          step(age-8)
        }else if(age>8){
          if(!g.cast(relay,2,{x:1,y:0,distance:6}))throw Error('Halberd')
          step(age-9)
        }else if(rush){
          if(!g.cast(relay,0,{x:1,y:0}))throw Error('Thunderblaze')
        }else{
          const lock=Object.assign(g.add(0,'minion',{x:relay.x+5.5,y:relay.y},5000,0,1),{
            lane:2,skin:'warrior1',speed:0
          })
          relay.charge=g.time+3
          g.attack(relay,lock)
          if(!relay.chargeDash)throw Error('Charge')
        }
      },{age,rush,distance,sword:bombSword})
      await cue('Bomb burst KO · 0.3s',false)
      assert.ok(await page.evaluate(()=>!incoming.length&&v.hp===450&&!!relay.bomb))
      const route=bombSword?'sword':bombFury?'fury':bombLeap?'leap':'dash'
      if(process.env.CAPTURE)await page.screenshot({path:'.work/bomb-'+route+'-smite-'+width+'.png'})
      if(bombLeap&&!rush){
        assert.ok(await page.evaluate(()=>relay.untargetableUntil>g.time))
        if(canvas){
          const {separate,target}=await positions()
          assert.ok(separate&&target,'the airborne carrier leaves the golem tappable')
          const layout=await page.evaluate(()=>{
            const others=barBoxes.filter(b=>b.u===u||b.u===v||b.u===g.heroes[1])
            return {airborne:airborneBar,name:golemBox,others:others.map(({left,top,right,bottom})=>({left,top,right,bottom}))}
          })
          const {airborne,name,others}=layout
          const clear=b=>airborne.bottom<=b.top||airborne.top>=b.bottom||
            airborne.right<=b.left||airborne.left>=b.right
          assert.ok(airborne&&name&&clear(name)&&others.length===3&&others.every(clear),JSON.stringify(layout))
        }
      }else await checkCampBars()
      await page.evaluate(n=>step(n),bombLeap?8:7)
      await cue('Bomb burst KO · 0.03s',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&!!relay.bomb))
      if(bombSword)assert.ok(await page.evaluate(()=>v.hp===450&&!!relay.excalibur))
      if(bombFury)assert.ok(await page.evaluate(()=>v.hp===450&&!!relay.dianMotion))
      if(bombLeap)assert.ok(await page.evaluate(()=>relay.untargetableUntil>g.time&&v.hp===450))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Time Bomb carrier, lethal warning and Smite release passed')
      return
    }
    if(time){
      async function clearTimer(){
        const {label,timer}=await page.evaluate(()=>({label:labels[0],timer:timers[0]}))
        assert.ok(timer)
        assert.ok(Math.abs(label.y-timer.y)>=20||label.x+label.w/2<timer.x-35||
          label.x-label.w/2>timer.x+timer.w,JSON.stringify({label,timer}))
      }
      await page.evaluate(()=>{
        const a=g.heroes[1]
        a.ranks=[1,1,1]
        window.cast=(slot,hp)=>{
          Object.assign(v,v.spawn,{aggro:null,hp,moving:false,stun:0})
          Object.assign(a,{x:v.x-6,y:v.y})
          if(!g.cast(a,slot,{x:1,y:0,distance:6}))throw Error('Sun Bin')
          step(7)
        }
        cast(0,1700)
      })
      await down()
      await cue('100 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue('Time Bomb → Smite · 0.23s')
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(()=>{v.hp=2100;step(37)})
      await cue('Bomb burst → Smite · 2.0s')
      await page.evaluate(()=>step(45))
      await cue('Bomb burst → Smite · 0.5s')
      await clearTimer()
      if(process.env.CAPTURE)await page.screenshot({path:'.work/bomb-burst-smite-'+width+'.png'})
      await page.evaluate(()=>{window.savedHP=v.hp;v.hp=50})
      await cue('Bomb burst KO · 0.5s',false)
      assert.equal(await page.evaluate(()=>incoming.length),0)
      await page.evaluate(()=>{v.hp=savedHP;step(15)})
      await cue('Smite now',false)
      await page.evaluate(()=>cast(2,1800))
      await cue('200 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue('Time Lapse → Smite · 0.3s')
      await page.evaluate(()=>{v.hp=2450;step(99)})
      await cue('Lapse burst → Smite · 2.0s')
      await page.evaluate(()=>step(45))
      await cue('Lapse burst → Smite · 0.5s')
      await clearTimer()
      if(process.env.CAPTURE)await page.screenshot({path:'.work/lapse-burst-smite-'+width+'.png'})
      await page.evaluate(()=>step(14))
      await cue('Lapse burst → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Time Bomb, field collapse, KO warning and Smite release passed')
      return
    }
    if(qiao){
      await page.evaluate(()=>{
        const a=g.heroes[1]
        a.ranks=[1,1,1]
        g.sample=arr=>arr.includes(v)?v:arr[0]
        window.cast=(slot,hp)=>{
          Object.assign(v,v.spawn,{aggro:null,hp,moving:false,stun:0})
          Object.assign(a,{x:v.x-6,y:v.y})
          if(!g.cast(a,slot,{x:1,y:0,distance:6}))throw Error('Xiao Qiao')
        }
        cast(0,1900)
        step(7)
      })
      await down()
      await cue('300 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue('Fan → Smite · 0.4s')
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(()=>v.hp=50)
      await cue('Fan KO · 0.4s',false)
      assert.equal(await page.evaluate(()=>incoming.length),0)
      await page.evaluate(()=>v.hp=2300)
      await cue('Fan return → Smite · 1.3s')
      await page.evaluate(()=>step(11))
      await cue('Fan return → Smite · 0.9s')
      assert.ok(await page.evaluate(()=>v.hp>1600&&v.hp<2300))
      await page.evaluate(()=>step(15))
      await cue('Fan return → Smite · 0.4s')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/fan-return-smite-'+width+'.png'})
      await page.evaluate(()=>step(11))
      await cue('Fan return → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      await page.evaluate(()=>{step(16);cast(1,1750);step(7)})
      await cue('150 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue('Breeze → Smite · 0.3s')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/breeze-smite-'+width+'.png'})
      await page.evaluate(()=>step(9))
      await cue('Smite now',false)
      await page.evaluate(()=>{step(8);cast(2,1850);step(1)})
      await cue('250 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue('Meteor → Smite · 0.4s')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/meteor-smite-'+width+'.png'})
      await page.evaluate(()=>step(12))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Fan, return, Breeze, Meteor and Smite release passed')
      return
    }
    if(beam){
      await page.evaluate(()=>{
        const a=Object.assign(g.heroes[1],{x:v.x-6,y:v.y,ranks:[1,1,1]})
        Object.assign(v,v.spawn,{aggro:null,hp:1950,moving:false,stun:0})
        if(!g.cast(a,2,{x:1,y:0,distance:6}))throw Error('Blazing Brilliance')
      })
      await down()
      await cue('Beam → Smite · 0.8s')
      assert.equal(await page.evaluate(()=>incoming.length),1)
      await page.evaluate(()=>{v.hp=50})
      await cue('Beam KO · 0.3s',false)
      assert.equal(await page.evaluate(()=>incoming.length),0)
      await page.evaluate(()=>{v.hp=1950;g.heroes[1].face={x:0,y:1}})
      await cue('350 HP to Smite')
      assert.equal(await page.evaluate(()=>incoming.length),0)
      await page.evaluate(()=>{g.heroes[1].face={x:1,y:0};step(9)})
      await cue('Beam → Smite · 0.5s')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/beam-smite-'+width+'.png'})
      await page.evaluate(()=>step(8))
      await cue('Beam → Smite · 0.23s')
      assert.ok(await page.evaluate(()=>v.hp>1600&&v.burning===2))
      await page.evaluate(()=>step(6))
      await cue('Beam → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&v.burning===3&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Beam steering, pulses, KO warning and Smite release passed')
      return
    }
    if(fireGuard){
      await page.evaluate(hp=>{
        Object.assign(u,{x:v.x,y:v.y+3.5})
        Object.assign(v,v.spawn,{aggro:null,hp:1750,moving:false})
        const a=Object.assign(g.heroes[1],{x:v.x-6,y:v.y,ranks:[1,1,1]})
        window.guard=Object.assign(g.heroes.find(e=>e.team!==u.team),{
          x:v.x-3,y:v.y,hp,ranks:[1,1,1],revealed:g.time+3,shield:900,shieldUntil:g.time+3
        })
        if(guard.hero.id===117)guard.earth=guard.shieldUntil
        if(!g.cast(a,0,{x:1,y:0,distance:6}))throw Error('Scorching Barrage')
        step(8)
      },fireDash?3000:width===320?1:300)
      await down()
      await cue('150 HP to Smite')
      if(fireNimbus)await page.evaluate(async()=>{
        const {lateFlight}=await import('./flight-fixture.js')
        guard.recall=g.time+5
        guard.spawn={x:guard.x,y:guard.y+45}
        lateFlight(guard,g.time,9)
      })
      else if(fireDash)await page.evaluate(()=>{
        const slide=guard.hero.id===117
        if(!g.cast(guard,guard.hero.id===538?1:0,{x:0,y:1})||!(slide?guard.hammerDash:guard.sweepDash))
          throw Error('No dash')
      })
      else await page.evaluate(()=>guard.shieldUntil=g.time+2/30)
      await cue('Fireballs → Smite · 0.4s')
      assert.ok(await page.evaluate(()=>guard.shield===900&&v.hp===1750&&incoming.length===1))
      const route=fireNimbus?'fireNimbus':fireSlide?'fireSlide':fireDash?'fireDash':'fireGuard'
      if(process.env.CAPTURE)await page.screenshot({path:'.work/'+route+'-smite-'+width+'.png'})
      await checkCampBars()
      await page.evaluate(()=>step(11))
      await cue('Fireballs → Smite · 0.03s')
      assert.ok(await page.evaluate(moving=>v.hp===1750&&(moving?
        guard.hp===3000&&guard.shield===900&&guard.y>v.y+3:!guard.hp),fireDash))
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',route,'Barrage and Smite secured')
      return
    }
    if(angela){
      await page.evaluate(()=>{
        const a=Object.assign(g.heroes[1],{x:v.x-6,y:v.y,ranks:[1,1,1]})
        window.cast=i=>{
          Object.assign(v,v.spawn,{aggro:null,hp:i?1860:2000,moving:false,stun:0,burning:0,burningUntil:0})
          if(!g.cast(a,i,{x:1,y:0,distance:6}))throw Error('Angela')
          step(5)
        }
        cast(0)
      })
      await down()
      await cue('400 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue('Fireballs → Smite · 0.5s')
      assert.equal(await page.evaluate(()=>incoming.length),1)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/fireballs-smite-'+width+'.png'})
      await page.evaluate(()=>v.hp=50)
      await cue('Fireballs KO · 0.5s',false)
      assert.equal(await page.evaluate(()=>incoming.length),0)
      await page.evaluate(()=>{v.hp=2000;step(14)})
      await cue('Smite now',false)
      await page.evaluate(()=>{step(8);cast(1);step(1)})
      await cue('Cinders → Smite · 1.4s')
      await page.evaluate(()=>step(11))
      await cue('Cinders → Smite · 1.0s')
      await page.evaluate(()=>step(15))
      await cue('Cinders → Smite · 0.5s')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/cinders-smite-'+width+'.png'})
      await page.evaluate(()=>step(14))
      await cue('Cinders → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<=1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Fireballs, KO warning, Cinders and Smite release passed')
      return
    }
    if(thunder){
      await page.evaluate(()=>{
        const a=Object.assign(g.heroes[1],{x:v.x-6,y:v.y+1,legacyUntil:g.time+3,thunderHit:g.time+3})
        Object.assign(v,v.spawn,{aggro:null,hp:1630,moving:false})
        const primary=g.add(1,'minion',{x:v.x,y:a.y},5000,0,1)
        Object.assign(primary,{skin:'warrior1',lane:2,speed:0})
        g.attack(a,primary)
        while(g.time+1/30<a.thunderWindup.at-1e-8)step(1)
      })
      await down()
      await cue('30 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue('Wish → Smite · 0.13s')
      const projected=await page.evaluate(async()=>{
        const {smiteWindow}=await import('./hunt-forecast.js')
        const {smitePreview}=await import('./common.js')
        return smiteWindow(g,smitePreview(g,u,{smiteUnit:v})).remaining
      })
      assert.equal(await page.evaluate(()=>incoming.length),1)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/wish-smite-'+width+'.png'})
      await page.evaluate(()=>v.hp=50)
      await cue('Wish KO · 0.13s',false)
      assert.equal(await page.evaluate(()=>incoming.length),0)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/wish-ko-'+width+'.png'})
      // Both parts of the wave land before the first arc. Keep the
      // monster just above Smite range until that arc connects.
      await page.evaluate(()=>v.hp=1790)
      await cue('Echo → Smite · 0.23s')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/echo-smite-'+width+'.png'})
      await page.evaluate(()=>step(4))
      await cue('Echo → Smite · 0.10s')
      assert.ok(Math.abs(await page.evaluate(()=>v.hp)-(projected+160))<1e-7)
      await page.evaluate(()=>step(2))
      await cue('Echo → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<1600&&!incoming.length))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Wish, KO warning, Echo and Smite release passed')
      return
    }
    if(daji){
      await page.evaluate(()=>{
        const a=Object.assign(g.heroes[1],{x:v.x-6,y:v.y,ranks:[1,1,1]})
        g.sample=arr=>arr.includes(v)?v:arr.at(-1)
        window.cast=i=>{
          Object.assign(v,v.spawn,{aggro:null,hp:i===2?2120:1700,moving:false,stun:0,charmEnd:0,captivated:0})
          if(!g.cast(a,i,{x:1,y:0,distance:6}))throw Error('Daji '+i)
        }
        cast(0)
        step(10)
      })
      await down()
      await cue('100 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue('Soul Impact → Smite · 0.23s')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/soul-smite-'+width+'.png'})
      await page.evaluate(()=>step(7))
      await cue('Smite now',false)
      await page.evaluate(()=>{step(11);cast(1);step(8)})
      await cue('Strike a Pose → Smite · 0.4s')
      await page.evaluate(()=>step(12))
      await cue('Smite now',false)
      await page.evaluate(()=>{cast(2);step(8)})
      await cue('520 HP to Smite')
      await page.evaluate(()=>step(1))
      await cue('Heartbreaker → Smite · 0.4s')
      await page.evaluate(()=>step(7))
      await cue('Heartbreaker → Smite · 0.17s')
      assert.equal(await page.evaluate(()=>incoming.length),1)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/hearts-smite-'+width+'.png'})
      await page.evaluate(()=>{window.hp=v.hp;v.hp=50})
      await cue('Heartbreaker KO · 0.07s',false)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/hearts-ko-'+width+'.png'})
      await page.evaluate(()=>{v.hp=hp;step(4)})
      await cue('Heartbreaker → Smite · 0.03s')
      await page.evaluate(()=>step(1))
      await cue('Smite now',false)
      assert.ok(await page.evaluate(()=>v.stacksMagic===3&&v.hp>0&&v.hp<1600))
      await up()
      await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Daji wave, charm, heart countdown and Smite passed')
      return
    }
    const noCue=()=>page.waitForFunction(()=>!labels.length&&!document.querySelector('#common').dataset.smiteHint)
    // Idle cues advertise a finish or a timed opening. Damage shading
    // and a plain HP gap are only checked once the button is held.
    await page.evaluate(()=>v.hp=1600)
    await cue('Smite now',null)
    await page.evaluate(()=>g.settings.lastHitHints=false)
    await noCue()
    assert.doesNotMatch(await button.getAttribute('aria-description'),/Smite now/)
    await page.evaluate(()=>{g.settings.lastHitHints=true;v.hp=1700;hunt()})
    await cue('Hunter → Smite · 1.0s',null)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/smite-ready-'+width+'.png'})
    await page.evaluate(()=>{v.hunters=null;v.hp=1900.1})
    await noCue()
    assert.doesNotMatch(await button.getAttribute('aria-description'),/Hunter → Smite|HP to Smite/)
    await page.evaluate(()=>{sun();step(7)})
    await noCue()
    await page.evaluate(()=>step(1))
    await cue('Afterglow → Smite · 0.5s',null)
    assert.ok(await page.evaluate(()=>incoming.length===1&&incoming[0]>0))
    if(process.env.CAPTURE)await page.screenshot({path:'.work/field-ready-'+width+'.png'})
    await down()
    await cue('Afterglow → Smite · 0.5s')
    if(process.env.CAPTURE)await page.screenshot({path:'.work/field-aim-'+width+'.png'})
    await page.evaluate(()=>v.hp=120)
    await cue('Afterglow KO · 0.5s',false)
    assert.equal(await page.evaluate(()=>incoming.length),0)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/field-ko-'+width+'.png'})
    await page.evaluate(()=>{v.hp=1700;step(15)})
    await cue('Smite now',false)
    assert.ok(await page.evaluate(()=>v.hp>0&&v.hp<1600&&!incoming.length))
    // Keep holding through four releases at different flight speeds.
    await page.evaluate(()=>{
      const a=Object.assign(g.heroes[2],{x:v.x+6,y:v.y,ranks:[1,1,1]})
      Object.assign(v,{hunters:null,hp:1700})
      if(!g.cast(a,0,{x:-1,y:0,distance:6}))throw Error('Oak Bolt')
      step(19)
    })
    await cue('100 HP to Smite')
    await page.evaluate(()=>step(1))
    await cue('Oak Bolt → Smite · 0.17s')
    assert.ok(await page.evaluate(()=>incoming.length===1&&incoming[0]>0))
    if(process.env.CAPTURE)await page.screenshot({path:'.work/oak-aim-'+width+'.png'})
    await page.evaluate(()=>{v.hp=100;step(4)})
    await cue('Oak Bolt KO · 0.03s',false)
    assert.equal(await page.evaluate(()=>incoming.length),0)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/oak-ko-'+width+'.png'})
    await page.evaluate(()=>{v.hp=1700;step(1)})
    await cue('Smite now',false)
    await page.evaluate(()=>{
      Object.assign(v,v.spawn,{aggro:g.heroes[1],hp:1700,hunters:null})
      const a=Object.assign(g.heroes[3],{x:v.x,y:v.y-6})
      g.attack(a,v)
      step(6)
    })
    await cue('Feathers → Smite · 0.13s')
    if(process.env.CAPTURE)await page.screenshot({path:'.work/feather-aim-'+width+'.png'})
    await page.evaluate(()=>step(4))
    await cue('Smite now',false)
    await page.evaluate(()=>round())
    await cue('Strafe → Smite · 0.07s')
    await page.evaluate(()=>step(1))
    await cue('Strafe → Smite · 0.03s')
    if(process.env.CAPTURE)await page.screenshot({path:'.work/strafe-aim-'+width+'.png'})
    await page.evaluate(()=>step(1))
    await cue('Smite now',false)
    await page.evaluate(()=>{
      // Put the loaded Gao on the player's side for the allied throw.
      const a=Object.assign(g.heroes[7],{team:u.team,x:v.spawn.x+6,y:v.spawn.y,ranks:[1,1,1]})
      Object.assign(v,v.spawn,{aggro:g.heroes[1],hp:1650,hunters:null,moving:false})
      if(!g.cast(a,1,{x:-1,y:0,distance:6}))throw Error('Sling')
      step(2)
    })
    await cue('50 HP to Smite')
    await page.evaluate(()=>step(1))
    await cue('Sling → Smite · 0.3s')
    assert.equal(await page.evaluate(()=>incoming.length),1)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/sling-smite-'+width+'.png'})
    await page.evaluate(()=>step(7))
    await cue('Sling → Smite · 0.03s')
    await page.evaluate(()=>step(1))
    await cue('Smite now',false)
    await page.evaluate(()=>{
      const a=g.heroes[7]
      Object.assign(a,v.spawn)
      Object.assign(v,v.spawn,{aggro:a,hp:1700,moving:false})
      step(75)
    })
    await cue('Sling burst → Smite · 0.5s')
    if(process.env.CAPTURE)await page.screenshot({path:'.work/sling-burst-'+width+'.png'})
    await page.evaluate(()=>v.hp=50)
    await cue('Sling burst KO · 0.5s',false)
    await page.evaluate(()=>{v.hp=1700;step(15)})
    await cue('Smite now',false)
    assert.ok(await page.evaluate(()=>!v.dagger&&v.hp>0&&v.hp<1600))
    await page.evaluate(()=>{Object.assign(v,v.spawn,{aggro:g.heroes[1],hunters:null,hp:1900.1})})
    await cue('301 HP to Smite')
    await page.evaluate(()=>g.settings.monsterHealth='hide')
    await noCue()
    await page.evaluate(()=>{g.settings.monsterHealth='display';v.hp=1700;hunt()})
    await cue('Hunter → Smite · 1.0s')
    if(process.env.CAPTURE)await page.screenshot({path:'.work/hunt-'+width+'.jpg'})
    await page.evaluate(()=>{v.hp=40})
    await cue('Hunter KO · 0.5s',false)
    const readout=()=>button.evaluate(b=>[b.textContent,b.classList.contains('empowered'),b.getAttribute('aria-description')])
    assert.deepEqual(await readout(),['1600',true,'Azure Golem · 1600 damage · Lethal · Hunter KO · 0.5s'])
    // Keep the same hold and lethal HP while the camp becomes untargetable.
    await page.evaluate(()=>v.returning=true)
    await page.waitForFunction(()=>!labels.length&&!shading.length)
    assert.deepEqual(await readout(),['—',false,'No target marked'])
    await page.evaluate(()=>{v.hp=1700;v.returning=false;step(15)})
    await cue('Hunter → Smite · 0.5s')
    assert.deepEqual(await readout(),['1600',false,'Azure Golem · 1600 damage · Hunter → Smite · 0.5s'])
    await page.evaluate(()=>step(15))
    await cue('Smite now',false)
    assert.deepEqual(await readout(),['1600',true,'Azure Golem · 1600 damage · Lethal · Smite now'])
    await up()
    await page.waitForFunction(()=>!v.hp&&!labels.length&&u.commonReady>g.time)
    await page.evaluate(()=>step(7))
    await page.waitForFunction(()=>active().includes('Smite flare'))
    const full=width!==844&&width!==390
    const blade='chengjiedaomesh_xjj_01'
    assert.deepEqual(await page.evaluate(()=>active()),full?
      ['Smite burst','Smite fire','Smite flare',blade]:['Smite flare',blade])
    if(process.env.CAPTURE)await page.screenshot({path:'.work/hunt-hit-'+width+'.jpg'})
    await page.evaluate(()=>step(20))
    await page.waitForFunction(()=>!active().includes('chengjiedaomesh_xjj_01'))
    assert.deepEqual(await page.evaluate(()=>active()),full?['Smite fire']:[])
    await page.evaluate(()=>step(30))
    await page.waitForFunction(()=>!active().length)
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL','Hunter timing, release and cleanup passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    if(excalibur){
      await check(browser,740,320,process.env.WEBGL!=='1')
      return
    }
    if(bombDash||noteDash||fireGuard||tempest||wildfire||roar||star||cloud||moon||strike||split||swing||punch||warrior||mech||hammer||halberd||dian||cleave||magma||tremor||burstRam||blaze||millennium||vault||cudgel||whirlSeal){
      if(noteDash)await check(browser,1280,720,process.env.WEBGL!=='1')
      for(const [w,h] of [[320,568],[740,320]])await check(browser,w,h,process.env.WEBGL!=='1')
      return
    }
    if(globalShot)await check(browser,740,320,true)
    for(const [w,h,canvas=false] of [[1280,720],[320,568,true],[844,390],[390,844]])await check(browser,w,h,canvas)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
