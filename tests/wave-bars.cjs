const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height){
  const hasTouch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch,isMobile:hasTouch,
    reducedMotion:width===320?'reduce':'no-preference'})
  page.setDefaultTimeout(15000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const press=selector=>hasTouch?page.tap(selector):page.click(selector)
  try{
    await page.route('**/health.js',async r=>{
      const response=await r.fetch()
      const body=(await response.text()).replace('function clearBars(){',
        '$& window.boxes=targets;window.pickBar=pickBar;window.white=null')
      await r.fulfill({response,body})
    })
    // Freeze the advertised wave through the tap. On slower devices the
    // soldiers could walk out of range while the browser located the button.
    await page.route('**/battle.js',async r=>{
      const response=await r.fetch()
      const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
        if(!window.advance){
          ${require('./virtual-input.cjs')}
          window.advance=n=>frame(last+n*1000/tickRate)
        }`)
      await r.fulfill({response,body})
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Hou Yi")')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {deployWave}=await import('./waves.js')
      const {lastHitDamage}=await import('./strikes.js')
      const atlas=await (await fetch('./assets/bars.json')).json()
      const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
      proto.drawImage=function(img,...a){
        if(img.src?.endsWith('/bars.png')&&atlas.Battle_whiteHp2.every((n,i)=>a[i]===n))
          window.white={x:a[4],y:a[5],w:a[6],h:a[7]}
        return draw.call(this,img,...a)
      }
      const tick=Match.prototype.tick
      Match.prototype.tick=function(dt,direct){
        if(window.live)return tick.call(this,dt,direct)
        if(window.game)return
        const g=window.game=this
        g.bot=g.defend=()=>{}
        g.settings.autoAttack=false
        g.time=90
        g.wave=Infinity
        Object.assign(g.player,{x:50,y:50})
        deployWave(g,1,1)
        // An overlapping wizard must not cover the warrior's white fill.
        const [a,b]=g.units.slice(-3)
        window.weak=a
        window.neighbor=b
        Object.assign(a,{x:55.2,y:51.4,hp:Math.floor(lastHitDamage(g,a))})
        Object.assign(b,{x:54.44,y:51.4})
      }
    })
    await press('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    await page.evaluate(()=>advance(1))
    await page.waitForSelector('#lastHit.empowered')
    await page.waitForFunction(()=>window.white&&boxes.some(b=>b.u===neighbor))
    const result=await page.evaluate(()=>{
      const a=boxes.find(b=>b.u===weak),b=boxes.find(b=>b.u===neighbor)
      const x=white.x+white.w/2,y=white.y+white.h/2
      return {gap:b.top-a.bottom,picked:pickBar(x,y)===weak,center:pickBar((a.left+a.right)/2,y)===weak,x,y}
    })
    console.log(width,'gap',result.gap,'fill',result.picked,'center',result.center)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/wave-bars-'+process.env.CAPTURE+'-'+width+'.png'})
    assert.ok(result.gap>0&&result.picked&&result.center)
    // Hold Last Hit while an enemy walks over the wounded warrior.
    // The still-red strip needs its own target before the next swing.
    await page.keyboard.down('z')
    const approach=await page.evaluate(()=>{
      const hero=game.heroes[5],{x,y,revealed}=hero,hp=weak.hp
      Object.assign(hero,{x:weak.x,y:weak.y+1.4,revealed:100})
      weak.hp=weak.max*.7
      advance(1)
      const box=boxes.find(b=>b.u===weak)
      const clear=game.input.attackMode==='minion'&&!white&&
        pickBar(box.left+4,(box.top+box.bottom)/2)===weak
      Object.assign(hero,{x,y,revealed})
      weak.hp=hp
      advance(1)
      return clear
    })
    await page.keyboard.up('z')
    assert.ok(approach,'the red strip stays selectable during the hold')
    // A hero's level and mana can cover a warrior while the threat
    // arrow is attached. Test the first painted frame, before easing.
    const raised=await page.evaluate(()=>{
      const target=game.heroes[5]
      Object.assign(target,{x:weak.x,y:weak.y+1.4,revealed:100})
      weak.focusedLife=game.player.life
      weak.hp=1
      advance(1)
      const a=boxes.find(b=>b.u===weak),hero=boxes.find(b=>b.u===target)
      const x=white.x+white.w/2,y=white.y+white.h/2
      return {clear:a.bottom<hero.top||a.top>hero.bottom||a.left>hero.right||a.right<hero.left,
        fill:pickBar(x,y)===weak,center:pickBar((a.left+a.right)/2,y)===weak,
        hero:pickBar((hero.left+hero.right)/2,(hero.top+hero.bottom)/2)===target,x,y}
    })
    if(process.env.CAPTURE)await page.screenshot({path:'.work/wave-crowd-'+width+'.png'})
    assert.ok(raised.clear&&raised.fill&&raised.center&&raised.hero,JSON.stringify(raised))
    if(!hasTouch){
      await page.mouse.click(raised.x,raised.y,{button:'right'})
      await page.waitForFunction(()=>game.input.order?.target===weak)
      await page.keyboard.press('x')
    }
    // An enemy archer kills the allied warrior on tick 15, tied with
    // its swing. Bring the archer one tick closer and the tap now wins.
    await page.evaluate(async()=>{
      const {deployWave}=await import('./waves.js')
      const g=game
      g.player.next=g.time+5/30
      weak.hp=1
      const bow=window.bow=g.units.find(m=>m.skin==='wizard1'&&m!==neighbor)
      deployWave(g,0,1)
      const ally=window.ally=g.units.at(-3)
      Object.assign(ally,{x:weak.x+1,y:weak.y,hp:30})
      Object.assign(bow,{x:ally.x,y:ally.y-1.75})
      g.attack(bow,ally)
      g.attack(ally,weak)
      advance(1)
    })
    await page.waitForSelector('#lastHit:not(.empowered)')
    assert.equal(await page.evaluate(()=>white),null)
    await page.evaluate(()=>{
      bow.y=bow.windup.y=ally.y-1.48
      advance(1)
    })
    await page.waitForSelector('#lastHit.empowered')
    assert.ok(await page.evaluate(()=>white?.w>=2&&ally.windup.v===weak&&bow.windup.v===ally))
    if(process.env.CAPTURE)await page.screenshot({path:'.work/crossfire-'+width+'.png'})
    await page.evaluate(()=>window.live=true)
    if(hasTouch)await press('#lastHit')
    else await page.keyboard.press('z')
    assert.ok(await page.evaluate(()=>{
      for(let i=0;i<30&&weak.hp;i++)advance(1)
      return !ally.hp&&!weak.hp&&game.fx.some(f=>f.lastHit)&&neighbor.hp===neighbor.max
    }),'the advertised soldier alone takes the finishing hit')
    assert.deepEqual(errors,[])
  }finally{await page.close()}
}
;(async()=>{
  const browser=await launch()
  try{for(const size of [[740,320],[320,568],[1280,720]])await check(browser,...size)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
