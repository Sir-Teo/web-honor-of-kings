const assert=require('node:assert/strict')
const checkShop=require('./shop-check.cjs')

checkShop('Boots',10000,async({p,press,shop,buy})=>{
  for(const id of [1411,1421,1422,1423,1424,1425,1426]){
    await p.waitForFunction(s=>document.querySelector(s+' img')?.naturalWidth===64,buy(id))
  }
  await press(buy(1411))
  assert.match(await p.textContent(buy(1426)),/450 gold/)
  await press(buy(1426))
  assert.match(await p.textContent(buy(1421)),/Switch in/)
  await press('#resume')
  await p.waitForSelector('#buffs span:has-text("Divine Wind")')
  await p.evaluate(()=>game.player.bootReady=game.time)
  await shop()
  assert.match(await p.textContent(buy(1421)),/Free switch/)
  await press(buy(1421))
  assert.equal(await p.evaluate(()=>game.player.boots),1421)
  assert.equal(await p.locator('.inventory button').count(),1)
  assert.ok(await p.evaluate(()=>document.querySelector('.goods').scrollWidth<=document.querySelector('.goods').clientWidth))
  return 'Boots, credit, cooldown and free switch OK'
}).catch(e=>{console.error(e);process.exitCode=1})
