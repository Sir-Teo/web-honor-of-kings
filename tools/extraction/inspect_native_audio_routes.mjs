// Reproduce all named SFX event leaf routes and their remaining strict limits.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const built = await build({entryPoints:['src/native-sound.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {inspectNativeSoundRoute} = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
const report = {schemaVersion:1, authority:'Static source HIRC routing and serialized DSP fields; no target audio execution',heroes:[]};
for (const [hero,folder] of [['hou-yi',''],['arthur','arthur/'],['angela','mei-lin/']]) {
  const path=`public/assets/native/audio/${folder}wwise-plan.json`, bytes=await readFile(path), plan=JSON.parse(bytes);
  const entry={hero,planPath:path,planSha256:createHash('sha256').update(bytes).digest('hex'),bankSha256:plan.bankSha256,init:plan.init,events:[],routes:{},processingNodes:{}};
  const leaves=(id,path=[])=>{
    if(path.includes(id))throw Error('Cyclic HIRC');
    const node=plan.nodes[id]; if(!node)throw Error(`Missing HIRC ${id}`);
    if(node.type==='CAkSound')return [{nodeId:id,mediaId:Number(node.mediaId.value),path:[...path,id]}];
    return node.children.flatMap(child=>leaves(child,[...path,id]));
  };
  for(const event of plan.events){
    const item={name:event.name,stopTargets:[],leafRoutes:[]};
    for(const id of event.actions){const action=plan.nodes[id],target=Number(action.target.value);
      if(action.type==='CAkActionStop'){item.stopTargets.push(target);continue;}
      if(action.type!=='CAkActionPlay')throw Error('Unsupported action in route inventory');
      for(const leaf of leaves(target,[id])){
        const route=inspectNativeSoundRoute(plan,leaf),key=route.route.join('/');
        entry.routes[key]=route;item.leafRoutes.push({mediaId:leaf.mediaId,nodeId:leaf.nodeId,routeKey:key});
        for(const nodeId of route.route){const node=plan.nodes[nodeId];entry.processingNodes[nodeId]=node;
          for(const fx of node.fxIds??[])if(fx)entry.processingNodes[fx]=plan.nodes[fx];}
      }
    }entry.events.push(item);
  }report.heroes.push(entry);
}
report.limits=['Every alternative is inventoried; this is not an event timing or mixing schedule.','Serialized RTPC curves do not establish current game parameter values.','FX bypass bits are initial source state; game-time overrides require separate evidence.','Arthur .7 bank and built-in .6 Init are qualified separately in source plans.'];
await writeFile('public/reference/native-audio-processing.json',JSON.stringify(report,null,2)+'\n');
console.log(report.heroes.map(h=>({hero:h.hero,events:h.events.length,routes:Object.keys(h.routes).length,admitted:Object.values(h.routes).filter(r=>!r.limits.length).length})));
