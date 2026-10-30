#!/usr/bin/env python3
"""Bounded native VFS lookup evidence; never admits an unverified cross-version asset."""
import argparse,hashlib,json,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from qtsk_db import Database
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);a=p.parse_args();path=a.reference/'recovered/libQtsVFS-valid.so';b=path.read_bytes();sha=lambda x:hashlib.sha256(x).hexdigest()
with path.open('rb')as f:
 e=ELFFile(f);segments=[(s['p_vaddr'],s['p_offset'],s['p_filesz'])for s in e.iter_segments()if s['p_type']=='PT_LOAD']
def read(r,n):
 for va,off,size in segments:
  if va<=r and r+n<=va+size:return b[off+r-va:off+r-va+n]
 raise ValueError(hex(r))
cs=Cs(CS_ARCH_ARM64,CS_MODE_ARM);ranges=[]
for label,start,end in [('open-file-by-hash-export',0x1ac6d0,0x1ac73c),('ordinary-open-file-selection',0x252010,0x25203c),('entry-cache-and-package-lookup',0x24d53c,0x24d558),('two-source-entry-fallback',0x24d5e8,0x24d6fc),('package-current-base-hash-comparison',0x24d0a4,0x24d170),('get-base-version-stub',0x1aa9b8,0x1aa9c0),('query-package-info-usage-argument',0x1ba9e4,0x1ba9fc),('query-package-info-override-slot',0x1bab9c,0x1babec),('query-package-info-prime-slot',0x1baca4,0x1bacd4),('mount-export-forward-usage',0x1b2c30,0x1b2c4c),('mount-transaction-forward-usage',0x247f88,0x247fa8),('mount-create-transaction',0x2480f0,0x248110),('mount-transaction-store-usage',0x218d58,0x218ddc),('mount-transaction-usage-branch',0x2190bc,0x219134),('mount-override-install-and-check',0x2198d8,0x219a18),('mount-prime-install-and-check',0x219ab4,0x219b80),('name-lookup-context-map-A',0x24c21c,0x24c334),('name-lookup-context-map-B',0x24901c,0x249134),('package-open-retains-this',0x20fd58,0x20fd9c),('package-header-decode-target',0x21010c,0x21014c),('package-header-format-decode',0x20c560,0x20c698),('package-header-field-deserialize',0x20c798,0x20c9fc)]:
 raw=read(start,end-start);ranges.append({'label':label,'startRva':hex(start),'endExclusiveRva':hex(end),'sha256':sha(raw),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(raw,start)]})
strings=[]
for r in[0x41850,0x418c7]:
 raw=read(r,220).split(b'\0')[0];strings.append({'rva':hex(r),'text':raw.decode(),'sha256':sha(raw)})
assert strings[1]['text']=='primePackage->GetCurPackageHash() == overridePackage->GetBasePackageHash()'
mb=(a.reference/'recovered/global-metadata-o0.dat').read_bytes();so,sl=struct.unpack_from('<II',mb,24);to,tl=struct.unpack_from('<II',mb,160);fo,fl=struct.unpack_from('<II',mb,96);fd,fs=struct.unpack_from('<II',mb,64);do,ds=struct.unpack_from('<II',mb,72)
def text(i):p=so+i;return mb[p:mb.index(0,p)].decode()
def uint(p):
 n=mb[p];p+=1
 if n<128:return n,p
 if n<192:return((n&63)<<8)|mb[p],p+1
 if n<224:return((n&31)<<24)|(mb[p]<<16)|(mb[p+1]<<8)|mb[p+2],p+3
 if n==240:return struct.unpack_from('<I',mb,p)[0],p+4
 raise ValueError(n)
defaults={fi:di for fi,ti,di in(struct.unpack_from('<iii',mb,p)for p in range(fd,fd+fs,12))if di>=0};usageEnums=[]
for i in range(tl//88):
 row=struct.unpack_from('<8I8i8H2I',mb,to+i*88);name=text(row[0])
 if name not in ['E_QTSF_PACKAGE_USAGE','QtsPackageUsage']:continue
 fields=[]
 for fi in range(row[8],row[8]+row[18]):
  if fi not in defaults:continue
  ni,ti,tok=struct.unpack_from('<IiI',mb,fo+fi*12);p=do+defaults[fi];n,end=uint(p);fields.append({'name':text(ni),'value':-(n>>1)-1 if n&1 else n>>1,'metadataOffset':p,'encodedHex':mb[p:end].hex()})
 usageEnums.append({'name':name,'namespace':text(row[1]),'typeDefinitionIndex':i,'fields':fields})
assert [(x['name'],x['value'])for x in next(e for e in usageEnums if e['name']=='E_QTSF_PACKAGE_USAGE')['fields']]==[('QTSF_PACKAGE_USAGE_PRIME',0),('QTSF_PACKAGE_USAGE_OVERRIDE',1)]
headers=[]
for packageId,version,headerPath in [(0,'12.1.1.6',a.reference/'package/0.db')]+[(pid,'12.1.1.7',a.reference/f'official-resources-12.1.1.7/package{pid}/{pid}.db')for pid in [6014202,6014203,6016602,6016603,6054201,6014207,6014208,6016601,1600]]:
 rec=next(r for r in Database(headerPath).records()if r.key.hex()=='559ff297e7ad2be1');raw=bytes(rec.value);assert len(raw)==120 and raw[:16]==b'\x0c\x00\x00\x00QTSF_PACKAGE'and struct.unpack_from('<I',raw,16)[0]==10
 curWords=struct.unpack_from('<II',raw,80);baseWords=struct.unpack_from('<II',raw,88)
 headers.append({'packageId':packageId,'versionNamespace':version,'path':str(headerPath),'sha256':sha(headerPath.read_bytes()),'recordKey':rec.key.hex(),'recordOffset':rec.offset,'valueHex':raw.hex(),'valueSha256':sha(raw),'headerFormat':10,'currentPackageHashWordsHighLow':list(curWords),'basePackageHashWordsHighLow':list(baseWords),'currentPackageHash':f'0x{(curWords[0]<<32)|curWords[1]:016x}','basePackageHash':f'0x{(baseWords[0]<<32)|baseWords[1]:016x}','currentEqualsOwnBase':curWords==baseWords})
zero=Path('public/reference/native-roster/base-package-zero-query.json');zb=zero.read_bytes();query=json.loads(zb);assert all(not q['listed']for q in query['queries'])
out={'schemaVersion':1,'installedNativeApkVersion':'12.1.1.6','requestedPublisherResourceVersion':'12.1.1.7','binary':{'path':str(path),'sha256':sha(b)},'packageHeaders':headers,'metadata':{'sha256':sha(mb),'usageEnums':usageEnums},'sourceCodeRanges':ranges,'sourceStrings':strings,'packageZeroQuery':{'url':'/reference/native-roster/base-package-zero-query.json','sha256':sha(zb),'queries':query['queries']},'proved':{'ordinaryByHashRoute':'Export1ac60c resolves system via26cb98, then1ac738 calls251ed8(system,hash,flags).251ed8 calls24d488 with cacheAllowed1, reads returned file-entry+18 and calls2514bc to select package.','twoSourceLookup':'24d488 optionally checks cache20a7e0. On miss24d7dc obtains package context; lookup212754 first uses override context+8 at24d60c/628. Only when no returned entry,24d674..694 queries prime context+0. A present entry later rejected by ordinaryOpen flags is not an absent entry; no fallback-on-corruption or filename/string fallback is inferred.','contextSlotNames':'Metadata E_QTSF_PACKAGE_USAGE PRIME0/OVERRIDE1. VFS_QueryPackageInfo1ba9c4 preserves usage w1 inw22. Branch1babb0 usage0→1baca4 reads context+0; usage1→1babc8 reads+8. Both context lookup helpers24c204/249004 read same system+18 name tree and node+30 context value.','installation':'VFS_MountPackage1b2c3c forwards usage to247f60w2→w23→218d58w3→transaction+8.218ee8 reads+8 at2190bc and distinguishes1/0. Override path calls compatibility24caa8 at21992c with prime=context+0 andnew override=transaction+38, then219a04 installs override atcontext+8. Prime path checks24d1ac then219b6c installs newprime atcontext+0. Both set package+8 backpointer tocontext.','compatibilityCondition':'24d0b4..c8 compares assembled64bit currenthash of candidate x28+80/84 with basehash x19+88/8c; equal branches success. A mismatch diagnosis and assertion identify these as prime current package hash versus override base package hash;24d14c..160 recomputes equality before success.','hashInstallation':'Package open20fd58 retains this x19.210138 passes package+40 to headerdecoder20c42c. Decoder validates QTSF_PACKAGE and format10 then20c798 reads aligned32-bit fields into header+40/+44 (package+80/+84), +48/+4c (package+88/+8c). Source stream offsets80/84 and88/92 are their respective high/low words. Compatibility24d0b4..c8 assembles these exact words into64-bit package hashes.','getBaseVersion':'Export1aa9b8 returns0 unconditionally; its name does not supply the requested release compatibility proof.'},'unclosed':['No retained publisher7 global file-owner index/header currently assigns shared shaderc80007369abf3adf or remaining shared keys to an acquisition package.','APK6 package0 current/base hashes are decoded, but no publisher7 override for that same package0/ownership context is retained. Hero-package headers belong to distinct package IDs; comparing their base hashes to APK package0 is invalid. Selected cross-release owner/index relationship remains unproved.','Absence of0/0.db from this publisher index is not evidence that packaged APK6 shader bytes are approved unchanged.','No byte/hash/update-policy equality permits substituting the APK6 common shader into a complete publisher7 graph yet.'],'admission':{'crossVersionBaseFallback':False,'reason':'Exact override-first/prime-second lookup, context installation and compatibility predicate are proved; selected APK6/publisher7 package ownership/hash relationship remains unproved.'},'limits':['Offline native source inspection only; no target invocation or account/legal action.','No App/renderer/base6 bytes altered.']};dest=Path('public/reference/native-roster/vfs-overlay-policy.json');dest.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({'sha256':sha(dest.read_bytes()),'crossVersionBaseFallbackAdmitted':False}))
