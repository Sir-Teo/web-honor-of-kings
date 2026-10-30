#!/usr/bin/env node
// Cross-check a recovered payload with the independently compiled ooz-wasm decoder.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
const [modulePath, compressedPath, recoveredPath] = process.argv.slice(2);
if (!modulePath || !compressedPath || !recoveredPath) throw new Error('Usage: verify_oodle.mjs /abs/ooz-wasm/index.js compressed recovered');
const { decompress } = await import(pathToFileURL(modulePath).href);
const compressed = fs.readFileSync(compressedPath);
const recovered = fs.readFileSync(recoveredPath);
const decoded = decompress(compressed, recovered.length);
if (Buffer.compare(decoded, recovered) !== 0) throw new Error('Independent decoder output differs');
console.log(JSON.stringify({compressed:compressedPath,recovered:recoveredPath,bytes:decoded.length,sha256:crypto.createHash('sha256').update(decoded).digest('hex'),independent_decoder:'ooz-wasm@2.0.0',identical:true}));
