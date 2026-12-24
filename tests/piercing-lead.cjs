const launch=require('./launch-browser.cjs')
const check=require('./piercing-aim.cjs')

;(async()=>{
  const browser=await launch()
  try{
    for(const [width,height,oak] of [[1280,720,true],[1280,720,false],[320,568,true],[568,320,false],[390,844,false],[844,390,true]])
      await check(browser,width,height,oak,true)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
