// Exercise the published bundle without instrumenting the match.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('#commonPick')
    await press('[data-common="heal"]')
    await press('.confirm button')
    await p.waitForSelector('#score time')
    const button=p.locator('#common')
    const hold=await skillGesture(p,button,touch)
    if(touch)await hold.down()
    else await p.keyboard.down('g')
    const covered='#allies .teammate[data-coverage=Heal]'
    await p.waitForSelector(covered)
    const rows=await p.locator(covered).evaluateAll(buttons=>buttons.map(b=>({
      label:b.getAttribute('aria-description'),gain:b.querySelector('.allyGain').textContent,
      outline:getComputedStyle(b.querySelector('.allyRing'),'::after').boxShadow,
      width:b.querySelector('.allyTrack i').getBoundingClientRect().width
    })))
    assert.ok(rows.length)
    for(const row of rows){
      assert.match(row.label,/^Heal in range · \+\d+ HP$/)
      assert.match(row.gain,/^\+\d+$/)
      assert.notEqual(row.outline,'none')
      assert.ok(row.width>0)
    }
    if(process.env.CAPTURE)await p.screenshot({path:'.work/ally-coverage-'+width+'.jpg'})
    if(touch)await hold.up()
    else{
      await p.keyboard.press('Escape')
      await p.keyboard.up('g')
    }
    await p.waitForSelector(covered,{state:'detached'})
    assert.equal(await p.locator('.teammate[aria-description]').count(),0)
    assert.deepEqual(errors,[])
    console.log(width,height,'full-health coverage and',touch?'release':'cancellation','passed')
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[320,568],[740,320]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
