const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[320,568,true],[568,320,true],[768,1024,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(8500)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.clock.install()
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const key=k=>p.keyboard.press(k)
      const press=s=>touch?p.tap(s):p.click(s)
      const edit=()=>touch?press('#bpEditBans'):key('b')
      const save=()=>touch?press('#wantSave'):key('Control+Enter')
      const choose=id=>press('[data-want="'+id+'"]')
      const read=()=>p.evaluate(()=>{
        const {banPresets,autoBan,wanted}=JSON.parse(localStorage.getItem('hok.preferences'))
        return [banPresets,autoBan,wanted]
      })
      const check=async name=>{
        await p.evaluate(()=>document.fonts.ready)
        const overflow=await p.evaluate(()=>{
          const els=document.querySelectorAll('.bpFooter,.bpFooter>*,.bpFooter button,dialog,.wantPicker,.wantPicker>*,.wantPicker button')
          return [...els].filter(el=>{
            if(!el.offsetWidth)return false
            const r=el.getBoundingClientRect()
            return r.left<-.5||r.right>innerWidth+.5||el.scrollWidth>el.clientWidth+1||
              !el.matches('.wantGrid,.wantGrid button')&&(el.scrollHeight>el.clientHeight+1||r.bottom>innerHeight+.5)
          }).map(el=>[el.id||el.className,el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight])
        })
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/ban-presets-')+name+width+'.jpg'})
        assert.deepEqual(overflow,[],JSON.stringify({width,name,overflow}))
      }
      const firstBan=()=>p.getAttribute('[data-side="0"] .bpBans span','title')
      const start=async()=>{
        await press('#banPick')
        await press('[data-side="0"] [data-seat="0"]')
      }
      await p.evaluate(()=>localStorage.setItem('hok.preferences',JSON.stringify({wanted:[166,142]})))
      await p.reload()
      await start()
      await edit()
      await choose(166)
      await choose(142)
      await press('.banPicker [aria-label="Jungle"]')
      await choose(153)
      await press('#banTimeout')
      await check('editor')
      await save()
      const expected=[[166,142,153],true,[166,142]]
      assert.deepEqual(await read(),expected)
      await p.reload()
      await start()
      await edit()
      assert.ok(await p.isChecked('#banTimeout'))
      await press('[aria-label="Remove Arthur"]')
      await press('#banCancel')
      assert.deepEqual(await read(),expected)
      await press('#bpConfirm')
      await check('bans')
      assert.match(await p.textContent('#bpChoice small'),/Gao Changgong/)
      assert.ok(await p.isDisabled('.banShortcut[aria-keyshortcuts="Q"]'))
      assert.ok(await p.isDisabled('#bpConfirm'))
      await press('#bpFind')
      await p.fill('#bpQuery','daji')
      assert.ok(!await p.isVisible('#bpBanList'))
      await p.clock.fastForward(20001)
      assert.equal(await firstBan(),'Gao Changgong banned')
      assert.ok(!await p.isVisible('#bpBanList'))
      await press('#bpExit')
      await start()
      await press('#bpConfirm')
      if(touch)await press('.banShortcut[aria-keyshortcuts="W"]')
      else await key('w')
      assert.equal(await p.textContent('#bpChoice b'),'Angela')
      assert.ok(!await p.isVisible('.banShortcut.automatic'))
      if(touch)await press('#bpConfirm')
      else await p.clock.fastForward(20001)
      assert.equal(await firstBan(),'Angela banned')
      await press('#bpExit')
      await start()
      await edit()
      for(const name of ['Angela','Arthur','Gao Changgong'])await press('[aria-label="Remove '+name+'"]')
      await save()
      assert.deepEqual(await read(),[[],false,[166,142]])
      await press('#bpConfirm')
      assert.ok(!await p.isVisible('#bpBanList'))
      assert.deepEqual(errors,[])
      console.log(width,'preset persistence, conflicts, auto ban, manual override, clear passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
