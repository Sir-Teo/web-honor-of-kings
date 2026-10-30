"""Exact slot bridge from sourceSelf dispatcher into its positive-ID guard."""
import json,struct
from elftools.elf.elffile import ELFFile
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
slots={0x4aec330:0x2fdb7a0,0x4aec340:0x2fdb874,0x4aec480:0x2fdd9dc,0x4a49800:0x22bc788,0x4a49808:0x22bc91c,0x4ad03f0:0x2d272a8}
with (REF/'recovered/libGameCore-valid.so').open('rb')as f:
 e=ELFFile(f);r={a:c for a,b,c in struct.iter_unpack('<QQq',e.get_section_by_name('.rela.dyn').data())if a in slots}
assert r==slots
dep=ROOT/'public/reference/native-entities/jungle-born-self-request.json';assert sha(dep.read_bytes())=='2bf26b8257ccfbacef7d5c4e477bcc2a09068e293a760f2d9a14211d4395f926'
rs=[(0x2fdb7a0,0x40),(0x36e7c84,0x34)]
p=dict(schemaVersion=1,authority='Exact ELF slots and original Self wrapper argument forwarding; no receiver allocation/activation executed.',dependency=dict(url='/reference/native-entities/jungle-born-self-request.json',sha256=sha(dep.read_bytes())),slots={hex(a):hex(b)for a,b in slots.items()},source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in rs],facts=['Dispatcher4aec330 is Selfwrapper2fdb7a0, not Targetwrapper4aec310.','Selfwrapper stores incomingW3 combineID asfirstint ofstackparameter, W5atparameter+8, preservesX1targethandle/X2parenthandle and calls4aec340→2fdb874 withthat parameterX4.','Positive-ID/validtarget/validparentguard in dependentfixture therefore belongs to this exactSelfroute. Its allocator4aec480→2fdd9dc receives the same target and parent references.'],limits=['Source binding only; actual allocation/readmission/activation and full Tick upstream callbacks remain required.','No Target84 candidate-dispatch substitution or genericself-buffpromise.'])
out=ROOT/'public/reference/native-entities/jungle-born-self-wrapper-bridge.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()))
