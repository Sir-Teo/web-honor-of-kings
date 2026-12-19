const {chromium,webkit}=require('playwright')

module.exports=()=>process.env.WEBKIT==='1'
  ?webkit.launch({executablePath:process.env.WEBKIT_EXECUTABLE_PATH})
  :chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
