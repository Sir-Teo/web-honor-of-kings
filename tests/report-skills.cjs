const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(6000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const key=k=>p.keyboard.press(k)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'report-'+name+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const count=await p.evaluate(async()=>{
        const {heroes}=await import('./heroes.js')
        const {heroReport}=await import('./hero-report.js')
        const {levelUnit}=await import('./skill-preview.js')
        const units=heroes.map(h=>({...levelUnit(h,{},8,4,h.lane==='Jungle'?'smite':'flash'),
          kills:0,deaths:0,assists:0,team:1,structureDamage:0,healing:0,damage:0,taken:0,gold:0}))
        const mage=units.find(u=>u.hero.id===142),gao=units.find(u=>u.hero.id===153)
        const legacy={...gao,ranks:undefined,common:undefined,arcana:undefined}
        const g={heroes:[mage,gao,legacy,...units],score:[0,0],settings:{keyboard:'azerty'}}
        heroReport(g,mage)
        return units.length
      })
      await press('.heroReport nav button:nth-child(3)')
      await p.evaluate(()=>document.fonts.ready)
      const panel='.heroReport .abilityList'
      const check=async()=>{
        const fit=await p.evaluate(()=>{
          const d=document.querySelector('.heroReport'),el=d.querySelector('.abilityList')
          const r=d.getBoundingClientRect()
          return [d,el,...el.querySelectorAll('table,.reportAbilities,.reportSkill,.reportArcana')].every(x=>x.scrollWidth<=x.clientWidth+1)&&r.top>=0&&r.bottom<=innerHeight+1
        })
        assert.ok(fit,'fits '+width)
      }
      assert.match(await p.innerText(panel),/40 MP/)
      await capture('base')
      const selector=i=>'.reportSkill[aria-controls="reportRanks'+i+'"]'
      const open=async(i,k)=>hasTouch?press(selector(i)):key(k)
      const next=()=>hasTouch?press('[aria-label="Next hero"]'):key('ArrowRight')
      await open(0,'a')
      await p.waitForSelector('#reportRanks0 table')
      assert.equal(await p.locator('#reportRanks0 tbody tr').count(),6)
      assert.equal(await p.locator('#reportRanks0 [aria-current]').count(),1)
      await check()
      await capture('ranks')
      await open(1,'e')
      assert.deepEqual(await p.locator('#reportRanks1 .rankMana').allTextContents(),['60 MP','70 MP','80 MP','90 MP','100 MP','110 MP'])
      const price=await p.innerText('#reportRanks1 [aria-current] .rankMana')
      assert.ok((await p.innerText(selector(1))).includes(price))
      await check()
      await open(2,'r')
      assert.equal(await p.locator('.reportAbilities table:visible').count(),1)
      assert.equal(await p.locator('#reportRanks2 tbody tr').count(),3)
      if(!hasTouch){
        await key('Escape')
        assert.equal(await p.locator('.heroReport[open]').count(),1)
        assert.equal(await p.locator('.reportAbilities table:visible').count(),0)
        await key('e')
      }
      await next()
      assert.equal(await p.locator('.reportAbilities table:visible').count(),0)
      assert.match(await p.innerText(panel),/Smite Aura/)
      await open(3,'t')
      assert.match(await p.innerText('#reportRanks3 [aria-current]'),/24s/)
      await check()
      await next()
      assert.match(await p.innerText(panel),/Rank unknown/)
      assert.doesNotMatch(await p.innerText(panel),/Smite|NaN|undefined/)
      assert.equal(await p.locator('.reportAbilities [aria-current]').count(),0)
      const errorsInRoster=await p.evaluate(count=>{
        const d=document.querySelector('.heroReport'),list=d.querySelector('.abilityList'),issues=[]
        for(let i=0;i<count;i++){
          d.querySelector('[aria-label="Next hero"]').click()
          for(const b of list.querySelectorAll('button')){
            b.click()
            const t=b.nextElementSibling
            if(list.scrollWidth>list.clientWidth+1||t.scrollWidth>t.clientWidth+1||
               !t.querySelector('[aria-current]')||/NaN|undefined|Infinity/.test(list.innerText))issues.push(b.innerText)
          }
        }
        return issues
      },count)
      assert.deepEqual(errorsInRoster,[])
      await press('.heroReport nav button:text-is("Stats")')
      await capture('stats')
      await next()
      assert.equal(await p.locator('.matchAttributes tbody tr').count(),20)
      assert.deepEqual(await p.evaluate(count=>{
        const d=document.querySelector('.heroReport'),issues=[]
        for(let i=0;i<count+3;i++){
          d.querySelector('[aria-label="Next hero"]').click()
          for(const el of d.querySelectorAll('nav,.matchAttributes,.matchAttributes>div')){
            if(el.scrollWidth>el.clientWidth+1||/NaN|undefined/.test(el.innerText))issues.push(d.querySelector('header b').innerText)
          }
        }
        return issues
      },count),[])
      await press('[aria-label="Close hero report"]')
      await p.waitForSelector('.heroReport',{state:'detached'})
      assert.deepEqual(errors,[])
      console.log(width,'hero reports, rank comparisons, touch and keyboard OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
