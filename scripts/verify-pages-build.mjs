import{readFile,stat,readdir,lstat}from'node:fs/promises';import{resolve}from'node:path';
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
console.log(JSON.stringify({base,entry,files,bytes,verified:true}));
