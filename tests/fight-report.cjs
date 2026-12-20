const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[390,844],[740,320],[320,568],[568,320],[844,390]]){
      const touch=width<1000
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
      page.setDefaultTimeout(8000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?page.tap(s):page.click(s)
      const key=s=>page.keyboard.press(s)
      const amount=()=>page.locator('.fightRow.own b').innerText()
      const field=name=>page.locator('.fightPanel [name="'+name+'"]')
      const capture=async label=>{
        if(process.env.CAPTURE)await page.screenshot({path:'.work/'+(process.env.WEBKIT?'wk':'chrome')+'-fight-'+label+width+'.jpg'})
      }
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {restore}=await import('./kits.js')
        Match.prototype.tick=function(){
          if(window.match)return
          window.match=this
          const [p,a,b,c,d,f,h,i,j,k]=this.heroes
          for(const hero of this.heroes)hero.shield=0
          this.time=42.4
          this.hurt(p,h,123,false,true)
          this.time=118.6
          this.hurt(p,f,1e6,false,true)
          this.time=125
          this.hurt(h,p,311,false,true)
          this.hurt(i,p,101,false,true)
          this.hurt(j,a,502,false,true)
          this.hurt(k,b,792,false,true)
          this.hurt(p,h,601,false,true)
          this.hurt(a,h,400,false,true)
          this.hurt(b,k,135,false,true)
          this.hurt(c,j,370,false,true)
          this.hurt(d,i,122,false,true)
          const before=a.hp
          restore(this,a,193,p)
          window.restored=Math.floor(a.hp-before)
          this.time=136.6
        }
      })
      await press('.confirm button')
      await page.waitForSelector('#score b')
      if(touch){await press('#score');await press('[data-panel="3"]');await press('.combatTabs>button:nth-child(2)')}
      else{await key('Tab');await page.waitForSelector('.results');await key('4');await key('t')}
      await page.waitForSelector('.fightRow')
      assert.equal(await amount(),'601')
      assert.equal(await page.locator('.fightRow').count(),10)
      assert.equal(await page.innerText('.fightTotals small'),'02:02 – 02:16')
      await page.evaluate(async()=>{
        await document.fonts.ready
        await Promise.all(['blue','red','head','bar','box','fold','check','track'].map(key=>{
          const image=new Image()
          image.src='assets/fight-'+key+'.png'
          return image.decode()
        }))
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      })
      await capture('view')
      assert.ok(await page.evaluate(()=>{
        const top=document.querySelector('.fightTotals').getBoundingClientRect().bottom
        const bottom=document.querySelector('.fightPanel form').getBoundingClientRect().top
        return [...document.querySelectorAll('.fightRow')].every(row=>{
          const box=row.getBoundingClientRect()
          return box.top>=top-1&&box.bottom<=bottom+1
        })
      }),'All ten rows fit between the totals and time controls at '+width)
      assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.report,.combatTabs,.fightPanel,.fightRange,.fightMetrics,.fightRow,.fightRow span,.fightRow b')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.textContent)),[])
      await press('.fightMetrics label:nth-child(3)')
      assert.equal(await amount(),String(await page.evaluate(()=>restored)))
      await press('.fightMetrics label:nth-child(2)')
      assert.equal(await amount(),'412')
      await press('.fightMetrics label:first-child')
      await page.selectOption('.fightTools select','0')
      assert.equal(await page.innerText('.fightTotals small'),'01:48 – 02:02')
      const kill=Number((await amount()).replaceAll(',',''))
      assert.ok(kill>601)
      await page.selectOption('.fightTools select','all')
      assert.equal(Number((await amount()).replaceAll(',','')),kill+724)
      await field('endSec').focus()
      await key('s')
      assert.equal(await field('endSec').inputValue(),'s')
      await field('endSec').fill('17')
      await press('.fightPanel button[type=submit]')
      assert.match(await page.innerText('.fightPanel [role=alert]'),/02:16/)
      await field('endSec').fill('16')
      await field('startMin').fill('02')
      await field('startSec').fill('17')
      await press('.fightPanel button[type=submit]')
      assert.match(await page.innerText('.fightPanel [role=alert]'),/Start/)
      await field('startSec').fill('61')
      await press('.fightPanel button[type=submit]')
      assert.match(await page.innerText('.fightPanel [role=alert]'),/Seconds/)
      for(const [name,value] of [['startMin','0'],['startSec','42'],['endMin','0'],['endSec','42']]){
        await field(name).focus()
        await page.keyboard.type(value)
      }
      await key('Enter')
      assert.equal(await amount(),'123')
      assert.equal(await page.innerText('.fightTotals small'),'00:42 – 00:42')
      await press('.fightTools button')
      assert.ok(await page.isHidden('.fightPanel form'))
      await press('.combatTabs>button:first-child')
      assert.equal(await page.locator('.combat-log li').count(),1)
      await capture('log')
      await press('.combatTabs>button:nth-child(2)')
      assert.equal(await amount(),'123')
      await press('.combatTabs>button:first-child')
      if(touch)await press('.combat-log time')
      else{
        await page.focus('.combatTabs>button:first-child')
        await key('ArrowDown')
        assert.equal(await page.getAttribute(':focus','data-fight'),'0')
        await key('Enter')
      }
      assert.equal(await page.innerText('.fightTotals small'),'01:48 – 02:02')
      assert.equal(Number((await amount()).replaceAll(',','')),kill)
      assert.equal(await page.inputValue('.fightTools select'),'0')
      if(!touch){
        await key('t')
        assert.ok(await page.isVisible('.combat-log'))
      }
      await press('#resume')
      await page.waitForSelector('.results',{state:'hidden'})
      await page.evaluate(()=>{
        const last=match.combatLog[0]
        match.combatLog=Array.from({length:24},(_,i)=>({...last,at:last.at-23+i}))
      })
      await press('#score')
      await press('[data-panel="3"]')
      const stamp='[data-fight="10"]'
      const offset=await page.locator(stamp).evaluate(button=>{
        button.scrollIntoView({block:'center'})
        return button.closest('.report').scrollTop
      })
      assert.ok(offset>0)
      await press(stamp)
      assert.equal(await page.innerText('.fightTotals small'),'01:38 – 01:52')
      await press('.combatTabs>button:first-child')
      assert.ok(Math.abs(await page.locator('.report').evaluate(el=>el.scrollTop)-offset)<2)
      await press('#resume')
      assert.deepEqual(errors,[])
      console.log(width,'team fights, totals, time filters, defeat, collapse and resume passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
