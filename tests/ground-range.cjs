// Verify the placement distances in the actual bundled hero library and draft.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const slots=[
  ['Lu Bu',3,12],['Hou Yi',2,10],['Xiao Qiao',2,8],['Lian Po',3,5],
  ['Luban No.7',1,9],['Garuda',1,9],['Wang Zhaojun',1,8.5]
]

async function check(browser,width,height){
  const hasTouch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(12000)
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  const press=s=>hasTouch?p.tap(s):p.click(s)
  await press(hasTouch?'#play':'#heroes')
  const panel=p.locator('.skillPreview')
  for(const [name,slot,reach] of slots){
    await press('.roster button:has-text("'+name+'")')
    await press('.skills button:nth-child('+slot+')')
    await press('#skillDetails')
    for(const extra of name==='Wang Zhaojun'?[null,'Frigid Prison','Winter Is Here']:[null]){
      if(extra)await press('.skillPreview nav [aria-label="'+extra+'"]')
      const text=await panel.innerText()
      assert.ok(text.includes(reach+' units'),name+' '+text)
      assert.ok(await panel.evaluate(el=>{
        const rect=el.getBoundingClientRect()
        return rect.left>=-1&&rect.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1
      }),name+' panel too wide')
    }
    if(process.env.CAPTURE&&name==='Lu Bu')
      await p.screenshot({path:'.work/ground-range-'+width+'-'+process.env.WEBKIT+'.png'})
    if(name==='Lu Bu'){
      await press('.skillPreview nav [aria-label="Souleater"]')
      assert.match(await panel.innerText(),/square ahead.*4\.1s shield/)
    }
    if(name==='Lian Po'){
      await press('.skillPreview nav [aria-label="Magma Slam"]')
      if(await panel.locator('label input').isChecked())await press('.skillPreview label')
      const rows=panel.locator('.rankScroll tbody td:last-child')
      assert.equal(await rows.first().textContent(),'360 shield · 649 center damage')
      assert.equal(await rows.last().textContent(),'720 shield · 1294 center damage')
      assert.ok(await panel.locator('.rankScroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/magma-ranks-'+width+'-'+process.env.WEBKIT+'.png'})
    }
    await press('.skillPreview header button')
  }
  assert.deepEqual(errors,[])
  console.log(width,height,'Nine ground placement ranges passed')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    await check(browser,320,568)
    await check(browser,1280,720)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
