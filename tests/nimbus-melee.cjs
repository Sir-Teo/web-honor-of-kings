const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(browser,width,height,touch){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(15000)
  const press=s=>touch?p.tap(s):p.click(s)
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  await press('.roster button:has-text("Wukong")')
  await press('#practice')
  await press('.opponents [value="167"]')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    Match.prototype.tick=function(){
      if(window.game)return
      const g=window.game=this,[h,u]=g.heroes
      g.time=1
      g.wave=Infinity
      g.bot=g.defend=g.playerActions=()=>{}
      Object.assign(h,{x:50,y:52,spawn:{x:50,y:19},shield:2000,shieldUntil:10})
      Object.assign(u,{x:46,y:50,revealed:10,empowered:2})
      const target=Object.assign(g.add(h.team,'minion',{x:50,y:50},4000,0,1),{stun:5,lane:0,skin:'warrior'+h.team,speed:0})
      window.swing=()=>g.attack(u,target)
      window.step=n=>{while(n-->0)tick.call(g,1/30)}
    }
  })
  await press('.practicePicker .gold')
  await p.waitForFunction(()=>!!window.game)
  const recall=async()=>{
    if(touch)await press('#recall')
    else await p.keyboard.press('f')
    await p.evaluate(()=>step(1))
  }
  await recall()
  await p.waitForSelector('#recall[aria-label="Ride Nimbus Cloud"]')
  await recall()
  await p.waitForSelector('#recall[aria-label="Cancel flight"]')
  const status=p.locator('#status>span')
  await p.evaluate(()=>{swing();step(1)})
  await p.waitForSelector('#status>span[data-recall="danger"]:has-text("Hit in 0.3s")')
  assert.match(await status.innerText(),/Nimbus Cloud/)
  const box=await status.boundingBox()
  assert.ok(box.x>=0&&box.x+box.width<=width+1&&box.y>=0&&box.y+box.height<=height+1)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/nimbus-melee-'+width+'.jpg'})
  await p.evaluate(()=>step(7))
  await p.waitForSelector('#status>span[data-recall="danger"]:has-text("Hit in 0.1s")')
  await p.evaluate(()=>step(1))
  await p.waitForSelector('#status>span[data-recall="broken"]:has-text("Flight interrupted · Hit")')
  assert.ok(await p.evaluate(()=>!game.player.nimbus&&game.player.hp===game.player.max&&game.player.shield<2000))
  assert.deepEqual(errors,[])
  await p.close()
  console.log(width,height,'Nimbus warned before a shielded staff hit')
}

;(async()=>{
  const browser=await launch()
  try{
    for(const args of [[390,844,true],[844,390,true],[1280,720,false]])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
