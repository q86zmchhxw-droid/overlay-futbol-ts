from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random
U='/mnt/user-data/uploads/'
def L(p): im=Image.open(U+p+'-image.png').convert('RGBA'); return im.crop(im.getbbox())
QUI,ARFA,PLA=L('d95761b7'),L('b91642c2'),L('e9a8acf8')
FB='/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'; FM='/usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf'
F=lambda s,b=True: ImageFont.truetype(FB if b else FM,s)
GREEN=(14,79,34); DARK=(8,40,18); YEL=(249,223,25); WHITE=(255,255,255); BLK=(15,15,15)
W,H=1920,1080
def pitch():
    im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im)
    for i in range(12):
        c=(46,125,50) if i%2 else (56,142,60); d.rectangle([i*160,0,(i+1)*160,H],fill=c)
    d.line([960,0,960,H],fill=(220,235,220),width=6); d.ellipse([760,340,1160,740],outline=(220,235,220),width=6)
    d.rectangle([-10,250,300,830],outline=(220,235,220),width=6)
    return im.filter(ImageFilter.GaussianBlur(2))
def paste(base,logo,box_h,cx,cy):
    l=logo.copy(); l.thumbnail((10000,box_h),Image.LANCZOS); base.alpha_composite(l,(int(cx-l.width/2),int(cy-l.height/2)))
def ctext(d,xy,t,f,fill,anchor='mm'): d.text(xy,t,font=f,fill=fill,anchor=anchor)
def shadow(base,box,r=10):
    s=Image.new('RGBA',base.size,(0,0,0,0)); ImageDraw.Draw(s).rounded_rectangle(box,r,fill=(0,0,0,120))
    base.alpha_composite(s.filter(ImageFilter.GaussianBlur(12)))
def bug(base,s1='2',s2='1',clock="38:12"):
    x,y=60,48; h=84
    shadow(base,(x,y+6,x+880,y+h+46))
    d=ImageDraw.Draw(base)
    d.rounded_rectangle([x,y,x+110,y+h],12,fill=YEL); paste(base,ARFA,70,x+55,y+h/2)
    d.rectangle([x+110,y,x+700,y+h],fill=GREEN)
    paste(base,QUI,66,x+160,y+h/2); ctext(d,(x+250,y+h/2),'QUI',F(40),WHITE)
    d.rectangle([x+310,y,x+500,y+h],fill=YEL); ctext(d,(x+405,y+h/2+2),f'{s1}  -  {s2}',F(48),BLK)
    ctext(d,(x+568,y+h/2),'AFLP',F(38),WHITE); paste(base,PLA,66,x+650,y+h/2)
    d.rounded_rectangle([x+700,y,x+880,y+h],12,fill=DARK); d.rectangle([x+700,y,x+720,y+h],fill=DARK)
    ctext(d,(x+790,y+h/2+2),clock,F(42),WHITE)
    d.rectangle([x+110,y+h,x+700,y+h+40],fill=DARK)
    ctext(d,(x+405,y+h+20),'FINAL REGIONAL DE SELECCIONES · SUB 17',F(20,False),YEL)
def tag(img,t):
    d=ImageDraw.Draw(img); d.rounded_rectangle([W-430,H-90,W-40,H-30],10,fill=(0,0,0,170)); ctext(d,(W-235,H-60),t,F(28),WHITE)
# 1 bug
a=pitch().convert('RGBA'); bug(a); tag(a,'1 · Marcador (en vivo)')
# 2 goal
b=pitch().convert('RGBA'); bug(b,'3','1','41:05')
ov=Image.new('RGBA',(W,H),(0,0,0,0)); od=ImageDraw.Draw(ov)
od.polygon([(0,380),(W,330),(W,720),(0,770)],fill=GREEN+(235,)); od.polygon([(0,360),(W,310),(W,330),(0,380)],fill=YEL+(255,)); od.polygon([(0,770),(W,720),(W,740),(0,790)],fill=YEL+(255,))
b.alpha_composite(ov); d=ImageDraw.Draw(b)
paste(b,QUI,300,420,550); ctext(d,(1130,500),'¡GOL!',F(210),YEL); ctext(d,(1130,650),'ANFA QUILLOTA',F(56),WHITE); tag(b,'2 · Animación de gol')
# 3 intro
c=Image.new('RGBA',(W,H),DARK+(255,)); d=ImageDraw.Draw(c)
for i in range(-10,30): d.line([i*120,0,i*120+600,H],fill=(12,58,26),width=40)
d.rectangle([0,0,W,14],fill=YEL); d.rectangle([0,H-14,W,H],fill=YEL)
paste(c,ARFA,170,960,150)
ctext(d,(960,290),'FINAL REGIONAL DE SELECCIONES',F(54),WHITE); ctext(d,(960,355),'SUB 17',F(46),YEL)
paste(c,QUI,380,500,640); paste(c,PLA,380,1420,640)
ctext(d,(960,640),'VS',F(150),YEL)
ctext(d,(500,880),'ANFA QUILLOTA',F(48),WHITE); ctext(d,(1420,880),'AFLP',F(48),WHITE)
tag(c,'3 · Presentación')
# 4 result
e=pitch().convert('RGBA'); dim=Image.new('RGBA',(W,H),(0,0,0,110)); e.alpha_composite(dim)
shadow(e,(360,300,1560,800),20); d=ImageDraw.Draw(e)
d.rounded_rectangle([360,300,1560,800],20,fill=GREEN); d.rounded_rectangle([360,300,1560,380],20,fill=YEL); d.rectangle([360,350,1560,380],fill=YEL)
ctext(d,(960,342),'RESULTADO FINAL',F(46),BLK)
paste(e,QUI,260,560,560); paste(e,PLA,260,1360,560)
d.rounded_rectangle([800,490,1120,630],14,fill=DARK); ctext(d,(960,562),'3 - 1',F(96),WHITE)
ctext(d,(560,735),'ANFA QUILLOTA',F(36),WHITE); ctext(d,(1360,735),'AFLP',F(36),WHITE)
ctext(d,(960,735),'SUB 17',F(32),YEL)
tag(e,'4 · Resultado final')
for n,im in zip(['1_marcador','2_gol','3_presentacion','4_resultado'],[a,b,c,e]): im.convert('RGB').save(n+'.png')
sheet=Image.new('RGB',(1920,1080),(255,255,255))
for i,im in enumerate([a,b,c,e]):
    t=im.convert('RGB').resize((950,534)); sheet.paste(t,((i%2)*970,(i//2)*546))
sheet.save('ejemplo_overlay.png')
