const assert=require('node:assert/strict')
const checkShop=require('./shop-check.cjs')

checkShop('Physical',10000,async({p,press,buy,width,hasTouch})=>{
  for(const id of [1125,1126,1127,1133,1134,1135,1137,1138,1155,11210]){
    await p.waitForFunction(s=>document.querySelector(s+' img')?.naturalWidth===64,buy(id))
  }
  await press(buy(1121))
  assert.match(await p.textContent(buy(1133)),/1260 gold/)
  await press(buy(1133))
  await press(buy(1134))
  await press(buy(1135))
  await press(buy(1127))
  assert.equal(await p.locator('.inventory button').count(),4)
  assert.ok(await p.evaluate(()=>document.querySelector('.goods').scrollWidth<=document.querySelector('.goods').clientWidth))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/weapon-shop'+width+'.jpg'})
  await press('#resume')
  if(hasTouch)await press('.spell.s1')
  else await p.keyboard.press('e')
  await p.waitForSelector('#buffs span:has-text("Savagery")')
  await p.evaluate(()=>{
    const u=game.player,e=game.heroes[5]
    Object.assign(e,{hp:30000,max:30000,x:52,y:50,shield:0})
    u.busy=u.next=0
  })
  if(hasTouch)await press('#attack')
  else await p.keyboard.press('Space')
  await p.waitForSelector('#buffs span:has-text("Spark 1/3")')
  await p.waitForSelector('#buffs span:has-text("Savagery")',{state:'detached'})
  await p.evaluate(()=>game.hurt(game.heroes[5],game.player,1e6,false,true))
  await p.waitForSelector('#buffs span:has-text("Dark Curtain")')
  assert.ok(await p.evaluate(()=>game.player.hp>0&&!game.player.deaths))
  await press('#pause')
  await press('.pauseMenu nav button:nth-child(2)')
  assert.match(await p.innerText('.pauseMenu dl'),/Critical damage/)
  assert.match(await p.innerText('.pauseMenu dl'),/Dark Curtain/)
  return 'Weapons, credit, Master Sword, Spark and Destiny OK'
}).catch(e=>{console.error(e);process.exitCode=1})
