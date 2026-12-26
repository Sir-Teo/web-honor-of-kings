const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const tap=selector=>p.tap(selector)
  const lane=async(position,spell)=>{
    await tap('#lanePick')
    await tap('[data-position='+position+']')
    assert.match(await p.innerText('.laneSpell'),spell)
    await tap('#applyLane')
    assert.match(await p.innerText('#commonPick'),spell)
  }
  const slot=async n=>{
    await tap('#loadoutPick')
    await tap('.loadouts nav button:nth-child('+n+')')
  }
  const save=()=>tap('.loadouts .gold')
  const auto='.spellbook .laneDefault'
  const select=async(selector,automatic)=>{
    assert.equal(await p.getAttribute(auto,'aria-pressed'),String(automatic))
    assert.match(await p.innerText(auto),/Smite/)
    await tap(selector)
    await p.waitForSelector('.spellbook',{state:'hidden'})
  }
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await tap('#play')
  assert.match(await p.innerText('#lanePick'),/Clash Lane/)
  await tap('#loadoutPick')
  await save()
  await lane('jungle',/Smite/)
  await tap('#commonPick')
  if(process.env.CAPTURE){
    await p.locator(auto).waitFor()
    await p.screenshot({path:'.work/lane-default-'+width+'.png',animations:'disabled'})
  }
  await select('[data-common=flash]',true)
  assert.match(await p.innerText('#commonPick'),/Flash/)
  await p.reload()
  await tap('#play')
  await lane('jungle',/Flash/)

  // Canceling a reset leaves slot two intact. Saving it leaves slot one intact.
  await slot(2)
  await tap('[data-edit=spell]')
  await select('[data-common=execute]',true)
  await save()
  for(const cancel of [true,false]){
    assert.match(await p.innerText('#commonPick'),/Execute/)
    await tap('#loadoutPick')
    await tap('[data-edit=spell]')
    await select(auto,false)
    assert.match(await p.innerText('[data-edit=spell]'),/Smite/)
    if(cancel)await tap('.loadouts header [aria-label=Cancel]')
    else await save()
  }
  assert.match(await p.innerText('#commonPick'),/Smite/)
  await slot(1)
  await save()
  assert.match(await p.innerText('#commonPick'),/Flash/)
  await tap('#commonPick')
  await select(auto,false)
  assert.match(await p.innerText('#commonPick'),/Smite/)
  await lane('clash',/Flash/)
  await slot(2)
  assert.match(await p.innerText('[data-edit=spell]'),/Flash/)
  assert.deepEqual(errors,[])
  await p.close()
  console.log(width,height,'Lane defaults and explicit spell choices survive slot changes and reload')
}
async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[320,568],[740,320]])await check(browser,width,height)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
