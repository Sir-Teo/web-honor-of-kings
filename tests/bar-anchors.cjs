// Record any health bar that leaves its own hero. A bar may only move
// near the screen edge, where the whole level badge has to stay in view.
module.exports=body=>{
  const start='    const {u,width}=bar\n',end='return entries.reverse()'
  if(!body.includes(start)||!body.includes(end))throw Error('placeBars changed')
  return body.replace(start,'    bar.anchor=[bar.x,bar.y,bar.width]\n$&')
    .replace(end,`window.strays=entries.filter(b=>{
      const [x,y,width]=b.anchor
      const edge=x<width+4||x>screenWidth-width-4||y<90||y>(b.screenBottom??Infinity)-90
      return b.width!==width||!edge&&(b.x!==x||b.y!==y)
    }).map(b=>b.u.hero?.name??'hero')
    window.paintTime=t
    ;(window.strayed??=new Set());strays.forEach(name=>strayed.add(name))
    ${end}`)
}

// Observe final painted positions independently of input hit testing.
// Optional preview arguments have changed over time. Only the bar matters.
module.exports.observeBars=async page=>{
  await page.route('**/health.js',async route=>{
    const response=await route.fetch()
    const source=await response.text()
    const start=/function drawHealth\(ctx,b\b[^)]*\)\{/
    if(!start.test(source))throw Error('drawHealth changed')
    const body=source.replace(start,
      '$& (window.bars??=new Map()).set(b.u,{x:b.x,y:(b.compact?.y??b.y)+3,width:b.compact?186*b.compact.k:b.width});')
    await route.fulfill({response,body})
  })
}
