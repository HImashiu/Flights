import numpy as np, math, sys
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS=None
src=Image.open('ne1/NE1_50M_SR_W/NE1_50M_SR_W.tif').convert('RGB')
EW=int(sys.argv[1]) if len(sys.argv)>1 else 4096
eq=src.resize((EW*2, EW), Image.LANCZOS)  # equirectangular, 2:1
a=np.asarray(eq).astype(np.float32)/255.
r,g,b=a[...,0],a[...,1],a[...,2]
mx=a.max(-1);mn=a.min(-1);V=mx;S=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
# hue in degrees
d=np.maximum(mx-mn,1e-6)
h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60
water=(b>r+0.08)&(b>=g-0.02)
# palette by hue: desert (orange/tan) -> beige, yellow -> pale green, green -> forest green
def lerp(c0,c1,t):return c0+(c1-c0)*t[...,None]
C=lambda s:np.array([int(s[i:i+2],16)/255 for i in (1,3,5)],np.float32)
desert,dry,pale,green,forest,ice=C('#f3ebd5'),C('#e4ecce'),C('#cbe7c7'),C('#b2dbae'),C('#96cb95'),C('#f7f9f9')
t1=np.clip((h-30)/22,0,1)     # 30..52: desert -> dry
t2=np.clip((h-52)/12,0,1)     # 52..64: dry -> pale
t3=np.clip((h-64)/26,0,1)     # 64..90: pale -> green
t4=np.clip((S-0.2)/0.2,0,1) # stronger saturation in green hues -> forest
col=lerp(desert,dry,t1);col=lerp(col,pale,t2);col=lerp(col,green,t3);col=np.where((h>64)[...,None],lerp(col,forest,t4*t3),col)
# low saturation (snow / ice / bare rock) -> white
wi=np.clip((0.085-S)/0.04,0,1)*np.clip((V-0.78)/0.08,0,1);col=lerp(col,ice,wi)
# soft relief from the original shading: local brightness vs blurred brightness
L=np.asarray(eq.convert('L')).astype(np.float32)/255.
Lb=np.asarray(eq.convert('L').filter(ImageFilter.GaussianBlur(EW/256))).astype(np.float32)/255.
shade=np.clip(1+(L-Lb)*0.9,0.86,1.06)
col=np.clip(col*shade[...,None],0,1)
latg=(90-(np.arange(EW)+.5)/EW*180)[:,None];polar=np.clip((-58-latg)/4,0,1)
col=lerp(col,ice,polar*np.ones_like(S))
sea=C('#7fcde2');col=np.where(water[...,None],sea,col)
out=Image.fromarray((col*255+.5).astype(np.uint8))
# equirectangular -> Mercator (square, lat +-85.0511), same width
Wm=EW*2;Hm=Wm
ys=np.arange(Hm)+.5;merc=math.pi*(1-2*ys/Hm);lat=np.degrees(np.arctan(np.sinh(merc)))
rows=np.clip(((90-lat)/180*EW).astype(np.int32),0,EW-1)
o=np.asarray(out)[rows]
Image.fromarray(o).resize((Wm//2*2,Hm//2*2)).save('terrain_full.png')
small=Image.fromarray(o).resize((Wm,Hm),Image.LANCZOS)
small.save('terrain.webp',quality=78,method=6)
Image.fromarray(o).resize((1200,1200)).save('terrain_prev.png')
print('ok',small.size)
