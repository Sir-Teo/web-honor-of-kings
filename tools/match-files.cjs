// Record the files that matches request before play starts, so hero selection
// can download them early. Run after adding or renaming match assets, with
// node server.js listening. Writes web/assets/match-files-<quality>.json.
const {writeFileSync}=require('node:fs')
const {join}=require('node:path')
const {launchChrome}=require('../tests/launch-browser.cjs')

const origin=process.argv[2]||'http://127.0.0.1:4180/'
const matches=10

// A fixed shuffle gives every hero a distinct set of matches.
function lineups(ids){
  let seed=7
  const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  return Array.from({length:matches},()=>{
    const bag=[...ids]
    for(let i=bag.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]
    }
    return [bag.slice(0,5),bag.slice(5,10)]
  })
}

async function record(browser,quality,teams){
  const page=await browser.newPage({viewport:{width:640,height:360}})
  await page.addInitScript(quality=>{
    localStorage.setItem('hok.preferences',JSON.stringify({quality}))
    // The list of downloads does not depend on what gets drawn.
    for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
      WebGL2RenderingContext.prototype[name]=()=>{}
  },quality)
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      JSON.stringify(teams)+'.map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  await page.goto(origin)
  await page.click('#play')
  await page.locator('.stage[aria-busy=false] canvas').waitFor({timeout:60000})
  const files=new Map()
  page.on('requestfinished',async request=>{
    const path=request.url().replace(origin,'')
    // The static build bundles the scripts and lists them in its page.
    if(!path.startsWith('assets/')||path.endsWith('.js')||path.includes('?'))return
    files.set(path.slice(7),{clip:/hok-motion/.test(request.headers().accept||''),size:0})
    const sizes=await request.sizes().catch(()=>null)
    if(sizes)files.get(path.slice(7)).size=sizes.responseBodySize
  })
  await page.click('.confirm button')
  await page.waitForSelector('.loading',{state:'attached'})
  await page.waitForFunction(()=>!document.querySelector('.loading'),undefined,{timeout:90000})
  await page.close()
  return files
}

// Large files first. A short hero selection then saves the most time.
function list(paths,info){
  const sorted=[...paths].sort((a,b)=>info.get(b).size-info.get(a).size||(a<b?-1:1))
  return {files:sorted.filter(path=>!info.get(path).clip),clips:sorted.filter(path=>info.get(path).clip)}
}

async function run(){
  const {heroes}=await import('../web/heroes.js')
  const ids=heroes.map(h=>h.id),teams=lineups(ids)
  const browser=await launchChrome()
  try{
    for(const quality of ['eco','standard','high']){
      const runs=[]
      for(let i=0;i<matches;i+=2)
        runs.push(...await Promise.all(teams.slice(i,i+2).map(pair=>record(browser,quality,pair))))
      const info=new Map(runs.flatMap(files=>[...files]))
      const seen=path=>runs.map(files=>Number(files.has(path))).join('')
      const present=id=>teams.map(pair=>Number(pair.flat().includes(id))).join('')
      const every='1'.repeat(matches)
      const result={shared:list([...info.keys()].filter(path=>seen(path)===every),info),heroes:{}}
      for(const id of ids)
        result.heroes[id]=list([...info.keys()].filter(path=>seen(path)===present(id)),info)
      const file=join(__dirname,'../web/assets/match-files-'+quality+'.json')
      writeFileSync(file,JSON.stringify(result)+'\n')
      const named=Object.values(result.heroes).reduce((sum,h)=>sum+h.files.length+h.clips.length,0)
      console.log(quality,{shared:result.shared.files.length+result.shared.clips.length,heroes:named,total:info.size})
    }
  }finally{await browser.close()}
}

run().catch(error=>{
  console.error(error)
  process.exitCode=1
})
