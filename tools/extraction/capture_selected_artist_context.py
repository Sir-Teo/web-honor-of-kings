#!/usr/bin/env python3
"""Bounded passive managed BattleLogic→CLevelContext artist pointer collector.
No target invocation/initialization, heap scan, UI, writes or lifecycle operations.
Requires an explicitly selected PID/load bias and a fresh output directory.
"""
import argparse,datetime,hashlib,json,struct,subprocess,sys
from pathlib import Path
from elftools.elf.elffile import ELFFile
p=argparse.ArgumentParser();p.add_argument('--adb',type=Path,required=True);p.add_argument('--serial',default='emulator-5554');p.add_argument('--pid',type=int,required=True);p.add_argument('--il2cpp-base',type=lambda x:int(x,0),required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--artist-config-paths',action='store_true',help='Independent bounded read of BattleLogic LevelConfigMgr.artistPaths String[]; no historical load inference');p.add_argument('--resource-single-key',action='store_true',help='Requires --resource-find-entry; one exact Lowest bucket/collision chain only with numeric equality validation');p.add_argument('--resource-find-entry',action='store_true',help='Requires --resource-view-fields; capture exact single-key FindEntry code target, no bucket/entry scan');p.add_argument('--resource-view-fields',action='store_true',help='Requires --resource-cache-inputs; unwrap views and capture exact dictionary TryGet code, no entries scan');p.add_argument('--resource-cache-inputs',action='store_true',help='Requires --lod-final-branch; source-bound five policy cache pointers and resource-key delegate, no lookup invocation');p.add_argument('--lod-final-branch',action='store_true',help='Requires --lod-values; read exact BattleLogic predicate byte and qualify cached ModelLOD branch');p.add_argument('--lod-values',action='store_true',help='Requires --lod-return-fields; capture source value field, conversion callback, cache singleton and predicate');p.add_argument('--lod-return-fields',action='store_true',help='Requires --lod-branches; capture exact delegate+8 target and contained virtual288 getter');p.add_argument('--lod-branches',action='store_true',help='Requires --lod-inputs; capture exact patch bits, cache delegate and contained quality getter');p.add_argument('--lod-inputs',action='store_true',help='Capture only source-bound artist suffix literals and current settings/provider fields; no target calls');p.add_argument('--artifact',type=Path,default=Path('/Users/teodev/Developer/hok-reference/recovered/libil2cpp-valid.so'));a=p.parse_args();assert not a.resource_single_key or a.resource_find_entry,'--resource-single-key requires --resource-find-entry';assert not a.resource_find_entry or a.resource_view_fields,'--resource-find-entry requires --resource-view-fields';assert not a.resource_view_fields or a.resource_cache_inputs,'--resource-view-fields requires --resource-cache-inputs';assert not a.resource_cache_inputs or a.lod_final_branch,'--resource-cache-inputs requires --lod-final-branch';assert not a.lod_final_branch or a.lod_values,'--lod-final-branch requires --lod-values';assert not a.lod_values or a.lod_return_fields,'--lod-values requires --lod-return-fields';assert not a.lod_return_fields or a.lod_branches,'--lod-return-fields requires --lod-branches';assert not a.lod_branches or a.lod_inputs,'--lod-branches requires --lod-inputs';assert not a.output.exists(),'Use a fresh receipt directory';a.output.mkdir(parents=True)
PKG='com.levelinfinite.sgameGlobal.midaspay';adb=[str(a.adb),'-s',a.serial];assert str(a.pid)in subprocess.check_output(adb+['shell','pidof',PKG],text=True).split()
maps=subprocess.check_output(adb+['exec-out',f"su 0 cat /proc/{a.pid}/maps"],text=True);(a.output/'maps.txt').write_text(maps)
lines=[s for s in maps.splitlines()if 'libil2cpp' in s];assert lines,'No mapped libil2cpp';assert any(int(s.split()[0].split('-')[0],16)-int(s.split()[2],16)==a.il2cpp_base for s in lines),'Selected load bias not present in fresh maps'
receipts=[];last_stage=None;anchors=[]
def read(n,p,l):
 global last_stage
 last_stage=n
 p&=0xffffffffffffff;assert 0x6000000000<p<0x8000000000 and 0<l<=8192,('Unadmitted address/length',n,hex(p),l)
 out=a.output/(n+'.bin');subprocess.run([sys.executable,str(Path(__file__).with_name('read_android_process_bytes.py')),'--adb',str(a.adb),'--serial',a.serial,'--package',PKG,'--pid',str(a.pid),'--address',hex(p),'--length',str(l),'--output',str(out)],check=True,capture_output=True)
 b=out.read_bytes();j=json.loads(out.with_suffix('.bin.json').read_text());assert hashlib.sha256(b).hexdigest()==j['sha256'];receipts.append(j)
 slices={'battlelogic-singleton-methodinfo':(0x20,8),'battlelogic-singleton-declaring-class':(0xc0,8),'battlelogic-singleton-target-class':(0xb8,8)}
 if not n.endswith('-end') and (n.startswith('lod-input-') or n in slices or n in ['battlelogic-singleton-methodinfo-cell','battlelogic-singleton-rgctx-entry','battlelogic-singleton-static','battlelogic-object-class','battlelogic-current-context-field','managed-level-context-object-class','managed-level-artist-field','managed-level-artist-string-header','managed-level-artist-string-text']):
  off,size=slices.get(n,(0,len(b)));anchors.append((n,p+off,b[off:off+size]))
 return b
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0xffffffffffffff
f=a.artifact.open('rb');e=ELFFile(f)
def source(v,l):
 s=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=v<v+l<=s['p_vaddr']+s['p_filesz']);f.seek(s['p_offset']+v-s['p_vaddr']);return f.read(l)
# Exact getter and generic singleton path; fail if runtime rewriting differs.
checks=[]
extra_checks=[('model-lod-getter',0x5900898,0x5c),('render-quality-fields',0x5900088,0x40),('render-settings-fallback-field',0x4984380,8),('quality-provider-field',0x49809c0,8),('quality-provider-dispatch',0x49809fc,0x34),('art-lod-suffixes',0x562a284,0xe0)] if a.lod_inputs else []
if a.artist_config_paths:extra_checks += [('persistent-configmgr-artist-paths',0x5db6628,12)]
if a.resource_single_key:extra_checks += [('resource-int64-hash',0xcea5204,12),('default-equality-static',0x515ab9c,0x68),('dictionary-null-comparer-chain',0xe55d0c0,0x118),('resource-content-field',0x6d5e8ac,8)]
if a.resource_find_entry:extra_checks += [('dictionary-tryget-find-dispatch',0xe55ed08,0x70)]
if a.resource_view_fields:extra_checks += [('dictionary-view-unwrap',0xe1d37c8,0x30),('dictionary-view-dispatch',0xe1d382c,0x14)]
if a.resource_cache_inputs:extra_checks += [('resource-policy-array',0x6d65a30,0x30),('resource-null-policy0-skip',0x6d65a60,0x30),('resource-null-policy3-skip',0x6d65b68,0x30),('resource-cache-dictionaries',0x6ec0b08,0x68),('resource-key-delegate-routing',0x6d5ffd0,0x60),('resource-key-range-dispatch',0x58ea9bc,0x38)]
if a.lod_final_branch:extra_checks += [('battlelogic-cache-predicate',0x6774e10,8),('cache-selected-quality-return',0x5900088,0x20)]
if a.lod_values:extra_checks += [('player-setting-value-fallback',0xdf22028,0x1c),('cache-singleton-return',0xd6491b0,0x2c)]
if a.lod_return_fields:extra_checks += [('func-delegate-thunk',0x3bcf93c,12),('player-setting-getter-wrapper',0xdf21e78,0x48)]
if a.lod_branches:extra_checks += [('check-need-hot',0x75296dc,0x20c),('graphic-wrapper-field',0xd2f002c,0x44),('graphic-wrapper-result-branch',0xd2f008c,0x40),('cache-delegate-route',0x58fff8c,0x120)]
for label,v,l in [('context-getter',0x6786284,16),('artist-getter',0x69847d0,8),('singleton-getter',0xd648f84,0x30),('singleton-static-return',0xd649044,0x6c),('configmgr-instance-call',0x67862c4,0x24),('managed-string-length-consumer',0xcc3b610,0x24)]+extra_checks:
 b=read(label,a.il2cpp_base+v,l);assert b==source(v,l),f'Source/runtime code differs: {label}';checks.append({'rva':hex(v),'length':l,'sha256':hashlib.sha256(b).hexdigest()})
def cname(n,obj):
 cls=q(read(n+'-object-class',obj,8));h=read(n+'-class-header',cls,0x30);np=q(h,0x10);text=read(n+'-class-name',np,96).split(b'\0')[0].decode();return cls,text
result={'authority':'Passive source-bound managed context discovery; no getter invoked','pid':a.pid,'il2cppBase':hex(a.il2cpp_base),'sourceChecks':checks,'mapsSha256':hashlib.sha256(maps.encode()).hexdigest(),'limits':['Managed CLevelContext is distinct from native GameRoot+400.','Artist path alone does not establish instantiated terrain sharedMesh identity.','No object initialization or lazy RGCTX resolution is invoked; absent/encoded pointers stop the collector.','Not atomic; runtime resource patch version remains separate from retained source.']}
try:
 mi=q(read('battlelogic-singleton-methodinfo-cell',a.il2cpp_base+0xf200528,8));mh=read('battlelogic-singleton-methodinfo',mi,0x28);decl=q(mh,0x20);ch=read('battlelogic-singleton-declaring-class',decl,0xc8);rgctx=q(ch,0xc0);target=q(read('battlelogic-singleton-rgctx-entry',rgctx+0x10,8));th=read('battlelogic-singleton-target-class',target,0xc0);sf=q(th,0xb8);battle=q(read('battlelogic-singleton-static',sf,8));bc,bn=cname('battlelogic',battle);assert bn=='BattleLogic',('Unexpected singleton type',bn)
 context=q(read('battlelogic-current-context-field',battle+0x108,8));cc,cn=cname('managed-level-context',context);assert cn=='CLevelContext',('Unexpected managed context type',cn)
 string=q(read('managed-level-artist-field',context+0x698,8));head=read('managed-level-artist-string-header',string,0xc);count=struct.unpack_from('<i',head,8)[0];assert 0<=count<=1024,('Managed String length rejected',count,head.hex())
 raw=read('managed-level-artist-string-text',string+0xc,max(2,count*2));text=raw[:count*2].decode('utf-16le')
 result.update({'status':'observed','battleLogic':hex(battle),'battleLogicClass':hex(bc),'managedLevelContext':hex(context),'managedLevelContextClass':hex(cc),'artistString':hex(string),'artistPath':text})
 if a.artist_config_paths:
  mgr=q(read('lod-input-artist-configmgr-field',battle+0x110,8));mc,mn=cname('lod-input-artist-configmgr',mgr);assert mn=='LevelConfigMgr',('Unexpected level config manager type',mn)
  arr=q(read('lod-input-artist-config-paths-field',mgr+0x28,8));paths=[]
  if arr:
   ac,an=cname('lod-input-artist-config-paths-array',arr);assert an=='String[]',('Unexpected artist path array type',an)
   ah=read('lod-input-artist-config-paths-array-header',arr,0x18);amount=struct.unpack_from('<I',ah,0x10)[0];assert amount<=16,('Artist path amount exceeds finite collector bound',amount)
   entries=read('lod-input-artist-config-paths-array-entries',arr+0x18,amount*8) if amount else b''
   for index in range(amount):
    st=q(entries,index*8)
    if not st:paths.append({'index':index,'pointer':'0x0','value':None});continue
    sc,sn=cname('lod-input-artist-config-path-'+str(index),st);assert sn=='String',('Unexpected artist path element',index,sn)
    h=read('lod-input-artist-config-path-'+str(index)+'-header',st,12);length=struct.unpack_from('<i',h,8)[0];assert 0<=length<=1024,('Artist path string length',index,length)
    raw=read('lod-input-artist-config-path-'+str(index)+'-text',st+12,max(2,length*2));paths.append({'index':index,'pointer':hex(st),'value':raw[:length*2].decode('utf-16le')})
  result['persistentArtistConfigPaths']={'levelConfigMgr':hex(mgr),'levelConfigMgrClass':hex(mc),'arrayPointer':hex(arr),'paths':paths,'sourceFields':'BattleLogic.GetLevelConfigMgr returns this+110; LevelConfigMgr.GetArtistLevelPath writes this+28 to its out parameter.','qualification':'Current persistent configured path array only. Null, empty or populated values do not prove historical loader execution, resource existence, instantiated GameObject or terrain sharedMesh. No alternate keys are computed or probed.'}
 if a.lod_inputs:
  def string_at(n,ptr):
   h=read(n+'-header',ptr,12);ln=struct.unpack_from('<i',h,8)[0];assert 0<=ln<=1024,('String length',n,ln)
   return read(n+'-text',ptr+12,max(2,ln*2))[:ln*2].decode('utf-16le')
  extra={'scope':'Observed inputs only; patch dispatch can override the source fallback algorithms. No getter result/actual selected resource inferred.','strings':{},'settings':{}}
  result['lodInputs']=extra
  for label,rva in [('replace-old',0xf2f4028),('replace-ignored',0xf2f4680),('replace-index3',0xf2f4438),('replace-index4',0xf2f4450),('replace-index1',0xf2f3ef8),('replace-index0',0xf2f3f00),('newbie-base-format',0xf2c8ea0),('candidate-suffix',0xf279c50)]:
   ptr=q(read('lod-input-'+label+'-cell',a.il2cpp_base+rva,8));extra['strings'][label]={'slotRva':hex(rva),'pointer':hex(ptr),'value':string_at('lod-input-'+label,ptr)}
  klass=q(read('lod-input-gamesettings-class-cell',a.il2cpp_base+0xed5c418,8));sf=q(read('lod-input-gamesettings-static-field',klass+0xb8,8));settings=read('lod-input-gamesettings-config',sf+0x10,8);cache=read('lod-input-gamesettings-render-cache',sf+0x1e2,6)
  extra['settings'].update({'classPointer':hex(klass),'staticFields':hex(sf),'cacheFlag1e2':cache[0],'cachedQuality1e4':struct.unpack_from('<i',cache,2)[0],'effectiveModelLod':'not inferred; cached quality may require delegate/cache validity branch'})
  render=q(settings);rc,rn=cname('lod-input-render-settings',render);assert rn=='CPlayerRenderSettings',('RenderSettings type',rn)
  graphic=q(read('lod-input-player-graphic-field',render+8,8));gc,gn=cname('lod-input-player-graphic',graphic);assert gn=='CPlayerGraphicSettings',('PlayerGraphic type',gn)
  provider=q(read('lod-input-graphic-quality-provider-field',graphic+0x18,8));pc,pn=cname('lod-input-graphic-quality-provider',provider)
  pair=read('lod-input-quality-provider-getter-pair',pc+0x268,16);method=q(pair);assert a.il2cpp_base<method<a.il2cpp_base+0x10000000,('Getter outside admitted IL2CPP module',hex(method))
  body=read('lod-input-quality-provider-getter-code',method,128)
  extra['settings'].update({'renderSettings':hex(render),'graphicSettings':hex(graphic),'qualityProvider':hex(provider),'qualityProviderType':pn,'ordinaryGetterFunction':hex(method),'ordinaryGetterRva':hex(method-a.il2cpp_base),'qualification':'Captured concrete virtual getter code and inputs only. No native getter/patch/delegate invoked.'})
  if a.lod_branches:
   branches={};extra['branches']=branches
   def static(n,cell):
    k=q(read('lod-input-'+n+'-class-cell',a.il2cpp_base+cell,8));return q(read('lod-input-'+n+'-static-pointer',k+0xb8,8))
   primary=static('primary-hotfix',0xed5c7b8);pf=read('lod-input-primary-hotfix-enabled',primary+0x4b,1)[0];parray=q(read('lod-input-primary-hotfix-array-pointer',primary+0x60,8))
   fallback=static('fallback-hotfix',0xed5bb40);flags=read('lod-input-fallback-hotfix-enabled',fallback+8,2)
   table=static('fallback-hotfix-table',0xf1b4250);farray=q(read('lod-input-fallback-hotfix-array-pointer',table,8))
   script=static('hotfix-script',0xed5d288);scriptctx=q(read('lod-input-hotfix-script-context',script+0x40,8))
   def bit(n,arr,index):
    if not arr:return None
    h=read('lod-input-'+n+'-header',arr,0x18);length=struct.unpack_from('<I',h,0x10)[0];assert length<=1048576,('Unexpected hotfix array length',length)
    return read('lod-input-'+n+'-bit',arr+0x18+index,1)[0] if index<length else 0
   values={}
   for name,index in [('GetArtSceneLodFixStrings',0x107f6),('GetClampedLOD',0x107cd),('GetHighestLOD',0x107c8),('GetLowestLOD',0x107cc),('GetPlayerGraphicSetting',0xe544),('GetBattleRenderQuality',0xe52a)]:
    b1=bit('primary-'+name,parray,index) if pf else 0;b2=bit('fallback-'+name,farray,index) if all(flags) else 0
    values[name]={'index':index,'primaryByte':b1,'fallbackByte':b2,'CheckNeedHotResult':bool(b1 or b2 and scriptctx) if b1 is not None and b2 is not None else None}
   branches['patchInputs']={'primaryEnabled':pf,'fallbackFlags8And9':list(flags),'scriptContextNonNull':bool(scriptctx),'queries':values}
   # The cache guard invokes this delegate; retain its actual body and target without invoking it.
   dgstat=static('render-cache-delegate-owner',0xf18e108);dg=q(read('lod-input-render-cache-delegate-field',dgstat+0x20,8));dh=read('lod-input-render-cache-delegate',dg,0x40);df=q(dh,0x10);dt=q(dh,0x38);dmi=q(dh,0x20)
   assert a.il2cpp_base<df<a.il2cpp_base+0x10000000,('Delegate code outside IL2CPP',hex(df))
   read('lod-input-render-cache-delegate-code',df,256);branches['cacheDelegate']={'pointer':hex(dg),'function':hex(df),'rva':hex(df-a.il2cpp_base),'target':hex(dt),'methodInfo':hex(dmi)}
   if dt:branches['cacheDelegate']['targetClassName']=cname('lod-input-cache-delegate-target',dt)[1]
   contained=q(read('lod-input-quality-contained-provider-field',provider+0x40,8));kc,kn=cname('lod-input-quality-contained-provider',contained);kp=read('lod-input-quality-contained-getter-pair',kc+0x268,16);kf=q(kp)
   assert a.il2cpp_base<kf<a.il2cpp_base+0x10000000,('Contained getter code outside IL2CPP',hex(kf))
   read('lod-input-quality-contained-getter-code',kf,256);branches['containedProvider']={'pointer':hex(contained),'className':kn,'classPointer':hex(kc),'getter':hex(kf),'getterRva':hex(kf-a.il2cpp_base),'methodInfo':hex(q(kp,8))}
   if a.lod_return_fields:
    realDelegate=q(read('lod-input-render-cache-delegate-actual-field',dg+8,8));assert a.il2cpp_base<realDelegate<a.il2cpp_base+0x10000000,('Delegate target outside IL2CPP',hex(realDelegate))
    read('lod-input-render-cache-delegate-actual-code',realDelegate,256)
    realPair=read('lod-input-contained-quality-value-pair',kc+0x288,16);realGetter=q(realPair);assert a.il2cpp_base<realGetter<a.il2cpp_base+0x10000000,('Value getter outside IL2CPP',hex(realGetter))
    read('lod-input-contained-quality-value-code',realGetter,256)
    branches['nextReturns']={'delegateActualFunction':hex(realDelegate),'delegateActualRva':hex(realDelegate-a.il2cpp_base),'qualityValueFunction':hex(realGetter),'qualityValueRva':hex(realGetter-a.il2cpp_base),'qualityValueMethodInfo':hex(q(realPair,8)),'qualification':'Actual code targets retained; not invoked and no return values inferred.'}
    if a.lod_values:
     vals={};branches['values']=vals
     rawvalue=struct.unpack('<i',read('lod-input-contained-quality-raw-value',contained+0x20,4))[0];vals['containedRawValue20']=rawvalue
     # The non-5 wrapper branch forwards this value through a specific generic callback.
     wmi=q(pair,8);wd=q(read('lod-input-quality-wrapper-declaring-type',wmi+0x20,8));wr=q(read('lod-input-quality-wrapper-rgctx',wd+0xc0,8));convertMI=q(read('lod-input-quality-conversion-methodinfo-pointer',wr+0x38,8));convert=q(read('lod-input-quality-conversion-function-pointer',convertMI,8));assert a.il2cpp_base<convert<a.il2cpp_base+0x10000000
     read('lod-input-quality-conversion-code',convert,192);vals['qualityConversion']={'methodInfo':hex(convertMI),'function':hex(convert),'rva':hex(convert-a.il2cpp_base),'selectedIf':'contained value !=5'}
     # Exact generic singleton return for cache guard; no lazy resolver is called.
     dd=q(read('lod-input-cache-singleton-declaring-type',dmi+0x20,8));dr=q(read('lod-input-cache-singleton-rgctx',dd+0xc0,8));dk=q(read('lod-input-cache-singleton-target-class',dr+0x10,8));ds=q(read('lod-input-cache-singleton-static-pointer',dk+0xb8,8));returned=q(read('lod-input-cache-singleton-value',ds,8));vals['cacheDelegateReturnedPointer']=hex(returned)
     if returned:
      ic,icn=cname('lod-input-cache-singleton-object',returned);vals['cacheDelegateReturnedType']=icn
      iface=q(read('lod-input-cache-predicate-interface-cell',a.il2cpp_base+0xf1a6100,8));ip=q(read('lod-input-cache-predicate-interface-name-pointer',iface+0x10,8));iname=read('lod-input-cache-predicate-interface-name',ip,128).split(b'\0')[0].decode();vals['cachePredicateInterface']=iname
      ih=read('lod-input-cache-result-class-interface-fields',ic+0xb0,0x80);table=q(ih);count=struct.unpack_from('<H',ih,0x12e-0xb0)[0];assert count<=128,('Interface count limit',count)
      rows=read('lod-input-cache-result-interface-offsets',table,max(16,count*16));matches=[struct.unpack_from('<i',rows,i*16+8)[0]for i in range(count)if q(rows,i*16)==iface];assert len(matches)==1,('Selected interface offset match count',len(matches));off=matches[0];assert 0<=off<=2048
      predPair=read('lod-input-cache-predicate-pair',ic+0x138+off*16,16);pred=q(predPair);assert a.il2cpp_base<pred<a.il2cpp_base+0x10000000
      read('lod-input-cache-predicate-code',pred,192);vals['cachePredicate']={'interfaceOffset':off,'function':hex(pred),'rva':hex(pred-a.il2cpp_base),'methodInfo':hex(q(predPair,8)),'invoked':False}
      if a.lod_final_branch:
       assert pred==a.il2cpp_base+0x6774e10,('Unexpected predicate implementation',hex(pred))
       active=read('lod-input-cache-predicate-value',returned+0x48,1)[0];vals['cachePredicateValue48']=active
       if cache[0] and active:
        vals['sourceDerivedModelLod']={'value':struct.unpack_from('<i',cache,2)[0],'branch':'GameSettings cached battle render quality: cacheflag1e2!=0, delegate singletonnonnull, IBattleLogic predicate byte48!=0','scope':'Return derived from captured source route/current fields; no getter invoked or historical load outcome asserted.'}
       else:vals['sourceDerivedModelLod']={'value':None,'branch':'Uncached quality conversion remains required','scope':'Contained raw value is not substituted for effective quality.'}
       if a.resource_cache_inputs:
        resource={'qualification':'Policy/cache/key-delegate inputs only; no IsResourceExist, hash delegate or load invoked.'};vals['resourceCacheInputs']=resource
        rms=static('resource-manager',0xed5c1c8);arr=q(read('lod-input-resource-policy-array-pointer',rms+0x18,8));ah=read('lod-input-resource-policy-array-header',arr,0x18);num=struct.unpack_from('<I',ah,0x10)[0];assert num<=32,('Policy array limit',num)
        entries=read('lod-input-resource-policy-array-entries',arr+0x18,max(8,min(num,5)*8));policies=[]
        for pi in range(min(num,5)):
         pp=q(entries,pi*8)
         if not pp:
          policies.append({'index':pi,'pointer':'0x0','sourceSemantics':'ChooseResourcePolicy skips this null slot; no object/cache traversal.'});continue
         pc,pn=cname('lod-input-resource-policy-'+str(pi),pp);dps=read('lod-input-resource-policy-'+str(pi)+'-dictionary-pointers',pp+0x18,16);entry={'index':pi,'pointer':hex(pp),'className':pn,'classPointer':hex(pc),'dictionaries':[]}
         for di in range(2):
          dp=q(dps,di*8);dd={'fieldOffset':hex(0x18+di*8),'pointer':hex(dp)}
          if dp:
           dc,dn=cname('lod-input-resource-policy-'+str(pi)+'-dictionary-'+str(di),dp);dd.update(className=dn,classPointer=hex(dc));read('lod-input-resource-policy-'+str(pi)+'-dictionary-'+str(di)+'-header',dp,0x50)
          entry['dictionaries'].append(dd)
         policies.append(entry)
        resource['policies']=policies
        ks=static('resource-key-factory',0xed5c218);kd=q(read('lod-input-resource-key-delegate-pointer',ks,8));kh=read('lod-input-resource-key-delegate-header',kd,0x40);resource['keyDelegate']={'pointer':hex(kd),'methodInfo':hex(q(kh,0x20)),'target':hex(q(kh,0x38))}
        for key,off in [('actual',8),('invoke',0x10)]:
         fn=q(kh,off);assert a.il2cpp_base<fn<a.il2cpp_base+0x10000000,('Resource hash function outside IL2CPP',hex(fn));read('lod-input-resource-key-'+key+'-code',fn,256);resource['keyDelegate'][key+'Function']=hex(fn);resource['keyDelegate'][key+'Rva']=hex(fn-a.il2cpp_base)
        if a.resource_view_fields:
         viewMI=q(read('lod-input-resource-view-tryget-methodinfo-cell',a.il2cpp_base+0xf1d4a10,8));viewDecl=q(read('lod-input-resource-view-declaring-type',viewMI+0x20,8));viewR=q(read('lod-input-resource-view-rgctx',viewDecl+0xc0,8));dictMI=q(read('lod-input-resource-underlying-tryget-methodinfo-pointer',viewR+0xa0,8));dictFn=q(read('lod-input-resource-underlying-tryget-function',dictMI,8));assert a.il2cpp_base<dictFn<a.il2cpp_base+0x10000000
         read('lod-input-resource-underlying-tryget-code',dictFn,384);resource['viewUnwrap']={'methodInfo':hex(dictMI),'function':hex(dictFn),'rva':hex(dictFn-a.il2cpp_base)}
         for pol in policies:
          for di,dd in enumerate(pol.get('dictionaries',[])):
           dp=int(dd['pointer'],16)
           if not dp:continue
           actual=q(read('lod-input-resource-policy-'+str(pol['index'])+'-view-'+str(di)+'-underlying-pointer',dp+8,8));ac,an=cname('lod-input-resource-policy-'+str(pol['index'])+'-underlying-'+str(di),actual);read('lod-input-resource-policy-'+str(pol['index'])+'-underlying-'+str(di)+'-header',actual,0x50);dd['underlying']={'pointer':hex(actual),'classPointer':hex(ac),'className':an}
         if a.resource_find_entry:
          fd=q(read('lod-input-resource-find-declaring-class',dictMI+0x20,8));fr=q(read('lod-input-resource-find-rgctx',fd+0xc0,8));fmi=q(read('lod-input-resource-find-methodinfo-pointer',fr+0x108,8));ffn=q(read('lod-input-resource-find-function-pointer',fmi,8));assert a.il2cpp_base<ffn<a.il2cpp_base+0x10000000
          read('lod-input-resource-find-code',ffn,2048);resource['findEntry']={'methodInfo':hex(fmi),'function':hex(ffn),'rva':hex(ffn-a.il2cpp_base),'keyHex':'0x4865b5bf0613a8cc','qualification':'Source-bound FindEntry body captured, not invoked. No dictionary array contents read.'}
          if a.resource_single_key:
           from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
           fkdecl=q(read('lod-input-resource-find-key-declaring-class',fmi+0x20,8));fkr=q(read('lod-input-resource-find-key-rgctx',fkdecl+0xc0,8));eqmi=q(read('lod-input-resource-default-equality-methodinfo',fkr+0x18,8));eqdecl=q(read('lod-input-resource-default-equality-declaring-class',eqmi+0x20,8));eqr=q(read('lod-input-resource-default-equality-rgctx',eqdecl+0xc0,8));eqclass=q(read('lod-input-resource-default-equality-class',eqr+0x10,8));eqsf=q(read('lod-input-resource-default-equality-static-pointer',eqclass+0xb8,8));eqobj=q(read('lod-input-resource-default-equality-object',eqsf,8));eqc,eqn=cname('lod-input-resource-default-equality',eqobj);eqpair=read('lod-input-resource-default-equality-pair',eqc+0x1b8,16);eqfn=q(eqpair);assert a.il2cpp_base<eqfn<a.il2cpp_base+0x10000000
           eqcode=read('lod-input-resource-default-equality-code',eqfn,192);ops=[(z.mnemonic,z.op_str)for z in Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(eqcode,eqfn-a.il2cpp_base)]
           eqok=ops[:3]==[('cmp','x1, x2'),('cset','w0, eq'),('ret','')]
           eqwrapper=None
           if not eqok and eqfn==a.il2cpp_base+0x7ab0ba4:
            assert eqcode[:0x68]==source(0x7ab0ba4,0x68),'Equality wrapper runtime/source differs'
            emi=q(eqpair,8);ed=q(read('lod-input-resource-equality-key-declaring-class',emi+0x20,8));er=q(read('lod-input-resource-equality-key-rgctx',ed+0xc0,8));ki=q(read('lod-input-resource-equality-key-methodinfo',er+0x10,8));assert 0x6000000000<ki<0x8000000000,('Equality lazy/encoded MethodInfo unadmitted',hex(ki))
            helper=q(read('lod-input-resource-equality-helper-slot',a.il2cpp_base+0xecb1de8,8));assert helper==a.il2cpp_base+0xcea51e4,('Unexpected equality helper',hex(helper));hb=read('lod-input-resource-equality-helper-code',helper,16);assert hb==source(0xcea51e4,16),'Equality helper runtime/source differs'
            hops=[(z.mnemonic,z.op_str)for z in Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(hb,0xcea51e4)];assert hops==[('ldr','x8, [x0]'),('cmp','x8, x1'),('cset','w0, eq'),('ret','')]
            eqok=True;eqwrapper={'wrapperRva':'0x7ab0ba4','keyMethodInfo':hex(ki),'helperSlotRva':'0xecb1de8','helperRva':'0xcea51e4','helperInstructions':hops,'semantics':'Entrykey copiedtostack, requestedkey forwardedunchanged; helpercomparesfull64bits. No delegate/lazy/nativeinvocation.'}
           lookup={'keyHex':'0x4865b5bf0613a8cc','hash31Hex':'0x4e761d73','equality':{'className':eqn,'function':hex(eqfn),'rva':hex(eqfn-a.il2cpp_base),'simpleNumericEqualityAdmitted':eqok,'firstInstructions':ops[:8],'wrapperProof':eqwrapper},'dictionaries':[]};resource['singleKeyLookup']=lookup
           assert eqok,('Default equality needs further bounded source trace',hex(eqfn),ops[:8])
           wanted=0x4865b5bf0613a8cc;h32=((wanted&0xffffffff)^(wanted>>32))&0x7fffffff
           done=False
           for pol in policies:
            if not pol.get('dictionaries'):continue
            for di,dd in enumerate(pol['dictionaries']):
             prefix='lod-input-resource-keylookup-'+str(pol['index'])+'-'+str(di);actual=int(dd['underlying']['pointer'],16);dh=read(prefix+'-dictionary-header',actual,0x30);assert q(dh,0x28)==0,('Custom comparer not admitted',hex(q(dh,0x28)))
             buckets=q(dh,8);entries=q(dh,0x10);bh=read(prefix+'-bucket-header',buckets,0x18);eh=read(prefix+'-entry-header',entries,0x18);blen=struct.unpack_from('<I',bh,0x10)[0];elen=struct.unpack_from('<Q',eh,0x10)[0];assert 0<blen<=1048576 and elen<=1048576,('Array limit',blen,elen)
             bucketIndex=h32%blen;bw=read(prefix+'-selected-bucket',buckets+0x18+bucketIndex*4,4);idx=struct.unpack('<i',bw)[0]-1;chain=[];seen=set();probe={'policyIndex':pol['index'],'dictionaryIndex':di,'dictionary':hex(actual),'bucketIndex':bucketIndex,'bucketArrayLength':blen,'entryArrayLength':elen,'bucketHead1Based':idx+1,'chain':chain,'found':False};lookup['dictionaries'].append(probe)
             while 0<=idx<elen:
              assert len(chain)<64 and idx not in seen,('Collision chain limit/cycle',idx);seen.add(idx);eb=read(prefix+'-chain-entry-'+str(idx),entries+0x18+idx*24,24);hc,nxt,k,v=struct.unpack('<iiQQ',eb);match=hc==h32 and k==wanted;chain.append({'index':idx,'hashCode':hc,'next':nxt,'keyHex':hex(k),'valuePointer':hex(v&0xffffffffffffff),'matches':match})
              if match:
               probe['found']=True;lookup['selectedPolicyIndex']=pol['index'];lookup['selectedDictionaryIndex']=di;lookup['valuePointer']=hex(v&0xffffffffffffff);vc,vn=cname(prefix+'-matched-value',v);lookup['valueClassName']=vn;read(prefix+'-matched-value-header',v,0x58)
               if vn=='CResource':
                content=q(read(prefix+'-content-field',v+0x38,8));lookup['contentPointer']=hex(content)
                if content:lookup['contentClassName']=cname(prefix+'-content',content)[1];read(prefix+'-content-header',content,0x80)
               done=True;break
              idx=nxt
             if done:break
            if done:break
           lookup['qualification']='Exact source single-key default-comparer traversal; endpoints must remain stable. Cache content identity is separate from current renderer/sharedMesh.'
except (AssertionError,StopIteration,subprocess.CalledProcessError,UnicodeError) as ex:
 result.update(status='stopped-at-uninitialized-or-unvalidated-pointer',error=repr(ex),lastStage=last_stage)
brackets=[]
for name,address,before in anchors:
 try:
  after=read(name+'-end',address,len(before));brackets.append({'name':name,'address':hex(address),'length':len(before),'beforeSha256':hashlib.sha256(before).hexdigest(),'afterSha256':hashlib.sha256(after).hexdigest(),'unchanged':before==after})
 except (AssertionError,subprocess.CalledProcessError) as ex:brackets.append({'name':name,'address':hex(address),'unchanged':False,'error':repr(ex)})
result['endpointBrackets']=brackets;result['allUsedPointerAndStringAnchorsStable']=bool(brackets)and all(x['unchanged']for x in brackets)
if result['status']=='observed' and not result['allUsedPointerAndStringAnchorsStable']:result['status']='observed-nonatomic-endpoints-changed'
result['captures']=receipts;(a.output/'selected-artist-context.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k!='captures'},indent=2))
