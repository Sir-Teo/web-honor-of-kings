const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[320,568,true],[568,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(7500)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const key=s=>p.keyboard.press(s)
      const open=()=>touch?press('#bpEditWanted'):key('p')
      const confirm=()=>touch?press('#wantSave'):key('Control+Enter')
      const cancel=()=>touch?press('.wantPicker header button'):key('Escape')
      const slot=i=>touch?press('.wantSlot[aria-keyshortcuts="'+i+'"]'):key(String(i))
      const choose=id=>press('[data-want="'+id+'"]')
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences'))?.wanted)
      const shortcut=i=>'.wantShortcut[aria-keyshortcuts="'+'QWE'[i]+'"]'
      const use=i=>touch?press(shortcut(i)):key('qwe'[i])
      const names=()=>p.locator('.wantShortcut').evaluateAll(buttons=>buttons.map(b=>b.getAttribute('aria-label')))
      async function fit(){
        await p.evaluate(()=>document.fonts.ready)
        await p.locator('.wantPicker img,.wantShortcut img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())))
        const overflow=await p.evaluate(()=>{
          const all=document.querySelectorAll('dialog,.wantPicker,.wantPicker>*,.wantPicker button,.bpFooter,#bpWanted,#bpChoice,#bpKeys,.bpFooter button')
          return [...all].filter(el=>{
            if(!el.offsetWidth)return false
            const r=el.getBoundingClientRect()
            return r.left<-.1||r.right>innerWidth+.2||el.scrollWidth>el.clientWidth+1||
              !el.matches('.wantGrid,.wantGrid button')&&(el.scrollHeight>el.clientHeight+1||r.bottom>innerHeight+.3)
          }).map(el=>[el.id||el.className,el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight])
        })
        assert.deepEqual(overflow,[],JSON.stringify(overflow))
      }
      const shot=async n=>{
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/wanted-')+n+width+'.jpg'})
      }
      const start=async()=>{
        await p.evaluate(async()=>{
          const {BanPick}=await import('./ban-pick.js'),{heroes}=await import('./heroes.js')
          const reset=BanPick.prototype.resetPositions
          BanPick.prototype.resetPositions=function(){this.pools=[heroes,heroes];reset.call(this)}
        })
        await press('#banPick')
        await p.waitForSelector('#bpEditWanted')
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {recordMatch}=await import('./history.js')
        for(const id of [169,153,166,153,166,166]){
          const g=new Match(heroes.find(h=>h.id===id))
          g.winner=0
          g.time=300
          recordMatch(g)
        }
      })
      await start()
      assert.deepEqual(await names(),['Arthur','Gao Changgong','Hou Yi'])
      await open()
      assert.equal(await p.getAttribute('#wantAuto','aria-pressed'),'true')
      assert.equal(await p.locator('.wantGrid .proficiency').count(),3)
      await fit()
      await shot('auto')
      await press('[aria-label="Remove Gao Changgong"]')
      await cancel()
      assert.deepEqual(await names(),['Arthur','Gao Changgong','Hou Yi'])
      await open()
      await press('.wantPicker [aria-label="Clash Lane"]')
      assert.equal(await p.locator('[data-want]:visible').count(),5)
      await slot(2)
      if(touch)await choose(123)
      else{
        await key('ArrowRight')
        await key('ArrowRight')
        assert.equal(await p.getAttribute(':focus','data-want'),'123')
        await key('Enter')
      }
      await slot(1)
      await choose(123)
      assert.equal(await p.innerText('[data-want="123"] strong'),'1')
      await slot(1)
      await choose(166)
      await slot(3)
      await choose(117)
      await fit()
      await confirm()
      assert.deepEqual(await saved(),[166,123,117])
      await use(1)
      assert.equal(await p.textContent('#bpChoice b'),'Lu Bu')
      await p.reload()
      await start()
      assert.deepEqual(await names(),['Arthur','Lu Bu','Wuyan'])
      await fit()
      await shot('bar')
      await press('[data-side="0"] [data-seat="0"]')
      await press('#bpConfirm')
      assert.ok(!await p.isVisible('#bpWanted'))
      await press('[data-hero="169"]')
      await press('#bpConfirm')
      assert.equal(await p.getAttribute('main','data-turn'),'player')
      assert.ok(await p.isDisabled(shortcut(0)))
      assert.equal(await p.textContent('#bpChoice b'),'Lu Bu')
      await fit()
      await shot('pick')
      await use(2)
      assert.equal(await p.textContent('#bpChoice b'),'Wuyan')
      await press('#bpConfirm')
      assert.equal(await p.getAttribute('.bpSlot.me','data-pick'),'117')
      assert.ok(!await p.isVisible('#bpWanted'))
      await press('#bpExit')
      await press('#banPick')
      await open()
      await press('#wantAuto')
      await confirm()
      assert.deepEqual(await saved(),[])
      assert.deepEqual(await names(),['Arthur','Gao Changgong','Hou Yi'])
      assert.deepEqual(errors,[])
      console.log(width,'auto, edit, cancel, swap, persistence, ban fallback and lock passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
