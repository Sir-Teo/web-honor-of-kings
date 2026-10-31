"""Source-row addendum: execute full3686c88 special predicate with Flash row."""
from pathlib import Path
import hashlib,json,struct
ROOT=Path(__file__).resolve().parents[2]
base=ROOT/'tools/extraction/build_native_flash_channel_eligibility.py'
exec(base.read_text().split('fixtures=[forbid')[0])
cd=ROOT/'public/reference/native-combat/flash-cooldown.json';flash=json.loads(cd.read_bytes());row=bytes.fromhex(flash['sourceRow']['bytesHex'])
fieldpath=ROOT/'public/reference/native-roster/field-offset-validation.json';fields=json.loads(fieldpath.read_bytes())['types'][0]['fields'];field=next(f for f in fields if f['tdrOffset']==0xc5);assert field['field']=='bBIngnoreDisable'and row[0xc5]==0

def fixture(index,preferred=False,flip=False):
 u,w=machine([(0x3686c88,0x1bc)]);slot=A+0x5000;ctx=A+0x6000;raw=A+0x7000
 w(A+0x10,ACT);w(A+0xc0+index*0x18,slot);w(A+0xc8+index*0x18,7,'<I');w(slot+0xc,7,'<I');w(slot+8,2,'<I')
 off=0x1e0 if preferred else 0xe0;w(slot+off,ctx);w(slot+off+8,9,'<I');w(ctx+0xc,9,'<I');w(ctx+0x88,raw);u.mem_write(raw,row)
 if flip:w(raw+0xc5,1,'<B')
 u.reg_write(UC_ARM64_REG_X0,A);u.reg_write(UC_ARM64_REG_W1,index)
 u.emu_start(0x3686c88,END,count=1000)
 return dict(index=index,preferredContext=preferred,sourceByte=row[0xc5],counterfactualByte=1 if flip else None,ownerAlternativeAbsent=True,result=u.reg_read(UC_ARM64_REG_W0),slotRefCount=struct.unpack('<I',u.mem_read(slot+8,4))[0])
fixtures=[fixture(i,p,f)for i in[5,6,9]for p in[False,True]for f in[False,True]]
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in[base,cd,fieldpath,ROOT/'public/reference/native-combat/flash-channel-eligibility.json',ROOT/'public/reference/native-combat/skill-rank-cooldown.json']],nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),source=dict(skillId=80115,rowSha256=sha(row),field=field,exactByte=row[0xc5]),chain=['SkillComponent+c0+18*index resolves slot handle and generation.','Valid slot+1e0 preferred context is tried first; absent/invalid/no88 pointer falls back to slot+e0 current context.','Each valid context+88 is dereferenced to row; LDRB at3686d5c reads row+c5 and compares exactly1.','Current row-backed GetCD proof independently uses slot+e0 context+88 as ResSkillCfgInfo row. Registered field validation maps TDRc5 to bBIngnoreDisable, with managed registration bias8 separately retained. Native code reads pointed payloadc5 without adding8.'],fixtures=fixtures,code=[dict(rva='0x3686c88',bytesHex=data(0x3686c88,0x1bc).hex(),sha256=sha(data(0x3686c88,0x1bc)),instructions=dis(0x3686c88,0x1bc))],limits=['Actual configuredFlash80115 row bytec5 is0: this row route does not supply special bypass. Preferred/replaced context can point elsewhere.','Owner1b8 alternative deliberately absent; live special result still requires owner state.','Counterfactual byte1 cases demonstrate original predicate, not a source configuration change.','NativeFlash selected slot and ignoreMask408 remain unobserved. No whole command acceptance or Game change.'])
out=ROOT/'public/reference/native-combat/flash-channel-special.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures)))
