// Sample a fixed attack volume once per tick, including its first
// contact even if a coarse simulation step crosses the whole window.
export function contactField(g,u,center,radius,until,accept,apply,field){
  // The pending callback and its rescans expose one visit history to
  // warnings. Expiring the last callback retires the preview as well.
  const touched=field?.seen??new Set()
  if(field)rescan.field=field
  function scan(){
    for(const e of g.enemies(u,radius+1e-8,center)){
      if(touched.has(e)||!accept(e))continue
      touched.add(e)
      apply(e)
    }
    if(g.time<until)g.later(u,0,rescan)
  }
  function rescan(){
    if(g.time+1e-8<until)scan()
  }
  scan()
}
