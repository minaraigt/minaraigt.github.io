// ギターの音（採譜動画と同じ音色「H」の高音を絞ったもの）。素材は1音ずつ録音された本物のギター（Karoryfer「Emily Guitar」、CC0、tone_data.js）
// 弾き方（強弱・ハンマリング・軽い揺らし）→ 圧縮 → 真空管アンプ → 12インチの箱 → 付点8分のディレイとホール残響
// 使い方: await TONE.render({notes:[{midi,st,fret,t:拍,d:拍,on:秒,off:秒}],comp:[{midi,on,off}],len:秒,bpm}) → AudioBuffer（44.1kHz・左右）
window.TONE=(()=>{
const SR=44100,SET={db:-13,f:450,lp:1000,at:.018,lo:5,lf:260,cg:-2},O=()=>SET; // 本人が選んだ「N」（2026-12-30）。高音 db・f・lp／弾いた瞬間の柔らかさ at 秒／低音 lo・lf／伴奏の音量 cg
let ready=null,hall=null;
const rng=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
const bytes=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const script=()=>new Promise((ok,ng)=>{if(window.TONE_DATA)return ok();const e=document.createElement('script');e.src='tone_data.js';e.onload=()=>ok();e.onerror=()=>ng(new Error('tone_data.js'));setTimeout(()=>ng(new Error('時間切れ')),20000);document.head.appendChild(e)});
function load(){return ready||(ready=script().then(()=>{const D=window.TONE_DATA,oc=new OfflineAudioContext(1,1,SR);
  return new Promise((ok,ng)=>{const p=oc.decodeAudioData(bytes(D.flac).buffer,ok,ng);if(p&&p.catch)p.catch(ng)}).then(buf=>{
    const i16=new Int16Array(bytes(D.cab).buffer),cab=oc.createBuffer(1,i16.length,SR),c=cab.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=i16[i]*D.cabGain;
    const T={};for(const[l,p,j,a,n]of D.table)((T[l]=T[l]||{})[p]=T[l][p]||[])[j]=[a,n];return{buf,cab,T,g:D.gain}})}).catch(e=>{ready=null;throw e}))}
// 2次のフィルター（配列をその場で書き換える）
function bq(x,type,f){const w=2*Math.PI*f/SR,c=Math.cos(w),al=Math.sin(w)*Math.SQRT1_2,a0=1+al,k=type==='lp'?(1-c)/2:(1+c)/2,b0=k/a0,b1=(type==='lp'?2:-2)*k/a0,a1=-2*c/a0,a2=(1-al)/a0;
  let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=x[i],y=b0*v+b1*x1+b0*x2-a1*y1-a2*y2;x2=x1;x1=v;y2=y1;y1=y;x[i]=y}return x}
// 高音を絞る：f Hz から上を db デシベル下げ、lp Hz から上をなだらかに落とす
// 低音を太らせる：f Hz から下を db デシベル上げる
function low(x,f,db){const A=Math.pow(10,db/40),w=2*Math.PI*f/SR,c=Math.cos(w),q=2*Math.sqrt(A)*Math.sin(w)/1.4,a0=(A+1)+(A-1)*c+q,b0=A*((A+1)-(A-1)*c+q)/a0,b1=2*A*((A-1)-(A+1)*c)/a0,b2=A*((A+1)-(A-1)*c-q)/a0,a1=-2*((A-1)+(A+1)*c)/a0,a2=((A+1)+(A-1)*c-q)/a0;
  let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=x[i],y=b0*v+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=v;y2=y1;y1=y;x[i]=y}return x}
function dark(x){if(O().lo)low(x,O().lf,O().lo);const A=Math.pow(10,O().db/40),w=2*Math.PI*O().f/SR,c=Math.cos(w),q=2*Math.sqrt(A)*Math.sin(w)/1.4,a0=(A+1)-(A-1)*c+q,b0=A*((A+1)+(A-1)*c+q)/a0,b1=-2*A*((A-1)+(A+1)*c)/a0,b2=A*((A+1)+(A-1)*c-q)/a0,a1=2*((A-1)-(A+1)*c)/a0,a2=((A+1)-(A-1)*c-q)/a0;
  let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=x[i],y=b0*v+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=v;y2=y1;y1=y;x[i]=y}return bq(x,'lp',O().lp)}
const pct=(x,q)=>{const s=new Float32Array(Math.ceil(x.length/8));for(let i=0;i<s.length;i++)s[i]=Math.abs(x[i*8]);s.sort();return s[Math.floor((s.length-1)*q)]+1e-9};
function comp(y){const n=64,m=Math.floor(y.length/n)+1,g=new Float32Array(m+1),ca=Math.exp(-n/SR/.008),cr=Math.exp(-n/SR/.2);let v=0;
  for(let i=0;i<m;i++){let s=0;for(let k=i*n;k<Math.min(y.length,(i+1)*n);k++)s+=y[k]*y[k];const x=Math.sqrt(s/n)+1e-9,c=x>v?ca:cr;v=c*v+(1-c)*x;const d=20*Math.log10(v+1e-9);g[i]=Math.pow(10,-Math.log(1+Math.exp((d+17)/3))*3*(1-1/1.7)/20)}g[m]=g[m-1];
  for(let i=0;i<y.length;i++){const k=Math.floor(i/n),r=i/n-k;y[i]*=g[k]*(1-r)+g[k+1]*r}return y}
function amp(y){let k=1/pct(y,.997);for(let i=0;i<y.length;i++)y[i]*=k;comp(y);k=1/pct(y,.997);for(let i=0;i<y.length;i++)y[i]*=k;
  const L=new Float32Array(y.length),a=Math.exp(-2*Math.PI*220/SR),t1=Math.tanh(.1),t2=Math.tanh(.2);let x1=0,l=0;
  for(let i=0;i<y.length;i++){l=a*(l+y[i]-x1);x1=y[i];L[i]=(Math.tanh(l*2.4+.2)-t2)/2.4;y[i]=(Math.tanh(y[i]*.6+.1)-t1)/.6}
  bq(L,'lp',3200);for(let i=0;i<y.length;i++)y[i]+=.22*L[i];return dark(bq(y,'hp',65))}
function hallIR(){if(hall)return hall;const n=Math.floor(3*SR),pre=Math.floor(.032*SR),oc=new OfflineAudioContext(1,1,SR),b=oc.createBuffer(2,n+pre,SR);
  for(let c=0;c<2;c++){const r=rng(31+c),h=new Float32Array(n);
    for(const[lo,hi,q,g]of[[220,500,1,.55],[500,1200,1,1],[1200,2600,.8,.8],[2600,5200,.5,.45]]){const z=new Float32Array(n);for(let i=0;i<n;i++)z[i]=Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r());bq(bq(z,'hp',lo),'lp',hi);for(let i=0;i<n;i++)h[i]+=g*z[i]*Math.pow(10,-3*i/SR/(2.3*q))}
    let s=0;for(let i=0;i<n;i++){h[i]*=1-Math.exp(-i/SR/.03);s+=h[i]*h[i]}s=1/Math.sqrt(s);const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i+pre]=h[i]*s}
  return hall=b}
const near=(o,p)=>Object.keys(o).map(Number).reduce((a,b)=>Math.abs(b-p)<Math.abs(a-p)?b:a);
// 強弱：裏拍と山の音を少し強く、谷の音を弱く
const vel=ns=>ns.map((q,i)=>{const o=Math.abs(q.t%1-.5)<.01,a=ns[i-1],b=ns[i+1];let v=.68+(o?.07:0);if(a&&b&&q.midi>a.midi&&q.midi>=b.midi)v+=.1;if(a&&b&&q.midi<a.midi&&q.midi<b.midi&&!o)v-=.07;return v+(q.d>=1?.04:0)});
async function render({notes,comp:cs,len,bpm}){
  const{buf,cab,T,g}=await load(),N=Math.ceil(len*SR),R=rng(7),V=vel(notes),oc=new OfflineAudioContext(1,N,SR);
  const db=v=>(v-.72)*11.25,tilt=p=>-(p-60)*.04,lin=d=>Math.pow(10,d/20)*g;let last='';
  const src=(lay,p,j)=>{const k=near(T[lay],p),a=T[lay][k],s=oc.createBufferSource(),v=oc.createGain();s.buffer=buf;s.connect(v);v.connect(oc.destination);return{k,s,v,r:a[j%a.length]}};
  const G=[];notes.forEach((n,i)=>{const pv=notes[i-1],c=G[G.length-1];
    if(pv&&!c.to&&n.st===pv.st&&n.fret!==pv.fret&&Math.abs(n.fret-pv.fret)<=3){c.to={on:n.on,midi:n.midi,v:V[i]};c.off=n.off}else G.push({on:n.on,off:n.off,midi:n.midi,v:V[i]})});
  for(const n of G){const k0=near(T.mf,n.midi);let j=R()<.5?0:1;if(last===k0+'_'+j)j=1-j;last=k0+'_'+j;
    const{k,s,v,r}=src('mf',n.midi,j),t=Math.max(0,n.on+(R()-.5)*.002),d=n.off-n.on,det=(R()-.5)*.03,rate=p=>Math.pow(2,(p-k+det)/12),A=lin(db(n.v)+tilt(n.midi)),f=d<.5?.045:.09,end=t+d+.06;
    s.playbackRate.setValueAtTime(rate(n.midi+.04*n.v),t);s.playbackRate.setTargetAtTime(rate(n.midi),t,.035);
    if(O().at){v.gain.setValueAtTime(A*.12,t);v.gain.linearRampToValueAtTime(A,t+O().at)}else v.gain.setValueAtTime(A,t);let gl=A,pp=n.midi,t0=t;
    if(n.to){const h=n.to;s.playbackRate.setValueAtTime(rate(n.midi),h.on);s.playbackRate.linearRampToValueAtTime(rate(h.midi),h.on+.005);
      const lift=Math.max(-5,Math.min(2,db(h.v)+tilt(h.midi)-db(n.v)-tilt(n.midi)));v.gain.setValueAtTime(A,h.on);gl=A*Math.pow(10,lift/20);v.gain.linearRampToValueAtTime(gl,h.on+.008);pp=h.midi;t0=h.on;
      const w=src('mf',h.midi,1-j),m=Math.max(.08,Math.min(n.off-h.on,.9)),q=lin(db(h.v)+tilt(h.midi)-(h.midi>n.midi?9:10));w.s.playbackRate.value=Math.pow(2,(h.midi-w.k)/12);w.v.gain.setValueAtTime(0,h.on);w.v.gain.linearRampToValueAtTime(q,h.on+.01);w.v.gain.setValueAtTime(q,h.on+m-.04);w.v.gain.linearRampToValueAtTime(0,h.on+m);w.s.start(h.on,w.r[0],w.r[1]);w.s.stop(h.on+m+.01)}
    const L=n.off-t0;if(L>.6){const m=Math.min(1,L/.9),hz=4.6+.7*R(),c=new Float32Array(64),D=L-.3;for(let i=0;i<64;i++){const x=D*i/63;c[i]=rate(pp+.07*m*Math.min(1,x/.4)*Math.sin(2*Math.PI*hz*x))}s.playbackRate.setValueCurveAtTime(c,t0+.28,D)}
    v.gain.setValueAtTime(gl,end-f);v.gain.linearRampToValueAtTime(0,end);s.start(t,r[0],r[1]);s.stop(end+.01)}
  for(const c of cs){const{k,s,v,r}=src('p',c.midi,0),A=lin(-9.75+(O().cg||0)+tilt(c.midi)),e=c.off+.06;s.playbackRate.value=Math.pow(2,(c.midi-k)/12);v.gain.setValueAtTime(A,c.on);v.gain.setValueAtTime(A,Math.max(c.on+.01,e-.09));v.gain.linearRampToValueAtTime(0,e);s.start(c.on,r[0],r[1]);s.stop(e+.01)}
  const dry=amp((await oc.startRendering()).getChannelData(0).slice());
  const o2=new OfflineAudioContext(2,N,SR),b=o2.createBuffer(1,N,SR);b.copyToChannel(dry,0);const s=o2.createBufferSource();s.buffer=b;
  const mk=(B)=>{const c=o2.createConvolver();c.normalize=false;c.buffer=B;return c},gain=x=>{const n=o2.createGain();n.gain.value=x;return n},C=mk(cab);s.connect(C);C.connect(o2.destination);
  let D=45/bpm;while(D>.48)D*=2/3;while(D<.28)D*=4/3;
  const hp=o2.createBiquadFilter(),lp=o2.createBiquadFilter();hp.type='highpass';hp.frequency.value=250;hp.Q.value=-3;lp.type='lowpass';lp.frequency.value=2400;lp.Q.value=-3;C.connect(hp);hp.connect(lp);
  const M=o2.createChannelMerger(2),S=o2.createChannelMerger(2),dl=gain(Math.pow(10,-19/20)),snd=gain(.5);let q=1;
  for(let i=1;i<6;i++){const d=o2.createDelay(3);d.delayTime.value=i*D;lp.connect(d);[[i%2,1],[1-i%2,.35]].forEach(([c,w])=>{const z=gain(q*w);d.connect(z);z.connect(M,0,c)});q*=.42}
  M.connect(dl);dl.connect(o2.destination);M.connect(snd);C.connect(S,0,0);C.connect(S,0,1);
  const mix=o2.createGain();S.connect(mix);snd.connect(mix);const H=mk(hallIR()),w=gain(Math.pow(10,-16/20));mix.connect(H);H.connect(w);w.connect(o2.destination);
  s.start();return o2.startRendering()}
return{load,render}})();
