import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
const out=new URL('../../dist/dev-fixtures/angela-movement/',import.meta.url);await mkdir(out,{recursive:true});
await build({entryPoints:[new URL('./angela-movement-scene.ts',import.meta.url).pathname],outfile:new URL('scene.js',out).pathname,bundle:true,format:'esm',platform:'browser',target:'es2022',sourcemap:true});
await copyFile(new URL('./angela-movement-scene.html',import.meta.url),new URL('index.html',out));console.log(new URL('index.html',out).pathname);
