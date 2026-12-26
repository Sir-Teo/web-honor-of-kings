const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const sendTouch=require('./send-touch.cjs')

async function main(){
  const browser=await launchChrome({canvas:true})
  try{
    const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.waitForSelector('#description.more')
    await p.evaluate(()=>document.fonts.ready)
    const text=p.locator('#description p'),details=p.locator('#skillDetails')
    const send=await sendTouch(p),box=await text.boundingBox()
    const start=await details.boundingBox()
    const point=dy=>({id:1,x:box.x+box.width/2,y:box.y+box.height-5-dy})
    await send('touchStart',point(0))
    for(const dy of [15,36,60,100,160])await send('touchMove',point(dy))
    await send('touchEnd')
    await p.waitForSelector('#description:not(.more)')
    assert.ok(await text.evaluate(el=>el.scrollTop>0&&el.scrollTop+el.clientHeight>=el.scrollHeight-1))
    assert.deepEqual(await details.boundingBox(),start)
    await p.tap('#skillDetails')
    assert.match(await p.innerText('.rankScroll'),/Valiant Charge/)
    await p.tap('.skillPreview header button')
    await p.tap('.skills .passive')
    assert.equal(await text.evaluate(el=>el.scrollTop),0)
    assert.equal(await p.innerText('#skillDetails small'),'Passive')
    await p.tap('#commonPick')
    await p.tap('[data-common=intimidate]')

    // Rotate with a skill selected. Check the narrow role line, long skill
    // titles and the five-button row, and catch the footer covering a control.
    for(const [width,height] of [[320,568],[480,320],[540,405],[568,320],[740,320],[360,360],[560,560],[390,844],[1280,720]]){
      await p.setViewportSize({width,height})
      for(const name of ['Arthur','Hou Yi','Gao Changgong','Ying']){
        await p.tap('.roster button:has-text("'+name+'")')
        if(name==='Ying')await p.tap('.skills .passive')
        await p.waitForFunction(()=>{
          const el=document.querySelector('#description p')
          return el.parentElement.classList.contains('more')===(el.scrollHeight>el.clientHeight+1)
        })
        const issues=await p.evaluate(()=>{
          const body=document.querySelector('#description p'),issues=[]
          if(body.clientHeight<parseFloat(getComputedStyle(body).lineHeight)-1)issues.push('no full line')
          const bounds=el=>el.getBoundingClientRect()
          const header=[...document.querySelectorAll('.draft>header button')].filter(el=>el.offsetWidth)
          for(const el of header){
            const b=bounds(el)
            if(b.width<32||b.height<34||b.top<0||b.left<0||b.right>innerWidth+1)
              issues.push('header bounds '+(el.id||el.className))
            if(header.some(other=>other!==el&&Math.min(b.right,bounds(other).right)-Math.max(b.left,bounds(other).left)>1))
              issues.push('overlapping header buttons')
            if(!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
              issues.push('blocked header '+(el.id||el.className))
          }
          for(const el of document.querySelectorAll('#lanePick,.recordOpen,.team h3 button,.poseTools button')){
            if(el.offsetWidth&&bounds(el).height<24)issues.push('small touch target '+(el.id||el.className))
          }
          const team=bounds(document.querySelector('#teamView')),confirm=bounds(document.querySelector('.confirm button'))
          if(team.right>confirm.left&&team.bottom>confirm.top-4)issues.push('team view too close to confirm')
          const roster=bounds(document.querySelector('.roster'))
          for(const el of document.querySelectorAll('.draftSetup button')){
            const b=bounds(el),t=bounds(body)
            if(b.top<t.bottom&&b.bottom>t.top&&b.left<t.right&&b.right>t.left)issues.push('text overlaps '+el.id)
            if(b.top<roster.bottom&&b.bottom>roster.top&&b.left<roster.right)issues.push('roster overlaps '+el.id)
          }
          for(const el of document.querySelectorAll('#skillDetails,#description p,#lanePick,.skills button,.recordOpen,#teamView,.draftSetup button')){
            const {x,y,width,height}=el.getBoundingClientRect()
            if(el.matches('#skillDetails,#description p')&&el.scrollWidth>el.clientWidth+1)
              issues.push('text overflow')
            if(!el.contains(document.elementFromPoint(x+width/2,y+height/2)))
              issues.push(el.id||el.title||el.tagName)
          }
          return issues
        })
        assert.deepEqual(issues,[],width+'px '+name+': '+issues)
        if(process.env.CAPTURE&&name==='Arthur'){
          await p.waitForFunction(()=>document.querySelector('.stage').getAttribute('aria-busy')!=='true')
          await p.screenshot({path:'.work/draft-reading-'+width+'.png',animations:'disabled'})
        }
      }
      console.log(width,height,'skill descriptions and controls passed')
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
