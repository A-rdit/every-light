# Renders the three soundtracks in film/music. Only needed to change the music: the rendered files are in the repo.
#   python tools/music.py dawn|midnight|open     (needs numpy and ffmpeg)
# The first words (typing), the one note per session and the notes of the biggest day are NOT in here: the film adds
# them from each person's own data, in the chords written to <mood>.json.
import numpy as np, json, os, wave, time, sys, subprocess
MOOD=sys.argv[1]; KEY={'dawn':0,'midnight':-3,'open':2}[MOOD]; SOFT=MOOD=='open'; DARK=MOOD=='midnight'
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','film','music'); SR=44100; DUR=186.0; N=int(SR*DUR); rng=np.random.default_rng({'dawn':12,'midnight':31,'open':7}[MOOD])
BEAT=.5; BAR=2.0; T0=time.time()
f32=np.float32
def hz(m): return 440*2**((m+KEY-69)/12)
NOTE={'C':0,'C#':1,'Db':1,'D':2,'Eb':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'Ab':8,'A':9,'Bb':10,'B':11}
def n(s): return NOTE[s[:-1]]+12*(int(s[-1])+1)
BUS={}
def bus(k):
  if k not in BUS: BUS[k]=np.zeros((2,N),f32)
  return BUS[k]
def put(k,x,t,g=1.,pan=0.):
  i=int(round(t*SR))
  if i<0: x=x[...,-i:]; i=0
  if i>=N: return
  b=bus(k); L=min(x.shape[-1],N-i); a=(pan+1)*np.pi/4
  if x.ndim==1: b[0,i:i+L]+=x[:L]*g*np.cos(a)*1.414; b[1,i:i+L]+=x[:L]*g*np.sin(a)*1.414
  else: b[0,i:i+L]+=x[0,:L]*g*min(1,np.cos(a)*1.414); b[1,i:i+L]+=x[1,:L]*g*min(1,np.sin(a)*1.414)
def tt(d): return np.arange(int(d*SR),dtype=np.float64)/SR
def blep(ph,d):
  o=np.zeros_like(ph); a=ph<d; x=ph[a]/d; o[a]=2*x-x*x-1; b=ph>1-d; x=(ph[b]-1)/d; o[b]=x*x+2*x+1
  return o
def saw(f,d,ph0=0.,vib=0.,vr=5.2):
  t=tt(d)
  if vib:
    p=f*t+f*vib*np.minimum(1,t/.6)*(-np.cos(2*np.pi*vr*t+ph0*6)/(2*np.pi*vr))+ph0
  else: p=f*t+ph0
  p=p%1.; return 2*p-1-blep(p,f/SR)
def fftfilt(x,g):
  L=x.shape[-1]; M=1<<int(np.ceil(np.log2(L+2048))); X=np.fft.rfft(x,M); f=np.fft.rfftfreq(M,1/SR); return np.fft.irfft(X*g(f),M)[...,:L]
def lp(fc,o=4): return lambda f:1/np.sqrt(1+(f/fc)**(2*o))
def hp(fc,o=4): return lambda f:1/np.sqrt(1+(fc/np.maximum(f,1e-3))**(2*o))
def bp(a,b,o=4): return lambda f:hp(a,o)(f)*lp(b,o)(f)
def sweep(x,fcfun,o=3,res=0.,hpmode=False):
  # time-varying filter, overlap-add in the frequency domain
  F=2048; H=512; mono=x.ndim==1; X=np.atleast_2d(x); L=X.shape[-1]; win=np.hanning(F+1)[:F]; out=np.zeros((X.shape[0],L+2*F)); pad=np.pad(X,((0,0),(F,F)))
  fr=np.fft.rfftfreq(F,1/SR); st=np.arange(0,L+F,H); fc=np.array([fcfun(max(0,(s-F/2))/SR) for s in st])[:,None]
  g=1/np.sqrt(1+((fc/np.maximum(fr,1)) if hpmode else (fr/fc))**(2*o))
  if res: g=g*(1+res*np.exp(-(np.log2(np.maximum(fr,1)/fc)/.22)**2))
  for c in range(X.shape[0]):
    fr_=np.lib.stride_tricks.sliding_window_view(pad[c],F)[st]*win
    y=np.fft.irfft(np.fft.rfft(fr_,axis=1)*g,F,axis=1)*win
    for j,s in enumerate(st): out[c,s:s+F]+=y[j]
  out=out[:,F:F+L]/1.5
  return out[0] if mono else out
def adsr(d,a,r,c=1.5):
  t=tt(d); e=np.minimum(1,t/a)**c if a>0 else np.ones_like(t); return e*np.clip((d-t)/r,0,1)**1.5
# ---------- instruments
_pc={}
def piano(m,d=5.,v=.7):
  k=(m,round(v,1),d)
  if k in _pc: return _pc[k]
  f=hz(m); t=tt(d); x=np.zeros((2,len(t))); B=.00035*(1+max(0,m-60)/24); br=.8+1.9*v
  for h in range(1,26):
    fh=f*h*np.sqrt(1+B*h*h)
    if fh>9000: break
    a=np.exp(-(h-1)/(1.6*br))*(1 if h%7 else .35); dec=(.45+.028*f/10+h*.42)*(.55 if m<60 else .8)
    env=.72*np.exp(-t*dec*1.6)+.28*np.exp(-t*dec*.42)
    for s,(dt_,pn) in enumerate([(-.0005,.25),(.0003,-.25),(.0007,0)]):
      w=np.sin(2*np.pi*fh*(1+dt_)*t+rng.random()*6.28)*env*a/3
      x[0]+=w*(1-pn); x[1]+=w*(1+pn)
  nz=fftfilt(rng.standard_normal(len(t))*np.exp(-t*90),bp(200,1800,2))*.5*v; x+=nz
  x*=np.minimum(1,t/.004)*np.clip((d-t)/.4,0,1); x/=np.abs(x).max()+1e-9
  _pc[k]=(x*v).astype(f32); return _pc[k]
_pl={}
def pluck(m,br=1.,d=.9):
  k=(m,round(br,1),d)
  if k in _pl: return _pl[k]
  f=hz(m); t=tt(d); x=np.zeros((2,len(t)))
  for h in range(1,40):
    if f*h>14000: break
    a=1/h**(1.15); dec=5+h*2.6/br
    for s in(-1,1):
      w=np.sin(2*np.pi*f*h*(1+s*.0022)*t+rng.random()*6.28)*np.exp(-t*dec)*a; x[(s+1)//2]+=w
  x*=np.minimum(1,t/.002)*np.clip((d-t)/.1,0,1); x/=np.abs(x).max(); _pl[k]=x.astype(f32); return _pl[k]
def bell(m,d=2.4):
  f=hz(m); t=tt(d); x=sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*q) for r,a,q in[(1,1,1.8),(2.01,.45,2.8),(3.02,.22,4.5),(5.4,.16,8),(8.9,.07,14)]); return (x*np.minimum(1,t/.002)*np.clip((d-t)/.3,0,1)*.5).astype(f32)
def ssaw(ms,d,a=.02,r=.15,det=.0065,V=7,vib=0.):
  x=np.zeros((2,int(d*SR)))
  for m in ms:
    for v in range(V):
      u=(v-(V-1)/2)/((V-1)/2); w=saw(hz(m)*(1+det*u*(1+.1*rng.standard_normal())),d,rng.random(),vib); p=u*.85*(-1)**v; g=1-.35*abs(u)
      x[0]+=w*g*np.sqrt((1-p)/2); x[1]+=w*g*np.sqrt((1+p)/2)
  return x*adsr(d,a,r)/(len(ms)**.5*V**.5)
def choir(ms,d,a=.5,r=.8):
  x=ssaw(ms,d,a,r,.004,6,.006)
  def g(f): return sum(A*np.exp(-((f-c)/b)**2) for c,b,A in[(420,170,.9),(760,130,1.),(1180,150,.62),(2650,260,.26),(3400,350,.16),(5200,900,.05)])
  nz=rng.standard_normal(x.shape)*adsr(d,a,r)*.03
  return fftfilt(x+nz,g)*1.9
def strings(ms,d,a=.35,r=.5,fc=3200):
  x=ssaw(ms,d,a,r,.0048,7,.0045); return fftfilt(x,lambda f:lp(fc,1.6)(f)*hp(110,2)(f)*(1+.5*np.exp(-((f-2400)/700)**2)))
def stacc(m,v=1.):
  d=.2; x=ssaw([m],d,.006,.12,.004,5); return fftfilt(x,lambda f:lp(1500+2300*v,1.6)(f)*(1+.5*np.exp(-((f-1300)/400)**2)))*np.exp(-tt(d)*7)*v
def brass(ms,d,a=.06,r=.3,top=2600):
  x=ssaw(ms,d,a,r,.0035,5); y=sweep(x,lambda t:220+top*(1-np.exp(-t/.11))*np.exp(-t*.5),2.2,.25); return np.tanh(y*1.7)/1.3
def bass(m,d,v=1.):
  t=tt(d); f=hz(m); x=.55*saw(f*1.003,d)+.45*saw(f*.997,d,.4); x=sweep(x,lambda s:160+950*v*np.exp(-s*7),2.4,.4); x=np.tanh(x*1.5)*.6+.75*np.sin(2*np.pi*f*t); return x*adsr(d,.004,.05,1)*v
def kick(v=1.,deep=False):
  t=tt(.5 if not deep else 1.5); f0=47 if not deep else 36; ph=2*np.pi*(f0*t+(125/32)*(1-np.exp(-32*t))+(230/190)*(1-np.exp(-190*t))); x=np.sin(ph)*np.exp(-t*(7.5 if not deep else 2.8)); x=np.tanh(x*2.1)*.85
  x+=fftfilt(rng.standard_normal(len(t))*np.exp(-t*260),hp(2200,2))*.3; return x*np.clip((t[-1]-t)/.05,0,1)*v
def clap(v=1.):
  t=tt(.55); e=sum(np.where(t>=o,np.exp(-(t-o)*120),0) for o in(0,.011,.023))*.5+np.where(t>.03,np.exp(-(t-.03)*13),0)*.75
  x=np.stack([fftfilt(rng.standard_normal(len(t))*e,bp(850,7200,2)) for _ in range(2)]); body=np.sin(2*np.pi*190*t)*np.exp(-t*26)*.5; return (x+body)*v*.8
def hat(v=1.,o=False):
  t=tt(.32 if o else .075); x=np.stack([fftfilt(rng.standard_normal(len(t)),hp(7200,4)) for _ in range(2)])*np.exp(-t*(11 if o else 62)); return x*v*.55
def taiko(v=1.,f=68):
  t=tt(1.3); x=np.sin(2*np.pi*(f*t+(f*.75/18)*(1-np.exp(-18*t))))*np.exp(-t*4.6)+.4*np.sin(2*np.pi*f*1.59*t)*np.exp(-t*9); x+=fftfilt(rng.standard_normal(len(t))*np.exp(-t*34),bp(130,2400,2))*.75; return np.tanh(x*1.5)*v*.8
def crash(d=4.5,v=1.):
  t=tt(d); x=np.stack([fftfilt(rng.standard_normal(len(t)),lambda f:hp(2800,2)(f)*lp(13500,2)(f)) for _ in range(2)]); return x*(.75*np.exp(-t*1.5)+.6*np.exp(-t*9))*v*.5
def rev(d=2.,v=1.): 
  x=crash(d,v)[:,::-1].copy(); t=tt(d); return x*(t/d)**1.6
def boom(v=1.):
  t=tt(4.5); x=np.sin(2*np.pi*(31*t+(60/5.)*(1-np.exp(-5*t))))*np.exp(-t*1.05); x=np.tanh(x*2.4)*.8; nz=np.stack([fftfilt(rng.standard_normal(len(t)),lp(700,1.5)) for _ in range(2)])*np.exp(-t*2.6)*1.5; return (x+nz)*v
def riser(d,v=1.,lo=300,hi=9500,tone=None):
  t=tt(d); x=np.stack([sweep(rng.standard_normal(len(t)),lambda s:lo*(hi/lo)**(s/d),1.5,2.2) for _ in range(2)])*(t/d)**2*.5
  if tone:
    f=hz(tone)*2**((t/d)**1.5*1.0); ph=np.cumsum(f)/SR
    for k,u in enumerate((-.009,-.003,.003,.009)):
      p=(ph*(1+u)+k*.23)%1; x[k%2]+=(2*p-1)*(t/d)**2.4*.22
    x=sweep(x,lambda s:400*(22)**(s/d),2)
  return x*v
# ---------- harmony
Dm=['D','F','A','E']; Bb=['Bb','D','F','A']; F_=['F','A','C','G']; C_=['C','E','G','D']; Gm=['G','Bb','D','A']
DM=['D','F#','A','E']; A_=['A','C#','E','B']; Bm=['B','D','F#','A']; G_=['G','B','D','A']
root={id(Dm):'D',id(Bb):'Bb',id(F_):'F',id(C_):'C',id(Gm):'G',id(DM):'D',id(A_):'A',id(Bm):'B',id(G_):'G'}
CH=[]  # (start, length, chord)
def prog(t,seq,l=4.):
  for c in seq: CH.append((t,l,c)); t+=l
prog(0,[Dm,Dm,Dm,Dm]); prog(16,[Dm,Bb,F_,C_]); prog(32,[Dm,Bb,Gm,C_]); MAIN=[Dm,C_,Bb,C_] if DARK else [F_,C_,Dm,Bb] if SOFT else [Dm,Bb,F_,C_]
prog(48,MAIN); prog(64,MAIN); prog(80,[Gm,Gm,Bb,C_]); prog(96,MAIN); prog(112,[Dm,Bb,F_,C_]); prog(128,[Gm,Bb,Bb,C_]); prog(144,[DM,A_,Bm,G_]); prog(160,[DM]); prog(164,[G_,A_],2.); prog(168,[DM],16.)
def chord(t):
  for a,l,c in CH:
    if a<=t<a+l: return c
  return DM
def voic(c,lo): # close voicing from lo midi
  out=[]
  for x in c:
    m=NOTE[x]
    while m<lo: m+=12
    out.append(m)
  return sorted(out)
def rt(c,lo):
  m=NOTE[root[id(c)]]
  while m<lo: m+=12
  return m
ev={'kick':[],'hit':[],'soft':[]}
# ---------- A  0-16  one question
t=tt(19); dr=(np.sin(2*np.pi*(36.708*2**(KEY/12))*t)*.5+np.sin(2*np.pi*(73.416*2**(KEY/12))*t)*.35+np.sin(2*np.pi*(110.12*2**(KEY/12))*t)*.1)*np.minimum(1,t/6)*np.clip((19-t)/3,0,1)*(1+.12*np.sin(2*np.pi*.13*t)); put('sub',dr,0,.17)
air=np.stack([fftfilt(rng.standard_normal(int(34*SR)),bp(250,2400,1)) for _ in range(2)]); ta=tt(34); put('pad',air*np.minimum(1,ta/5)*np.clip((34-ta)/8,0,1)*(1+.4*np.sin(2*np.pi*.07*ta)),0,.011)
put('drum',boom(.75),10.,.55); ev['hit'].append([10.,.8]); put('fx',rev(2.6,.6),7.4,.5)
for t_,nn,v in[(10,'D4',.8),(10,'D5',.75),(11.5,'A5',.6),(12,'F5',.62),(13,'E5',.6),(14,'D5',.5),(14,'A3',.5),(15,'A4',.45)]: put('piano',piano(n(nn),6,v),t_,.5)
# ---------- pads / strings
def padsec(a,b,g,fc0,fc1,kind='pad'):
  for s,l,c in CH:
    if s>=a and s<b:
      ms=[rt(c,38)]+voic(c,53); x=ssaw(ms,l+1.2,1.1 if s==a else .5,1.2,.005,5); x=sweep(x,lambda q,s=s:fc0+(fc1-fc0)*min(1,(s+q-a)/(b-a)),2,.2); put(kind,x,s,g)
padsec(16,32,.16,350,900); padsec(32,48,.19,800,2600); padsec(48,64,.12,1800,2200); padsec(64,80,.13,1500,2500); padsec(80,96,.17,350,3600); padsec(112,128,.15,420,700); padsec(128,144,.19,700,4200); padsec(144,176,.15,2600,3000)
def strsec(a,b,g,lo=60,fc=3200):
  for s,l,c in CH:
    if a<=s<b: put('str',strings(voic(c,lo)[:3]+[rt(c,48)],l+.5,.4,.6,fc),s,g)
strsec(32,48,.14,57,2000); strsec(48,80,.15,62); strsec(96,112,.2,64,4200); strsec(128,144,.17,57,3000); strsec(144,168,.22,64,4600)
def chsec(a,b,g,lo=57):
  for s,l,c in CH:
    if a<=s<b: put('choir',choir(voic(c,lo)+[rt(c,45)],min(l,10)+.8,.45,1.),s,g)
chsec(64,80,.2); chsec(96,112,.34); chsec(112,128,.1,60); chsec(136,144,.22); chsec(144,168,.36,59); put('choir',choir(voic(DM,59)+[n('D3')],9,.2,6),168,.36)
# ---------- arps
def arp(a,b,g,br0,br1,lo=62,pat=(0,2,1,3,2,4,3,5),step=.125,k='arp'):
  t_=a;i=0
  while t_<b-1e-6:
    c=chord(t_); sc=voic(c,lo); sc=sc+[m+12 for m in sc]; u=(t_-a)/(b-a); acc=1 if i%4==0 else .62+.15*(i%2==0)
    put(k,pluck(sc[pat[i%len(pat)]],br0+(br1-br0)*u),t_+rng.uniform(0,.004),g*acc*(.55+.45*u if br0!=br1 else 1),.55*np.sin(i*.7)); t_+=step;i+=1
arp(18,32,.17,.35,1.1); arp(32,47,.2,1.,2.4); arp(48,64,.15,2.2,2.2,62,(0,3,2,5,4,3,2,1)); arp(64,80,.15,1.6,2.6,62,(5,4,2,0,3,2,1,4)); arp(96,112,.16,2.8,2.8,62,(0,2,4,6,5,3,4,2)); arp(128,143.5,.15,.6,2.8); arp(144,168,.17,2.8,2.8,62,(0,2,4,6,7,5,4,2))
# ---------- bass
def bsec(a,b,pat,g):
  t_=a
  while t_<b-1e-6:
    c=chord(t_)
    for o,l,oc,v in pat:
      if t_+o<b: put('bass',bass(rt(c,26)+oc,l,v),t_+o,g)
    t_+=2.
off=[(i*.25,.235,12 if i in(3,6) else 0,1. if i%2 else .72) for i in range(8)]
roll=[(i*.125,.118,12 if i%4==3 else 0,1. if i%4 else .6) for i in range(16)]
bsec(32,46,[(0,1.8,0,.35)],.3); bsec(48,64,off,.34); bsec(64,80,[(0,.45,0,1),(.75,.22,0,.9),(1.,.22,12,.8),(1.5,.45,0,.95)],.36); bsec(96,112,roll,.37); bsec(144,168,off,.36)
for a,b,g in[(80,94,.17),(112,128,.14),(128,144,.2)]:
  for s,l,c in CH:
    if a<=s<b: x=tt(l+.2); put('sub',np.sin(2*np.pi*hz(rt(c,26))*x)*adsr(l+.2,.3,.4),s,g)
x=tt(13); put('sub',np.sin(2*np.pi*(36.708*2**(KEY/12))*x)*np.exp(-x*.28),168,.5)
# ---------- drums
def K(t_,v=1.): put('kick',kick(v),t_,.8); ev['kick'].append([round(t_,4),round(v,2)])
def four(a,b,v=1.):
  if SOFT: v*=.5
  t_=a
  while t_<b-1e-6: K(t_,v); t_+=.5
four(24,32,.42); four(32,46,.6); four(48,63.5); four(64,79.5); four(96,111.5); four(144,168)
for a,b in((48,64),(96,112),(144,168)):
  for i in range(int((b-a)*8)):
    t_=a+i*.125; 
    if i%8==4: put('drum',clap(1.),t_,.42)
    put('hat',hat(.5+.5*(i%4==2),i%4==2),t_+rng.uniform(0,.003),.3 if i%4==2 else .17,.25*(-1)**i)
for i in range(128): 
  t_=64+i*.125
  if i%16 in(4,12): put('drum',clap(.9),t_,.38)
  if i%16 in(3,6,10,14,15): put('drum',taiko(.5,95+12*(i%3)),t_,.26,.5*(-1)**i)
  put('hat',hat(.7),t_,.15,.3*(-1)**i)
for i in range(64): # the clock ticks through C
  t_=32+i*.25
  if t_<47: x=tt(.06); put('foley',(np.sin(2*np.pi*(2350 if i%2 else 1750)*x)*np.exp(-x*95)+.3*rng.standard_normal(len(x))*np.exp(-x*300)),t_,.085 if i%2 else .12,.35*(-1)**i)
def roll_(a,b,g):
  t_=a
  while t_<b-1e-6:
    u=(t_-a)/(b-a); st=.25 if u<.35 else .125 if u<.72 else .0625; put('drum',clap(.35+.6*u),t_,g*(.35+.65*u)); t_+=st
roll_(43,47,.3); roll_(90,94.5,.36); roll_(139,143.5,.36)
def taikos(a,b,pat,g):
  t_=a
  while t_<b-1e-6:
    for o,v,f in pat:
      if t_+o<b: put('drum',taiko(v,f),t_+o,g,.4*np.sin(o*9)); ev['soft'].append([round(t_+o,4),v])
    t_+=2
big=[(0,1,60),(.375,.5,80),(.75,.75,70),(1.,.9,60),(1.375,.5,86),(1.5,.7,74),(1.75,.8,66)]
taikos(96,112,big,.4); taikos(128,136,[(0,.8,60),(1.25,.4,78),(1.5,.5,70)],.36); taikos(136,143.5,big,.42); taikos(144,168,[(0,1,60),(.75,.6,74),(1.5,.6,70),(1.75,.6,80)],.3); taikos(80,88,[(0,.7,56),(.3,.45,56)],.42); taikos(88,94,[(0,.8,56),(.5,.5,60),(1,.8,56),(1.5,.6,62)],.42)
# staccato ostinato
for a,b,g in((88,94.5,.2),(96,112,.17),(128,143.5,.24),(144,168,.16)):
  t_=a;i=0
  while t_<b-1e-6: c=chord(t_); sc=voic(c,50); u=(t_-a)/(b-a); put('str',stacc(sc[(0,0,2,0,1,0,2,1)[i%8]],.55+.45*(i%4==0)+.2*u),t_,g*(.6+.5*u),-.3); t_+=.125;i+=1
# ---------- chord stabs at the drops
def stabs(a,b,g,pat,lo=57):
  t_=a
  while t_<b-1e-6:
    c=chord(t_)
    for o,l in pat:
      if t_+o<b: x=ssaw(voic(c,lo)+[m+12 for m in voic(c,lo)[:2]],l,.004,.07,.008,7); x=sweep(x,lambda s:900+6800*np.exp(-s*3.2),1.8,.3); put('saw',x,t_+o,g)
    t_+=2
syn=[(0,.34),(.375,.34),(.75,.22),(1.,.34),(1.375,.34),(1.75,.22)]
stabs(48,64,.24,syn); stabs(96,112,.27,syn,60); stabs(144,168,.27,syn,60)
for s,l,c in CH:
  if 96<=s<112 or s==48 or 144<=s<168: r=rt(c,38); put('brass',brass([r,r+7,r+12],2.6 if s<144 else 2.,.04,.6),s,.34 if s>=96 else .3)
put('brass',brass([n('D2'),n('A2'),n('D3'),n('F#3')],7.5,.05,5.5,2200),168,.42)
# ---------- melody
def mel(t_,seq,fn): 
  for nn,b in seq:
    if nn: fn(t_,n(nn),b*BEAT)
    t_+=b*BEAT
M1=[('D5',1.5),('E5',.5),('F5',2),('A5',3),('G5',1),('F5',1.5),('E5',.5),('D5',2),('F5',3),('E5',1),('C5',1.5),('F5',.5),('A5',2),('C6',3),('A5',1),('G5',1.5),('F5',.5),('E5',2),('G5',2),('E5',1),('C5',1)]
M2=[('D5',1.5),('E5',.5),('F5',2),('A5',3),('C6',1),('D6',1.5),('C6',.5),('Bb5',2),('F5',3),('G5',1),('A5',1.5),('G5',.5),('F5',2),('C6',3),('D6',1),('E6',1.5),('D6',.5),('C6',2),('G5',2),('E5',2)]
if DARK: M1=[('A5',1.5),('G5',.5),('F5',2),('D5',3),('E5',1),('G5',1.5),('F5',.5),('E5',2),('C5',3),('D5',1),('F5',1.5),('E5',.5),('D5',2),('Bb4',3),('C5',1),('E5',1.5),('F5',.5),('G5',2),('E5',2),('C5',2)]; M2=[('A5',1.5),('G5',.5),('F5',2),('D5',3),('F5',1),('G5',1.5),('A5',.5),('G5',2),('E5',3),('G5',1),('D6',1.5),('C6',.5),('Bb5',2),('F5',3),('G5',1),('E5',1.5),('G5',.5),('C6',2),('G5',2),('E5',2)]
if SOFT: M1=[('A5',1.5),('G5',.5),('F5',2),('C5',3),('F5',1),('E5',1.5),('F5',.5),('G5',2),('E5',3),('C5',1),('F5',1.5),('G5',.5),('A5',2),('F5',3),('D5',1),('D5',1.5),('E5',.5),('F5',2),('D5',2),('C5',2)]; M2=[('C6',1.5),('Bb5',.5),('A5',2),('F5',3),('A5',1),('G5',1.5),('A5',.5),('G5',2),('E5',3),('G5',1),('A5',1.5),('G5',.5),('F5',2),('A5',3),('C6',1),('D6',1.5),('C6',.5),('Bb5',2),('F5',2),('G5',2)]
M3=[('F#5',1.5),('G5',.5),('A5',2),('D6',3),('C#6',1),('E6',1.5),('D6',.5),('C#6',2),('A5',3),('C#6',1),('D6',1.5),('C#6',.5),('B5',2),('F#5',3),('A5',1),('B5',1.5),('A5',.5),('G5',2),('B5',2),('C#6',2),
    ('D6',1.5),('E6',.5),('F#6',2),('A6',3),('F#6',1),('G6',1.5),('F#6',.5),('E6',2),('D6',2),('C#6',2)]
def lead(g,oc=0,k='lead'):
  def f(t_,m,d):
    x=ssaw([m+oc],d+.12,.012,.14,.0055,5,.005)+.35*ssaw([m+oc-12],d+.12,.012,.14,.004,3); x=fftfilt(x,lambda q:lp(5200,1.5)(q)*hp(180,2)(q)); put(k,x,t_,g)
  return f
def pian(g,oc=0): return lambda t_,m,d:put('piano',piano(m+oc,min(6,d+2.2),.62),t_+rng.uniform(0,.012),g)
def horn(g,oc=-12): return lambda t_,m,d:put('brass',brass([m+oc],d+.1,.05,.18,1700),t_,g)
def chl(g,oc=0): return lambda t_,m,d:put('choir',choir([m+oc,m+oc-12],d+.3,.08,.3),t_,g)
def stl(g,oc=0): return lambda t_,m,d:put('str',strings([m+oc],d+.2,.07,.22,5200),t_,g)
mel(24,[('D5',3),('F5',1),('A5',4),('G5',3),('E5',1),('C5',4)],pian(.3)); C1=[('D5',1.5),('E5',.5),('F5',2),('A5',3),('G5',1),('F5',1.5),('E5',.5),('D5',2),('F5',3),('E5',1),('D5',1.5),('F5',.5),('G5',2),('Bb5',3),('A5',1),('G5',1.5),('F5',.5),('E5',2),('G5',2),('E5',2)]; mel(32,C1,pian(.3)); mel(32,C1,stl(.1,-12))
mel(48,M1,lead(.2)); mel(48,M1,horn(.15)); mel(64,M2,chl(.3)); mel(64,M2,stl(.17)); mel(64,M2,pian(.2,12))
mel(96,M2,lead(.23)); mel(96,M2,horn(.24)); mel(96,M2,stl(.18,12)); mel(96,M2,chl(.3))
mel(112.5,[('D5',3),('E5',1),('F5',4),('A5',3),('G5',1),('F5',4),('C5',3),('F5',1),('A5',4),('G5',6),('E5',1)],pian(.46))
for s,l,c in CH:
  if 112<=s<128:
    for i,m in enumerate([rt(c,38),rt(c,38)+7,voic(c,57)[1]]): put('piano',piano(m,5,.42),s+i*.5,.34)
mel(128,[('D5',4),('G5',4),('F5',4),('Bb5',4),('D6',4),('Bb5',4),('C6',4),('E6',3)],stl(.2)); mel(128,[('D5',4),('G5',4),('F5',4),('Bb5',4),('D6',4),('Bb5',4),('C6',4),('E6',3)],horn(.13))
mel(144,M3,lead(.23)); mel(144,M3,horn(.25)); mel(144,M3,stl(.2)); mel(144,M3,chl(.34)); mel(144,M3,pian(.22,0))
put('lead',ssaw([n('D6'),n('A5'),n('F#5')],6,.01,5,.005,5),168,.12); put('str',strings([n('D4'),n('A4'),n('F#5'),n('D6')],9,.05,7,4200),168,.28)
for t_,nn,v in[(171,'D5',.6),(172.5,'A5',.55),(173,'F#5',.55),(174,'E5',.5),(175,'D5',.5),(175,'D4',.5),(175,'A3',.4),(178,'D6',.35)]: put('piano',piano(n(nn),7,v),t_,.5)
# ---------- transitions
for t_,v in((16,.5),(32,.6),(48,1.),(64,.8),(96,1.1),(112,.7),(128,.5),(144,1.2),(160,.8),(168,1.2)): put('drum',crash(5,v),t_,.36); put('fx',rev(1.9,v),t_-1.9-( .5 if t_ in(48,) else 1. if t_==96 else .5 if t_==144 else 0),.5)
for t_,v in((32,.5),(48,1),(80,.8),(96,1.2),(112,1.),(128,.5),(144,1.25),(168,1.2)): put('drum',boom(v),t_,.5); ev['hit'].append([t_,v])
put('fx',riser(7.2,.8,250,9000,50),40,.34); put('fx',riser(10,.9,200,11000,50),85,.36); put('fx',riser(9,.9,200,11000,46),134.5,.34)
print('synth',round(time.time()-T0)); 
# ---------- space: delay, reverb, sidechain, mix
def delay(x,d,fb,nrep=5):
  y=np.zeros_like(x); k=int(d*SR)
  for i in range(1,nrep+1): s=k*i; src=x[::-1] if i%2 else x; y[:,s:]+=src[:,:N-s]*fb**i
  return fftfilt(y,bp(300,5200,1)).astype(f32)
def mkir(d,br):
  t=tt(d); o=np.zeros((2,len(t)))
  for a,b,k in((60,300,1.05),(300,1200,1.),(1200,4000,.75),(4000,11000,.42*br)):
    for c in(0,1): o[c]+=fftfilt(rng.standard_normal(len(t)),bp(a,b,2))*np.exp(-t*6.9/(d*k*.9))
  o*=np.minimum(1,t/.02); o=np.pad(o,((0,0),(int(.024*SR),0))); return o/np.sqrt((o**2).sum())
def conv(x,ir):
  M=1<<int(np.ceil(np.log2(N+ir.shape[1]))); return np.stack([np.fft.irfft(np.fft.rfft(x[c],M)*np.fft.rfft(ir[c],M),M)[:N] for c in(0,1)]).astype(f32)
sc=np.ones(N)
for t_,v in ev['kick']:
  i=int(t_*SR); L=int(.34*SR); u=np.arange(min(L,N-i))/L; sc[i:i+len(u)]=np.minimum(sc[i:i+len(u)],1-.72*v*(1-u)**1.7)
duck={'pad':1,'str':.55,'choir':.5,'saw':1,'arp':.6,'bass':1,'lead':.35,'brass':.4,'sub':.7}
lev={'kick':.6,'bass':1.35,'saw':1.75,'lead':1.65,'arp':1.75,'pad':1.8,'str':1.45,'choir':1.1,'brass':1.55,'piano':1.6,'drum':.72,'hat':1.0,'spark':.62,'fx':.6,'foley':1.2,'sub':.8}
if DARK: lev.update(lead=1.35,arp=2.35,bass=1.6,choir=.8,piano=1.45,str=1.1,saw=1.95,hat=1.2)
if SOFT: lev.update(saw=.0,lead=.35,bass=.8,drum=.5,hat=.35,piano=2.3,str=1.95,choir=1.25,arp=1.5,brass=.95,kick=.5)
wet={'arp':.22,'pad':.35,'str':.42,'choir':.6,'saw':.18,'lead':.3,'brass':.34,'piano':.5,'drum':.17,'hat':.05,'spark':.75,'fx':.3,'foley':.3}
hpf={'pad':140,'str':130,'choir':170,'saw':190,'arp':240,'lead':240,'piano':60,'brass':70,'hat':5000,'spark':300}
dry=np.zeros((2,N),f32); send=np.zeros((2,N),f32)
d1=delay(bus('arp'),.375,.42); d2=delay(bus('lead'),.375,.34); d3=delay(bus('spark'),.375,.45); BUS['arp']+=d1*.7; BUS['lead']+=d2*.6; BUS['spark']+=d3*.6
for k,b in BUS.items():
  if k in hpf: b=fftfilt(b,hp(hpf[k],1.5)).astype(f32)
  if k in duck: b=b*(1-duck[k]*(1-sc)).astype(f32)
  b=b*lev[k]; dry+=b; send+=b*wet.get(k,0); p=np.abs(b).max(); r=np.sqrt((b**2).mean()); print(f'{k:6} peak {p:.2f} rms {20*np.log10(r+1e-9):.1f}')
send=fftfilt(send,bp(170,9000,1.2)).astype(f32); wetL=conv(send,mkir(4.6,1.)); mix=dry+1.15*wetL*(.55+.45*sc).astype(f32)
# breaths of near-silence before the drops
g=np.ones(N)
for a,b in((47.5,48),(95.,96.),(143.5,144)): i,j=int(a*SR),int(b*SR); r=int(.04*SR); g[i:j]=.16; g[i:i+r]=np.linspace(1,.16,r); g[j-40:j]=np.linspace(.16,1,40)
mix*=g.astype(f32); tmas=np.arange(N)/SR; mix*=np.clip((DUR-tmas)/3,0,1).astype(f32)
mix=fftfilt(mix,lambda f:hp(28,2)(f)*(1+.55/(1+(3800/np.maximum(f,1))**3))*(1-.16*np.exp(-(np.log2(np.maximum(f,1)/330)/.7)**2)))
# gentle bus compression on a 60 ms RMS, then soft clip
p=(mix**2).mean(0); w=int(.06*SR); cs=np.cumsum(np.pad(p,(w,0))); rms=np.sqrt(np.maximum((cs[w:]-cs[:-w])/w,1e-12)); th=.2; gr=np.where(rms>th,(rms/th)**(-.42),1.); cs=np.cumsum(np.pad(gr,(w,0),mode='edge')); gr=(cs[w:]-cs[:-w])/w
mix=mix*gr; mix=np.tanh(mix*1.25)/np.tanh(1.25)*.92
print('peak',np.abs(mix).max())
fr=np.fft.rfftfreq(1<<16,1/SR); bands=[(25,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000)]
for a in range(0,184,8):
  x=mix.mean(0)[a*SR:(a+8)*SR]; X=np.abs(np.fft.rfft(x[:len(x)//65536*65536].reshape(-1,65536)*np.hanning(65536),axis=1))**2; X=X.mean(0); tot=X.sum()
  print(f'{a:4}s rms {20*np.log10(np.sqrt((x**2).mean())+1e-9):6.1f} |',' '.join(f'{10*np.log10(X[(fr>=l)&(fr<h_)].sum()/tot+1e-9):5.0f}' for l,h_ in bands))
t_=np.arange(N)/SR; mix=mix*(np.where((t_>=48)&(t_<80),.86,1)*(.64 if not SOFT else .7)); raw=W+'/'+MOOD+'_raw.wav'
w_=wave.open(raw,'wb'); w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes((np.clip(mix,-1,1).T*32767).astype('<i2').tobytes()); w_.close()
# envelope for the picture, 30 per second
h=SR//30; e=np.sqrt((mix[:,:N//h*h]**2).mean(0).reshape(-1,h).mean(1)); e=e/np.percentile(e,98)
K0={'dawn':'D','midnight':'B','open':'E'}
json.dump({'kick':ev['kick'],'hit':sorted(ev['hit']),'env':[round(float(min(1.2,x)),2) for x in e],'chords':[[t,l,[x+KEY for x in voic(c,62)]] for t,l,c in CH if t<96],'dur':DUR},open(W+'/'+MOOD+'.json','w'),separators=(',',':'))
subprocess.run(['ffmpeg','-v','error','-y','-i',raw,'-c:a','libmp3lame','-b:a','160k',W+'/'+MOOD+'.mp3'],check=True); os.remove(raw); print(MOOD,'done',round(time.time()-T0))
