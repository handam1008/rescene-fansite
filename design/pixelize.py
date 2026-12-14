from PIL import Image, ImageFilter
import glob,os
def H(n):
    if n.startswith('baby'):return 44
    if n.startswith('child'):return 54
    if n.startswith('egg'):return 40
    if n.startswith('prop'):return 28
    if n.startswith('star'):return 44
    return 64
for f in glob.glob('img/*.webp'):
    n=os.path.basename(f)[:-5];im=Image.open(f).convert('RGBA')
    h=H(n);w=max(1,round(im.width*h/im.height))
    s=im.resize((w,h),Image.LANCZOS)
    a=s.getchannel('A').point(lambda v:255 if v>100 else 0)
    rgb=Image.new('RGB',s.size,(255,255,255));rgb.paste(s,mask=s.getchannel('A'))
    rgb=rgb.filter(ImageFilter.UnsharpMask(1,150,2))
    q=rgb.quantize(colors=32,method=Image.MEDIANCUT,dither=Image.Dither.NONE).convert('RGBA');q.putalpha(a)
    q.save(f'px/{n}.png')
