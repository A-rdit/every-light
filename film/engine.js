/* One question: the film. Everything it shows comes from D, which lib/build.mjs writes into the page. */
const D=__DATA__, PTS="__PTS__", MP3="data:audio/mpeg;base64,__MP3__", E=__SCORE__;
const $=s=>document.querySelector(s), Q=new URLSearchParams(location.search), TAU=Math.PI*2;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,u)=>a+(b-a)*u, ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)}, eo=x=>1-Math.pow(1-cl(x),4), eio=x=>{x=cl(x);return x<.5?8*x**4:1-Math.pow(-2*x+2,4)/2};
let sd=D.seed||7;const R=()=>{sd=(sd+0x6D2B79F5)|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}, G=()=>Math.sqrt(-2*Math.log(1-R()))*Math.cos(TAU*R());
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---------- points: one per million tokens, then sessions, then helpers */
const raw=Uint8Array.from(atob(PTS),c=>c.charCodeAt(0)), dv=new DataView(raw.buffer), NT=raw.length/8, NS=D.sess.length;
const hp=[];D.sess.forEach((s,i)=>{for(let k=0;k<s[2];k++)hp.push(i)});
const NH=hp.length, N=NT+NS+NH, MAXM=D.span*1440;
const mn=new Float64Array(N), se=new Int32Array(N), mo=new Uint8Array(N), pj=new Uint8Array(N);
for(let i=0;i<NT;i++){mn[i]=dv.getUint32(i*8,true);const s=dv.getUint16(i*8+4,true);se[i]=s===65535?-1:s;mo[i]=raw[i*8+6];pj[i]=raw[i*8+7]&127}
for(let i=0;i<NS;i++){const j=NT+i;mn[j]=D.sess[i][0];se[j]=i;pj[j]=D.sess[i][1]}
for(let i=0;i<NH;i++){const j=NT+NS+i;mn[j]=Math.min(MAXM-1,D.sess[hp[i]][0]+R()*120);se[j]=hp[i];pj[j]=D.sess[hp[i]][1]}
for(let i=0;i<N;i++)mn[i]=Math.min(MAXM-1,mn[i]);
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.substr(i,2),16)/255,2.2));
const PC=D.proj.map((_,i)=>hex(D.style.hue[i===D.proj.length-1&&D.more?D.style.hue.length-1:i%D.style.hue.length]));
const MC=D.groups.map((_,i)=>hex(D.style.hue[i%(D.style.hue.length-1)]));
const D8=D.big.day*1440, DU=m=>((m-D8)/60-D.big.from)/(D.big.to-D.big.from), NL=D.big.nl, lane=new Map((D.big.lanes||[]).map((s,i)=>[s,i])), few=!D.big.lanes, START=new Date(D.start), num=n=>{const x=String(Math.round(n));return x.length<D.groupFrom?x:x.replace(/\B(?=(\d{3})+$)/g,D.group)};
/* ---------- formations */
const day=m=>Math.floor(m/1440), DAYS=Math.max(2,D.span), FULL=.5, F={}, dayX=d=>((d+.5)/DAYS-.5)*30;
const form=f=>{const a=new Float32Array(N*3),p=[0,0,0];for(let i=0;i<N;i++){f(i,p);a[i*3]=p[0];a[i*3+1]=p[1];a[i*3+2]=p[2]}return a};
const set=(p,x,y,z)=>{p[0]=x;p[1]=y;p[2]=z};

const clamp1=x=>Math.min(3.2,Math.max(1,x));let TOPD=1;
{const c=new Float64Array(DAYS),k=new Float64Array(DAYS);for(let i=0;i<NT;i++)c[day(mn[i])]++;TOPD=Math.max(1,...c);
 F.range=form((i,p)=>{const d=day(mn[i]),x=dayX(d),sp=clamp1(188/DAYS);if(i<NT){const r=k[d]++,n=c[d],h=Math.pow(r/TOPD,.92)*9.5,w=1-r/n;set(p,x+G()*(.045+.07*w)*sp,h+Math.abs(G())*.05,G()*(.12+1.05*w*Math.min(1,n/TOPD*3.9)))}else if(i<NT+NS)set(p,x+G()*.07*sp,Math.pow(c[d]/TOPD,.92)*9.5+.25+Math.abs(G())*.55,G()*.5);else set(p,x+G()*.1,R()*.1-.02,G()*2.4)})}
const ST=[F.range[NT*3],F.range[NT*3+1],F.range[NT*3+2]];F.seed=form((i,p)=>i===NT?set(p,...ST):set(p,ST[0]+G()*.02,ST[1]+G()*.02,ST[2]+G()*.02));
F.clock=form((i,p)=>{const m=mn[i],a=(m%1440)/1440*TAU,d=day(m),r=2.1+7.2*d/DAYS+G()*.014;set(p,Math.sin(a)*r,(i<NT?G()*.05:.12+Math.abs(G())*.25),-Math.cos(a)*r)});
const DOW=(START.getDay()+6)%7,WK=Math.ceil((DAYS+DOW)/7),WS=Math.min(1.5,15/WK),wallAt=d=>[((d+DOW)%7-3)*1.75,(Math.floor((d+DOW)/7)-(WK-1)/2)*-WS];
{const c=new Float64Array(DAYS),k=new Float64Array(DAYS);for(let i=0;i<NT;i++)c[day(mn[i])]++;
 F.wall=form((i,p)=>{const d=day(mn[i]),[x,z]=wallAt(d);if(i<NT)set(p,x+(R()-.5)*1.3,Math.pow(k[d]++/TOPD,.7)*5.2,z+(R()-.5)*WS*.74);else set(p,x+(R()-.5)*1.3,Math.pow(c[d]/TOPD,.7)*5.2+.12+(i<NT+NS?R()*.25:R()*1.2),z+(R()-.5)*WS*.74)})}
const HT_=new Float32Array(N),GC=[];{const at=[[0,0,0],[-9.5,2.2,-5],[8.2,-1.2,1.5],[-6.2,-3.4,6],[4.5,4.2,-11],[12.5,2.4,-7],[-13.5,-2.5,3.5],[1.5,6,4.5],[10,5.4,6.5],[-3,4.8,-13],[-11,6.5,5]],tn=(D.seed%100/100-.5)*.9;
 D.proj.forEach((n,i)=>{const a=at[i%at.length],r=.85+1.15*Math.sqrt(D.pShare[i]*57),tx=(i*2.4)%1.7-.6,tz=(i*1.7)%1.5-.7;GC.push({c:[a[0]*Math.cos(tn)-a[2]*Math.sin(tn),a[1],a[0]*Math.sin(tn)+a[2]*Math.cos(tn)],r,tx:i?tx:.45,tz:i?tz:-.22})});
 F.gal=form((i,p)=>{const g=GC[pj[i]],u=Math.pow(R(),.8),bulge=R()<.2,arms=2+pj[i]%3,loose=R()<.3;let r=bulge?Math.abs(G())*.16*g.r:u*g.r,a=Math.floor(R()*arms)/arms*TAU+Math.log(1+r/g.r*7)*2.1+(loose?R()*TAU:G()*(.2+.32*(1-u))),y=G()*(bulge?.11:.028)*g.r*(1.15-r/g.r*.7);if(i>=NT)y*=2;HT_[i]=Math.exp(-r/g.r*5.2);
  const x=Math.cos(a)*r,z=Math.sin(a)*r,y1=y*Math.cos(g.tx)-z*Math.sin(g.tx),z1=y*Math.sin(g.tx)+z*Math.cos(g.tx),x2=x*Math.cos(g.tz)-y1*Math.sin(g.tz),y2=x*Math.sin(g.tz)+y1*Math.cos(g.tz);set(p,g.c[0]+x2,g.c[1]+y2,g.c[2]+z1)})}
const RG=[],cum=[];{let r=4.5,q=0;D.groups.forEach((g,i)=>{cum.push(q+=g[1]);if(i){const w=Math.max(.05,g[1]*11.5);RG.push([r,r+w]);r+=w+.13}else RG.push([0,0])});
 const GR=3.25*Math.min(1,.62+.6*(D.groups[0]?D.groups[0][1]:1)),sc=Math.min(1,10.5/r);RG.forEach(g=>{g[0]*=sc;g[1]*=sc});
 if(!D.byModel)for(let i=0;i<NT;i++){const x=R()*q;let k=0;while(k<cum.length-1&&cum[k]<x)k++;mo[i]=k}
 F.planet=form((i,p)=>{if(i>=NT){const a=R()*TAU,r=12+Math.abs(G())*9;return set(p,Math.cos(a)*r,G()*5,Math.sin(a)*r)}const m=Math.min(mo[i],RG.length-1);if(m<1){const y=1-2*R(),a=R()*TAU,q=Math.sqrt(1-y*y),r=GR*(1+.003*Math.sin(y*26))*(R()<.06?1+Math.abs(G())*.07:1);set(p,Math.cos(a)*q*r,y*r,Math.sin(a)*q*r)}else{const g=RG[m],a=R()*TAU,r=mix(g[0],g[1],R());set(p,Math.cos(a)*r,G()*.022,Math.sin(a)*r)}})}
const isBig=new Uint8Array(N);const LA=i=>(i*.381966%1)*TAU, TL=78;
F.tunnel=form((i,p)=>{const u=DU(mn[i]),l=few?(u>=0&&u<1?Math.floor(R()*NL):undefined):lane.get(se[i]);if(l!==undefined&&u>=0&&u<1){isBig[i]=1;const a=LA(l),r=3.3+(i<NT?G()*.05:i<NT+NS?0:G()*.5),j=i<NT?G()*.02:i<NT+NS?0:G()*.12;return set(p,Math.cos(a+j)*r,Math.sin(a+j)*r,-u*TL+(i<NT?G()*.15:0))}const a=R()*TAU,r=6.5+Math.pow(R(),.6)*22;set(p,Math.cos(a)*r,Math.sin(a)*r,12-R()*(TL+40))});
const SP=D.sess.map((s,i)=>{const y=1-2*(i+.5)/NS,a=i*2.399963,q=Math.sqrt(1-y*y),r=3.2+6.6*Math.pow(R(),.8);return[Math.cos(a)*q*r,y*r,Math.sin(a)*q*r]});
F.fleet=form((i,p)=>{const s=se[i];if(s<0)return set(p,G()*.3,G()*.3,G()*.3);const c=SP[s];if(i>=NT&&i<NT+NS)return set(p,...c);const w=i<NT?.035+.035*Math.cbrt(D.sess[s][3])*Math.min(2.2,Math.max(1,Math.pow(900/NS,.22))):0;if(i<NT)return set(p,c[0]+G()*w,c[1]+G()*w,c[2]+G()*w);const n=Math.hypot(...c),o=1+(.9+R()*1.5)/n,j=.18+.02*Math.sqrt(D.sess[s][2])*2;set(p,c[0]*o+G()*j,c[1]*o+G()*j,c[2]*o+G()*j)});
const CE=Math.ceil(Math.cbrt(NT));
F.cube=form((i,p)=>{const e=CE,s=10.5/CE;if(i>=NT)return set(p,G()*9,G()*9,G()*9);set(p,(i%e-(e-1)/2)*s,(Math.floor(i/e)%e-(e-1)/2)*s,(Math.floor(i/e/e)-(e-1)/2)*s)});
const RX=z=>-4+z*2.35,RZ=D.rankZ||2.5;
F.rank=form((i,p)=>{if(i>=NT&&i<NT+NS){const y=1-2*R(),a=R()*TAU,q=Math.sqrt(1-y*y),r=.34+Math.abs(G())*.05;return set(p,RX(RZ)+Math.cos(a)*q*r,2.1+y*r,Math.sin(a)*q*r)}const z=G();set(p,RX(z),R()*Math.exp(-z*z/2)*4.6,G()*.85)});
F.moments=F.range;F.wall2=F.wall;F.name=null;
const NAME=(D.name||'Claude').toLocaleUpperCase(D.locale);
function nameForm(){const c=document.createElement('canvas');c.width=1500;c.height=420;const x=c.getContext('2d');x.font='900 340px Archivo';try{x.fontStretch='ultra-expanded'}catch(e){}x.textAlign='center';x.textBaseline='middle';let w=x.measureText(NAME).width;x.save();x.translate(750,225);const k=Math.min(1380/w,1.45);x.scale(k,Math.min(1,k*1.15));x.fillText(NAME,0,0);x.restore();
 const d=x.getImageData(0,0,1500,420).data,px=[];for(let a=0;a<1500;a++)for(let b=0;b<420;b++)if(d[(b*1500+a)*4+3]>128)px.push(b*1500+a);
 F.name=form((i,p)=>{if(i>=NT+NS||(i<NT&&R()<.07)){const a=R()*TAU,r=6+R()*16;return set(p,Math.cos(a)*r,G()*5,Math.sin(a)*r*.8-3)}const q=i<NT?i/NT:(i-NT)/NS,w=Math.abs(q+G()*.012),k=px[((w>=1?1.99999-w:w)*px.length)|0];set(p,((k%1500)+R()-750)/1500*19,-(Math.floor(k/1500)+R()-210)/1500*19,G()*(i<NT?.2:.75))})}
/* ---------- gl */
const cv=$('#gl'), gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:Q.has('t')||Q.has('rec')});
if(!gl||!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'))){$('#nogl').style.display='grid';throw new Error('no webgl2')}
gl.getExtension('OES_texture_float_linear');
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o)+s);gl.attachShader(p,o)}
 ['aA','aB','aM','aN','aP','aQ'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name.replace('[0]','');u[a]=gl.getUniformLocation(p,a)}return{p,u}};
const VP=prog(`in vec3 aA,aB;in vec4 aM;in vec3 aN;in vec4 aP,aQ;
uniform mat4 uV,uP;uniform float uMix,uBurst,uSuck,uT,uRev,uRevMode,uFall,uDrift,uSize,uFocus,uDof,uBeat,uCol,uKeep,uH,uGain,uMir,uTintA,uHeat,uDust;uniform vec3 uCen,uTint,uTy;out vec4 vC;out float vS;
vec3 nz(vec3 p,float t){return vec3(sin(p.y*1.3+t)+sin(p.z*2.1-t*.7),sin(p.z*1.1+t*.9)+sin(p.x*1.9+t*.6),sin(p.x*1.4-t*.8)+sin(p.y*2.3+t*.5))*.5;}
void main(){float rnd=aM.z;float m=clamp(uMix*1.4-rnd*.4,0.,1.);m=m*m*(3.-2.*m);vec3 p=mix(aA,aB,m);
 vec3 dir=normalize(vec3(fract(rnd*91.7)-.5,fract(rnd*57.3)-.5,fract(rnd*133.1)-.5)+1e-4);
 p+=dir*uBurst*(.3+fract(rnd*17.)*1.5)*sin(3.14159*m);
 float rv=mix(aM.x,aM.y,uRevMode),age=uRev-rv,b=step(0.,age),fr=clamp(age*uFall,0.,1.);
 p.y+=(1.-fr)*(1.-fr)*2.6*step(.5,uFall)*(1.-uRevMode);
 p+=nz(p*.55+rnd*3.,uT*.35)*uDrift;
 float sk=clamp(uSuck*1.5-rnd*.5,0.,1.);sk=sk*sk*sk;p=mix(p,uCen+dir*.05,sk);
 if(uMir>.5)p.y=-p.y-.05;
 vec4 e=uV*vec4(p,1.);gl_Position=uP*e;float z=max(.05,-e.z);
 float ty=aM.w<.5?uTy.x:aM.w<1.5?uTy.y:uTy.z;
 float s=aN.x*uSize*(1.+uBeat*.22)*uP[1][1]*uH*.5/z;float coc=abs(z-uFocus)/z*uDof*uH*.012;float S=sqrt(s*s+coc*coc);float a=1.;
 if(S<1.3){a=S*S/1.69;S=1.3;}S=min(S,uH*.11);a*=min(1.,(s*s+2.)/(S*S*.55+2.));
 float flash=uFall>.5?exp(-max(age,0.)*uFall*.8)*3.:0.;
 vec3 c=mix(aP.rgb,aQ.rgb,uCol);c=c*c;c=mix(c,uTint*(.55+.45*fract(rnd*7.7)),uTintA);
 c=mix(c,(c*.5+vec3(1.,.82,.6)*.75)*(1.+aN.z),uHeat*aN.z*.85);float k=aN.y;c=mix(c,mix(c*.022,vec3(1.,.58,.14)*5.,k),uKeep);S*=1.+uKeep*k*2.4;
 gl_PointSize=S;vS=S;vC=vec4(c*(uGain*ty*a*(1.+flash)*(1.+uSuck*.6)*mix(1.,uDust,step(aM.y,-.5)*uRevMode)),b*smoothstep(.06,.5,z));}`,
`in vec4 vC;in float vS;out vec4 o;void main(){if(vC.a<.01)discard;vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float g=vS<5.?1.-r*.75:mix(exp(-r*4.5)-.011,.34*smoothstep(1.,.8,r),smoothstep(26.,70.,vS));o=vec4(vC.rgb*g*vC.a,1.);}`);
const LP=prog(`in vec3 aA;in vec4 aM;in vec4 aP;uniform mat4 uV,uP;uniform float uRev,uGrow,uSuck;uniform vec3 uCen;out vec3 c;void main(){vec3 p=aA*mix(1.,uGrow,aM.y);p=mix(p,uCen,pow(uSuck,2.));vec4 e=uV*vec4(p,1.);gl_Position=uP*e;float b=step(aM.x,uRev);c=aP.rgb*aP.rgb*aP.a*b*smoothstep(.2,3.,-e.z)*(1.+2.5*exp(-max(uRev-aM.x,0.)*60.)*aM.z);}`,`in vec3 c;uniform float uG;out vec4 o;void main(){o=vec4(c*uG,1.);}`);
const QV='out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}';
const CP=prog(QV,'in vec2 v;uniform sampler2D t;uniform float k;out vec4 o;void main(){o=vec4(min(texture(t,v).rgb*k,vec3(60.)),1);}');
const DN=prog(QV,'in vec2 v;uniform sampler2D t;uniform vec2 px;uniform float f;out vec4 o;void main(){vec3 s=texture(t,v).rgb*4.;s+=texture(t,v+px).rgb+texture(t,v-px).rgb+texture(t,v+vec2(px.x,-px.y)).rgb+texture(t,v-vec2(px.x,-px.y)).rgb;s/=8.;if(f>.5)s/=1.+max(s.r,max(s.g,s.b))*.12;o=vec4(s,1);}');
const UP=prog(QV,'in vec2 v;uniform sampler2D t;uniform vec2 px;uniform float k;out vec4 o;void main(){vec3 s=vec3(0);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=float((2-abs(x))*(2-abs(y)));s+=texture(t,v+vec2(x,y)*px).rgb*w;}o=vec4(s/16.*k,1);}');
const FP=prog(QV,`in vec2 v;uniform sampler2D a,b;uniform vec2 res,sun;uniform float uT,uB,uRay,uDay,uCA,uFlash,uFade,uScr,uGrain;uniform vec3 bg0,bg1,sky0,sky1;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 q=v-.5;vec2 ca=q*dot(q,q)*uCA;vec3 c=vec3(texture(a,v+ca).r,texture(a,v).g,texture(a,v-ca).b);vec3 bl=vec3(texture(b,v+ca*2.).r,texture(b,v).g,texture(b,v-ca*2.).b);
 vec3 ry=vec3(0);if(uRay>.001){vec2 d=(sun-v)/22.;vec2 p=v+d*h(v*res+uT);for(int i=0;i<22;i++){ry+=texture(b,p).rgb*(1.-float(i)/22.);p+=d;}ry*=uRay/11.;}
 vec3 L=c+bl*uB+ry;vec2 w=q*vec2(res.x/res.y,1.);
 vec3 night=mix(bg0,bg1,exp(-pow(length(vec2(w.x*.55,w.y+.42))*1.75,2.)))+L;night*=1.-.5*smoothstep(.35,1.05,length(w*vec2(.75,1.)));night*=1.-.5*uScr*smoothstep(.8,.05,length((v-vec2(.16,.1))*vec2(1.,1.5)));night=(night*(2.51*night+.03))/(night*(2.43*night+.59)+.14);night=pow(clamp(night,0.,1.),vec3(1./2.2));
 float dn=dot(c+bl*.35,vec3(.36,.4,.24));vec3 sky=mix(sky0,sky1,smoothstep(.12,-.62,w.y+.12*w.x*w.x)*.8);sky+=vec3(.12,.08,.02)*exp(-length(w-vec2(0.,-.3))*2.2);vec3 ci=c+bl*.12;vec3 ch=ci/(max(ci.r,max(ci.g,ci.b))+.02);vec3 dayc=sky*exp(-dn*2.1*(vec3(1.12)-ch*vec3(.92,.86,.9)));
 vec3 k=mix(night,clamp(dayc,0.,1.),uDay);k=mix(k,vec3(1.,.97,.9),uFlash);k+=(h(gl_FragCoord.xy+fract(uT)*61.)-.5)*mix(.045,.03,uDay)*uGrain;o=vec4(k*uFade,1);}`);
const vbo=(a,m=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,m);return b};
const keep=new Set();if(D.moments.length)for(let i=0;i<NT;i++){if(D.moments.some(m=>m.day===day(mn[i])))keep.add(i)}else while(keep.size<Math.min(D.keep,NT))keep.add((R()*NT)|0);
const M=new Float32Array(N*4),M2=new Float32Array(N*3),C1=new Uint8Array(N*4),C2=new Uint8Array(N*4),enc=x=>cl(Math.sqrt(x))*255;
for(let i=0;i<N;i++){const ty=i<NT?0:i<NT+NS?1:2,u=DU(mn[i]),l=isBig[i];M.set([mn[i]/MAXM,l?u:-1,R(),ty],i*4);M2.set([ty===1?.062+.004*Math.cbrt(D.sess[se[i]][3]):ty?.03:.03+.018*R(),keep.has(i)?1:0,HT_[i]],i*3);const a=PC[pj[i]],b=ty?PC[pj[i]]:MC[mo[i]],v=ty===1?.45:0;C1.set([0,1,2].map(k=>enc(mix(a[k],1,v))),i*4);C2.set([0,1,2].map(k=>enc(b[k])),i*4)}
M[NT*4]=0;
const BM=vbo(M),BN=vbo(M2),BP=vbo(C1),BQ=vbo(C2),BF={};
const upF=k=>BF[k]=BF[k]||vbo(F[k]);for(const k in F)if(F[k])upF(k);
const att=(i,b,n,t=gl.FLOAT,nm=false)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,nm,0,0)};
const lines=f=>{const p=[],m=[],c=[];f((a,b,r0,r1,g0,g1,col,a0,a1,fl)=>{p.push(...a,...b);m.push(r0,g0,fl,0,r1,g1,fl,0);c.push(...col.map(enc),a0*255,...col.map(enc),a1*255)});return{n:p.length/3,p:vbo(new Float32Array(p)),m:vbo(new Float32Array(m)),c:vbo(new Uint8Array(c))}};
let l0=0;const L8=lines(a=>D.big.bars.forEach(([l,u0,u1])=>{const t=LA(l),x=Math.cos(t)*3.3,y=Math.sin(t)*3.3,n=Math.max(1,Math.ceil((u1-u0)*160)),c=few?PC[l%PC.length]:PC[D.sess[D.big.lanes[l]][1]];for(let k=0;k<n;k++){const s=mix(u0,u1,k/n),e=mix(u0,u1,(k+1)/n);a([x,y,-s*TL],[x,y,-e*TL],s,s,0,0,c,1,1,1)}const HR=D.big.to-D.big.from;for(let h=0;h<=HR;h++)if(!l0)for(let k=0;k<96;k++){const p=k/96*TAU,q=(k+1)/96*TAU,w=(h+D.big.from)%6?.2:.6,z=-h/HR*TL;a([Math.cos(p)*3.55,Math.sin(p)*3.55,z],[Math.cos(q)*3.55,Math.sin(q)*3.55,z],h/HR,h/HR,0,0,[1,.86,.7],w,w,1)}l0=1}));
const LF=lines(a=>{SP.forEach((p,i)=>{const c=PC[D.sess[i][1]];a([0,0,0],p,0,0,1,1,c,.05,.4,0)});for(let i=0;i<NH;i++){const j=(NT+NS+i)*3;a(SP[hp[i]],[F.fleet[j],F.fleet[j+1],F.fleet[j+2]],0,0,1,1,PC[D.sess[hp[i]][1]],.45,.05,0)}});
let W=0,H=0,T=[],cur=0,scale=1;
const tex=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);return{t,f,w,h}};
function size(w,h){W=cv.width=w;H=cv.height=h;T.forEach(x=>{gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f)});T=[tex(W,H),tex(W,H)];for(let i=1;i<=6;i++)T.push(tex(Math.max(2,W>>i),Math.max(2,H>>i)))}
const fit=()=>{const r=Math.min(devicePixelRatio||1,1.75)*scale;size(Math.round(innerWidth*r),Math.round(innerHeight*r))};
addEventListener('resize',()=>{if(!busy){fit();fitWords();window.still&&window.still()}});let busy=false;
const pass=(p,dst,u)=>{gl.useProgram(p.p);gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:W,dst?dst.h:H);u(p.u);gl.drawArrays(gl.TRIANGLES,0,3)};
const bindT=(i,t,l)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(l,i)};
/* ---------- camera maths */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],m3=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u));
function look(e,c,roll=0){const f=nrm(sub(c,e));let s=nrm(crs(f,Math.abs(f[1])>.995?[0,0,-1]:[0,1,0])),u=crs(s,f);const C=Math.cos(roll),S=Math.sin(roll),s2=s.map((x,i)=>x*C+u[i]*S),u2=u.map((x,i)=>x*C-s[i]*S);return new Float32Array([s2[0],u2[0],-f[0],0,s2[1],u2[1],-f[1],0,s2[2],u2[2],-f[2],0,-dot(s2,e),-dot(u2,e),dot(f,e),1])}
/* where the picture sits, so that the words have room: [x, y] at the start and end of each scene */
const PLACE={seed:[0,0,0,0],range:[0,.1,-.06,.3],clock:[.3,.22,.32,.04],wall:[.26,.2,.3,.12],gal:[.2,.14,.14,.28],planet:[.24,.18,.26,.16],tunnel:[0,0,0,0],fleet:[.14,.1,.28,.14],cube:[.28,.2,.28,.16],moments:[0,.24,0,.24],rank:[0,-.16,-.04,-.1],wall2:[0,-.14,0,-.14],name:[0,0,0,0]},CUTS=[15.8,32,48,64,80,96,112,128,144,999];
function shift(t){let i=0;while(t>=CUTS[i])i++;const at=k=>{const p=PLACE[FM[k]],u=ss(AT[k]+1,(AT[k+1]||170)-1,t);return[mix(p[0],p[2],u),mix(p[1],p[3],u)]};let s=at(i);if(i===9)s=[0,t<167.4?.2*ss(156.6,158.2,t):mix(.2,-.03,ss(167.4,170,t))];const hard=AT[i]===48||AT[i]===96||AT[i]===144,w=t-AT[i];if(i&&!hard&&w<2.2)s=at(i-1).map((x,k)=>mix(x,s[k],ss(0,2.2,w)));return s}
function persp(fy,as,sx=0,sy=0){const f=1/Math.tan(fy/2),n=.05,r=260;return new Float32Array([f/as,0,0,0,0,f,0,0,-sx,-sy,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])}
/* ---------- time */
E.B=[16.5,31.5];E.F=[81,94];const FLIP=D.seed%2?-1:1;
const pulse=(t,l,k)=>{let v=0;for(let i=l.length-1;i>=0;i--){const d=t-l[i][0];if(d<0)continue;if(d>3)break;v=Math.max(v,l[i][1]*Math.exp(-d*k))}return v};
const env=t=>{const x=t*30,i=Math.floor(x);return mix(E.env[i]||0,E.env[i+1]||0,x-i)};
const AT=[0,16,32,48,64,80,96,112,128,144],FM=D.forms;
/* [start, length, from, to, burst] */
const SEG=[[-1,.1,FM[0],FM[0],0],...[[15.4,1.4,0],[31.4,2.6,2.5],[47.4,.1,0],[63.4,2.6,4],[79.3,1.8,3],[95.4,.1,0],[111.6,2.8,2.5],[127.4,2.8,3],[143.4,.1,0]].map(([a,b,c],i)=>[a,b,FM[i],FM[i+1],c])];
const DROP=[[46.9,48],[94.6,96],[142.9,144]];
const suck=t=>{let s=0;for(const[a,b]of DROP){if(t>=a&&t<b)s=Math.pow((t-a)/Math.min(.75,b-a),2);else if(t>=b&&t<b+1.6){const u=(t-b)/1.6;s=Math.exp(-u*7)-.1*Math.sin(u*Math.PI)*Math.exp(-u*2.2)}}return cl(s,-.2,1)};
const lin=(t,a,b)=>cl((t-a)/(b-a));
const CAM={
 seed:t=>({e:[ST[0],ST[1],ST[2]+mix(3.2,2.3,ss(0,15,t))],c:ST,f:40}),
 range:t=>{const u=lin(t,E.B[0],E.B[1]),x=(u-.5)*30-1.8,o=ss(.7,1,u);return{e:m3([x-1.6*Math.cos(u*3),1.9+2.2*u,9.6+1.6*u],[.6,5.6,25],o),c:m3([x+.4,2.3+1.2*u,0],[0,3.4,0],o),f:46,fo:mix(10,25,o)}},
 clock:(t,u)=>{const a=.5+u*1.15,r=mix(17,23.5,u),el=mix(.46,1.5,ss(.15,.95,u)),q=a*(1-u*.98);return{e:[Math.sin(q)*Math.cos(el)*r,Math.sin(el)*r,Math.cos(q)*Math.cos(el)*r],c:[0,0,0],f:46}},
 wall:(t,u)=>{const a=(-.75+u*.95)*FLIP,r=mix(19,22,u);return{e:[Math.sin(a)*r,mix(5.5,13,ss(0,1,u)),Math.cos(a)*r],c:[0,.6,0],f:46}},
 wall2:(t,u)=>{const a=(.7-u*.7)*FLIP,r=mix(24,20,u);return{e:[Math.sin(a)*r,mix(15,8,ss(0,1,u)),Math.cos(a)*r],c:[0,0,0],f:46}},
 gal:(t,u)=>{const a=(-.55+u*1.5)*FLIP,r=mix(8.5,28,ss(.02,.75,u));return{e:[Math.sin(a)*r,mix(3.4,11,u),Math.cos(a)*r],c:m3([0,0,0],[0,1,-1.5],u),f:50,r:mix(-.16,.05,u)*FLIP}},
 planet:(t,u)=>{const a=(-.35+u*1.25)*FLIP,r=mix(20,14.5,ss(0,1,u));return{e:[Math.sin(a)*r,mix(6.6,2.1,u),Math.cos(a)*r],c:[0,0,0],f:46,r:(.2-.1*u)*FLIP}},
 tunnel:t=>{const u=(t-E.F[0])/(E.F[1]-E.F[0]),z=-cl(u,-.12,1.04)*TL+mix(19,11,ss(.5,1,u));return{e:[Math.sin(t*.55)*.8,Math.cos(t*.43)*.65,z],c:[0,0,z-14],f:mix(60,92,ss(.2,1,u)),r:(t-80)*.055*FLIP,fo:12}},
 fleet:(t,u)=>{const a=(.4+u*1.7)*FLIP,r=mix(7,26,eo(u*1.25));return{e:[Math.sin(a)*r,mix(1,6,u),Math.cos(a)*r],c:[0,0,0],f:52,r:.12*Math.sin(u*3)}},
 cube:(t,u)=>{const a=.78+u*.62,r=mix(24,17,ss(0,1,u));return{e:[Math.sin(a)*r,mix(9,2.2,u),Math.cos(a)*r],c:[0,0,0],f:44}},
 moments:t=>{const m=D.moments,go=i=>{const x=dayX(m[i].day);return{e:[x-2.4,3.2,11.5],c:[x,2.2,0]}};let i=0;while(i<m.length-1&&t>m[i+1].from-1.1)i++;let p=go(i);if(i){const u=eio((t-m[i].from+1.1)/2.2),q=go(i-1);p={e:m3(q.e,p.e,u),c:m3(q.c,p.c,u)}}const d=Math.sin(t*.4)*.5;return{e:[p.e[0]+d,p.e[1],p.e[2]],c:p.c,f:44}},
 rank:t=>{const u=lin(t,128.5,141.5),o=ss(.3,.92,u),x=mix(-2.2,RX(RZ)-.9,o);return{e:[x+mix(1.2,-2.4,o),mix(3.4,2.5,o),mix(17,10.5,o)],c:[x,mix(1.6,1.95,o),0],f:46}},
 name:t=>{const u=lin(t,144,172),a=mix(-.62,0,eo(u*1.5)),z=mix(9,ss(156,159,t)*2.5+15.2,eo(u*1.5))*(W<H?mix(1.02,1.3,ss(.85,.5,W/H)):1);return{e:[Math.sin(a)*z,mix(-2.6,.2,eo(u*1.4)),Math.cos(a)*z],c:[0,0,0],f:46}}};
const JOIN=[0,2.2,1.8,0,2,1.6,0,2.4,2.4,0],LEAD=[0,-1,0,0,-.4,-.6,0,-.2,-.4,0];
function cam(t){let i=9;while(i&&t<AT[i]+LEAD[i])i--;const f=k=>CAM[FM[k]](t,lin(t,AT[k],AT[k]+16.5)),c=f(i),b=AT[i]+LEAD[i],d=JOIN[i];if(d&&t<b+d){const p=f(i-1),u=eio((t-b)/d);return{e:m3(p.e,c.e,u),c:m3(p.c,c.c,u),f:mix(p.f,c.f,u),r:mix(p.r||0,c.r||0,u),fo:mix(p.fo||Math.hypot(...sub(p.e,p.c)),c.fo||Math.hypot(...sub(c.e,c.c)),u)}}return c}
const BGT=D.style.tint.map(x=>.004+x*x*.024),BGR=D.style.ring.map(x=>.003+x*x*.018);
const look0={size:1,dof:.5,drift:.012,gain:.5,tr:.5,ty:[1,1,1],col:0,tint:[1,.72,.42],ta:0,heat:0,bloom:.55,ray:0,bg0:[.0012,.0018,.003],bg1:[.003,.005,.009]};
const LK={seed:{size:.55,ty:[0,5,0],gain:2.2,bloom:1.6,ray:.25,drift:0,dof:0},range:{gain:.34,ta:.32,tint:D.style.tint,bg1:BGT,ray:.10,ty:[1,1.4,.35],size:.95},clock:{gain:.36,ta:.3,tint:D.style.ring,bg1:BGR,drift:.004,ty:[1,.85,.3],dof:.35},gal:{heat:1,gain:.34,ty:[1,.9,.5],drift:.018,ray:.035,bg1:[.005,.006,.013]},wall:{gain:.36,ta:.2,tint:D.style.tint,bg1:BGR,ray:.06,ty:[1,1,.3],size:.95,drift:.004},wall2:{gain:.32,ta:.3,tint:D.style.ring,bg1:BGR,ray:.05,ty:[1,1,.3],drift:.004},moments:{gain:.3,ta:.25,tint:D.style.tint,bg1:BGT,ray:.08,ty:[1,.8,.2],size:.95},planet:{gain:.27,col:1,ty:[1,.5,.4],drift:.006,ray:.05,bg1:[.015,.006,.004],size:1},tunnel:{gain:.85,ty:[1,4.5,1],drift:.0,tr:.72,size:1.05,dof:.25,ray:.07,bloom:.6,bg1:[.002,.002,.003]},fleet:{gain:.2,ty:[1,2.2,2.2],ray:.035,bloom:.42,tr:.4,size:.9,bg1:[.006,.004,.003]},cube:{gain:.27,ta:.86,tint:[.72,.84,1],drift:.0,ty:[1,0,0],dof:.28,tr:.2,size:1.1,bg1:[.003,.006,.011]},rank:{gain:.26,ta:.82,tint:[.42,.62,.85],ty:[1,3.4,0],drift:.02,bg1:[.004,.008,.014]},name:{gain:.62,ty:[1,1.1,.6],drift:.014,dof:.3,ray:0,size:1.05,tr:.25,bloom:.5}};
const mixL=(a,b,u)=>{const o={};for(const k in look0){const x=a[k]??look0[k],y=b[k]??look0[k];o[k]=Array.isArray(x)?m3(x,y,u):mix(x,y,u)}return o};
const THIN=Math.min(2.2,Math.pow(57000/NT,.45));
function seg(t){let s=SEG[0];for(const x of SEG)if(t>=x[0])s=x;return s}
let VPm=null,last=-9,lastW=0;
function project(p){const[V,P]=VPm,e=[0,1,2].map(i=>V[i]*p[0]+V[4+i]*p[1]+V[8+i]*p[2]+V[12+i]),w=-e[2];return{x:((P[0]*e[0]/w-P[8])*.5+.5)*innerWidth,y:(.5-(P[5]*e[1]/w-P[9])*.5)*innerHeight,w}}
function render(t,o={}){
 const s=o.seg||seg(t),mx=o.mix??cl((t-s[0])/s[1]),L=mixL(LK[s[2]],LK[s[3]],ss(0,1,mx)),c=o.cam||cam(t),as=W/H,B=calm?0:pulse(t,E.kick,7),HT=pulse(t,E.hit,1.6),sk=o.cam?0:suck(t),day=o.day??(t>=144?1:0);
 let fy=c.f*Math.PI/180;const ref=1.5;if(as<ref)fy=2*Math.atan(Math.tan(fy/2)*Math.min(2.1,Math.pow(ref/as,.82)));
 if(!calm&&!o.cam){const q=.018*HT+.004*B;c.e=c.e.map((x,i)=>x+Math.sin(t*(31+i*7)+i)*q)}
 const V=look(c.e,c.c,c.r||0),sh=o.cam?[0,0]:shift(t),P=persp(fy,as,as<1?0:sh[0],sh[1]*(as<1?1.25:1));VPm=[V,P];
 const jump_=Math.abs(t-last)>.2,wc=(Q.has('t')||REC)&&!fly?t:performance.now()/1000,dt=cl(Math.abs(wc-lastW),.002,.1),kt=calm?0:L.tr;let tr=jump_||o.still?0:Math.pow(kt,dt*60);last=t;lastW=wc;
 const A=T[cur],Z=T[cur^=1];gl.disable(gl.BLEND);gl.bindVertexArray(null);
 pass(CP,Z,u=>{bindT(0,A,u.t);gl.uniform1f(u.k,tr)});gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 const dim=jump_||o.still?1-kt*.82:(1-tr)*(1-.82*kt)/(1-kt);
 /* lights */
 gl.useProgram(VP.p);const u=VP.u,f=(k,v)=>gl.uniform1f(u[k],v);att(0,BF[s[2]],3);att(1,BF[s[3]],3);att(2,BM,4);att(3,BN,3);att(4,BP,4,gl.UNSIGNED_BYTE,true);att(5,BQ,4,gl.UNSIGNED_BYTE,true);
 gl.uniformMatrix4fv(u.uV,false,V);gl.uniformMatrix4fv(u.uP,false,P);
 let rev=2,rm=0,fall=0;if(!o.cam){if(t<16.5)rev=t<9.9?-1:1e-6;else if(t<31.6){rev=lin(t,E.B[0],E.B[1]);fall=60}else if(t>=79.9&&t<96){rm=ss(79.9,81,t);if(t>80.6){rm=1;rev=cl((t-E.F[0])/(E.F[1]-E.F[0]),0,1);fall=26}}}
 const kp=o.cam?0:D.moments.length?.82*ss(112.6,114,t)*(1-ss(126.8,128,t)):ss(119.6,121.2,t)*(1-ss(126.8,128,t));
 f('uMix',mx);f('uBurst',o.cam?0:s[4]);f('uSuck',sk);f('uT',o.clk??t);f('uRev',rev);f('uRevMode',rm);f('uFall',fall);f('uDrift',L.drift*(1+2*env(t)));f('uSize',L.size);f('uFocus',c.fo||Math.hypot(...sub(c.e,c.c)));f('uDof',L.dof);f('uBeat',B);f('uCol',L.col);f('uKeep',kp);f('uH',H);f('uGain',L.gain*dim*THIN*(1+.35*B)*(W/H<1?.8:1)*Math.min(1.5,1080/H)**.0);f('uTintA',L.ta);f('uHeat',L.heat);f('uDust',.24);gl.uniform3fv(u.uTint,L.tint);gl.uniform3fv(u.uTy,L.ty);gl.uniform3fv(u.uCen,c.c);f('uMir',0);
 gl.drawArrays(gl.POINTS,0,N);
 const wet=k=>k==='range'||k==='moments',rg=(wet(s[2])?1-mx:0)+(wet(s[3])?mx:0);if(rg>.02){f('uMir',1);f('uGain',L.gain*dim*THIN*.16*rg);f('uDof',3);gl.drawArrays(gl.POINTS,0,N)}
 /* threads */
 const ln=(b,g,rv,gr)=>{gl.useProgram(LP.p);const q=LP.u;gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(3);gl.disableVertexAttribArray(5);att(0,b.p,3);att(2,b.m,4);att(4,b.c,4,gl.UNSIGNED_BYTE,true);gl.uniformMatrix4fv(q.uV,false,V);gl.uniformMatrix4fv(q.uP,false,P);gl.uniform1f(q.uRev,rv);gl.uniform1f(q.uGrow,gr);gl.uniform1f(q.uSuck,cl(sk));gl.uniform3fv(q.uCen,c.c);gl.uniform1f(q.uG,g);gl.drawArrays(gl.LINES,0,b.n)};
 if(!o.cam&&t>80.6&&t<96)ln(L8,1.25*dim*(1+B),rev,1);
 const fl=o.cam?(s[3]==='fleet'?.09:0):t>=96&&t<112.8?.13*(1-ss(111.4,112.8,t))*(.6+1.1*B):0;if(fl)ln(LF,fl*dim*Math.min(4,Math.sqrt(Math.max(1,1700/(NS+NH)))),2,o.cam?1:eo((t-96)/1.5));
 gl.disable(gl.BLEND);
 /* glow */
 for(let i=0;i<6;i++){const a=i?T[i+1]:Z;pass(DN,T[i+2],q=>{bindT(0,a,q.t);gl.uniform2f(q.px,1/a.w,1/a.h);gl.uniform1f(q.f,i?0:1)})}
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=5;i>0;i--)pass(UP,T[i+1],q=>{bindT(0,T[i+2],q.t);gl.uniform2f(q.px,1/T[i+2].w,1/T[i+2].h);gl.uniform1f(q.k,.82)});gl.disable(gl.BLEND);
 const sp=project(c.c);
 const fade=o.fade??(t<1?t:1);
 pass(FP,null,q=>{bindT(0,Z,q.a);bindT(1,T[2],q.b);gl.uniform2f(q.res,W,H);gl.uniform2f(q.sun,sp.x/innerWidth,1-sp.y/innerHeight);gl.uniform1f(q.uT,(o.clk??t)%97);gl.uniform1f(q.uB,L.bloom*(.16+.12*B+.1*HT));gl.uniform1f(q.uRay,(L.ray+.14*cl(sk)+.05*HT)*(calm?.5:1));gl.uniform1f(q.uDay,day);gl.uniform1f(q.uCA,calm?0:.004+.035*HT+.006*B);gl.uniform1f(q.uFlash,o.cam?0:calm?0:(t>=144?Math.exp(-(t-144)*2.6)*.9:t>=96&&t<98?Math.exp(-(t-96)*7)*.35:t>=48&&t<50?Math.exp(-(t-48)*8)*.22:0));gl.uniform1f(q.uFade,fade);gl.uniform1f(q.uGrain,REC?.45:1);gl.uniform1f(q.uScr,o.cam?0:t>16?1:0);gl.uniform3fv(q.bg0,L.bg0);gl.uniform3fv(q.sky0,D.style.sky[0]);gl.uniform3fv(q.sky1,D.style.sky[1]);gl.uniform3fv(q.bg1,L.bg1)});
}
/* ---------- words */
const dAt=t=>lin(t,E.B[0],E.B[1])*DAYS*1440;
const sAt=t=>{const m=dAt(t);let a=0,b=NS;while(a<b){const k=(a+b)>>1;D.sess[k][0]<=m?a=k+1:b=k}return t>=E.B[1]-.05?NS:Math.max(1,a)};
const dayName=(m,o)=>D[o||'dayShort'][cl(Math.floor(m/1440),0,DAYS-1)]||'';
const REC=Q.has('rec');if(REC)document.body.classList.add('rec');
const CUE=D.cue;
const FX={count:(t,d)=>num(d.n*eo((t-d.a)/(d.b-d.a)))+d.s,date:t=>dayName(Math.min(MAXM-1,dAt(t))),sess:t=>num(sAt(t)),clock:t=>{const m=Math.min(1439,(D.big.from+lin(t,E.F[0],E.F[1])*(D.big.to-D.big.from))*60);return String(m/60|0).padStart(2,'0')+':'+String(m%60|0).padStart(2,'0')},strikes:t=>{let n=0;for(const s of D.big.strikes)if(E.F[0]+s*(E.F[1]-E.F[0])<=t)n++;return num(n)}};
const ty=$('#type');CUE.forEach(c=>{const e=document.createElement('div');e.className='cue '+c[2];e.innerHTML='<div>'+c[3]+'</div>';ty.append(e);c.e=e;c.s='';c.d=[...e.querySelectorAll('[data-f]')];c.l=/cut/.test(c[2])?[]:[...e.querySelectorAll('.l>span')]});
const endCard=t=>{const e=$('#end'),o=ss(169.5,171,t);e.classList.toggle('show',o>0);e.style.opacity=o};
/* the first words, typed by an unsteady hand, always done in time for the first note */
const ASK=D.ask||'xxxx xx xxxxxxx xxx xxxxx xxxx',TYP=[];{let c=2.2;for(const ch of ASK){c+=.085+.075*R()+(ch===' '?.13:/[.?!,]/.test(ch)?.2:0);TYP.push(c)}const k=Math.min(1,5.7/(c-2.2));for(let i=0;i<TYP.length;i++)TYP[i]=2.2+(TYP[i]-2.2)*k}
const ENTER=TYP.at(-1)+.6;
const ask=$('#ask');
function fitWords(){for(const c of CUE){const i=c.e.firstChild;i.style.zoom='';const room=c.e.clientWidth;let w=0;for(const x of i.querySelectorAll('.l>span,.num'))w=Math.max(w,x.scrollWidth);if(/cut/.test(c[2])||/class="lg"|class="xl num"/.test(c[3])){const n=document.createRange();n.selectNodeContents(i);w=Math.max(w,/cut/.test(c[2])?0:n.getBoundingClientRect().width)}if(w>room)i.style.zoom=room/w*.99}}
function words(t){for(const c of CUE){const o=t<c[0]||t>c[1]+.45?0:(c.l.length||/cut/.test(c[2])?1:ss(0,.35,t-c[0]))*(1-ss(c[1],c[1]+.45,t)),s=o>0?'on':'';if(s!==c.s){c.e.classList.toggle('on',!!s);c.s=s}if(!s)continue;c.e.style.opacity=o;c.l.forEach((x,i)=>{const u=cl((t-c[0]-i*.12)/.9);x.style.transform=u<1?`translateY(${112*Math.pow(2,-10*u)*(1-u*.02)}%)`:'none'});for(const d of c.d){const v=String(FX[d.dataset.f](t,d.dataset));if(d.textContent!==v)d.textContent=v}}
 if(t<10.2){let n=0;while(n<TYP.length&&TYP[n]<=t)n++;const h=(D.redacted?ASK.slice(0,n).split(' ').map(w=>w?`<s style="width:${w.length*.52}em"></s>`:'').join(''):ASK.slice(0,n).replace(/&/g,'&amp;').replace(/</g,'&lt;'))+(t<ENTER||(t*2|0)%2?'<i></i>':'<i style="opacity:0"></i>');if(ask.h!==h)ask.innerHTML=ask.h=h;const k=ss(ENTER+.35,9.95,t);ask.style.cssText=k?`transform:scale(${1-k*.97});opacity:${1-k*k*.6};filter:blur(${k*6}px)`:''}
 document.body.classList.toggle('day',t>=144&&!fly)}
/* ---------- names that float on the lights */
const html=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const lb=$('#labels'),LAB=[];const lab=(a,b,p,h)=>{const e=document.createElement('div');e.innerHTML=h;lb.append(e);LAB.push({a,b,p,e})};
for(const[i,n]of D.months)lab(17,31.2,[dayX(i),-.45,.9],n);
if(FM[2]==='clock')D.clock.forEach((n,i)=>{const a=i/4*TAU;lab(34.5,46.8,[Math.sin(a)*10.1,0,-Math.cos(a)*10.1],n)});
for(const[k,a,b]of[[2,34.5,46.8],[8,130.4,142.8]])if(/^wall/.test(FM[k]))D.weekdays.forEach((n,i)=>lab(a,b,[(i-3)*1.75,0,(WK/2+.9)*WS],n));
D.proj.forEach((n,i)=>{const g=GC[i];lab(50.2+i*.25,63.2,[g.c[0],g.c[1]+g.r*.62+.35,g.c[2]],`${html(n)}<small>${html(D.pText[i])}</small>`)});
D.groups.slice(1,6).forEach(([n,v,p],i)=>{const g=RG[i+1],r=(g[0]+g[1])/2,a=2.05-i*.33;lab(72,78.9,[Math.cos(a)*r*FLIP,.1,Math.sin(a)*r],`${html(n)}<small>${p}</small>`)});
if(FM[8]==='rank')lab(131.4,137.6,[RX(1.2816)+.75,3.1,0],html(D.stop90));
const seen=[];
function labels(t){seen.length=0;for(const c of CUE)if(c.s==='on')for(const x of(c.k||(c.k=[...c.e.firstChild.children])))if(x.offsetWidth){const g=document.createRange();g.selectNodeContents(x);const q=g.getBoundingClientRect();seen.push([q.left,q.top,q.width,q.height])}for(const l of LAB){const on=t>=l.a&&t<l.b;let o=on?ss(l.a,l.a+.7,t)*(1-ss(l.b-.35,l.b,t)):0;if(on){const q=project(l.p),w=l.w||(l.w=l.e.offsetWidth),h=l.h||(l.h=l.e.offsetHeight),x=q.x-w/2,y=q.y-h/2;if(q.w<1||x<8||x+w>innerWidth-8||y<8||y+h>innerHeight-60)o=0;else{for(const r of seen)if(x<r[0]+r[2]+10&&x+w+10>r[0]&&y<r[1]+r[3]+4&&y+h+4>r[1]){o=0;break}if(o)seen.push([x,y,w,h]);l.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}}
 l.o=on?mix(l.o||0,o,o<(l.o||0)?.25:.18):0;if(Q.has('t'))l.o=o;const v=l.o.toFixed(2);if(l.v!==v)l.e.style.opacity=l.v=v}}
/* ---------- start and end pages */
{const U=D.ui,t=html(D.title),w=t.split(' '),h=Math.ceil(w.length/2);$('#start h1').innerHTML=w.length>1?w.slice(0,h).join(' ')+'<br>'+w.slice(h).join(' '):t;$('#intro').textContent=U.intro;$('#play span').textContent=U.play;$('#hint').textContent=U.hint;$('#again').textContent=U.again;$('#flyBtn').textContent=U.fly;$('#poster').textContent=U.poster;
$('#end h2').innerHTML=html(U.end1)+'<br>'+html(U.end2);$('.grid').innerHTML=U.grid.map(([a,b])=>`<div><b>${html(a)}</b><span class="sm">${html(b)}</span></div>`).join('');$('.mark').firstChild.textContent=U.made+' ';document.title=D.title+(D.name?', '+D.name:'')}
/* ---------- play */
const au=new Audio();au.preload='auto';
/* The soundtrack is finished here, from the person's own data: the typing, one soft note for every session, and the notes of the biggest day. */
let wav=null;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function mixdown(){
 const SR=44100,LEN=Math.round(E.dur*SR),mp3=await new OfflineAudioContext(2,LEN,SR).decodeAudioData(b64(MP3.split(',')[1]).buffer),track=()=>[new Float32Array(LEN),new Float32Array(LEN)],A=[0,1].map(c=>{const x=new Float32Array(LEN);x.set(mp3.getChannelData(Math.min(c,mp3.numberOfChannels-1)).subarray(0,LEN));return x}),B=track();
 const put=(x,t,g,pan,k)=>{const i=Math.round(t*SR),a=(pan+1)*Math.PI/4,l=g*Math.cos(a)*1.414,r=g*Math.sin(a)*1.414,n=Math.min(x.length,LEN-i);for(const b of k?[A,B]:[A])for(let j=0;j<n;j++){const v=x[j];b[0][i+j]+=v*l;b[1][i+j]+=v*r}};
 /* echo, then a room (eight combs and four all-passes a side), only where notes were played */
 const room=(t0,t1)=>{const a=Math.floor(t0*SR),b=Math.min(LEN,Math.floor(t1*SR)),d=Math.round(.375*SR);for(let c=0;c<2;c++){const x=B[c],o=A[c];for(let i=a+d;i<b;i++){const e=x[i-d]*.42;x[i]+=e;o[i]+=e*.6}
  const C=[1557,1617,1491,1422,1277,1356,1188,1116].map(n=>({b:new Float32Array(n+c*23),i:0,f:0})),P=[225,556,441,341].map(n=>({b:new Float32Array(n+c*23),i:0}));
  for(let i=a;i<b;i++){const v=x[i]*.03;let y=0;for(const k of C){const q=k.b[k.i];k.f=q*.72+k.f*.28;k.b[k.i]=v+k.f*.9;if(++k.i===k.b.length)k.i=0;y+=q}for(const k of P){const q=k.b[k.i];k.b[k.i]=y+q*.5;y=q-y;if(++k.i===k.b.length)k.i=0}o[i]+=y*1.5}}};
 const tone=(d,f)=>{const x=new Float32Array(SR*d|0);for(let i=0;i<x.length;i++)x[i]=f(i/SR)*Math.min(1,(d-i/SR)/.1);return x},hz=m=>440*2**((m-69)/12),S=Math.sin,X=Math.exp,bells={},plucks={};
 const bell=m=>bells[m]||(bells[m]=tone(1.8,t=>{const w=TAU*hz(m)*t;return .5*Math.min(1,t/.002)*(S(w)*X(-1.8*t)+.45*S(2.01*w)*X(-2.8*t)+.22*S(3.02*w)*X(-4.5*t)+.16*S(5.4*w)*X(-8*t)+.07*S(8.9*w)*X(-14*t))}));
 const pluck=m=>plucks[m]||(plucks[m]=tone(.9,t=>{let v=0;const w=TAU*hz(m)*t;for(let h=1;h<24&&hz(m)*h<12000;h++)v+=S(w*h*1.001+h)*X(-t*(5+h*2))/h**1.15;return v*.5*Math.min(1,t/.002)}));
 const chord=t=>(E.chords.find(c=>t>=c[0]&&t<c[0]+c[1])||E.chords.at(-1))[2];
 let s0=5;const rnd=()=>(s0=(s0*16807)%2147483647)/2147483647;
 const click=tone(.09,t=>(Math.random()*2-1)*X(-t*170)*.6+S(TAU*165*t)*X(-t*70)*.35);for(const t of TYP)put(click,t,.085*(.7+.5*rnd()),rnd()*.5-.25);
 const slots=new Map();D.sess.forEach(s=>{const t=Math.round((E.B[0]+s[0]/MAXM*(E.B[1]-E.B[0]))/.0625)*.0625;(slots.get(t)||slots.set(t,[]).get(t)).push((s[0]%1440)/1440)});
 for(const[t,hs]of slots){const c=chord(t),sc=[...c,...c.map(x=>x+12),...c.map(x=>x+24)],k=hs.slice(0,6);for(const h of k)put(bell(sc[Math.floor(h*sc.length)]),t+rnd()*.03,.04/k.length**.4,rnd()*1.8-.9,1)}
 const seen={};D.big.strikes.forEach((u,i)=>{const t=Math.round((E.F[0]+u*(E.F[1]-E.F[0]))/.125)*.125;if((seen[t]=(seen[t]||0)+1)>4)return;const c=chord(t),sc=[...c,...c.map(x=>x+12)];put(bell(sc[i%sc.length]),t,.065,S(i*1.7)*.7,1);put(pluck(sc[i*3%sc.length]-12),t,.125,-S(i*1.7)*.6,1)});
 room(E.B[0]-.1,E.B[1]+6);room(E.F[0]-.1,E.F[1]+4);
 const soft=v=>{const a=Math.abs(v);return a<.8?v:Math.sign(v)*(.8+.18*Math.tanh((a-.8)/.18))},a=A[0],b=A[1],o=new DataView(new ArrayBuffer(44+LEN*4)),w=(p,s)=>[...s].forEach((c,i)=>o.setUint8(p+i,c.charCodeAt(0)));
 w(0,'RIFF');o.setUint32(4,36+LEN*4,true);w(8,'WAVEfmt ');o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,2,true);o.setUint32(24,SR,true);o.setUint32(28,SR*4,true);o.setUint16(32,4,true);o.setUint16(34,16,true);w(36,'data');o.setUint32(40,LEN*4,true);
 const q=new Int16Array(o.buffer,44);for(let i=0;i<LEN;i++){q[i*2]=soft(a[i])*32767;q[i*2+1]=soft(b[i])*32767}return new Uint8Array(o.buffer)}
let late=false;
const sound=mixdown().then(w=>{wav=w;if(!late)au.src=URL.createObjectURL(new Blob([w],{type:'audio/wav'}))}).catch(e=>{console.warn('plain soundtrack',e);au.src=MP3});
window.wavPart=i=>{const n=3e6;if(!wav||i*n>=wav.length)return'';let s='';const p=wav.subarray(i*n,i*n+n);for(let k=0;k<p.length;k+=8192)s+=String.fromCharCode(...p.subarray(k,k+8192));return btoa(s)};
const END=E.dur-3;let on=false,t=0,base=0,fly=null,muted=false,started=false;
const IC={play:'<svg viewBox="0 0 10 12"><path d="M0 0l10 6-10 6z"/></svg>',pause:'<svg viewBox="0 0 10 12"><path d="M0 0h3.4v12H0zM6.6 0H10v12H6.6z"/></svg>',snd:'<svg viewBox="0 0 16 14"><path d="M0 4.5h3L8 0v14L3 9.5H0zM10.5 3.6a5 5 0 010 6.8l-1-1a3.6 3.6 0 000-4.8zM13 1.2a8.4 8.4 0 010 11.6l-1-1a7 7 0 000-9.6z"/></svg>',mute:'<svg viewBox="0 0 16 14"><path d="M0 4.5h3L8 0v14L3 9.5H0zM10 5l1-1 1.7 1.8L14.4 4l1 1-1.8 1.8 1.8 1.8-1 1-1.7-1.8L11 9.600l-1-1 1.700-1.800z"/></svg>'};
function icons(){$('#pp').innerHTML=on?IC.pause:IC.play;$('#snd').innerHTML=muted?IC.mute:IC.snd}
function play(){if(t>=END)seek(0);on=true;base=performance.now()/1000-t;au.currentTime=t;au.muted=muted;au.play().catch(()=>{});icons();wake()}
function pause(){on=false;au.pause();icons();wake()}
function seek(x){t=cl(x,0,END);base=performance.now()/1000-t;try{au.currentTime=t}catch(e){}endCard(t)}
const CH=[0,16,32,48,64,80,96,112,128,144];CH.slice(1).forEach(c=>{const s=document.createElement('span');s.style.left=c/END*100+'%';$('#bar').append(s)});
let hudT=0;const hud=$('#hud'),wake=()=>{if(started&&!fly){hud.classList.add('show');document.body.style.cursor='';hudT=performance.now()+1900}};
addEventListener('pointermove',wake);
let fr=0,acc=0,lf=0;
function loop(){requestAnimationFrame(loop);if(busy)return;const n=performance.now()/1000;
 if(on){let w=n-base;if(!au.paused&&au.readyState>2){const a=au.currentTime;if(Math.abs(a-w)>.008)base+=(w-a)*(Math.abs(a-w)>.4?1:.06);w=n-base}t=w;if(t>=END){t=END;on=false;icons()}}
 if(on&&lf){acc+=n-lf;if(++fr===50){const ms=acc/50*1000;if(ms>24&&scale>.5){scale=Math.max(.5,scale*.8);fit()}fr=acc=0}}lf=n;
 if(fly){flyCam(n)}else{render(t,started?{clk:t<END?t:n}:{fade:1});if(started){words(t);labels(t)}$('#bar i').style.transform=`scaleX(${t/END})`;endCard(started?t:0)}
 if(hudT&&performance.now()>hudT&&on){hud.classList.remove('show');document.body.style.cursor='none';hudT=0}}
$('#play').onclick=async()=>{if(started)return;started=true;$('#start').classList.add('gone');await Promise.race([sound,new Promise(r=>setTimeout(r,8000))]);if(!au.src){late=true;au.src=MP3}play()};
$('#again').onclick=()=>{seek(0);play()};$('#pp').onclick=()=>on?pause():play();$('#snd').onclick=()=>{muted=!muted;au.muted=muted;icons()};
const bar=$('#bar'),bs=e=>{const r=bar.getBoundingClientRect();seek((e.clientX-r.left)/r.width*END)};bar.onpointerdown=e=>{bar.setPointerCapture(e.pointerId);bs(e);bar.onpointermove=bs};bar.onpointerup=()=>bar.onpointermove=null;
const jump=d=>{const i=CH.findLastIndex(c=>c<=t+.05);seek(d>0?CH[i+1]??END:t-CH[i]>2?CH[i]:CH[Math.max(0,i-1)]);wake()};
addEventListener('keydown',e=>{if(fly){if(e.key==='Escape')land();return}if(!started){if(e.key===' '||e.key==='Enter'){e.preventDefault();$('#play').click()}return}if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();on?pause():play()}if(e.key==='ArrowRight')jump(1);if(e.key==='ArrowLeft')jump(-1);if(e.key==='m')$('#snd').click();if(e.key==='f')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()});
cv.addEventListener('click',()=>{if(started&&!fly&&t<169)on?pause():play()});
/* ---------- fly around: every bright light is one session, and it knows its name */
const VR={range:[26,[0,3,0]],clock:[19,[0,0,0]],wall:[23,[0,0,0]],gal:[27,[0,1,-1]],planet:[17,[0,0,0]],fleet:[25,[0,0,0]]},VW=D.ui.views.map(([n,k])=>[n,k,...VR[k]]);
VW.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v[0];b.onclick=()=>view(i);$('#fly').append(b)});{const b=document.createElement('button');b.className='x';b.textContent=D.ui.back;b.onclick=()=>land();$('#fly').append(b)}
function view(i){const v=VW[i],p=fly.to;fly.from=p||v[1];fly.to=v[1];fly.t0=performance.now()/1000;fly.i=i;fly.R=v[2];fly.c=v[3];[...$('#fly').children].forEach((b,k)=>b.classList.toggle('on',k===i))}
function takeoff(){fly={a:.5,e:.35,r:27,i:0,va:.06,to:null};endCard(0);hud.classList.remove('show');document.body.classList.add('fly');document.body.classList.remove('day');document.body.style.cursor='';LAB.forEach(l=>l.e.style.opacity=l.v=0);au.pause();on=false;view(3)}
function land(){fly=null;document.body.classList.remove('fly');$('#tip').style.opacity=0;t=END;words(t);endCard(t)}
$('#flyBtn').onclick=takeoff;let drag=null,mp=null;
cv.addEventListener('pointerdown',e=>{if(fly){drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)}});cv.addEventListener('pointerup',()=>drag=null);
cv.addEventListener('pointermove',e=>{mp=[e.clientX,e.clientY];if(fly&&drag){const dx=e.clientX-drag[0],dy=e.clientY-drag[1];fly.a-=dx*.005;fly.e=cl(fly.e+dy*.005,-1.4,1.5);fly.va=-dx*.02;drag=[e.clientX,e.clientY]}});
cv.addEventListener('wheel',e=>{if(fly){e.preventDefault();fly.z=cl((fly.z||1)*Math.exp(e.deltaY*.001),.15,2)}},{passive:false});
function flyCam(n){const f=fly,u=cl((n-f.t0)/2.2);if(!drag){f.a+=f.va*.016;f.va=mix(f.va,.06,.03)}f.r=mix(f.r,f.R*(f.z||1),.06);f.cc=f.cc?m3(f.cc,f.c,.06):f.c;const r=f.r,c=f.cc,e=[c[0]+Math.sin(f.a)*Math.cos(f.e)*r,c[1]+Math.sin(f.e)*r,c[2]+Math.cos(f.a)*Math.cos(f.e)*r];
 render(170,{seg:[0,1,f.from,f.to,0],mix:u,cam:{e,c,f:48},day:0,clk:n,fade:1});const tip=$('#tip');let b=null,bd=18;
 if(mp&&!drag&&u===1){const A=F[f.to];for(let i=0;i<NS;i++){const j=(NT+i)*3,q=project([A[j],A[j+1],A[j+2]]);if(q.w<.2)continue;const d=Math.hypot(q.x-mp[0],q.y-mp[1]);if(d<bd){bd=d;b=i}}}
 if(b!==null){const s=D.sess[b],tk=s[3]*D.unit;tip.textContent=s[4]||D.ui.untitled;const m=document.createElement('small');m.textContent=[dayName(s[0],'dayLong'),D.proj[s[1]],tk?D.ui.tip_tokens.replace('{n}',num(tk)):'',s[2]?D.ui.tip_helpers.replace('{n}',num(s[2])):''].filter(Boolean).join(', ');tip.append(m);tip.style.left=Math.min(mp[0]+16,innerWidth-350)+'px';tip.style.top=Math.min(mp[1]+16,innerHeight-90)+'px';tip.style.opacity=1}else tip.style.opacity=0}
/* ---------- poster: no project names, no titles */
async function poster(){busy=true;const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');size(1080,1920);for(let i=0;i<3;i++)render(104,{still:1,cam:{e:[9,3.2,20],c:[0,-.4,0],f:46},day:0,fade:1,seg:SEG[6],mix:1});x.drawImage(cv,0,0);fit();busy=false;
 x.fillStyle='#f6f1e7';const T_=(s,px,y,w=820,st='expanded',al='left',X=72)=>{x.font=`${w} ${px}px Archivo`;try{x.fontStretch=st}catch(e){}x.textAlign=al;x.fillText(s,X,y)};try{x.letterSpacing='-4px'}catch(e){}
 const fitT=(s,px,y,max,X=72)=>{x.font=`820 ${px}px Archivo`;try{x.fontStretch='expanded'}catch(e){}const w=x.measureText(s).width;T_(s,Math.min(px,px*max/w),y,820,'expanded','left',X)};fitT(D.ui.end1,104,176,936);fitT(D.ui.end2,104,282,936);try{x.letterSpacing='-1px'}catch(e){}T_(D.ui.posterline,40,360,520,'normal');
 D.ui.grid.forEach(([a,b],i)=>{const X=72+(i%2)*460,Y=1560+(i>>1)*190;try{x.letterSpacing='-3px'}catch(e){}fitT(a,78,Y,470,X);try{x.letterSpacing='0px'}catch(e){}T_(b,34,Y+48,500,'normal','left',X)});return c}
$('#poster').onclick=async()=>{const c=await poster();c.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=D.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-')+'.png';a.click()})};
/* ---------- go */
document.fonts.load('900 100px Archivo').then(()=>document.fonts.load('500 20px Archivo')).finally(()=>{nameForm();upF('name');fit();icons();fitWords();
 if(REC){started=true;$('#start').style.display='none';fit();window.frame=x=>{t=x;render(t);words(t);labels(t);endCard(t)};window.still=()=>{};window.ready=1}
 else if(Q.has('t')){started=true;$('#start').style.display='none';t=+Q.get('t');document.querySelectorAll('.cue,.cue *').forEach(e=>e.style.transition='none');const go=()=>{const d=1/60;last=-9;for(let i=14;i>=0;i--)render(Math.max(0,t-i*d),{});words(t);labels(t)};go();window.still=()=>{if(!fly)go();else for(let i=0;i<30;i++)flyCam(performance.now()/1000)};endCard(t);window.ready=1;if(Q.has('fly')){takeoff();view(+Q.get('fly'));fly.t0-=9;fly.r=fly.R;for(let i=0;i<40;i++)flyCam(performance.now()/1000)}if(Q.has('poster'))poster().then(c=>{c.style.cssText='position:fixed;inset:0;height:100%;z-index:9';document.body.append(c)})}
 else loop()});
window.film={seek:x=>{seek(x);render(t);words(t);labels(t)},get t(){return t},play,pause,get scale(){return scale}};
