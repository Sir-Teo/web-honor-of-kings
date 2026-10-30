import argparse,json,struct,re
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('inventory',type=Path);p.add_argument('output',type=Path);a=p.parse_args();v=a.volume;out=[]
for item in json.loads(a.inventory.read_text()):
 b=(v/item['file']).read_bytes();count=struct.unpack_from('<I',b,8)[0];start=struct.unpack_from('<Q',b,144)[0];pos=start;strings={};matches={}
 if start>len(b):continue
 try:
  for _ in range(count):
   end=b.index(0,pos+8);text=b[pos+8:end].decode('utf8');strings[pos]=text
   if re.search('PVP_16_Design|ART_Valley|SceneMesh_Export',text,re.I):matches[pos]=text
   pos=(end+4)//4*4
  if pos!=len(b):continue
 except Exception:continue
 if not matches:continue
 references=[]
 for row in range(item['record_count']):
  base=152+row*item['record_size'];fields=[]
  for offset in range(0,item['record_size']-7,4):
   value=struct.unpack_from('<Q',b,base+offset)[0];ref=((value>>40)&0xffffff)*4
   if ref in matches:fields.append({'offset':offset,'stringId':hex(value),'dictionaryOffset':ref,'text':matches[ref]})
  if fields:
   known=[]
   for offset in range(0,min(112,item['record_size'])-7,8):
    value=struct.unpack_from('<Q',b,base+offset)[0];ref=((value>>40)&0xffffff)*4
    if ref in strings:known.append({'offset':offset,'text':strings[ref]})
   references.append({'rowIndex':row,'rowByteOffset':base,'firstU32':struct.unpack_from('<I',b,base)[0],'fields':fields,'leadingStaticStrings':known})
 out.append({'source':item,'dictionaryMatches':matches,'references':references})
a.output.write_text(json.dumps(out,indent=2));print('matching source tables',len(out),'row references',sum(len(x['references'])for x in out))
