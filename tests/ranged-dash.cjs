// A vault can take a defender beyond the tower before a homing attack
// reaches them. Check the warning on a paused clock and fire the shot.
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

const punch=process.env.PUNCH_DASH==='1'
async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  if(process.env.CAPTURE)await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn')
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      `[[pick.id,117,${punch?109:105},166,184],[${punch?105:167},112,193,142,110]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))`)
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.step){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.step=(n=0)=>{nextHud=0;frame(last+n*1000/tickRate)}
        Object.assign(g.settings,{leadAim:false,autoBuy:false,autoAttack:false})
        g.time=20
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        g.sample=()=>false
        Object.assign(p,{x:43,y:44,level:4,indomitable:${punch?40:0},ranks:[1,1,1],revealed:40})
        window.foe=Object.assign(g.heroes[5],{x:${punch?44.5:48.5},y:44,ranks:[1,1,1],revealed:40,
          hp:5000,max:5000,counterUntil:23,counterSeenAt:20})
        window.cover=g.add(0,'minion',{x:51.5,y:44},5000,0,0)
        Object.assign(cover,{skin:'warrior0',lane:1,speed:0})
        window.tower=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
        Object.assign(tower,{x:45,y:46,focus:cover})
        if(!g.lockHero(foe))throw Error('Missing lock')
        const hurt=g.hurt.bind(g)
        window.loss=0
        g.hurt=(actor,target,...args)=>{
          const hp=target.hp,result=hurt(actor,target,...args)
          if(args[4]==='Countersiege'&&target===p)window.loss+=hp-p.hp
          return result
        }
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap(`.roster button:has-text("${punch?'Devara':'Daji'}")`)
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.evaluate(()=>{
    const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText
    proto.fillText=function(text,...rest){
      const m=/^Reflect · ~(\d+) HP/.exec(text)
      if(m)window.risk=Number(m[1])
      if(text==='Punch dodged')window.dodged=true
      return paint.call(this,text,...rest)
    }
  })
  if(process.env.CAPTURE)await page.waitForFunction(()=>{step();return drawn.has(game.player)&&drawn.has(foe)})
  const attack=page.locator('#attack')
  async function read(stage){
    const damage=await page.evaluate(()=>{window.risk=null;step();return risk})
    if(punch&&stage!=='before')assert.equal(damage,null)
    else assert.ok(damage>0)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/'+(punch?'punch-ram-':'ranged-vault-')+stage+'-'+width+'.png'})
    return damage
  }
  const before=await read('before')
  assert.equal(await attack.getAttribute('data-tower-risk'),'Draws tower fire')
  assert.ok(await page.evaluate(slot=>game.cast(foe,slot,{x:1,y:0,distance:5}),punch?0:1))
  const after=await read('clear')
  if(!punch)assert.ok(after<before)
  assert.equal(await attack.getAttribute('data-tower-risk'),null)
  await page.tap('#attack')
  if(punch){
    const windup=await page.evaluate(()=>{window.dodged=false;step(1);return {dodged,melee:game.player.thunderWindup?.melee}})
    if(process.env.CAPTURE)await page.screenshot({path:'.work/punch-ram-windup-'+width+'.png'})
    assert.deepEqual(windup,{dodged:true,melee:true})
  }
  const result=await page.evaluate(()=>{
    for(let i=0;i<8;i++)step(6)
    return {hit:foe.hp<5000,loss:Math.round(loss),covered:tower.focus===cover}
  })
  assert.deepEqual(result,{hit:!punch,loss:after??0,covered:true})
  assert.deepEqual(errors,[])
  console.log(width,height,punch?'Ram dodges punch':'vault keeps tower cover, reflected HP',before,after)
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,320,568)
    await check(browser,740,320)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
