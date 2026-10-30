#!/usr/bin/env python3
"""Native CTextManager key→JavaHashCodeUInt64→exact retained English text index."""
import argparse,hashlib,json,struct
from pathlib import Path
from decode_localization_table import text_index

def java_hash64(text):
 value=0
 for(unit,)in struct.iter_unpack('<H',text.encode('utf-16-le')):value=(31*value+unit)&0xffffffffffffffff
 return value

def main():
 p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('keys',nargs='+');a=p.parse_args();r=a.reference/'recovered';lookup,source=text_index(a.reference/'localization/volume-2000000000/3cd364534e742e9d.bin');rows=[]
 for key in a.keys:
  normalized=key.strip();value=java_hash64(normalized)
  if value not in lookup:raise KeyError(('Native key not present in exact retained English index',key,hex(value)))
  rows.append({'key':key,'trimmedKey':normalized,'hashHex':f'0x{value:016x}',**lookup[value]})
 methods=[]
 for f in ['hud-java-hash-method.json','hud-text-lookup-methods-annotated.json']:
  methods.extend(m for m in json.loads((r/f).read_text())['methods']if m['rva']in['0x7b564e0','0x434bac0'])
 report={'schemaVersion':1,'apkVersion':'12.1.1.6','apkSha256':'1704febca36a0540b23780a7cf76bba5af9fff37f846444b4f8b55be11387e6f','authority':'Native key literals passed to CTextManager.GetText; exact native UTF16 JavaHashCodeUInt64 algorithm; exact retained global English text index byte join. No translation inference.','source':source,'sourcePackages':[{'member':'assets/bin/Data/Package/builtin/2000000000/2000000000.db','sha256':'48fe774138765358a5d69576c51e6137459a73d54e7f1d17e42be0b497fb873b'},{'member':'assets/bin/Data/Package/builtin/2000000000/2000000000_0.db','sha256':'884d4d3c42f04c0a7d465b349fc553d3fdfb7b28f288c442e716b9054c08fbe8'}],'hashRule':{'keyConsumerRva':'0x434bac0','hashMethodRva':'0x7b564e0','initialValue':0,'step':'h=(h*31+unsignedUTF16CodeUnit)mod2^64','normalization':'CTextManager consumer trims key; no case folding or filename hashing.'},'entries':rows,'methods':methods,'limits':['English text bytes and key join are retained static APK.6 evidence; active match language/patch precedence is not invoked or inferred.','This helper fails for missing exact keys rather than translating authored labels or inventing English fallbacks.']};a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps({r['key']:r['text']for r in rows}))
if __name__=='__main__':main()
