"""
Colours the world map's blue icons for the sidebar, into public/images/icons-colour. Run it with `npm run colour-icons`,
which decodes the textures it reads; it needs Python with Pillow and numpy.

The shapes and shading are the client's own icons (WorldMap_icon_replace). The client has no coloured copies of them, so
which colour goes where is this project's reading: each area is filled with the colours of the named game art, darkest
to lightest. The four act icons are not coloured here: they are the client's paintings from each world map, cropped.
"""
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
S=sys.argv[1];K=8
def load(p):return np.array(Image.open(p).convert('RGBA')).astype(float)
W=lambda n:f'{S}/{n}.png'; M=lambda n:f'public/images/maps/{n}.webp'; H=lambda n:f'public/images/characters/{n}.png'
T=W('TitleImage0001-00')
lum=lambda a:a[...,0]*.3+a[...,1]*.59+a[...,2]*.11
def ramp(src,box=None,hue=None,sat=0,dark=.22,light=.35,lo=.04,hi=.985,satmax=1,boost=1.0):
    """The colours of a piece of game art, darkest to lightest."""
    a=load(src)
    if box:a=a[box[1]:box[3],box[0]:box[2]]
    p=a[a[...,3]>200][:,:3]/255
    mx=p.max(1);mn=p.min(1);d=mx-mn;s=d/np.maximum(mx,1e-6)
    r,g,b=p.T;dd=np.maximum(d,1e-6)
    h=np.where(mx==r,((g-b)/dd)%6,np.where(mx==g,(b-r)/dd+2,(r-g)/dd+4))*60
    k=(s>=sat)&(s<=satmax)
    if hue:k&=((h-hue[0])%360)<=((hue[1]-hue[0])%360)
    p=p[k]
    assert len(p)>40,(src,box,hue,len(p))
    p=p[np.argsort(lum(p))];n=len(p);q=[]
    for t in np.linspace(lo,hi,14):
        c=int(t*(n-1));w=max(6,n//24);q.append(p[max(0,c-w):c+w+1].mean(0))
    q=np.array(q)
    if boost!=1:
        g=lum(q)[:,None];q=np.clip(g+(q-g)*boost,0,1)
    q=np.vstack([q[0]*dark,q,q[-1]+(1-q[-1])*light])
    return q
def put(r,t):
    x=np.clip(t,0,1)*(len(r)-1);i=np.minimum(x.astype(int),len(r)-2);f=(x-i)[...,None]
    return r[i]*(1-f)+r[i+1]*f
class Icon:
    def __init__(s,n):
        s.n=n;s.a=load(f'public/images/icons/world-{n}.png')/255;s.h,s.w=s.a.shape[:2]
        s.t=s.a[...,0]*.5+s.a[...,1]*.4+s.a[...,2]*.1
        s.t=s.t/max(.01,np.percentile(s.t[s.a[...,3]>.9],99));s.out=np.zeros((s.h,s.w,3))
        s.Y,s.X=np.mgrid[:s.h,:s.w]
    def poly(s,*ps,blur=.5):
        im=Image.new('L',(s.w*K,s.h*K));d=ImageDraw.Draw(im)
        for p in ps:
            if len(p)==4 and not isinstance(p[0],tuple):d.ellipse([v*K for v in p],fill=255)
            else:d.polygon([(x*K,y*K) for x,y in p],fill=255)
        return np.array(im.resize((s.w,s.h),Image.BOX).filter(ImageFilter.GaussianBlur(blur)))/255.
    def paint(s,r,m=None,t=None,gamma=1,lo=0,hi=1):
        t=s.t if t is None else t
        c=put(r,lo+(hi-lo)*np.clip(t,0,1)**gamma)
        m=np.ones((s.h,s.w)) if m is None else m
        s.out=s.out*(1-m[...,None])+c*m[...,None]
    def save(s):
        o=np.dstack([np.clip(s.out,0,1),s.a[...,3]])
        Image.fromarray((o*255).round().astype('uint8')).save(f'public/images/icons-colour/world-{s.n}.png',optimize=True)
def face(i,m,lo=.1):
    k=m>.6;a,b=np.percentile(i.t[k],[4,92]);i.paint(skin,m,t=(i.t-a)/(b-a),lo=lo,hi=.97)
R=lambda *p:[(p[0],p[1]),(p[2],p[1]),(p[2],p[3]),(p[0],p[3])]

# the island: chapter 1's own painting on the world map
im=Image.open(W('WorldMapContinent-00')).convert('RGBA');b=im.getchannel('A').point(lambda v:255*(v>20)).getbbox()
im=im.crop(b);im.thumbnail((192,192),Image.LANCZOS);im.save('public/images/icons-colour/world-island.png',optimize=True)

V=W('WorldMapContinent-10')
red=ramp(V,hue=(320,15),sat=.45,light=.45)
space=ramp(V,hue=(225,300),sat=.3)
i=Icon('rift');cx,cy=54,42
i.paint(red,gamma=.85);i.paint(space,i.poly((cx-12,cy-12,cx+12,cy+12),blur=1.5));
i.save()

LB=M('labyrinth');lab=Image.open(LB).convert('RGB')
pink=ramp(LB,hue=(285,345),sat=.25,light=.4);deep=ramp(LB,hue=(190,250),sat=.5,hi=.6)
rock=ramp(V,hue=(200,260),satmax=.35,sat=.02)
i=Icon('crystal');i.paint(pink,gamma=.9)
i.paint(deep,i.poly((17,15,76,74),blur=3))
i.paint(rock,i.poly((21,42,32,55),(26,53,35,64),(65,38,74,49),(60,52,71,65)))
blk=[(28,32),(40,20),(56,19),(67,34),(64,50),(56,60),(47,65),(38,60),(31,48)]
m=i.poly(blk)
w,h=lab.size
sz=int(w*.5);c=lab.crop((int(w*.27),int(h*.3),int(w*.27)+sz,int(h*.3)+sz)).resize((42,48),Image.BOX)
ch=np.zeros((i.h,i.w,3));ch[19:67,27:69]=np.array(c)/255.
g=lum(ch)[...,None];ch=np.clip(g+(ch-g)*1.5,0,1);ch/=np.maximum(ch.max(-1,keepdims=True),.01)
t=np.clip(i.t,0,1)[...,None];cr=np.where(t<.6,ch*(.15+t*1.4),ch*(1-(t-.6)*1.3)+(t-.6)*1.3)
i.out=i.out*(1-m[...,None])+cr*m[...,None];i.save()

AB=M('number_0901')
viol=ramp(W('WorldMapContinent_3-21'),hue=(245,300),sat=.35,light=.6,lo=.3,boost=1.1)
stone=ramp(AB,satmax=.3,light=.75);night=ramp(AB,hue=(205,260),sat=.35,hi=.8,dark=.2)
i=Icon('spires');i.paint(viol,gamma=.6,lo=.1)
i.paint(night,i.poly((16,14,80,76),blur=3))
sp=[(18,57),(28,36),(34,24),(40,24),(46,14),(54,14),(62,26),(68,38),(77,57),(70,67),(26,67)]
i.paint(stone,i.poly(sp),gamma=1.1)
gold=ramp(W('WorldMapContinent_2-04'),(150,120,512,400),hue=(20,50),sat=.3,light=.6)
i.paint(gold,i.poly([(49,36),(56,42),(57,50),(69,67),(29,67),(41,50),(42,42)]))
i.save()

land=W('WorldMapContinent_3-01')
leaf=ramp(land,hue=(70,140),sat=.3,light=.3,boost=1.1);earth=ramp(land,hue=(10,45),sat=.2,light=.45,boost=1.25)
roof=ramp(W('WorldMapContinent_3-09'),hue=(18,42),sat=.45,light=.4)
i=Icon('palace');i.paint(gold,gamma=1.05)
i.paint(leaf,i.poly([(3,38),(14,24),(27,26),(29,42),(27,60),(2,60)],[(91,38),(80,24),(67,26),(66,42),(69,60),(93,60)]),gamma=1.25,hi=.92)
i.paint(roof,i.poly([(30,30),(32,12),(47,2),(63,12),(65,30),(47,18)]))
i.paint(earth,i.poly([(10,58.5),(27,57),(68,57),(85,58.5),(80,72),(48,84),(14,72)]),gamma=1.5,hi=.86);i.save()

cas=W('WorldMapContinent_3-09')
dusk=ramp(W('WorldMapCloud_2-10'),light=.7,boost=1.5);wall=ramp(cas,(0,120,260,512),hue=(25,80),sat=.08,light=.7,boost=1.3)
cy_=ramp(cas,(260,0,512,280),hue=(175,210),sat=.35,light=.6)
i=Icon('towers');i.paint(dusk,gamma=1.1)
i.paint(wall,i.poly([(14,23),(29,23),(28,31),(22,40),(15,31)],[(29,30),(44,30),(43,38),(37,45),(31,38)],[(25,55),(43,55),(42,65),(34,76),(26,65)],[(43,38),(52,29),(69,29),(79,38),(78,58),(70,65),(51,65),(43,58)]),gamma=1.15)
i.paint(roof,i.poly([(53,40),(53,30),(58,27),(63,27),(68,30),(68,40)],R(44,39,78,44)),gamma=1)
i.paint(leaf,i.poly(R(47,44,57,50),R(64,44,74,50)),lo=.15)
i.paint(cy_,i.poly([(61,15),(66,22),(61,29),(56,22)]),lo=.2);i.save()

paper=ramp(W('WorldMapContinent-01'),light=.6,boost=1.15);hide=ramp(W('WorldMapContinent-05'),hue=(20,55),sat=.15,light=.3,boost=1.3)
i=Icon('pages');i.paint(hide,gamma=1.1,hi=.95);i.paint(paper,i.poly([(30,4),(75,10),(65,38),(54,66),(10,55),(13,46)]));i.save()

# the party: outfits from the title screen, the rest from each character's own head icon
i=Icon('party')
yel=ramp(T,(560,820,640,920),hue=(40,60),sat=.35);indigo=ramp(T,(655,800,745,960),hue=(225,280),sat=.15,light=.5,boost=1.2)
steel=ramp(T,(630,670,650,770),satmax=.4,light=.6);helm=ramp(T,(650,680,725,760),hue=(225,280),sat=.2,light=.45)
skin=ramp(T,(570,690,620,730),hue=(10,35),sat=.15,satmax=.6,light=.5,lo=.3)
chair=ramp(T,(550,650,640,700),hue=(42,65),sat=.35);cwear=ramp(T,(550,740,640,880),hue=(220,300),sat=.08,satmax=.5,boost=1.4,light=.5)
def head(n,**k):return ramp(H(n),**k)
rem=head(22,hue=(5,45),sat=.35);tifa=head(15,hue=(0,40),sat=.2,lo=.02,hi=.5);white=head(15,satmax=.2,light=.8) 
hope=head(14,satmax=.22,light=.7,lo=.35);hopew=ramp(H(14),hue=(20,50),sat=.5);vhat=head(1,hue=(25,55),sat=.35);vcoat=head(1,hue=(200,240),sat=.3);rred=ramp(T,(960,620,1040,720),hue=(345,15),sat=.6);blk=ramp(T,(990,650,1040,740),satmax=.6,light=.5)
i.paint(cwear)
i.paint(rem,i.poly(R(44,0,70,26)));face(i,i.poly((49,12,58,23)));i.paint(blk,i.poly([(47,24),(66,24),(70,45),(50,40)]),lo=.1);i.paint(rred,i.poly([(50,23),(64,22),(62,27),(51,27)]),lo=.3)
i.paint(tifa,i.poly([(73,4),(92,6),(100,22),(96,40),(88,40),(74,20)]),lo=.15);face(i,i.poly((77,13,87,25),[(66,24),(78,20),(80,28),(72,36),(64,34)],[(84,28),(94,30),(94,38),(86,38)]));i.paint(white,i.poly([(75,26),(87,25),(88,36),(78,38)]),lo=.1)
i.paint(hopew,i.poly([(98,26),(120,26),(124,46),(112,52),(94,50),(94,38)]),lo=.1);i.paint(hope,i.poly([(97,6),(116,6),(124,20),(118,30),(112,22),(98,20)]),lo=.2);face(i,i.poly((102,17,113,29)))
i.paint(vcoat,i.poly([(90,66),(128,66),(128,104),(92,104)]),lo=.1);i.paint(vhat,i.poly([(91,65),(104,57),(110,38),(118,36),(123,50),(126,76),(116,72),(108,66)]),lo=.15)
i.paint(night,i.poly([(100,65),(114,69),(112,78),(101,78)]),hi=.5);i.paint(cwear,i.poly([(60,52),(92,52),(90,104),(60,104)]),lo=.12);i.paint(chair,i.poly([(60,46),(68,32),(80,33),(92,44),(90,56),(80,52),(70,50),(62,56)]),lo=.15);face(i,i.poly((69,46,80,60),[(58,54),(66,56),(70,66),(62,70)],[(82,60),(88,62),(86,76),(80,72)]))
i.paint(yel,i.poly([(22,62),(58,68),(61,104),(4,104),(20,78)]),lo=.1);i.paint(indigo,i.poly([(24,60),(56,60),(52,78),(44,82),(46,104),(28,104),(34,80)]),lo=.12)
i.paint(steel,i.poly([(0,54),(22,56),(32,62),(30,72),(0,74)]),lo=.1);i.paint(helm,i.poly([(22,48),(26,36),(36,32),(50,36),(54,56),(44,58),(28,54)]),lo=.15);face(i,i.poly([(30,50),(40,50),(40,60),(32,60)]))
i.paint(yel,i.poly([(17,14),(24,16),(30,38),(26,44),(20,34)],[(33,14),(42,16),(46,26),(44,36),(34,34)]),lo=.2);i.save()

# a painting from each later act's own world map
for act,n in ((2,'WorldMapContinent_2-03'),(3,'WorldMapContinent_3-01'),(4,'WorldMapContinent_4_Color-02')):
    im=Image.open(W(n)).convert('RGBA');im=im.crop(im.getchannel('A').point(lambda v:255*(v>20)).getbbox());im.thumbnail((192,192),Image.LANCZOS)
    im.save(f'public/images/icons-colour/world-act-{act}.png',optimize=True)
