import re, colorsys, sys
def hsl(r,g,b):
    h,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255); return h*360,s,l
def rgb(h,s,l):
    r,g,b=colorsys.hls_to_rgb((h%360)/360,l,max(0,min(1,s))); return round(r*255),round(g*255),round(b*255)
EXPLICIT={(0xF2,0xFA,0xF8):(0xFF,0xF8,0xF2),(0xE8,0xF5,0xF1):(0xFB,0xEE,0xE4),(0xD6,0xEC,0xE6):(0xF3,0xDF,0xD2),(0xEA,0xF5,0xF2):(0xFA,0xEF,0xE6),(0xF7,0xFB,0xFA):(0xFF,0xFA,0xF6),(0xEA,0xF4,0xF0):(0xFA,0xF0,0xEA),(0xE7,0xF0,0xEB):(0xF4,0xEA,0xE3),(0xD7,0xE6,0xDF):(0xEA,0xDB,0xD1),(0xEA,0xF5,0xF2):(0xFA,0xEF,0xE6),(0xE4,0xEF,0xE9):(0xF3,0xE8,0xE1),(0xF2,0xFA,0xF8):(0xFF,0xF8,0xF2),(0xF6,0xF8,0xF7):(0xFA,0xF6,0xF3),(0xBC,0xD9,0xCD):(0xE6,0xC9,0xC2)}
def mapc(r,g,b):
    if (r,g,b) in EXPLICIT: return EXPLICIT[(r,g,b)]
    h,s,l=hsl(r,g,b)
    if s<0.04: return r,g,b
    # brand jade/teal -> Chinese red
    if 158<=h<=195 and s>0.35: return rgb(354, min(1,s*1.2), l*0.98 if l>0.5 else l)
    # greenish neutrals (paper, ink) -> warm neutrals
    if 140<=h<=195 and s<=0.35: return rgb(22, s, l)
    # old cinnabar (red-orange accent) -> vermilion orange so it differs from brand red
    if (h<=12 or h>=350) and s>0.45: return rgb(22, s, l)
    return r,g,b
def hexsub(m):
    t=m.group(0); x=t[1:]
    if len(x)==3: x=''.join(c*2 for c in x)
    r,g,b=int(x[0:2],16),int(x[2:4],16),int(x[4:6],16)
    nr=mapc(r,g,b)
    if nr==(r,g,b): return t
    out='#%02X%02X%02X'%nr
    return out.lower() if t[1:].islower() else out
def rgbsub(m):
    r,g,b=int(m.group(2)),int(m.group(3)),int(m.group(4))
    nr=mapc(r,g,b)
    return '%s(%d,%d,%d'%(m.group(1),*nr)
for f in sys.argv[1:]:
    s=open(f,encoding='utf-8').read()
    s2=re.sub(r'(?<![&\w])#[0-9a-fA-F]{6}\b|(?<![&\w])#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])',hexsub,s)
    s2=re.sub(r'(rgba?)\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)',rgbsub,s2)
    open(f,'w',encoding='utf-8').write(s2)
    print(f, sum(1 for a,b in zip(s,s2) if a!=b))
