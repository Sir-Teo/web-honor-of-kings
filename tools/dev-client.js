// Keep the original stylesheet in the cascade until its replacement loads.
const pending=new WeakMap()
function refreshStyle(link,revision){
  const url=new URL(link.href)
  url.searchParams.set('update',revision)
  pending.get(link)?.remove()
  const next=link.cloneNode()
  next.dataset.pending=''
  pending.set(link,next)
  next.href=url.href
  next.onload=()=>{
    if(pending.get(link)!==next)return
    delete next.dataset.pending
    pending.delete(link)
    link.remove()
  }
  next.onerror=()=>{next.remove();console.warn('Could not refresh',url.pathname)}
  link.after(next)
}

let current
const events=new EventSource('/__dev/events')
events.onmessage=event=>{
  const {revision,files}=JSON.parse(event.data)
  const previous=current
  current=revision
  if(previous===undefined||previous===revision)return
  // A reconnect after a save can miss the file list. Reload once to
  // pick up the latest module graph, even after a failed import.
  if(!files.length||files.some(file=>!file.endsWith('.css'))){
    location.reload()
    return
  }
  for(const link of document.querySelectorAll('link[rel="stylesheet"]:not([data-pending])')){
    if(files.includes(new URL(link.href).pathname))refreshStyle(link,revision)
  }
}

async function openPreview(){
  const query=new URLSearchParams(location.search)
  if(!query.has('hero'))return import('/main.js')
  const {heroes}=await import('/heroes.js')
  function find(value){
    const key=value.trim().toLowerCase()
    const hero=heroes.find(h=>String(h.id)===key||h.name.toLowerCase()===key)
    if(!hero)throw Error('Unknown hero “'+value+'”. Choose '+heroes.map(h=>h.name+' ('+h.id+')').join(', '))
    return hero
  }
  const pick=find(query.get('hero'))
  const opponent=query.has('opponent')?find(query.get('opponent')):heroes.find(h=>h!==pick)
  // Reapply the same training controls after each code edit.
  const options=['max','gold','guard','unlimited']
  const commands=['player','enemy'].map(side=>{
    const list=new Set((query.get(side)||'').split(',').map(s=>s.trim()).filter(Boolean))
    for(const key of list)if(!options.includes(key))throw Error('Unknown '+side+' option “'+key+'”. Choose '+options.join(', '))
    return list
  })
  document.title=pick.name+' vs '+opponent.name+' · Practice'
  const [{root,dialog},{start},{spellFor},{settings},{practiceCommand}]=await Promise.all([
    import('/shell.js'),import('/battle.js'),import('/loadouts.js'),import('/settings.js'),import('/practice.js')
  ])
  const leave=()=>location.assign('/')
  const game=await start(root,dialog,pick,leave,spellFor(pick,settings),heroes,leave,{},settings.difficulty,{},opponent)
  if(!game)return
  for(const [i,list] of commands.entries()){
    for(const key of list)practiceCommand(game,game.heroes[i],key)
  }
}

openPreview().catch(error=>{
  console.error(error)
  const panel=document.createElement('pre')
  panel.style.cssText='position:fixed;inset:1rem;overflow:auto;white-space:pre-wrap;background:#081327;color:white;padding:1rem'
  panel.textContent=error.message
  document.body.append(panel)
})
