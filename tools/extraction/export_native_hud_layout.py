#!/usr/bin/env python3
"""Export static battle UI geometry, enum bindings and data-only layout presets.
No game process access or CLR deserialization. Root canvas rect is zero in source;
derived bounds explicitly assume initialization to the form reference resolution.
"""
import argparse,hashlib,json,math,re,sqlite3,struct
from pathlib import Path
import UnityPy
from UnityPy.export.Texture2DConverter import parse_image_data
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,hash_bytes,browser_safe
from decode_nrbf_layout import Reader
FORMS={'148ebd4a86362259':'enBattleFormWidget','e3b66349d1c7aa1b':None,'8c186b2a5e784990':None,'5a146d1fc8e2d7ef':'enBattleJoystickFormWidget','1100e236e30dff17':'enBattleJoystickFormWidget','5c550cc28ebb5789':'enSkillButtonFormWidget','5747eace65571e1f':'enBattleCameraMoveFormWidget'}
PROFILES={'24770a5936ed7ced':'CustomLayoutSetting_Global','ac5740f4bedcead4':'CustomLayoutSystemPreset','de23467ccc25b1bf':'CustomLayoutCustomPreset11','8527134eb7120cdd':'CustomLayoutCustomPreset10'}
def sha(raw):return hashlib.sha256(raw).hexdigest()
def metadata_enums(path):
 b=path.read_bytes();assert struct.unpack_from('<II',b)==(0xfab11baf,29)
 def sec(p):return struct.unpack_from('<II',b,p)
 so,sl=sec(24);to,tl=sec(160);fo,fl=sec(96);fd,fs=sec(64);do,ds=sec(72)
 def s(i):p=so+i;return b[p:b.index(0,p)].decode('utf8')
 def uint(p):
  f=b[p];p+=1
  if f<128:return f,p
  if f<192:return((f&63)<<8)|b[p],p+1
  if f<224:return((f&31)<<24)|(b[p]<<16)|(b[p+1]<<8)|b[p+2],p+3
  if f==240:return struct.unpack_from('<I',b,p)[0],p+4
  if f==254:return 0xfffffffe,p
  if f==255:return 0xffffffff,p
  raise ValueError('Invalid compressed enum integer')
 defaults={fi:di for fi,ti,di in(struct.unpack_from('<iii',b,p)for p in range(fd,fd+fs,12))if di>=0};out=[]
 for i in range(tl//88):
  row=struct.unpack_from('<8I8i8H2I',b,to+i*88);name=s(row[0])
  if name not in set(FORMS.values())|{'enSkillButtonCustomWidget','SkillSlotType','enUIListType'} and not('CustomLayout'in name and('Condition'in name or'FormIndex'in name)):continue
  fields=[]
  for fi in range(row[8],row[8]+row[18]):
   ni,ti,tok=struct.unpack_from('<IiI',b,fo+fi*12)
   if fi not in defaults:continue
   p=do+defaults[fi];n,end=uint(p);value=-(n>>1)-1 if n&1 else n>>1
   fields.append({'name':s(ni),'value':value,'fieldIndex':fi,'metadataOffset':p,'encodedHex':b[p:end].hex()})
  out.append({'name':name,'namespace':s(row[1]),'typeDefinitionIndex':i,'fields':fields})
 return {'sha256':sha(b),'enums':out}
def expand(graph):
 objects=graph['objects']
 def ex(v,seen=()):
  if isinstance(v,dict)and'$ref'in v:
   i=str(v['$ref'])
   if i in seen:raise ValueError('Unexpected cycle in profile projection')
   n=objects[i];seen=seen+(i,)
   if n['kind']=='string':return n['text']
   if n['kind']=='array':return[ex(x,seen)for x in n['items']]
   typ,m=n['type'],n['members']
   if typ.startswith('System.Collections.Generic.List'):return ex(m['_items'],seen)[:m['_size']]
   if typ.startswith('System.Collections.Generic.Dictionary'):return{str(x['key']):x['value']for x in ex(m['KeyValuePairs'],seen)}
   return{k:ex(x,seen)for k,x in m.items()}
  if isinstance(v,list):return[ex(x,seen)for x in v]
  return v
 return ex({'$ref':graph['rootId']})
def export(volume,metadata,output,assets,stream_volume=None,all_widgets=False,asset_url_base=None):
 if asset_url_base is None:asset_url_base="/"+assets.resolve().relative_to(Path("public").resolve()).as_posix()+"/"
 enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');db=sqlite3.connect(volume/'catalog.sqlite');cache={};decoded={};hashes={};nodes={};forms=[];errors=[];all_images=[];atlas_exports={}
 output.mkdir(parents=True,exist_ok=True);assets.mkdir(parents=True,exist_ok=True)
 enums=metadata_enums(metadata);emap={e['name']:{f['value']:f['name']for f in e['fields']}for e in enums['enums']}
 # MonoScript path IDs have unique script names in this catalog; verify before use.
 sm={}
 for pid,name in db.execute("select path_id,name from objects where type='MonoScript'"):
  if pid in sm:assert sm[pid]==name
  sm[pid]=name
 def load(k):
  if k not in cache:
   e=UnityPy.load(str(volume/(k+'.bin')));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
  return cache[k]
 def data(k,o):
  if(k,o.path_id)not in decoded:decoded[k,o.path_id]=o.read_typetree()
  return decoded[k,o.path_id]
 def source(k,pid):
  if k not in hashes:hashes[k]=sha((volume/(k+'.bin')).read_bytes())
  return {'fileKey':k,'pathId':str(pid),'sha256':hashes[k]}
 def resolve(k,ref):
  if not int(ref['m_PathID']):return None,None
  a=load(k);tk=guid_key(a.externals[ref['m_FileID']-1].guid)if ref['m_FileID']else k
  return tk,load(tk).objects[int(ref['m_PathID'])]
 def refinfo(k,ref):
  if not ref or not int(ref.get('m_PathID',0)):return None
  tk,o=resolve(k,ref);return dict(source(tk,o.path_id),type=o.type.name,name=data(tk,o).get('m_Name'))
 def tree(k,o):
  d=data(k,o);gk,go=resolve(k,d['m_GameObject']);gd=data(gk,go);parent=d.get('m_Father');pid=int(parent['m_PathID'])if parent else 0;anc=[]
  if pid:
   pk,po=resolve(k,parent);pn=tree(pk,po);anc=pn['ancestors']+[pn['id']];path=pn['path']+'/'+gd['m_Name'];active=pn['activeChain']+[gd['m_IsActive']]
  else:path=gd['m_Name'];active=[gd['m_IsActive']]
  ident=k+':'+str(o.path_id)
  if ident in nodes:return nodes[ident]
  row={'id':ident,'source':source(k,o.path_id),'gameObject':source(gk,go.path_id),'path':path,'name':gd['m_Name'],'activeChain':active,'ancestors':anc,'rect':d,'components':[]}
  nodes[ident]=row
  for cr in gd.get('m_Component',[]):
   ck,co=resolve(gk,cr['component'])
   if co.type.name not in ['MonoBehaviour','Canvas','CanvasGroup']:continue
   cd=data(ck,co);script=sm.get(int(cd.get('m_Script',{}).get('m_PathID',0)))
   row['components'].append({'source':source(ck,co.path_id),'type':co.type.name,'script':script,'data':cd})
  return row
 for key,enum in FORMS.items():
  a=load(key)
  for o in a.objects.values():
   if o.type.name=='RectTransform':tree(key,o)
  roots=[r for r in nodes.values()if r['source']['fileKey']==key and not r['ancestors']];assert len(roots)==1
  root=roots[0];comps={c['script']or c['type']:c for c in root['components']};form=comps['CUIFormScript'];fd=form['data'];go_map={r['gameObject']['pathId']:r for r in nodes.values()if r['source']['fileKey']==key};widgets=[]
  for i,ref in enumerate(fd['m_formWidgets']):
   target=go_map.get(str(ref['m_PathID']))
   widgets.append({'index':i,'enum':emap.get(enum,{}).get(i),'pptr':ref,'target':target['id']if target else None})
  fields={k:v for k,v in fd.items()if k not in ['m_formWidgets','m_GameObject','m_Script','m_Name']}
  forms.append({'name':root['name'],'root':root['id'],'source':source(key,int(form['source']['pathId'])),'formData':fields,'canvasScaler':comps.get('CanvasScaler'),'canvas':comps.get('Canvas'),'languageStatus':comps.get('CUISpecialLangStatus'),'widgetEnum':enum,'widgets':widgets})
 profiles=[]
 for key,name in PROFILES.items():
  text=[o for o in load(key).objects.values()if o.type.name=='TextAsset'and data(key,o).get('m_Name')==name];assert len(text)==1;o=text[0];raw=data(key,o)['m_Script'].encode('utf8','surrogateescape');g=Reader(raw).parse();project=expand(g)
  profiles.append({'name':name,'source':source(key,o.path_id),'payloadSha256':g['sha256'],'bytes':g['bytes'],'consumed':g['consumed'],'recordCounts':g['recordCounts'],'data':project})
 # Join each preset name to actual unique descendant names. Missing/ambiguous targets remain explicit.
 for p in profiles:
  for f in p['data'].get('formDataList',[]):
   matches=[r for r in forms if r['name']==f['setting']['formName']]
   for n in f['nodeDataList']:
    n['targetMatches']={}
    for field in ['sourceWidgetName','positionTargetWidgetName','scaleTargetWidgetName','alphaTargetWidgetName']:
     name=n['setting'][field]
     n['targetMatches'][field]=[r['id']for r in nodes.values()if r['name']==name and any(r['id']==m['root']or m['root']in r['ancestors']for m in matches)]if name else[]
 selected=set();controls=[]
 for form in forms:
  key=form['source']['fileKey'];wanted=[]
  if key=='148ebd4a86362259':wanted=[r for r in nodes.values()if r['source']['fileKey']==key and(re.search(r'/ScoreBoardTime(/|$)',r['path'])or('/ScoreBoard/'in r['path']and r['name']in ['Kill','Death','Assist','Vs','LeftScore','RightScore','Icon_kill','Icon_dead','Icon_help','btnViewBattleInfo'])or r['name']in ['Mini','Minimap3DUIAnchor'])]
  elif key=='5c550cc28ebb5789':wanted=[nodes[w['target']]for w in form['widgets']if w['target']and w['index']in [0,1,2,3,5,7,8,9,10,11,12,13,14,15,16,45,46,47,48]]
  elif key in ['5a146d1fc8e2d7ef','1100e236e30dff17','5747eace65571e1f']:wanted=[nodes[w['target']]for w in form['widgets']if w['target']]
  elif all_widgets:wanted=[nodes[w['target']]for w in form['widgets']if w['target']]
  for n in wanted:
   selected.add(n['id']);controls.append({'node':n['id'],'form':form['name'],'widgetBindings':[w for w in form['widgets']if w['target']==n['id']]})
   # Retain actual image/text children of priority control groups, including inactive alternatives.
   for r in nodes.values():
    if n['id']in r['ancestors'] and '/Panel_TipInfo/'not in r['path']and any(c['script']in ['CUIImage','Image','RawImage','CUIDynamicBatchRawImage','Text2','Text','TextMeshProUGUI','CUIButtonRegion']for c in r['components']):selected.add(r['id'])
 # Include preset targets and every ancestor required for transform reconstruction.
 for p in profiles:
  for f in p['data'].get('formDataList',[]):
   for n in f['nodeDataList']:
    for targets in n['targetMatches'].values():selected.update(targets)
 for ident in list(selected):selected.update(nodes[ident]['ancestors'])
 for f in forms:selected.add(f['root'])
 def derived(n,reference):
  # Local 2D affine with local rect dimensions; root is explicitly replaced, never treated as shipped size.
  chain=[nodes[i]for i in n['ancestors']]+[n];size=[reference['x'],reference['y']];pivot=[0,0];M=[1,0,0,1,0,0]
  for r in chain[1:]:
   d=r['rect'];q=d['m_LocalRotation']
   if 'm_AnchorMin' not in d:return {'unavailable':'Transform ancestor has no RectTransform anchor geometry; raw TRS retained'}
   if abs(q['x'])+abs(q['y'])>1e-5:return {'unavailable':'Non-planar rotation in ancestor chain'}
   amin=d['m_AnchorMin'];amax=d['m_AnchorMax'];p=d['m_Pivot'];ap=d['m_AnchoredPosition'];sd=d['m_SizeDelta'];s=d['m_LocalScale'];new=[size[j]*(amax[a]-amin[a])+sd[a]for j,a in enumerate(['x','y'])];pos=[size[j]*(-pivot[j]+amin[a]+(amax[a]-amin[a])*p[a])+ap[a]for j,a in enumerate(['x','y'])];angle=2*math.atan2(q['z'],q['w']);co,si=math.cos(angle),math.sin(angle);A=[co*s['x'],si*s['x'],-si*s['y'],co*s['y'],*pos];a,b,c,d_,e,f_=M;g,h,i,j,k,l=A;M=[a*g+c*h,b*g+d_*h,a*i+c*j,b*i+d_*j,a*k+c*l+e,b*k+d_*l+f_];size=new;pivot=[p['x'],p['y']]
  corners=[]
  for x,y in [(0,0),(1,0),(1,1),(0,1)]:
   x=(x-pivot[0])*size[0];y=(y-pivot[1])*size[1];corners.append({'x':M[0]*x+M[2]*y+M[4],'y':M[1]*x+M[3]*y+M[5]})
  xs=[x['x']for x in corners];ys=[x['y']for x in corners]
  return {'coordinateSystem':'bottom-left form logical units','unscaledLocalSize':dict(zip(['x','y'],size)),'corners':corners,'bounds':{'x':min(xs),'y':min(ys),'width':max(xs)-min(xs),'height':max(ys)-min(ys)},'rootAssumption':'root rect [0,0,referenceWidth,referenceHeight], unit XY scale; runtime initialized canvas not observed'}
 def atlas(key,o):
  ident=key+':'+str(o.path_id)
  if ident in atlas_exports:return atlas_exports[ident]
  d=data(key,o);s=d['m_StreamData'];stream=hash_bytes(('/'+s['path'].replace('\\','/').lower()).encode())if s['path']else None
  stream_path=volume/(stream+'.bin')if stream else None
  if stream and not stream_path.exists()and stream_volume:stream_path=stream_volume/(stream+'.bin')
  raw=stream_path.read_bytes()if stream else d['image data'];start=s['offset']if stream else 0;length=s['size']if stream else len(raw);assert 0<=start<=start+length<=len(raw)
  image=parse_image_data(raw[start:start+length],d['m_Width'],d['m_Height'],d['m_TextureFormat'],(2022,3,0,0),13,None,True);filename=re.sub('[^A-Za-z0-9_.-]','_',d['m_Name'])+'-'+key+'.png';image.save(assets/filename)
  row={'source':source(key,o.path_id),'name':d['m_Name'],'url':asset_url_base+filename,'pngSha256':sha((assets/filename).read_bytes()),'width':d['m_Width'],'height':d['m_Height'],'format':d['m_TextureFormat'],'stream':{'key':stream,'sha256':sha(raw),'offset':start,'size':length,'reconstructionDirectory':stream_path.parent.name if stream else None}};atlas_exports[ident]=row;return row
 def image_binding(k,d):
  lod=d.get('uilodComp',{});sp=d.get('m_Sprite');out={'serializedSpritePPtr':sp,'serializedSprite':refinfo(k,sp)if sp else None,'lod':lod,'normalLod':d.get('uiNormalLodComp'),'candidates':[]}
  if sp and int(sp['m_PathID']):
   tk,so=resolve(k,sp);candidates=[(tk,so,'direct Sprite PPtr')]
  elif lod.get('lod3Name')and lod.get('lod3Path'):
   stem=Path(lod['lod3Path']).stem;candidates=[]
   for tk,pid in db.execute("select s.file_key,s.path_id from objects s where s.type='Sprite' and s.name=? and exists(select 1 from objects t where t.file_key=s.file_key and t.type='Texture2D'and t.name=?)",(lod['lod3Name'],stem)):
    candidates.append((tk,load(tk).objects[pid],'serialized LOD3 atlas basename + exact sprite name; resource-path resolver not independently validated'))
  else:candidates=[]
  for tk,so,authority in candidates:
   try:
    sd=data(tk,so);rd=sd['m_RD'];ak,to=resolve(tk,rd['texture']);tex=atlas(ak,to)
    out['candidates'].append({'association':authority,'sprite':source(tk,so.path_id),'name':sd['m_Name'],'texture':tex['url'],'textureSource':source(ak,to.path_id),'rect':sd['m_Rect'],'textureRect':rd['textureRect'],'textureRectOffset':rd['textureRectOffset'],'atlasRectOffset':rd.get('atlasRectOffset'),'pivot':sd['m_Pivot'],'border':sd['m_Border'],'pixelsToUnits':sd['m_PixelsToUnits'],'settingsRaw':rd['settingsRaw'],'renderDataKey':sd['m_RenderDataKey'],'limits':['Full source texture exported; no arbitrary crop, packed mesh, nine-slice or shader emulation applied.']})
   except Exception as err:errors.append({'kind':'sprite','key':tk,'pathId':str(so.path_id),'error':str(err)})
  return out
 final_nodes=[]
 for ident in sorted(selected):
  n=nodes[ident];f=next(f for f in forms if f['root']==ident or f['root']in n['ancestors']);r={k:v for k,v in n.items()if k!='components'};r['referenceBounds']=derived(n,f['formData']['m_referenceResolution']);cs=[]
  for c in n['components']:
   name=c['script']or c['type'];d=c['data']
   if name in ['CUIFormScript','CanvasScaler','Canvas']:continue
   if name in ['CUIImage','Image','CUIButtonRegion','RawImage']:
    cd={k:v for k,v in d.items()if k not in ['m_GameObject','m_Script','m_Name','m_OnCullStateChanged']};cd['imageBinding']=image_binding(c['source']['fileKey'],d);all_images.append({'node':ident,'component':c['source'],'binding':cd['imageBinding']})
   elif name in ['Text','Text2','TextMeshProUGUI','CUIDynamicBatchRawImage','CUIAnimationScript','CUIComponent','Outline','Shadow','CUIJoystickScript','CUIMirror','CUIEventScript','CUILocalizationScript','CUILocalizationFontSize','CUISpecialLangStatus','CUIListScript','CUIListElementScript','ScrollRect','CUIScrollRect','GradientColor','CanvasGroup']or re.search('Adapt|SafeArea|Scale|Layout|Anchor',name):cd={k:v for k,v in d.items()if k not in ['m_GameObject','m_Script','m_Name']}
   else:continue
   cs.append({'source':c['source'],'script':name,'data':cd})
  r['components']=cs;final_nodes.append(r)
 apk=json.loads(Path('public/assets/native/heroes/manifest.json').read_text());report={'schemaVersion':1,'apkVersion':apk['apkVersion'],'apkSha256':apk['apkSha256'],'authority':'APK 12.1.1.6 static serialized UI defaults and packaged preset data; no active gameplay layout observed','metadataEnums':enums,'forms':forms,'controls':controls,'nodes':final_nodes,'profiles':profiles,'textures':list(atlas_exports.values()),'errors':errors,'limits':['Form roots serialize zero size and zero scale; referenceBounds substitute full form reference rect and unit root XY scale. They are reproducible canonical derivations, not observed screen pixels.','Custom layout profile selection, global language/RTL, safe areas, user settings, dynamic hero/skill icons, equipment visibility and runtime animations remain unresolved.','Utility slot numbers are exported without guessing recall/recover/flash assignments from shared placeholder labels.','LOD named-atlas matches are marked separately from direct serialized PPtrs. Full PNG atlases preserve source identity, not composed UI appearance.','Active emulator assets auto-patched to .7 before legal gate; this export reads only retained APK .6 sources.']}
 report['errors']=list({json.dumps(e,sort_keys=True):e for e in errors}.values())
 node_index={n['id']:n for n in final_nodes};compact=[]
 for control in controls:
  n=node_index[control['node']];visuals=[]
  for r in final_nodes:
   if r['id']!=n['id']and n['id']not in r['ancestors']:continue
   if len(r['ancestors'])-len(n['ancestors'])>2:continue
   for c in r['components']:
    if 'imageBinding'in c['data']:visuals.append({'node':r['id'],'path':r['path'],'activeChain':r['activeChain'],'referenceBounds':r['referenceBounds'],'imageBinding':c['data']['imageBinding']})
  compact.append(dict(control,path=n['path'],activeChain=n['activeChain'],rect=n['rect'],referenceBounds=n['referenceBounds'],visuals=visuals))
 summary={'schemaVersion':1,'apkVersion':report['apkVersion'],'apkSha256':report['apkSha256'],'authority':report['authority'],'detail':'/'+(output.resolve().relative_to(Path('public').resolve())/'layout.json').as_posix(),'controls':compact,'forms':[{k:v for k,v in f.items()if k not in ['widgets']}for f in forms],'limits':report['limits']}
 (output/'controls.json').write_text(json.dumps(browser_safe(summary),ensure_ascii=False,indent=2)+'\n')
 (output/'layout.json').write_text(json.dumps(browser_safe(report),ensure_ascii=False,indent=2)+'\n');(assets/'manifest.json').write_text(json.dumps(browser_safe({'apkVersion':report['apkVersion'],'apkSha256':report['apkSha256'],'textures':report['textures'],'errors':report['errors']}),indent=2)+'\n');print(json.dumps({'forms':len(forms),'nodes':len(final_nodes),'controls':len(controls),'profiles':len(profiles),'textures':len(atlas_exports),'errors':len(report['errors'])}))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--volume',type=Path,required=True);p.add_argument('--metadata',type=Path,required=True);p.add_argument('--stream-volume',type=Path,help='Corrected reconstruction of the same APK resource DB; never a live patch volume');p.add_argument('--output',type=Path,default=Path('public/reference/native-hud-layout'));p.add_argument('--assets',type=Path,default=Path('public/assets/native/hud-layout'));a=p.parse_args();export(a.volume,a.metadata,a.output,a.assets,a.stream_volume)
