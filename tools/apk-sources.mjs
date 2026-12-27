// Action files nest source records in objects and arrays. Control files
// also use flat key-to-hash maps. Keep each occurrence for conflict checks.
import {readdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const assets=new URL('../web/assets/',import.meta.url)

export async function moduleSources(){
  const records={}
  for(const file of readdirSync(assets).filter(name=>name.endsWith('.js'))){
    const module=await import(new URL(file,assets))
    collectSources(records,file,module)
  }
  return records
}

export function collectSources(records,file,module){
  for(const [name,data] of Object.entries(module)){
    if(name.endsWith('Sources'))visit(file+'#'+name,data)
    else if(data&&Object.hasOwn(data,'sources'))visit(file+'#'+name,data.sources)
  }

  function add(path,source){
    // A dotted key can otherwise overwrite a nested path with the same name.
    if(Object.hasOwn(records,path))throw Error('Duplicate APK source path: '+path)
    records[path]=source
  }

  function visit(path,entry){
    if(!entry||typeof entry!=='object'||!Object.keys(entry).length)throw Error('Invalid APK sources in '+path)
    if('key' in entry||'sha256' in entry||'package' in entry){
      // A leaf ends traversal. Do not silently skip other sources beside its hash.
      for(const field of Object.keys(entry))if(!['key','sha256','package'].includes(field))
        throw Error('Unexpected APK source field '+field+' in '+path)
      add(path,entry)
      return
    }
    for(const [key,value] of Object.entries(entry)){
      const name=path+'.'+key
      if(typeof value==='string'){
        // joystick.py and battle_info.py also read the English string table.
        const english=key==='3cd364534e742e9d'&&(path==='joystick.js#joystickSources'||path==='battle-info.js#infoSources')
        add(name,{key,sha256:value,package:english?'2000000000':'0'})
      }else visit(name,value)
    }
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(await moduleSources()))
}
