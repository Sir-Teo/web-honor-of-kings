import {readFileSync,existsSync} from 'node:fs';
const manifest=JSON.parse(readFileSync(new URL('../../test-fixtures/native-reference/manifest.json',import.meta.url)));
/** Public proof byte receipts are checked unconditionally by their tests.
 * Full extraction inputs are additional checks only. The fixture preload
 * deliberately exposes its manifest, rather than the host extraction tree. */
export function optionalReferenceInputAvailable(path){
 if(process.execArgv.some(arg=>arg.includes('reference-fixtures.mjs'))&&path.startsWith(manifest.originalRoot)){
  return Object.hasOwn(manifest.files,path.slice(manifest.originalRoot.length));
 }
 return existsSync(path);
}
