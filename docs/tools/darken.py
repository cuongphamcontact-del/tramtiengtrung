import re, colorsys, sys
def hsl(r,g,b):
    h,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255); return h*360,s,l
def rgb(h,s,l):
    r,g,b=colorsys.hls_to_rgb((h%360)/360,max(0,min(1,l)),max(0,min(1,s))); return round(r*255),round(g*255),round(b*255)
def flip(r,g,b):
    h,s,l=hsl(r,g,b)
    chroma=max(r,g,b)-min(r,g,b)
    if chroma<26:
        if l>=0.6: return rgb(228,0.32,0.06+(1-l)*0.5)
        if l<=0.45: return rgb(225,0.12,0.95-l*0.7)
        return rgb(225,0.1,l)
    if l>=0.82:   # light surfaces/tints -> dark surfaces keeping hue
        nl=0.07+(1-l)*0.55; ns=min(s,0.55)*0.7
        return rgb(h if s>0.05 else 230, ns if s>0.05 else 0.25, nl)
    if l<=0.38 and (s<0.5 or l<0.25):   # dark text -> light text
        nl=0.94-(l)*0.75; ns=min(s,0.35)
        return rgb(h if s>0.05 else 30, ns, nl)
    if l<0.36 and s>=0.5:  # deep accents used as text on tints (e.g. #880714, #8a6512) -> brighter
        return rgb(h, s, 0.68)
    return r,g,b
def hexsub(m):
    x=m.group(0)[1:]
    if len(x)==3: x=''.join(c*2 for c in x)
    r,g,b=int(x[0:2],16),int(x[2:4],16),int(x[4:6],16)
    return '#%02X%02X%02X'%flip(r,g,b)
def rgbasub(m):
    r,g,b,a=int(m.group(1)),int(m.group(2)),int(m.group(3)),m.group(4)
    h,s,l=hsl(r,g,b)
    if (r,g,b)==(0,0,0): return m.group(0)
    if l<0.3:   # ink-alpha lines/overlays -> white alpha
        return 'rgba(255,255,255,%s)'%a
    return m.group(0)
def darken_css(css):
    css=re.sub(r'background:#fff\b','background:var(--card)',css,flags=re.I)
    css=re.sub(r'background:#ffffff\b','background:var(--card)',css,flags=re.I)
    # shadows: keep black
    def shadow(m):
        return re.sub(r'rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\)',lambda k: 'rgba(0,0,0,%s)'%min(0.7,float(k.group(4))*2.2) if hsl(int(k.group(1)),int(k.group(2)),int(k.group(3)))[2]<0.3 else k.group(0),m.group(0))
    css=re.sub(r'(box-shadow|--shadow[\w-]*|filter|text-shadow):[^;}]*',shadow,css)
    css=re.sub(r'(?<![&\w])#[0-9a-fA-F]{6}\b|(?<![&\w])#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])',lambda m: m.group(0) if m.group(0).lower() in ('#fff','#ffffff') else hexsub(m),css)
    css=re.sub(r'rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\)',rgbasub,css)
    return css
f=sys.argv[1]
s=open(f,encoding='utf-8').read()
out=[];last=0
for m in re.finditer(r'(<style[^>]*>)(.*?)(</style>)',s,re.S):
    out.append(s[last:m.start(2)]); out.append(darken_css(m.group(2))); last=m.end(2)
out.append(s[last:]); s=''.join(out)
open(f,'w',encoding='utf-8').write(s)
