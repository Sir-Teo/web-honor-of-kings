#!/usr/bin/env python3
"""Pure Image Simple/Sliced quad geometry using shipped uGUI rules.
Coordinates for target and atlas rectangles are top-left pixel coordinates.
"""
def patches(sprite,target,ppu=1.0,image_type=1,fill_center=True,preserve_aspect=False,pivot=(.5,.5),original_size=None):
 w,h=target;rw,rh=sprite['rect']['width'],sprite['rect']['height'];tr=sprite['textureRect'];off=sprite['textureRectOffset'];border=sprite['border'];pad=[off['x'],off['y'],rw-tr['width']-off['x'],rh-tr['height']-off['y']];b=[border[k]for k in ['x','y','z','w']];assert ppu>0 and w>=0 and h>=0
 atlas_origin=(tr['x']-off['x'],tr['y']-off['y']);out=[]
 def add(x0,y0,x1,y1,ax0,ay0,ax1,ay1,cell):
  if x1<=x0 or y1<=y0:return
  out.append({'cell':cell,'target':[x0,h-y1,x1-x0,y1-y0],'atlasBottomLeft':[ax0,ay0,ax1-ax0,ay1-ay0]})
 if image_type==0 or not any(b):
  ox=oy=0;ww,hh=w,h
  if preserve_aspect and rw*rh>0:
   if rw/rh>w/h:hh=w*rh/rw;oy=(h-hh)*pivot[1]
   else:ww=h*rw/rh;ox=(w-ww)*pivot[0]
  add(ox+ww*pad[0]/round(rw),oy+hh*pad[1]/round(rh),ox+ww*(round(rw)-pad[2])/round(rw),oy+hh*(round(rh)-pad[3])/round(rh),tr['x'],tr['y'],tr['x']+tr['width'],tr['y']+tr['height'],[0,0]);return out,{'paddingLeftBottomRightTop':pad,'adjustedBorderLeftBottomRightTop':[0,0,0,0],'effectivePixelsPerUnit':ppu,'fallback':'Simple'}
 assert image_type==1
 adjusted=[x/ppu for x in b];ow,oh=original_size or target
 for axis,size,original in [(0,w,ow),(1,h,oh)]:
  ratio=size/original if original else 1;adjusted[axis]*=ratio;adjusted[axis+2]*=ratio;total=adjusted[axis]+adjusted[axis+2]
  if total and size<total:ratio=size/total;adjusted[axis]*=ratio;adjusted[axis+2]*=ratio
 xs=[pad[0]/ppu,adjusted[0],w-adjusted[2],w-pad[2]/ppu];ys=[pad[1]/ppu,adjusted[1],h-adjusted[3],h-pad[3]/ppu];us=[tr['x'],atlas_origin[0]+b[0],atlas_origin[0]+rw-b[2],tr['x']+tr['width']];vs=[tr['y'],atlas_origin[1]+b[1],atlas_origin[1]+rh-b[3],tr['y']+tr['height']]
 for x in range(3):
  for y in range(3):
   if not fill_center and x==y==1:continue
   add(xs[x],ys[y],xs[x+1],ys[y+1],us[x],vs[y],us[x+1],vs[y+1],[x,y])
 return out,{'paddingLeftBottomRightTop':pad,'adjustedBorderLeftBottomRightTop':adjusted,'effectivePixelsPerUnit':ppu,'sourceBorderLeftBottomRightTop':b,'targetBandsX':xs,'targetBandsY':ys,'atlasBandsX':us,'atlasBandsY':vs}

def render(atlas,target,quads):
 from PIL import Image
 import math
 canvas=Image.new('RGBA',target)
 for q in quads:
  x,y,w,h=q['target'];ax,ay,aw,ah=q['atlasBottomLeft'];assert w>0 and h>0
  # Each exact native quad maps its original atlas UV rectangle; no arbitrary crop.
  inverse=(aw/w,0,ax-x*aw/w,0,ah/h,atlas.height-ay-ah-y*ah/h)
  image=atlas.transform(target,Image.Transform.AFFINE,inverse,Image.Resampling.BILINEAR);mask=Image.new('L',target);m=mask.load()
  for py in range(max(0,math.ceil(y-.5)),min(target[1],math.ceil(y+h-.5))):
   for px in range(max(0,math.ceil(x-.5)),min(target[0],math.ceil(x+w-.5))):m[px,py]=255
  # Geometry coverage, not source alpha, chooses pixels; native atlas alpha remains intact.
  canvas.paste(image,(0,0),mask)
 return canvas
