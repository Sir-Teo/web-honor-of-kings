"""Successor proof for source SuperArmor kind3 -> incoming control admission."""
from pathlib import Path
import hashlib,itertools,json,struct,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
from native_superarmor_control_fixture import fixture,RANGES
sha=lambda b:hashlib.sha256(b).hexdigest()
fixtures=[fixture(effectType=t,controlType=c,ignoreMask=m,kind3Count=n,casterExempt=e)for t,c,m,n,e in itertools.product(range(4),range(4),[0,8],[0,1,2],[False,True])]
fixtures += [fixture(subType=s)for s in [0,1,10,15,19,255]]
fixtures += [fixture(invalid=k,casterExempt=k=='sourceGeneration')for k in ['contextGeneration','useGeneration','rowNull','holderGeneration','holderMissing','sourceGeneration']]
for f in fixtures:
 i=f['input'];valid=i['invalid']not in ['contextGeneration','useGeneration','rowNull','holderGeneration','holderMissing'];exempt=i['casterExempt']and i['invalid']!='sourceGeneration'
 expected=valid and i['kind3Count']!=0 and not i['ignoreMask']&8 and not exempt and i['effectType']==2
 assert f['immune']==expected,f
 if f['admission']is not None:assert f['admission']['rejectedHere']==expected and f['admission']['reachedLaterChecks']!=expected
tablePath=REF/'volume-0/d87f9dff4a929959.bin';table=tablePath.read_bytes();decodedPath=REF/'recovered/boot-effect-rows.json';decoded=json.loads(decodedPath.read_bytes())['ResSkillCombineCfgInfo'];assert sha(table)==decoded['sourceSha256']
ids=[142200,142290,142291,142300,142310,166140,166190,166290,166390,169200,169290,169291,169390,169391,169392,169393,169394,169395,169396]
rows=[]
for cfg in ids:
 idx=next(i for i,r in enumerate(decoded['rows'])if r['iCfgID']==cfg);r=decoded['rows'][idx];offset=152+idx*1048;raw=table[offset:offset+1048]
 assert struct.unpack_from('<I',raw)[0]==cfg and raw[0x74]==r['bEffectType']and raw[0x75]==r['bEffectSubType']and raw[0x76]==r['bControlEffectType']and struct.unpack_from('<I',raw,0x410)[0]==r['iIgnoreImmune']
 result=fixture(effectType=r['bEffectType'],controlType=r['bControlEffectType'],subType=r['bEffectSubType'],ignoreMask=r['iIgnoreImmune'],sourceRow=raw)
 assert result['immune']==(r['bEffectType']==2 and not r['iIgnoreImmune']&8)
 rows.append(dict(cfgId=cfg,sourceOffset=offset,bytesHex=raw.hex(),sha256=sha(raw),prefab=r['strIdPrefab'].get('text'),effectType=r['bEffectType'],controlType=r['bControlEffectType'],effectSubType=r['bEffectSubType'],ignoreImmune=r['iIgnoreImmune'],fixture=result))
# Metadata enum aliases, retaining compact default bytes and exact declaration locations.
mp=REF/'recovered/global-metadata-o0.dat';mb=mp.read_bytes();so,sl=struct.unpack_from('<II',mb,24);to,tl=struct.unpack_from('<II',mb,160);fo,fl=struct.unpack_from('<II',mb,96);do,dl=struct.unpack_from('<II',mb,64);vo,vl=struct.unpack_from('<II',mb,72)
def string(i):a=so+i;return mb[a:mb.index(0,a)].decode()
defaults={struct.unpack_from('<iii',mb,a)[0]:(a,*struct.unpack_from('<iii',mb,a)[1:])for a in range(do,do+dl,12)}
enums=[]
for ti in range(tl//88):
 tr=struct.unpack_from('<8I8i8H2I',mb,to+ti*88);name=string(tr[0])
 if name not in ['ResSkillCombineEffectType','ResSkillCombineControlEffectType']:continue
 fields=[]
 for fi in range(tr[8],tr[8]+tr[18]):
  fr=struct.unpack_from('<IiI',mb,fo+fi*12)
  if fi not in defaults:continue
  dr,typ,di=defaults[fi];a=vo+di;encoded=mb[a];assert encoded<128;value=-(encoded>>1)-1 if encoded&1 else encoded>>1
  fields.append(dict(name=string(fr[0]),fieldIndex=fi,fieldOffset=fo+fi*12,fieldBytesHex=mb[fo+fi*12:fo+fi*12+12].hex(),defaultOffset=dr,defaultBytesHex=mb[dr:dr+12].hex(),valueOffset=a,compressedByte=encoded,value=value))
 enums.append(dict(name=name,typeIndex=ti,typeOffset=to+ti*88,typeBytesHex=mb[to+ti*88:to+ti*88+88].hex(),fields=fields))
assert next(f['value']for e in enums for f in e['fields']if f['name']=='SKILL_COMBINE_TYPE_CONTROL')==2
regions=[('SuperArmor add kind3 wrapper',0x2e8ea10,0x9c),('SuperArmor remove kind3 wrapper',0x2e8eaac,0x90),('Holder contribution append',0x2e8e8a4,0x158),('Holder matching contribution removal',0x2e8eb3c,0x118),('Holder kind change notification',0x2e8f1b4,0x174),('Caster-specific exemption query',0x358e62c,0xb0)]+[(hex(a),a,n)for a,n in RANGES]
helpers=['tools/extraction/native_superarmor_control_fixture.py','src/native-superarmor-control.ts']
proof=dict(schemaVersion=1,authority='Retained source SuperArmor holder joins and whole original incoming-control predicates/caller immune rejection branch. Explicit neutral unrelated policies and notification/source-exemption providers; no native target access.',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies={f:sha((ROOT/f).read_bytes())for f in ['public/reference/native-combat/angela-s3-self-effect.json']},helpers={f:sha((ROOT/f).read_bytes())for f in helpers},tableSource=dict(path=str(tablePath),sha256=sha(table)),decodedTableReceipt=dict(path=str(decodedPath),sha256=sha(decodedPath.read_bytes())),metadata=dict(path=str(mp),sha256=sha(mb),enums=enums),sourceRows=rows,fixtures=fixtures,pointerJoins={hex(k):hex(rel[k])for k in [0x4add0b0,0x4add0c0,0x4add0a0,0x4add0d0,0x4add0f0,0x4bedfe8,0x4bedff8,0x4a464e8,0x4add110,0x4b2b050,0x4b37df8,0x4b2a790,0x4b5ba70]},code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in regions],contract=dict(holder='Frozen SuperArmor Enter/Leave adds/removes matching kind3 contribution. Holder count is vector length at2c+kind*32; kind3 uses8c. Querytestsnonzero count, separatelyrespecting incomingrow iIgnoreImmune bit3.',classification='Under kind3 alone, original2281154 returnsimmune onlyfor bEffectType74==2 (CONTROL). bEffectSubType75 doesnotselect this branch; bControlEffectType76 is carriedinnotification butnot usedtofilter suppression. Numeric NONE0/HARD1/SOFT2 allappear inselectedsourcecontrols; ONLY_SHOW_UI3 isametadatadeclaredcounterfactualfixture.',bypass='Incoming iIgnoreImmune bit3 bypasses kind3. Valid sourceactor/controller rulequery358e62c receiveskey3 andtargethandle; true exempts thecandidate. Invalidsourcegeneration skips thatquery anddoesnot grant exemption. Source-rule dictionary contents remain anexplicitprovider.',admission='36ab640 calls targetcontroller3597f9c→holder2e8ed2c→2281154. Immune result causesnotified rejection and returnsfalse at36ab72c. Nonimmune reaches laterchecks; itisnot completeBuffacceptance.',damage='Kind3 alone doesnot suppress nonCONTROL rows, including selectedhurt142300 and169200 with bEffectType1. No damage absorption/invulnerability predicate isestablished by SuperArmor orits name. Shield27, otherimmunitykinds andhurtpipeline remain separate.',lifetime='Contribution matching/stacked holder counts aredistinctfrom currentcontrollercounters andexistingcontrol cleanup. This proof doesnot showkind3purgesalreadyactivecontrol contributions, modifiesHP, orendswithrootcancellation.'),emulation=dict(targetInvocations=0,wholeControllerAndHolderPredicates=True,wholeKind3Classification=True,originalBuffCallerImmuneBranch=True,fixtureCount=len(fixtures)+len(rows),prepared=['Otherholderkind counts0 andfinalspecialpolicyfalse; no universal immunity-state admission.','Caster exemption query, durationfornotification, GenericEventnotification andSkillComponent rejected-notification endpoints explicit/nonmutating.','Nonimmune outercaller fixtures stop at36ab734 before independent dependency/death/effect/overlay checks.','No holder allocation/vectorappend/removal execution; retained original add/remove code binds contribution semantics separately.']),limits=['Pure helper models only declared kind3 branch with explicit provider/validity inputs; returningfalse doesnotmean damageorBuffapplication isallowed.','No active nativeR/currentSuperArmorcount/controller/source-rule observation; no rootAction/shield/3300clock replacement.','Metadata names follow exact v29 compact signed field defaults; numericnative predicate/row joins remain primary.','No Game or frozen proof changed.'])
out=ROOT/'public/reference/native-combat/superarmor-control.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes())
profile=dict(proofUrl='/reference/native-combat/superarmor-control.json',proofSha256=digest,scope='Prepared incoming kind3 control predicate only',damageImmunityEstablished=False)
(ROOT/'src/native-superarmor-control-profile.ts').write_text('// Generated source receipt; Game integration is separate.\nexport const NATIVE_SUPERARMOR_CONTROL_SOURCE = '+json.dumps(profile,indent=2)+' as const;\n')
print(out,digest,proof['emulation']['fixtureCount'])
