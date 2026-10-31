import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('public/reference/native-combat/event507-forwarding.json'));
const bytes=name=>Buffer.from(p.capture.receipts.find(r=>r.name===name).bytesHex,'hex');
const q=(name,o=0)=>bytes(name).readBigUInt64LE(o);
test('Corrected passive event507 capture retains portable paired byte and mapping receipts',()=>{
 assert.equal(sha(read(p.generator.path)),p.generator.sha256);
 for(const c of p.collectors)assert.equal(sha(read(c.path)),c.sha256);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 const c=p.capture,s=c.summary;
 assert.equal(sha(Buffer.from(c.summaryBytesHex,'hex')),c.summarySha256);
 assert.deepEqual(JSON.parse(Buffer.from(c.summaryBytesHex,'hex')),s);
 assert.equal(s.context.heroId,169);assert.equal(s.frame.frame5c,428);assert.equal(s.frame.running48,false);
 for(const k of ['stableUsedBytes','usedMappingsEqual','pidEqual','inventoryCompleteWithinDeclaredBounds'])assert.equal(s[k],true);
 assert.equal(s.mapsEqual,false);assert.deepEqual(s.changedRanges,[]);
 assert.equal(s.pid,s.endPid);assert.equal(c.receipts.length,122);
 for(const r of c.receipts){const b=Buffer.from(r.bytesHex,'hex');assert.equal(sha(b),r.receipt.sha256);assert.equal(b.length,r.receipt.length);if(!r.name.endsWith('-end.bin'))assert.deepEqual(b,bytes(r.name.replace(/\.bin$/,'-end.bin')));}
 for(const m of c.maps)assert.equal(sha(Buffer.from(m.bytesHex,'hex')),m.sha256);
});
test('Two actual507 manager lists and delegate member pointers bind the forwarding route',()=>{
 const s=p.capture.summary,b=BigInt(s.bias),f=s.forwarding[0];
 assert.equal(s.forwarding.length,1);assert.equal(s.manager.firstTarget,'0x'+(b+0x39b1a68n).toString(16));
 assert.equal(q('manager-vtable-first.bin'),b+0x39b1a68n);
 assert.equal(q('main-0-entry.bin',24+0x50),b+0x3dca334n);assert.equal(q('main-0-entry.bin',24+0x58),0n);
 assert.equal(q('main-0-entry.bin',24+0x20)&0x00ffffffffffffffn,BigInt(f.receiver));
 assert.equal(q('forward-0-0-receiver.bin',0x38)&0x00ffffffffffffffn,BigInt(f.toManager));
 assert.equal(q('forward-0-0-main-0-entry.bin',24+0x50),b+0x4530bc0n);assert.equal(q('forward-0-0-main-0-entry.bin',24+0x58),0n);
 assert.notEqual(f.fromManager,f.toManager);assert.equal(f.count40,616);assert.equal(f.arrayEqualsThis48,true);
 for(const e of [s.event,f]){const [main,once]=e.lists;assert.equal(main.count,1);assert.equal(once.count,0);assert.equal(main.truncated,false);assert.equal(main.listeners[0].enabled,true);}
});
test('Original507 callback filters and writer produce exact1219 bytes at the queue boundary',()=>{
 assert.equal(p.fixtures.length,14);
 for(const f of p.fixtures){const i=f.input,filter=i.declaredHostPredicate?[0,4].includes(i.actor58):[i.actor64,i.actor68].includes(i.hostKey);assert.equal(f.passesNativeFilter,filter);assert.equal(f.queued,filter&&!i.queueDisabled315);
  const b=Buffer.from(f.messageBytesHex,'hex');assert.equal(b.length,20);
  if(f.queued){assert.deepEqual(f.trace.map(t=>t.kind),['declared-host-predicate','queue-allocation-boundary','queue-submit-virtual10-boundary']);assert.equal(f.trace[1].size,20);assert.equal(b.readUInt32LE(0),1219);assert.equal(b.readUInt32LE(4),0x12345678);assert.equal(b.readUInt32LE(8),3300);assert.equal(b.readUInt32LE(12),3750);assert.equal(b[16],3);assert.deepEqual([...b.subarray(17)],[170,170,170]);}
  else{assert.equal(f.trace.length,1);assert.deepEqual(b,Buffer.alloc(20,170));}
 }
 assert.match(p.contract.join(' '),/Queue submission is the endpoint/);assert.match(p.limits.join(' '),/does not establish.*live Angela/);
});
