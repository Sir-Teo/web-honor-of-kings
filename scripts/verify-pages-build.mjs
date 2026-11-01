import{readFile,stat,readdir,lstat}from'node:fs/promises';import{resolve}from'node:path';
import{createHash}from'node:crypto';import{gunzipSync}from'node:zlib';
const root=resolve('dist-pages'),base=process.env.SITE_BASE_PATH??'/web-honor-of-kings/';
const html=await readFile(resolve(root,'index.html'),'utf8');
const entry=html.match(/<script[^>]*src="([^"]+)"/)[1];
if(!entry.startsWith(base))throw new Error('The entry script is outside the Pages base');
await stat(resolve(root,entry.slice(base.length)));
if(html.includes('/src/'))throw new Error('An unbuilt source entry remains');
let bytes=0,files=0;
async function check(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const path=resolve(dir,entry.name),s=await lstat(path);if(s.isSymbolicLink())throw new Error('Pages artifact cannot contain symlinks');if(s.isDirectory())await check(path);else{files++;bytes+=s.size;if(s.size>100*1024*1024)throw new Error('Oversized Pages file: '+path);}}}
await check(root);if(bytes>=1024**3)throw new Error('Published site exceeds1GiB');
for(const path of ['assets/native/heroes/manifest.json','assets/native/jungle/manifest.json','reference/native-scene/config.json'])await stat(resolve(root,path));
const native=resolve(root,'assets/native'),packed=resolve(native,'packed-meshes');
const meshManifest=JSON.parse(await readFile(resolve(packed,'manifest.json'),'utf8'));
if(meshManifest.schemaVersion!==1||meshManifest.format!=='gzip'||!meshManifest.files.length)throw new Error('Missing packed mesh manifest');
const sha=b=>createHash('sha256').update(b).digest('hex');
for(const row of meshManifest.files){
 const source=resolve(native,row.source),compressed=resolve(packed,row.packed);
 if(!source.startsWith(native+'/')||!compressed.startsWith(packed+'/'))throw new Error('Packed mesh path escapes artifact');
 const original=await readFile(source),data=await readFile(compressed);
 if(original.length!==row.sourceBytes||data.length!==row.packedBytes||sha(original)!==row.sourceSha256||sha(data)!==row.packedSha256||!gunzipSync(data).equals(original))throw new Error('Packed mesh differs from exact source: '+row.source);
}
console.log(JSON.stringify({base,entry,files,bytes,packedMeshes:meshManifest.files.length,verified:true}));
