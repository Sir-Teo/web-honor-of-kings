import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
const output=new URL('../../dist/dev-fixtures/hou-yi-ultimate/',import.meta.url);
await mkdir(output,{recursive:true});
await build({entryPoints:[new URL('./hou-yi-ultimate-scene.ts',import.meta.url).pathname],outfile:new URL('scene.js',output).pathname,
 bundle:true,format:'esm',platform:'browser',target:'es2022',sourcemap:true});
await copyFile(new URL('./hou-yi-ultimate-scene.html',import.meta.url),new URL('index.html',output));
console.log(new URL('index.html',output).pathname);
