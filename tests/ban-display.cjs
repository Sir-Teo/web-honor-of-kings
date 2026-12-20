const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,mode] of [[1280,720,'auto'],[740,320,'tap'],[320,568,'enter'],[390,844,'leave'],[568,320,'reduced']]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
        reducedMotion:mode==='reduced'?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.url())})
      p.setDefaultTimeout(8500)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#banPick')
      await press('[data-side="0"] [data-seat="0"]')
      await press('#bpConfirm')
      await press('#bpGrid button:enabled')
      await press('#bpConfirm')
      assert.equal(await p.getAttribute('main','data-turn'),'player')
      if(mode==='reduced'){
        assert.equal(await p.locator('.banRecap').count(),0)
      }else{
        await p.waitForSelector('.banRecap')
        await p.waitForTimeout(650)
        assert.ok(await p.isHidden('#bpTurn'))
        assert.equal(await p.textContent('#bpConfirm'),'Continue')
        const check=await p.evaluate(()=>{
          const panel=document.querySelector('.banRecap')
          const rows=[...panel.querySelectorAll('.banRow')]
          const faces=[...panel.querySelectorAll('.banFace')]
          const seats=[...document.querySelectorAll('[data-side]')].reverse()
          return {
            names:faces.map(f=>f.textContent.trim()),
            expected:seats.flatMap(s=>[...s.querySelectorAll('.bpBans span')].map(b=>b.title.replace(/ banned$/,''))),
            colors:rows.every((r,i)=>r.dataset.color===seats[i].dataset.color),
            fits:faces.every(f=>{
              const r=f.getBoundingClientRect()
              const b=panel.getBoundingClientRect()
              return r.top>=b.top&&r.bottom<=b.bottom&&r.left>=b.left&&r.right<=b.right&&f.scrollWidth<=f.clientWidth+1
            }),
            ready:[...panel.querySelectorAll('img')].every(i=>i.naturalWidth>0),
            inert:document.querySelector('.bpCenter').inert
          }
        })
        assert.equal(check.names.length,6)
        assert.deepEqual(check.names,check.expected)
        assert.ok(check.fits&&check.ready&&check.inert&&check.colors,JSON.stringify(check))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/ban-display-'+width+'.jpg'})
        if(mode==='tap')await press('.banRecap')
        if(mode==='enter')await p.keyboard.press('Enter')
        if(mode==='leave'){
          await press('#bpExit')
          await p.waitForTimeout(1600)
          await p.waitForSelector('.lobby #play')
          assert.deepEqual(errors,[])
          await p.close()
          continue
        }
        await p.waitForSelector('.banRecap',{state:'detached'})
      }
      await p.waitForSelector('#bpTurn')
      assert.equal(await p.textContent('#bpTurn'),'30')
      assert.equal(await p.textContent('#bpConfirm'),'Lock in')
      assert.equal(await p.getAttribute('.bpSlot.me','data-pick'),'')
      assert.equal(await p.locator('.bpCenter').evaluate(el=>el.inert),false)
      assert.deepEqual(errors,[])
      console.log(width,mode,'six bans, full pick time and no automatic lock passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
