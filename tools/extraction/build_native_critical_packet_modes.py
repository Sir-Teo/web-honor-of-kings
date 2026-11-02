#!/usr/bin/env python3
"""Source critical packet modes and original ordinary fallback fixtures; offline only."""
from pathlib import Path
import ast,json,hashlib,struct
ROOT=Path(__file__).resolve().parents[2]
base=ROOT/'tools/extraction/build_native_critical_hit.py';source=base.read_text()
# Reuse setup/VM definitions, never execute the historical proof's main generator.
ns={'__file__':str(base),'__name__':'critical_packet_fixture_setup'}
exec(compile(source[:source.index("if __name__=='__main__':")],str(base),'exec'),ns)
data,dis,rel,REF,manifest=[ns[k]for k in ['data','dis','rel','REF','manifest']]
sha=lambda b:hashlib.sha256(b).hexdigest()
node=next(n for n in ast.parse(source).body if isinstance(n,ast.FunctionDef)and n.name=='effect_fixture')
fn=ast.get_source_segment(source,node)
fn=fn.replace('def effect_fixture(sourceRate,bonus,random,forced=None):','def packet_fixture(mode,normalRate,skillRate,bonus,random,forced=None,sourceValue=0,targetValue=0,targetFlat=0):')
fn=fn.replace('v=VM()','v=VM();v.code(0x2fe5af0,0x1c0);v.slot(0x4aecb40,0x2fe5af0)')
fn=fn.replace('v.q(target+0x188,value)','v.q(target+0x188,value);v.q(target+0x200,0x20d000);v.w(target+0x208,11);v.w(0x20d00c,11);v.q(0x20d088,0x20e000);v.w(0x20d090,12);v.w(0x20e00c,12)')
fn=fn.replace('v.w(payload+0x140,1);v.w(payload+0x9c,sourceRate);','v.w(payload+0x140,mode);v.w(payload+0x9c,normalRate);v.w(payload+0xd8,skillRate);v.w(payload+0xa4,sourceValue);v.w(payload+0xac,targetValue);v.w(payload+0xa8,targetFlat);')
fn=fn.replace('sourceFlatRate=sourceRate,additionalFactor=bonus','mode=mode,normalRate6Plus45=normalRate,skillRate38=skillRate,sourceValue23=sourceValue,targetValue24=targetValue,targetFlat11=targetFlat,additionalFactor=bonus')
exec(compile(fn,str(base)+':prepared-packet-mode-fixture','exec'),ns)
fixture=ns['packet_fixture']
if __name__=='__main__':
 aux=REF/'volume-0/2d0b780ddf900601.bin';raw=aux.read_bytes();assert sha(raw)=='b81c2ecd4fef499db9c3e374caa3ec4dbff6c3a62155734bde65b59ffa92d88b'
 ids=[142000,166000,166100,166101,169000,169010,169012,169011,169020,169021,169030,169031,169040,169041,169042,169050,142100]
 rows=[];modes={}
 for cid in ids:
  matches=[i for i in range((len(raw)-152)//84)if struct.unpack_from('<I',raw,152+i*84)[0]==cid]
  assert len(matches)==1,(cid,matches)
  i=matches[0];o=152+i*84;mode=raw[o+0x16];assert mode in[0,1]
  rows.append(dict(combineId=cid,sourceRow=i,byteOffset=o,rowSha256=sha(raw[o:o+84]),criticalModeByte16=mode));modes[str(cid)]=mode
 fixtures=[fixture(*args)for args in [
  (1,2500,0,8500,2499),(0,2500,0,8500,2499),
  (1,0,2500,8500,2499),(0,0,2500,8500,2499),
  (0,0,2500,8500,2500),(0,10000,0,8500,0),
  (0,0,0,8500,0,True),(1,0,0,8500,0,True),
  (0,0,10000,8500,9999,False),(1,10000,0,8500,9999,False),
  (0,0,0,8500,4999,None,34),(1,0,0,8500,4999,None,34),
  (0,2500,2500,8500,1999,None,0,0,500),
  (0,2500,2500,8500,2000,None,0,0,500),
  (0,2500,2500,-1,0),
 ]]
 assert [f['additionalFactorReturned']for f in fixtures]==[8500,0,0,8500,0,0,0,8500,8500,0,8500,8500,8500,0,0]
 assert all(f['externalCalls'].count('0x4bfc430')==1 for f in fixtures)
 for f in fixtures:
  assert ('0x4a93340'in f['externalCalls'])==(f['input']['mode']==1)
 metadata=(REF/'recovered/global-metadata-o0.dat').read_bytes();assert sha(metadata)=='e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204'
 so,_=struct.unpack_from('<II',metadata,24);fo,_=struct.unpack_from('<II',metadata,96);fd,dl=struct.unpack_from('<II',metadata,64);do,_=struct.unpack_from('<II',metadata,72)
 defaults={struct.unpack_from('<iii',metadata,o)[0]:struct.unpack_from('<iii',metadata,o)[2]for o in range(fd,fd+dl,12)}
 field=102848;ni=struct.unpack_from('<I',metadata,fo+field*12)[0];assert metadata[so+ni:metadata.index(0,so+ni)]==b'RES_PROPERTY_SKILLCRITRATE' and metadata[do+defaults[field]]==76
 links={0x4ac4b48:0x2c2e208,0x4aecb40:0x2fe5af0,0x4be0278:0x412e348,0x4bdc6b0:0x40e6d74}
 assert all(rel[a]==b for a,b in links.items())
 ranges=[('mode predicate and routing',0x2fe8b40,0x44),('mode0 fallback selection and mode1 result',0x2fe8d04,0x80),('fallback probability complete',0x2fe5af0,0x1c0),('mode1 source/forced flag processing',0x2fe90a0,0x2e0),('Property38 snapshot source',0x2c7b0c8,0x2c),('snapshot64/68 to actualHurtD4/D8',0x412e4fc,0x34),('Property38 initialization',0x2fd14f4,0x30),('source auxiliary mode copy with optional overrides',0x412ec64,0xd0),('primary packet create/build/compute',0x412ddf8,0x74),('key setter bitset semantics',0x40e6d74,0x64)]
 prior=ROOT/'public/reference/native-combat/critical-hit.json'
 proof=dict(schemaVersion=1,authority='Exact retained original source rows/code and whole original host ARM64 critical effect plus mode0 fallback; no target execution.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=[dict(url='/reference/native-combat/critical-hit.json',sha256=sha(prior.read_bytes()))],metadataEnum=dict(metadataSha256=sha(metadata),fieldIndex=field,name='RES_PROPERTY_SKILLCRITRATE',value=38,compressedDefaultByte=76),source=dict(tableId=1259,key=aux.stem,sha256=sha(raw),stride=84,bodyOffset=152,rows=rows),originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in ranges],fixtures=fixtures,contract=dict(mode1='Hurt140==1: sourceevent61 special path; absent/inactive falls through originalA8→2FE90A0 usingHurt9C=nonnegativeProperty6+Property45, Property23/24 terms and targetProperty11.',mode0='Hurt140!=1:2FE8D14 calls4AECB40=2FE5AF0. This replaces the flat source chance withHurtD8=Property38, while preservingProperty23/24 and targetProperty11 terms. Mode0 doesnot byitself disable critical.',property38='2C7B0DC readsValueProperty840=108+38*30+18;2C7B0F0 stores snapshot68.412E51C..524 copies snapshot5C..6B toHurtCC..DB, hence38total→D8. Initializer2FD14F4..1520 suppliesfunction0/base0/growth0/dynamic0.',defaultSkillChance='AdmittedneutralProperty38=0, Property23=0, Property24=0 and targetProperty11=0 gives false even whenequipmentProperty6 positive. This still consumes an RNG call after a false reactionfilter.',forced='Mode1A8 readsHurt20bit10 asforced selector andbit11 asvalue afterprobabilitynotification. Mode0fallback doesnotreadthose flags. Both modes still apply sharedbonus key47 policy whenHurt20bit13/15 areenabled; those keyedroutes remainoutsidefixtures.',rollOwnership='Each ordinary physical primarycallback creates/builds aHurtData then callsrecipientcompute, which callscriticalvirtualA0 once. Preparedcalls execute oneRNGcall each, includingzerochance. No evidence inthese ranges shares oneRNGresult acrossseparatevolley/pellet/recipient packets.'),admissions=['Unchanged selected auxiliarybyte16, no per-recipient mode override fromnativecontextmodifierlist.','Actual Property6/45/38 snapshots supplied; neutralProperty38=0 requiresno buff/skill/propertymutation or getteroverride, despitezero initializer.','Prepared sourceevent61/F1 absent, targeteventE7 absent, reactionfilterfalse, probabilitynotificationunchanged, criticalnotificationinert andfinalsourcebonushookinert.','Hurt20 forced/keyedcrit flags clear in ordinaryintegration; forcedtrue/falsefixtures are explicit branch comparisons, notsource-defaultproof.'],fixtureExecution=dict(actual=['complete2FE8B40 ordinarycriticaleffect','complete2FE5AF0 fallback inmode0','complete2FE90A0/2FF148C inmode1'],external='Same declared endpoints aspriorcritical-hitproof. RNGreturns suppliedu16; generator/sequence/state remainsunreconstructed.',separateModeCases=len(fixtures)),limits=['Mode/rowidentity and instructiondataflow are sourceproof; no active nativepacket or effective Property38 total observed.','Sourceconstruction clearflags and alltransitivehooks/producers ofHurt20 are notexhaustively joined; ordinaryneutralflags remainexplicit admission.','Separatecallback computations establish invocation boundaries only; this doesnot prove statistical independence orNativeRNGsequence parity.','Magicalmode0rows are retained forclassification; this proof coversordinaryphysicalcriticalentry, notcomplete magic damage routing.','Critical amount snapshot timing, targetadmission, hooks, shields, category immunity andfull finalHP remainseparate.'])
 out=ROOT/'public/reference/native-combat/critical-packet-modes.json';out.write_text(json.dumps(proof,indent=2)+'\n')
 profile=dict(proofUrl='/reference/native-combat/critical-packet-modes.json',proofSha256=sha(out.read_bytes()),modes=modes)
 (ROOT/'src/browser-critical-packet-profile.ts').write_text('// Generated by tools/extraction/build_native_critical_packet_modes.py.\nexport const BROWSER_CRITICAL_PACKET_PROFILE = '+json.dumps(profile,indent=2)+' as const;\nexport const BROWSER_CRITICAL_PACKET_MODES: Readonly<Partial<Record<number,0|1>>> = BROWSER_CRITICAL_PACKET_PROFILE.modes;\n')
 print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),rows=len(rows),fixtures=len(fixtures),modes=modes)))
