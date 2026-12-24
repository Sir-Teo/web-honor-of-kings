// Keep large binary tracks out of the synchronous match history. A denied
// database or exhausted disk quota must never interrupt the results screen.
const recent=new Map()

function access(mode,request){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('hok.map-replays',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('tracks')
    open.onerror=open.onblocked=()=>reject()
    open.onsuccess=()=>{
      const db=open.result
      try{
        const tx=db.transaction('tracks',mode)
        tx.onabort=()=>reject(tx.error)
        const result=request(tx.objectStore('tracks'))
        tx.oncomplete=()=>resolve(result.result)
      }catch(error){reject(error)}
      finally{db.close()}
    }
  })
}

export function saveReplay(key,track,limit){
  recent.set(key,track)
  if(recent.size>2)recent.delete(recent.keys().next().value)
  return store(key,track,limit)
}

async function store(key,track,limit){
  // A full disk rolls the whole write back, including its own pruning.
  // Give up the oldest replay each time until the new one fits.
  for(;;){
    try{return void await write(key,track,limit)}
    catch(error){
      if(error?.name!=='QuotaExceededError'||!await dropOldest().catch(()=>false))return
    }
  }
}

async function dropOldest(){
  const [oldest]=await access('readonly',store=>store.getAllKeys())
  if(oldest==null)return false
  await access('readwrite',store=>store.delete(oldest))
  return true
}

function write(key,track,limit){
  return access('readwrite',store=>{
    const write=store.put(track,key)
    const keys=store.getAllKeys()
    keys.onsuccess=()=>{
      for(const id of keys.result.slice(0,-limit))store.delete(id)
    }
    return write
  })
}

export async function loadReplay(key){
  return recent.get(key)??access('readonly',store=>store.get(key)).catch(()=>null)
}
