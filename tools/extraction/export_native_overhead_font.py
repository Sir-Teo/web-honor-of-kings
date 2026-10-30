#!/usr/bin/env python3
"""Exact Common TitleFont chain and shipped Text3D scale consumer, no font guessing."""
import sys,json,hashlib,struct,sqlite3
from pathlib import Path
import UnityPy
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from qtsk_db import Database
from export_native_heroes import hash_bytes,guid_key,browser_safe
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');rec=ref/'recovered';v=ref/'volume-0';out=root/'public/assets/native/overhead';dest=root/'public/reference/native-hud-overhead/font-resolution.json'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');cache={}
def load(k):
 if k not in cache:
  e=UnityPy.load(str(v/(k+'.bin')));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
 return cache[k]
def source(k,p):return {'fileKey':k,'pathId':str(p),'sha256':sha(v/(k+'.bin'))}
def resolve(k,r):
 s=load(k);fk=guid_key(s.externals[int(r['m_FileID'])-1].guid)if int(r['m_FileID'])else k;return fk,load(fk).objects[int(r['m_PathID'])]
# Metadata enum values are signed compressed defaults, not ordinal assumptions.
b=(rec/'global-metadata-o0.dat').read_bytes();so,sl=struct.unpack_from('<II',b,24);to,tl=struct.unpack_from('<II',b,160);fo,fl=struct.unpack_from('<II',b,96);fd,fs=struct.unpack_from('<II',b,64);do,ds=struct.unpack_from('<II',b,72)
def st(i):p=so+i;return b[p:b.index(0,p)].decode()
r=struct.unpack_from('<8I8i8H2I',b,to+27545*88);assert st(r[0])=='enFontType';defaults={f:o for f,t,o in(struct.unpack_from('<iii',b,p)for p in range(fd,fd+fs,12))if o>=0};enum=[]
for f in range(r[8]+1,r[8]+r[18]):
 ni,ti,token=struct.unpack_from('<IiI',b,fo+f*12);p=do+defaults[f];x=b[p];assert x<128;value=-(x>>1)-1 if x&1 else x>>1;enum.append({'name':st(ni),'value':value,'fieldIndex':f,'metadataOffset':p,'encodedHex':b[p:p+1].hex()})
assert next(x['name']for x in enum if x['value']==1)=='TitleFont'
anchorType=struct.unpack_from('<8I8i8H2I',b,to+30312*88);assert st(anchorType[0])=='TextAnchor';anchorEnum=[]
for fi in range(anchorType[8]+1,anchorType[8]+anchorType[18]):
 ni,ti,tok=struct.unpack_from('<IiI',b,fo+fi*12);pos=do+defaults[fi];encoded=b[pos];assert encoded<128;anchorEnum.append({'name':st(ni),'value':encoded>>1,'fieldIndex':fi,'metadataOffset':pos,'encodedHex':b[pos:pos+1].hex()})
assert [(x['name'],x['value'])for x in anchorEnum]==[('Left',0),('Middle',1),('Right',2)]
raw=(rec/'overhead-font-format-string.bin').read_bytes();n=struct.unpack_from('<I',raw,8)[0];fmt=raw[12:12+n*2].decode('utf-16-le');assert fmt=='UGUI/SystemRes/904_Common/Font/{0}.prefab';logical=fmt.format('TitleFont');canonical='HOK/Common/'+logical.removesuffix('.prefab');key=hash_bytes(canonical.lower().encode());registry={r.key:bytes(r.value)for r in Database(v/'d9a717596b9b9855.bin').records()};value=registry[bytes.fromhex(key)];k=value[:8].hex();pid=struct.unpack('<q',value[8:])[0];go=load(k).objects[pid].read_typetree();assert go['m_Name']=='TitleFont';texts=[]
for r in go['m_Component']:
 ck,co=resolve(k,r['component']);d=co.read_typetree()
 if 'm_FontData'in d:texts.append((ck,co,d))
assert len(texts)==1;ck,co,d=texts[0];fk,font=resolve(ck,d['m_FontData']['m_Font']);f=font.read_typetree();assert f['m_Name']=='EN_Bold';fontbytes=bytes(f.pop('m_FontData'));assert fontbytes[:4]==b'\0\1\0\0';fp=root/'public/assets/native/fonts/EN_Bold.ttf';assert fp.read_bytes()==fontbytes
# Retain exact source sfnt metrics; CSS em size is not visible glyph bounds.
num=struct.unpack_from('>H',fontbytes,4)[0];tabs={}
for i in range(num):tag,checksum,offset,length=struct.unpack_from('>4sIII',fontbytes,12+16*i);tabs[tag.decode()]={'offset':offset,'length':length}
head=tabs['head']['offset'];hhea=tabs['hhea']['offset'];metrics={'unitsPerEm':struct.unpack_from('>H',fontbytes,head+18)[0],'hheaAscender':struct.unpack_from('>h',fontbytes,hhea+4)[0],'hheaDescender':struct.unpack_from('>h',fontbytes,hhea+6)[0],'hheaLineGap':struct.unpack_from('>h',fontbytes,hhea+8)[0]}
lib=rec/'libil2cpp-valid.so';rawlib=lib.read_bytes()
with lib.open('rb')as fh:segs=[dict(s.header)for s in ELFFile(fh).iter_segments()if s['p_type']=='PT_LOAD']
md=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);code=[]
for name,addr,size in [('AtlasInfo.get_Font',0x75ad7cc,0xb0),('AtlasInfo.RefreshFont',0x75ad884,0x370),('AtlasInfo.GetFontByPrefabPath',0x75adbf4,0x298),('CI18NCenter.GetFontPathByFontType',0x73718c8,0xd4),('CI18NCenter.cctor.font-format-assignment',0x736b274,16),('Text3D.GetUsedFontSize',0x5102724,0x1cc),('Text3D.GenerateMesh.scale',0x50fffd4,0x120),('Text3D.GetGlyphInfo',0x5101e08,0x304),('Text3D.CalculateBaseLine',0x510210c,0x2d4),('Text3D.GetLeftPosition',0x5102544,0x1e0)]:
 s=next(s for s in segs if s['p_vaddr']<=addr and addr+size<=s['p_vaddr']+s['p_filesz']);offset=s['p_offset']+addr-s['p_vaddr'];bb=rawlib[offset:offset+size];code.append({'name':name,'rva':hex(addr),'size':size,'sha256':hashlib.sha256(bb).hexdigest(),'instructions':[{'rva':hex(i.address),'op':i.mnemonic+' '+i.op_str}for i in md.disasm(bb,addr)]})
profiles=json.loads((root/'public/reference/native-hud-overhead/profiles.json').read_text());soul=next(n for p in profiles['profiles']if p['sourceFileKey']=='c3ea773931f200bb'for n in p['nodes']if n['name']=='SoulLevel');assert soul['serializedFields']['m_fontSize']==30 and soul['serializedFields']['m_useSmartFontSize']==0;assert profiles['atlas']['serializedFields']['m_FontGroupId']==1 and profiles['atlas']['serializedFields']['m_font']['m_PathID']=='0'
report={'schemaVersion':1,'authority':'Retained APK source prefab/font full64 joins, metadata enum and shipped native consumers; passive literal read only.','sourceMetadataSha256':sha(rec/'global-metadata-o0.dat'),'sourceLibrarySha256':sha(lib),'enum':enum,'anchorEnum':anchorEnum,'format':{'value':fmt,'staticSlotRva':'0xf2db300','classStaticFieldOffset':'0x40','receipts':[str(rec/x)for x in ['overhead-font-format-literal.bin.json','overhead-font-format-string.bin.json']]},'fontGroup':1,'fontType':'TitleFont','logicalPath':logical,'canonicalCommonPath':canonical,'registryKey':key,'registryValueHex':value.hex(),'prefab':source(k,pid),'textComponent':source(ck,co.path_id),'fontPPtr':d['m_FontData']['m_Font'],'font':{'source':source(fk,font.path_id),'serializedFields':f,'ttf':{'url':'/assets/native/fonts/'+fp.name,'sha256':sha(fp),'bytes':len(fontbytes)},'sfntMetrics':metrics},'textSource':soul['source'],'scale':{'fontSize':30,'useSmartFontSize':False,'sourceAncestorScales':[x['localScale']for x in soul['ancestorChain']],'pixelToWorldFormula':'2*orthographicSize/1080','meshHeightFormula':'usedFontSize*pixelToWorld (smart=false); glyph bounds independently returned by Font.GetCharacterInfo at requested size and rounded before same factor','sourceOrthoSize':50,'meshHeightAtSourceOrtho':30*100/1080,'screenEmAt720HeightAndUnitParentScale':20,'screenEmFormula':'fontSize*viewportHeight/1080 (same orthographic camera, unit inherited scale)','projectionProof':'/reference/native-hud-overhead/projection-policy.json','anchor':{'value':1,'enumTypeDefinitionIndex':30312,'name':'Middle','horizontalStartFormula':'-0.5*lineWidth','verticalReferenceGlyph':')','fallbackReferenceGlyph':'A','baselineFormula':'roundTiesEven(CharacterInfo.vert.y + CharacterInfo.vert.height/2)','glyphBoundsFormula':'top=roundTiesEven(vert.y+vert.height-baseline); bottom=roundTiesEven(vert.y-baseline); x bounds rounded separately; scale all by pixelToWorld'},'cssFaceAlreadyConfigured':{'family':'Native HOK Text','weight':700}},'code':code,'limits':['Exact packaged HOK/Common default font binding; active I18N language/resource-policy override and hot updates are not claimed.','CSS em size is not visible glyph height; exact TTF supplied, native glyph hinted rounding and Font.GetCharacterInfo differ from browser rasterization.','Parent runtime pool/group Transform scale and active camera overrides remain independent; unit source ancestors do not prove active group scale.','No target calls, writes, font-selection changes or app source edits.']}
dest.write_text(json.dumps(browser_safe(report),indent=2)+'\n');
module=root/'src/native-overhead-font.ts';bindingHash=sha(dest);module.write_text('// Generated by tools/extraction/export_native_overhead_font.py; Common default, active language override unresolved.\nexport const NATIVE_OVERHEAD_FONT = '+json.dumps({'url':'/assets/native/fonts/EN_Bold.ttf','family':'Native HOK Text','weight':700,'sourceFamily':'HOK-title','fontSha256':sha(fp),'bindingSha256':bindingHash,'bindingUrl':'/reference/native-hud-overhead/font-resolution.json','sourceFontSize':30,'sourceColorRgba':[199,199,199,255],'useSmartFontSize':False,'referenceHeight':1080,'sourceOrthoSize':50,'anchor':report['scale']['anchor'],'limits':report['limits']},indent=2)+' as const;\n\n/** Unit inherited scale and same orthographic camera only; returns requested em size, not ink bounds. */\nexport function nativeOverheadFontSize(viewportHeight: number): number {\n  return NATIVE_OVERHEAD_FONT.sourceFontSize * viewportHeight / NATIVE_OVERHEAD_FONT.referenceHeight;\n}\n');print(json.dumps({'font':f['m_Name'],'ttfBytes':len(fontbytes),'fontKey':fk,'metrics':metrics,'meshHeight':report['scale']['meshHeightAtSourceOrtho']}))
