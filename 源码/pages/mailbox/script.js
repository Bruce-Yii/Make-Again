// 信箱的交互逻辑。挂载后调用，作用域独立。
module.exports = function boot() {

'use strict';
const A=require('./assets');;
const $=s=>document.querySelector(s),app=$('#app');
const IMG=k=>{const i=new Image();i.src=k.startsWith('data:')?k:A[k].s;i.decoding='async';i.draggable=false;return i};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const anim=(el,kf,o)=>el.animate(kf,Object.assign({duration:500,easing:'cubic-bezier(.3,1.2,.45,1)',fill:'both'},o)).finished;
/* 纸纹 */
app.style.setProperty('--grain',`url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .45 0 0 0 0 .38 0 0 0 0 .32 0 0 0 .16 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`)}")`);

/* ================= 颜色 ================= */
const PRESETS=[['薰衣草紫','#B69ACB'],['陶土红','#B86B57'],['深松绿','#226450'],['雾蓝灰','#567183'],['蜂蜜驼','#B89769'],['干玫瑰粉','#BE8193'],['莓果酒红','#79374C'],['暖炭黑','#3D383B'],['樱花粉','#E3A9BC']];
const hex2rgb=h=>{h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.substr(i,2),16))};
const rgb2hex=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('').toUpperCase();
function rgb2hsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,s,l]}
function hsl2rgb(h,s,l){h=((h%360)+360)%360/360;if(!s)return[l*255,l*255,l*255];const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q,f=t=>{t<0&&(t+=1);t>1&&(t-=1);return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p};return[f(h+1/3)*255,f(h)*255,f(h-1/3)*255]}
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/* 给彩色部分换颜色：保留水彩明暗与纸纹，奶白边、金属件、徽章不动 */
function tint(key,target,kind){const im=A[key]._img,c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);
  if(!target)return c;const d=x.getImageData(0,0,c.width,c.height),p=d.data,[th,ts,tl]=rgb2hsl(...hex2rgb(target)),W=c.width,H=c.height;
  const B=kind==='w'?{h:282,s:.30,l:.70}:kind==='c'?{h:0,s:0,l:.72}:{h:42,s:.55,l:.6};
  const badge=kind==='w'&&key==='shellW'?{x:W*.5,y:H*.17,r:W*.165}:null;
  for(let i=0;i<p.length;i+=4){if(p[i+3]<4)continue;const [h,s,l]=rgb2hsl(p[i],p[i+1],p[i+2]);let w;
    if(kind==='w'){const dh=Math.min(Math.abs(h-B.h),360-Math.abs(h-B.h));w=sm(.05,.13,s)*(1-sm(55,85,dh));if(badge){const px=(i/4)%W,py=(i/4/W)|0;if((px-badge.x)**2+(py-badge.y)**2<badge.r*badge.r)w=0}}
    else if(kind==='c'){w=1-sm(.1,.2,s)}
    else{const dh=Math.abs(h-B.h);w=sm(.15,.3,s)*(1-sm(20,40,dh))}
    if(w<.01)continue;
    const nl=l<B.l?l*(tl/B.l):tl+(l-B.l)*(1-tl)/(1-B.l),ns=Math.min(1,kind==='c'?ts*(.55+.6*(1-Math.abs(l-.5)*2)):s*(ts/B.s)*.82),nh=th+(kind==='w'?(h-B.h)*.25:0);
    const [r,g,b]=hsl2rgb(nh,ns,Math.max(0,Math.min(1,nl)));p[i]+= (r-p[i])*w;p[i+1]+=(g-p[i+1])*w;p[i+2]+=(b-p[i+2])*w}
  x.putImageData(d,0,0);return c}

/* ================= 状态 ================= */
let st={color:'#B69ACB',mat:'w',mode:'auto',seal:0,paper:0,name:'MAKE AGAIN',recent:[],inbox:null,sent:[]};
try{Object.assign(st,JSON.parse(localStorage.getItem('maPost3')||'{}'))}catch(_){}
const save=()=>{try{localStorage.setItem('maPost3',JSON.stringify(st))}catch(_){}};
if(!st.inbox)st.inbox=[
 {from:'Make Again',to:'给你',date:'2026.11.26',body:'你好呀：\n\n这是你的第一封信。\n以后想说的话、想留住的那天，\n都可以写下来，投进这个小信箱。\n它会一直替你收着。',read:false},
 {from:'三个月前的你',to:'给现在的我',date:'2026.08.26',body:'现在的你：\n\n希望你已经不用每天\n靠一杯咖啡撑过下午。\n希望那件睡不着的事，\n已经能笑着说出来了。',read:false},
 {from:'小雨',to:'给你',date:'2026.10.31',body:'嘿：\n\n今天路过那家面馆，\n老板还记得我们点的是什么。\n下次一起去吧。',read:true},
 {from:'妈妈',to:'给女儿',date:'2026.10.12',body:'天冷了，\n记得把那件厚外套拿出来。\n冰箱里给你包了饺子。',read:true},
 {from:'阿树',to:'给老朋友',date:'2026.09.03',body:'那年夏天的海，\n我还留着你拍的那张照片。\n有空回来看看。',read:true}];

/* ================= 邮筒 ================= */
const GEO={w:{shell:'shellW',door:'doorW',W:300,door_r:[.153,.38,.6875,.583],slot:[.2,.285,.61,.045],plate:.728,orb:null,badge:[.66,.08]},
           c:{shell:'shellC',door:'doorC',W:250,door_r:[.128,.534,.746,.432],slot:[.204,.352,.59,.042],plate:.62,orb:[.5,.201,.15],badge:[.78,.12]}};
const box=$('#mbox');let shellC,doorF,doorB;
function buildBox(){const g=GEO[st.mat],sh=A[g.shell],H=g.W*sh.h/sh.w;box.innerHTML='';box.style.width=g.W+'px';box.style.height=H+'px';
  const tgt=st.color.toUpperCase()==='#B69ACB'&&st.mat==='w'?null:st.color;
  box.insertAdjacentHTML('beforeend','<div class="ground"></div>');
  const [dx,dy,dw,dh]=g.door_r;
  const cav=document.createElement('div');cav.className='cav';Object.assign(cav.style,{left:dx*100+2+'%',top:dy*100+1.5+'%',width:dw*100-4+'%',height:dh*100-3+'%',background:`linear-gradient(180deg,${rgb2hex(hex2rgb(st.color).map(v=>v*.32))},${rgb2hex(hex2rgb(st.color).map(v=>v*.18))})`});
  cav.innerHTML='<div class="glow"></div>';const pk=document.createElement('div');pk.className='peek';pk.appendChild(IMG('pocket'));cav.appendChild(pk);
  shellC=tint(g.shell,tgt,st.mat);shellC.className='shell';shellC.style.width='100%';shellC.style.height='auto';
  box.appendChild(cav);box.appendChild(shellC);
  const dw_=document.createElement('div');dw_.className='doorw';Object.assign(dw_.style,{left:dx*100+'%',top:dy*100+'%',width:dw*100+'%',height:dh*100+'%'});
  const door=document.createElement('div');door.className='door';doorF=tint(g.door,tgt,st.mat);doorB=tint(g.door,tgt,st.mat);doorB.className='bk';door.append(doorF,doorB);
  door.insertAdjacentHTML('beforeend','<div class="shade"></div>');const pl=document.createElement('div');pl.className='plate';pl.style.top=g.plate*100+'%';pl.textContent=st.name||'MAKE AGAIN';door.appendChild(pl);dw_.appendChild(door);box.appendChild(dw_);
  const fx=document.createElement('div');fx.className='slotfx';const [sx,sy,sw,shh]=g.slot;Object.assign(fx.style,{left:sx*100+'%',top:sy*100+'%',width:sw*100+'%',height:shh*100+'%'});box.appendChild(fx);
  if(g.orb){const o=document.createElement('div');o.className='orb';o.id='orb';const s=g.orb[2]*g.W*2*.62;Object.assign(o.style,{width:s+'px',height:s+'px',left:g.orb[0]*g.W-s/2+'px',top:g.orb[1]*H-s/2+'px'});box.appendChild(o)}
  const b=document.createElement('div');b.className='badge';b.id='badge';Object.assign(b.style,{left:g.badge[0]*100+'%',top:g.badge[1]*100+'%'});box.appendChild(b);
  refresh()}
function refresh(){const n=st.inbox.filter(l=>!l.read).length,b=$('#badge');if(b){b.textContent=n;b.classList.toggle('on',n>0)}
  $('#nIn').textContent=st.inbox.length;$('#nUn').textContent=n;$('#nOut').textContent=st.sent.length;const pl=box.querySelector('.plate');if(pl)pl.textContent=st.name||'MAKE AGAIN'}
const squash=(el,k=1)=>anim(el,[{transform:'none'},{transform:`scale(${1+.045*k},${1-.055*k})`},{transform:`scale(${1-.022*k},${1+.028*k})`},{transform:`scale(${1+.008*k},${1-.008*k})`},{transform:'none'}],{duration:620,easing:'ease-out'});
let view='home',busy=false;

/* ================= 信封（正面：封口+火漆；背面：素面+撕拉条） ================= */
const STAMPS=[0,1,2,3,4,5,6,7],FLS=['flower','lavender','daisy','forget','violet','pansy'];
const sealCanvasCache={};
function sealEl(){if(st.seal==='box'){const key='box'+st.color;if(!sealCanvasCache[key])sealCanvasCache[key]=tint('seal0',st.color,'g');const c=document.createElement('canvas');c.width=sealCanvasCache[key].width;c.height=sealCanvasCache[key].height;c.getContext('2d').drawImage(sealCanvasCache[key],0,0);return c}return IMG('seal'+st.seal)}
const PM=`<svg class="pm" viewBox="0 0 120 50" fill="none" stroke="#6E5E80" stroke-width="1.6"><circle cx="24" cy="25" r="20"/><circle cx="24" cy="25" r="15" stroke-dasharray="2 2.6"/><text x="24" y="28" text-anchor="middle" font-size="7" fill="#6E5E80" stroke="none" font-family="Georgia" letter-spacing="1">POST</text><path d="M48 15q9-6 18 0t18 0t18 0t16 0M48 25q9-6 18 0t18 0t18 0t16 0M48 35q9-6 18 0t18 0t18 0t16 0"/></svg>`;
function makeEnv(l,i,opts={}){const w=document.createElement('div');w.className='evc';const e=document.createElement('div');e.className='ev';w.appendChild(e);
  // 正面
  const F=document.createElement('div');F.className='face f';e.appendChild(F);
  const pk=IMG('pocket');pk.className='pocket';F.appendChild(pk);
  const fl=document.createElement('div');fl.className='flap';fl.appendChild(IMG('flap'));F.appendChild(fl);
  const stp=IMG('stamp'+STAMPS[(i*3+1)%8]);stp.className='stamp';stp.style.transform=`rotate(${(i%3-1)*4+3}deg)`;F.appendChild(stp);F.insertAdjacentHTML('beforeend',PM);
  const tw=IMG(i%4===3?'ribbon':'twine');tw.className='twine';F.appendChild(tw);
  const sd=document.createElement('div');sd.className='seal';sd.appendChild(sealEl());F.appendChild(sd);
  const f=IMG(FLS[i%FLS.length]);f.className='fl';F.appendChild(f);
  F.insertAdjacentHTML('beforeend',`<div class="to">${l.to||''}</div><div class="date">${l.date}</div>`);
  // 背面：信纸藏在里面，上沿一条撕拉条
  const B=document.createElement('div');B.className='face b';e.appendChild(B);
  const ins=document.createElement('div');ins.className='inside';const ip=document.createElement('div');ip.className='ip';ip.appendChild(IMG('paper'+((i+st.paper)%5)));ins.appendChild(ip);B.appendChild(ins);
  const pl=document.createElement('div');pl.className='plain';pl.appendChild(IMG('paper3'));B.appendChild(pl);
  B.insertAdjacentHTML('beforeend','<div class="mouth"></div>');
  const strip=document.createElement('div');strip.className='strip';strip.innerHTML='<i></i>';B.appendChild(strip);
  const tab=IMG(['flower','heart','daisy','forget'][i%4]);tab.className='tab';B.appendChild(tab);
  if(opts.back){e.classList.add('flipped')}
  if(opts.open){strip.style.display='none';tab.style.display='none';e.classList.add('torn')}
  if(opts.noSeal)sd.style.opacity=0;
  return w}
const Q=(ev,s)=>ev.querySelector(s);

/* ================= 邮筒门 ================= */
function door(){return box.querySelector('.door')}
async function openDoor(){box.classList.add('open');const d=door(),sh=d.querySelector('.shade');
  sh&&sh.animate([{opacity:0},{opacity:.45,offset:.6},{opacity:.3}],{duration:1000,fill:'forwards'});
  await d.animate([{transform:'rotateY(0deg)'},{transform:'rotateY(4deg)',offset:.12},{transform:'rotateY(-126deg)',offset:.6},{transform:'rotateY(-111deg)',offset:.8},{transform:'rotateY(-118deg)',offset:.92},{transform:'rotateY(-116deg)'}],{duration:1050,easing:'cubic-bezier(.35,0,.25,1)',fill:'forwards'}).finished}
async function closeDoor(){const d=door();await d.animate([{transform:'rotateY(-116deg)'},{transform:'rotateY(5deg)',offset:.66},{transform:'rotateY(-2.5deg)',offset:.84},{transform:'rotateY(0deg)'}],{duration:760,easing:'cubic-bezier(.5,0,.4,1)',fill:'forwards'}).finished;
  d.getAnimations().forEach(a=>a.cancel());const sh=d.querySelector('.shade');sh&&sh.getAnimations().forEach(a=>a.cancel());box.classList.remove('open')}
box.addEventListener('click',async()=>{if(view!=='home'||busy)return;busy=true;squash(box,.7);await wait(120);await openDoor();openStack();busy=false});

/* ================= 信堆：从门洞里一封封吐出来 ================= */
function cavRect(){const r=box.querySelector('.cav').getBoundingClientRect(),P=app.getBoundingClientRect();return `inset(${r.top-P.top}px ${P.right-r.right}px ${P.bottom-r.bottom}px ${r.left-P.left}px round 18px)`}
function cavCenter(){const r=box.querySelector('.cav').getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height*.72}}
function renderPile(enter){const pile=$('#pile');pile.innerHTML='';pile.scrollTop=0;const items=[];
  st.inbox.forEach((l,i)=>{const it=document.createElement('div');it.className='it';it.style.zIndex=100-i;it.appendChild(makeEnv(l,i));if(!l.read)it.insertAdjacentHTML('beforeend','<span class="new">NEW</span>');
    const r=i?((i*37)%5-2)*.45:0;it.dataset.r=r;it.style.transform=`rotate(${r}deg)`;it.onclick=()=>openLetter(i,it);pile.appendChild(it);items.push(it)});
  if(enter){const c=cavCenter();items.forEach((it,i)=>{const b=it.getBoundingClientRect(),dx=c.x-(b.left+b.width/2),dy=c.y-(b.top+b.height/2),r=it.dataset.r;
    anim(it,[{transform:`translate(${dx}px,${dy}px) scale(.3) rotate(${i%2?10:-10}deg)`,opacity:0},{transform:`translate(${dx*.15}px,${dy*.15-30}px) scale(1.03) rotate(${i%2?-3:3}deg)`,opacity:1,offset:.62},{transform:`rotate(${r}deg)`,opacity:1}],{delay:140+i*80,duration:820,easing:'cubic-bezier(.3,.9,.3,1)'})})}
  return items}
/* 翻阅：最上面那封往后翻起来，压成顶上一道窄边；下一封整封露出来 */
let flipTop=0;
function layoutFlip(){const its=[...$('#pile').children];if(!its.length)return;flipTop=Math.max(0,Math.min(its.length-1,flipTop));
  its.forEach(it=>it.getAnimations().forEach(a=>{if(a.playState==='finished')a.cancel()}));
  const fn=$('#flipN');if(fn)fn.textContent=`${flipTop+1} / ${its.length}`;
  const base=its[flipTop].offsetTop,gap=flipTop?44+Math.min(flipTop-1,3)*5:0;
  its.forEach((it,i)=>{const r=it.dataset.r;it.classList.toggle('cur',i===flipTop);
    if(i<flipTop){const k=flipTop-1-i,y=gap+16-k*5-(it.offsetTop+it.offsetHeight);it.style.zIndex=10+i;it.style.transformOrigin='50% 100%';
      it.style.transform=`translateY(${y}px) rotateX(${64+k*4}deg) scale(${1-k*.03})`;it.style.filter=`brightness(${.82-k*.06})`;it.style.opacity=k>3?0:1}
    else{it.style.zIndex=100-i;it.style.transformOrigin='50% 0';it.style.transform=`translateY(${gap-base}px) rotate(${i===flipTop?0:r}deg)`;it.style.filter='';it.style.opacity=1}})}
function flipBy(d){if(busy||view!=='stack'||R.classList.contains('on'))return;const n=$('#pile').children.length;let nt=Math.max(0,Math.min(n-1,flipTop+d));if(d>0&&flipTop===n-1){nt=0}if(nt===flipTop){const c=$('#pile').children[flipTop];c&&c.animate([{transform:c.style.transform},{transform:c.style.transform+` translateY(${-d*10}px)`},{transform:c.style.transform}],{duration:300});return}flipTop=nt;layoutFlip()}
let wheelLock=0;$('#pile').addEventListener('wheel',e=>{e.preventDefault();if(Date.now()<wheelLock||Math.abs(e.deltaY)<8)return;wheelLock=Date.now()+520;flipBy(e.deltaY>0?1:-1)},{passive:false});
let sy=null,sMoved=false;$('#pile').addEventListener('pointerdown',e=>{sy=e.clientY;sMoved=false});
$('#pile').addEventListener('pointermove',e=>{if(sy!==null&&Math.abs(e.clientY-sy)>30&&!sMoved){sMoved=true;flipBy(e.clientY<sy?1:-1)}});
addEventListener('pointerup',()=>{sy=null});
$('#pile').addEventListener('click',e=>{if(sMoved){e.stopPropagation();e.preventDefault();sMoved=false;return}const it=e.target.closest('.it');if(!it)return;const i=[...$('#pile').children].indexOf(it);if(i!==flipTop){e.stopPropagation();flipTop=i;layoutFlip()}},true);
function openStack(){view='stack';app.classList.add('tray');const S=$('#stack');S.classList.add('on');flipTop=0;renderPile(true);setTimeout(layoutFlip,1200);$('#back').classList.remove('hide');
  anim(S,[{clipPath:cavRect()},{clipPath:'inset(0 0 0 0 round 0px)'}],{duration:720,easing:'cubic-bezier(.5,0,.15,1)'})}
async function closeStack(){const S=$('#stack'),items=[...$('#pile').children].reverse(),c=cavCenter();
  items.forEach((it,i)=>{const b=it.getBoundingClientRect(),dx=c.x-(b.left+b.width/2),dy=c.y-(b.top+b.height/2);anim(it,[{transform:it.style.transform,opacity:1},{transform:`translate(${dx}px,${dy}px) scale(.3) rotate(${i%2?8:-8}deg)`,opacity:0}],{delay:i*35,duration:420,easing:'cubic-bezier(.5,0,.75,0)'})});
  await wait(220+items.length*35);
  await anim(S,[{clipPath:'inset(0 0 0 0 round 0px)'},{clipPath:cavRect()}],{duration:460,easing:'cubic-bezier(.55,0,.6,1)'});
  S.classList.remove('on');S.getAnimations().forEach(a=>a.cancel());app.classList.remove('tray');$('#back').classList.add('hide');view='home';
  closeDoor().then(()=>squash(box,.35));refresh()}

/* ================= 读信 ================= */
const R=$('#read'),RBG=$('#rbg');let cur=-1,FLY=null,PAPER=null,COLS=[];
const SLOTS=[[-.10,-.06,.30,-12,0],[.74,-.08,.30,10,1],[.80,.40,.34,8,0],[-.14,.62,.30,-8,1],[.02,.87,.38,-5,0],[.34,-.045,.34,-3,1]];
const POOLS=[['stamp2','butterfly','pol1','flower','tk2','washi'],['sepia','watch','pol2','lavender','tk0','gingham'],['heart','butterfly','pol0','rose','tk1','lace'],['stars','locket','pol3','daisy','postcard','washi'],['stamp5','key','polaroid','wisteria','tk3','gingham']];
function rectIn(el){const r=el.getBoundingClientRect(),P=app.getBoundingClientRect();return{x:r.left-P.left,y:r.top-P.top,w:r.width,h:r.height}}
function showRead(){if(R.classList.contains('on'))return;R.classList.add('on');RBG.getAnimations().forEach(a=>a.cancel());anim(RBG,[{opacity:0},{opacity:1}],{duration:560,easing:'ease'})}
function tip(text,y){const t=document.createElement('div');t.className='tip';t.textContent=text;t.style.top=y+'px';R.appendChild(t);anim(t,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:420});return t}
async function flip(ev,to){const from=to?0:180,dest=to?180:360;await anim(ev,[{transform:`rotateY(${from}deg)`},{transform:`translateZ(70px) rotateY(${(from+dest)/2}deg) rotateX(6deg)`,offset:.5},{transform:`rotateY(${dest}deg)`}],{duration:820,easing:'cubic-bezier(.45,0,.2,1)'});
  ev.getAnimations().forEach(a=>a.cancel());ev.classList.toggle('flipped',!!to)}
/* ===== 卷纸：把信纸切成几条横向纸带，一条挂在上一条下沿，角度层层叠加，就能做出"卷起/展开"的弧度 ===== */
const CN=6;
function curlRig(src,w,h){const rig=document.createElement('div');rig.className='curl';Object.assign(rig.style,{width:w+'px',height:h+'px'});
  const sh=h/CN;let parent=rig;const panels=[];
  for(let k=0;k<CN;k++){const p=document.createElement('div');p.className='cp';Object.assign(p.style,{top:(k?sh:0)+'px',height:sh+1+'px'});
    const f=document.createElement('div');f.className='cf';const c=src.cloneNode(true);c.removeAttribute('id');c.style.cssText=`position:absolute;left:0;top:${-k*sh}px;width:${w}px;margin:0;transform:none;opacity:1;filter:none;clip-path:none`;f.appendChild(c);
    const b=document.createElement('div');b.className='cb';p.append(f,b);parent.appendChild(p);panels.push(p);parent=p}
  rig.panels=panels;return rig}
function setCurl(rig,amt,from){/* amt: 总弯曲角度（负 = 往后卷）；from: 从第几条开始弯 */const ps=rig.panels,n=ps.length-from;
  ps.forEach((p,k)=>{const a=k<from?0:amt/n*(1+(k-from)*.35);p.style.transform=`rotateX(${a.toFixed(2)}deg)`;p.firstChild.style.filter=a?`brightness(${(1-Math.min(.25,Math.abs(a)/300)).toFixed(3)})`:''})}
function tween(D,fn,ease=t=>1-Math.pow(1-t,3)){return new Promise(res=>{const t0=performance.now();(function f(t){const q=Math.min(1,(t-t0)/D);fn(ease(q),q);if(q<1)requestAnimationFrame(f);else res()})(t0)})}
const easeIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
/* ===== 背景：紫藤随风摆、花瓣飘落、阳光 ===== */
function buildFX(host,dark){const fx=document.createElement('div');fx.className='bgfx';
  fx.innerHTML='<div class="sun"></div><div class="rays"><i></i><i></i><i></i><i></i></div>';
  [['l',-20,-46,.4,0],['l',50,-74,.26,1.3],['r',-16,-54,.36,.6]].forEach(([side,x,y,s,d])=>{const w=document.createElement('div');w.className='wis '+side;
    Object.assign(w.style,{[side==='l'?'left':'right']:x+'px',top:y+'px',width:app.clientWidth*s+'px',animationDelay:-d+'s',animationDuration:(5.5+d)+'s'});
    const im=IMG('wisteria');if(side==='r')im.style.transform='scaleX(-1)';w.appendChild(im);fx.appendChild(w)});
  const rb=host.querySelector('.rbg');rb?rb.after(fx):host.insertBefore(fx,host.firstChild);return fx}
const PET=document.createElement('canvas');PET.id='petals';
function petalsInit(){app.appendChild(PET);const x=PET.getContext('2d');let W=0,H=0,dpr=Math.min(2,devicePixelRatio||1);const ps=[];
  const cols=[['#E7D6F7','#B79BE0'],['#F3E6FB','#C9AEEA'],['#F6D9E6','#D9A6C2'],['#EEE3FA','#A88CD6']];
  const rs=()=>{W=app.clientWidth;H=app.clientHeight;PET.width=W*dpr;PET.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0)};rs();addEventListener('resize',rs);
  const spawn=(y)=>{const c=cols[(Math.random()*cols.length)|0];ps.push({x:Math.random()*W*1.1-W*.1,y:y??-20,s:4+Math.random()*5,vx:.25+Math.random()*.5,vy:.35+Math.random()*.5,r:Math.random()*6.28,vr:(Math.random()-.5)*.05,ph:Math.random()*6.28,c})};
  for(let i=0;i<16;i++)spawn(Math.random()*H);
  let last=performance.now();(function f(t){requestAnimationFrame(f);const dt=Math.min(3,(t-last)/16.7);last=t;x.clearRect(0,0,W,H);
    const wind=Math.sin(t/2600)*.6+.4;if(ps.length<22&&Math.random()<.05*dt)spawn();
    for(let i=ps.length-1;i>=0;i--){const p=ps[i];p.ph+=.03*dt;p.x+=(p.vx*wind+Math.sin(p.ph)*.35)*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;if(p.y>H+20||p.x>W+30){ps.splice(i,1);continue}
      const fl=Math.cos(p.ph*1.7);x.save();x.translate(p.x,p.y);x.rotate(p.r);x.scale(1,.55+.45*Math.abs(fl));x.globalAlpha=.85;
      const g=x.createLinearGradient(-p.s,0,p.s,0);g.addColorStop(0,p.c[0]);g.addColorStop(1,p.c[1]);x.fillStyle=g;
      x.beginPath();x.moveTo(-p.s,0);x.bezierCurveTo(-p.s*.5,-p.s*.75,p.s*.6,-p.s*.6,p.s,0);x.bezierCurveTo(p.s*.6,p.s*.6,-p.s*.5,p.s*.75,-p.s,0);x.fill();x.restore()}})(last)}
/* 撕拉条：拖着小贴纸往左撕，或者点一下自动撕开 */
function tear(ev){return new Promise(res=>{const strip=Q(ev,'.strip'),tab=Q(ev,'.tab');tab.classList.add('pulse');
  const peel=document.createElement('div');peel.className='roll';strip.parentNode.appendChild(peel);
  let p=0,done=false,drag=null;
  const draw=()=>{const sw=strip.offsetWidth,shh=strip.offsetHeight,d=shh*(1.02+p*.55),xr=strip.offsetLeft+sw*(1-p);/* 卷起来的那一截变成纸卷，从右往左滚，越卷越粗 */
    strip.style.clipPath=`inset(0 ${(p*100).toFixed(2)}% 0 0)`;Object.assign(peel.style,{width:d+'px',height:d+'px',left:(xr-d*.55)+'px',top:(strip.offsetTop+shh/2-d/2-p*2)+'px',opacity:p>.01?1:0,transform:`rotate(${(-p*720).toFixed(1)}deg)`});
    tab.style.transform=`translate(${-p*sw*.97}px,${-d*.35}px) rotate(${-p*200}deg) scale(${1-p*.25})`};
  const finish=()=>{if(done)return;done=true;tab.classList.remove('pulse');const p0=p,t0=performance.now();
    (function step(t){p=Math.min(1,p0+(1-p0)*(1-Math.pow(1-Math.min(1,(t-t0)/(1500*(1-p0)+300)),2.2)));draw();if(p<1)return requestAnimationFrame(step);
      [peel,tab].forEach(el=>{el.animate([{transform:el.style.transform,opacity:1},{transform:el.style.transform+' translate(-40px,-50px) scale(.6)',opacity:0}],{duration:520,easing:'cubic-bezier(.3,.6,.4,1)',fill:'forwards'})});
      strip.style.display='none';ev.classList.add('torn');setTimeout(res,260)})(t0)};
  const down=e=>{e.stopPropagation();drag={x:e.clientX,p};tab.classList.remove('pulse');(e.target).setPointerCapture&&e.target.setPointerCapture(e.pointerId)};
  const move=e=>{if(!drag||done)return;p=Math.max(0,Math.min(1,drag.p+(drag.x-e.clientX)/strip.getBoundingClientRect().width));draw()};
  const up=()=>{if(!drag||done)return;const moved=Math.abs(p-drag.p)>.02;drag=null;if(p>.3||!moved)finish();else{const p0=p;anim(strip,[{},{}],{duration:1});p=0;draw()}};
  [tab,strip].forEach(el=>{el.style.pointerEvents='auto';el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up)});
  ev.addEventListener('click',()=>{if(!drag)finish()},{once:true});
  setTimeout(()=>{if(!done&&!drag)finish()},7000)})}
async function openLetter(i,it){if(busy)return;busy=true;cur=i;const l=st.inbox[i],r=rectIn(it),W=app.clientWidth,H=app.clientHeight;
  const fly=document.createElement('div');fly.className='fly';fly.appendChild(makeEnv(l,i));Object.assign(fly.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px'});
  showRead();R.appendChild(fly);FLY=fly;it.style.visibility='hidden';app.classList.remove('tray');
  const tw=W*.86,tx=(W-tw)/2,ty=H*.36,k=tw/r.w,ev=Q(fly,'.ev');
  await anim(fly,[{transform:'none'},{transform:`translate(${tx-r.x}px,${ty-r.y-26}px) scale(${k*1.03}) rotate(-2.5deg)`,offset:.7},{transform:`translate(${tx-r.x}px,${ty-r.y}px) scale(${k})`}],{duration:780,easing:'cubic-bezier(.3,1,.35,1)'});
  await wait(120);await flip(ev,true);
  const t=tip('沿 虚 线 撕 开',ty+tw*290/552+34);busy=false;fly.style.pointerEvents='auto';
  await tear(ev);fly.style.pointerEvents='none';busy=true;anim(t,[{opacity:1},{opacity:0}],{duration:240}).then(()=>t.remove());
  anim(ev,[{transform:'rotateY(180deg)'},{transform:'rotateY(180deg) translateY(4px) scale(1.01,.985)'},{transform:'rotateY(180deg)'}],{duration:320,easing:'ease-out'}).then(()=>ev.getAnimations().forEach(a=>a.cancel()));
  // 小物先从袋口冒出来
  const mouthR=rectIn(Q(ev,'.mouth')),mouth={x:mouthR.x+mouthR.w/2,y:mouthR.y+4};
  // 信纸从袋口抽出（纸在素面后面，被素面自然挡住）
  const ip=Q(ev,'.inside .ip'),pi=(i+st.paper)%5,envH=rectIn(ev).h;
  await anim(ip,[{transform:'translateY(0)'},{transform:`translateY(${-envH*.22}px) rotate(-.6deg)`,offset:.45},{transform:`translateY(${-envH*.2}px) rotate(.4deg)`,offset:.6},{transform:`translateY(${-envH*.62}px)`}],{duration:1050,easing:'cubic-bezier(.4,0,.2,1)'});
  const ir=rectIn(ip.querySelector('img')),pw=W*.74,px=(W-pw)/2,py=Math.max(104,H*.13);
  const P=makePaper(l,pi);Object.assign(P.style,{left:px+'px',top:py+'px',width:pw+'px',visibility:'hidden'});R.appendChild(P);PAPER=P;const ph=P.offsetHeight;
  /* 交给卷纸：露在外面的部分是平的，还在信封里的部分是往后卷着的；一边往上抽一边展开 */
  const rig=curlRig(P,pw,ph);rig.style.visibility='visible';R.appendChild(rig);const s0=ir.w/pw,outFrac=Math.max(.2,Math.min(.9,(rectIn(Q(ev,'.mouth')).y-ir.y)/ir.h));
  ip.style.visibility='hidden';
  anim(fly,[{transform:`translate(${tx-r.x}px,${ty-r.y}px) scale(${k})`},{transform:`translate(${tx-r.x+tw*.09}px,${H*.71-r.y}px) scale(${k*.82}) rotate(1.5deg)`}],{duration:1000,easing:'cubic-bezier(.45,0,.25,1)'});
  const from0=Math.round(outFrac*CN);
  await tween(1250,(e,q)=>{const sc=s0+(1-s0)*e,X=ir.x+(px-ir.x)*e,Y=ir.y+(py-ir.y)*e-Math.sin(q*Math.PI)*28,rot=-11*Math.sin(Math.min(1,q*1.25)*Math.PI);
    rig.style.transform=`translate(${X}px,${Y}px) scale(${sc}) rotate(${rot}deg)`;setCurl(rig,-230*(1-e)*(1-e)+Math.sin(q*Math.PI)*-10,Math.max(1,Math.round(from0*(1-e))))},easeIO);
  setCurl(rig,0,0);P.style.visibility='';rig.remove();
  burst(P,i,{x:mouth.x,y:mouth.y+envH*.3},l.att);
  await wait(900);
  await typeIn(P.querySelector('.body'),l.body);
  const sg=P.querySelector('.sign'),sd=P.querySelector('.sd');sg.textContent=l.from;sd.textContent=l.date;anim(sg,[{opacity:0,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:520});anim(sd,[{opacity:0},{opacity:1}],{duration:520,delay:120});
  l.read=true;save();setBar([['收起',closeLetter],['回信',()=>compose(l),true]]);busy=false}
function makePaper(l,pi){const P=document.createElement('div');P.className='paper';const im=IMG('paper'+pi);im.className='pimg';P.appendChild(im);
  P.insertAdjacentHTML('beforeend','<div class="body"></div><div class="sign"></div><div class="sd"></div><div class="fold"></div><div class="crease" style="top:33%"></div><div class="crease" style="top:66%"></div>');return P}
/* 小物：从袋口沿抛物线飞出，落到纸边，轻轻弹一下 */
function burst(P,i,from,att){COLS.forEach(c=>c.remove());COLS=[];const pr={x:parseFloat(P.style.left),y:parseFloat(P.style.top),w:parseFloat(P.style.width)},pool=att&&att.length?att.slice(0,6):POOLS[i%POOLS.length];pr.h=pr.w*1.27;
  pool.forEach((key,k)=>{const [fx,fy,fw,rot,front]=SLOTS[k],w=pr.w*fw,el=document.createElement('div');el.className='col'+(key==='butterfly'?' flut':'');el.appendChild(IMG(key));
    const x=pr.x+fx*pr.w,y=pr.y+fy*pr.h;Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',zIndex:front?35:25});R.appendChild(el);COLS.push(el);
    const sx=from.x-x-w/2,sy=from.y-y,apex=Math.min(sy,0)-90-k*12,spin=(k%2?1:-1)*(160+k*30);
    anim(el,[{transform:`translate(${sx}px,${sy}px) scale(.25) rotate(0deg)`,opacity:0},{transform:`translate(${sx*.55}px,${apex}px) scale(.8) rotate(${spin*.6}deg)`,opacity:1,offset:.45},
      {transform:`translate(0,-10px) scale(1.06) rotate(${rot+spin*.02}deg)`,opacity:1,offset:.8},{transform:`translate(0,2px) scale(.98) rotate(${rot}deg)`,offset:.9},{transform:`rotate(${rot}deg)`,opacity:1}],
      {duration:1100,delay:80+k*85,easing:'cubic-bezier(.3,.7,.3,1)'})})}
function typeIn(el,txt){return new Promise(res=>{const ch=[...txt];let i=0;const step=()=>{if(i>=ch.length)return res();el.textContent+=ch[i++];setTimeout(step,ch[i-1]==='\n'?150:36+Math.random()*34)};step()})}
function setBar(btns){const B=$('#bar');B.innerHTML='';btns.forEach(([t,f,m])=>{const b=document.createElement('button');b.className='pill'+(m?' main':'');b.textContent=t;b.onclick=f;B.appendChild(b)});
  B.style.justifyContent=btns.length===1?'center':'space-between';[...B.children].forEach((b,i)=>anim(b,[{transform:'translateY(26px) scale(.9)',opacity:0},{transform:'none',opacity:1}],{duration:560,delay:i*70}))}
function clearRead(){R.querySelectorAll('.paper,.col,.tip,.fly,.chips,.attbar,.rig,.slotbox').forEach(e=>e.remove());COLS=[];PAPER=null;FLY=null;$('#bar').innerHTML=''}
async function hideRead(){const els=[...R.querySelectorAll('.paper,.col,.fly,.chips,.attbar,.bar>*')];els.forEach(e=>anim(e,[{opacity:1},{opacity:0}],{duration:280,easing:'ease'}));
  await anim(RBG,[{opacity:1},{opacity:0}],{duration:340,easing:'ease'});R.classList.remove('on');RBG.getAnimations().forEach(a=>a.cancel());clearRead()}
async function closeLetter(){if(busy)return;busy=true;await hideRead();if(view==='stack'){app.classList.add('tray');renderPile(false);}busy=false}

/* ================= 写信 / 寄出：折纸 → 放进信封 → 贴封条 → 翻面盖火漆 → 投进邮筒 ================= */
const today=()=>{const d=new Date();return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`};
let replyTo=null,decoK=0;
const DECO_SETS=[
 [['gingham',.33,-.035,.34,-3,1],['stamp2',.76,.02,.17,8,1],['butterfly',-.08,.04,.22,-14,1],['pol1',.84,.33,.27,9,0],['lace',-.12,.66,.32,-8,0],['flower',-.05,.79,.2,-12,1],['tk2',.56,.955,.3,-4,0],['stars',.86,.7,.12,10,1]],
 [['washi',.3,-.04,.38,2,1],['stamp5',.03,.03,.16,-8,1],['watch',.8,-.03,.19,12,1],['pol2',-.16,.36,.27,-8,0],['rose',.86,.62,.2,14,1],['heart',-.05,.86,.12,-10,1],['tk0',.5,.96,.3,5,0],['lavender',.9,.18,.12,20,1]],
 [['gingham',.36,-.035,.3,4,1],['postcard',.72,-.05,.3,9,0],['forget',-.06,.02,.2,-10,1],['polaroid',.85,.4,.26,8,0],['bow',-.1,.62,.24,-12,1],['daisy',.04,.88,.16,-6,1],['tk3',.55,.955,.28,-3,0],['key',.88,.78,.1,24,1]],
 [['washi',.33,-.04,.34,-2,1],['stamp6',.77,.03,.16,-6,1],['locket',-.06,.02,.15,-12,1],['sepia',.84,.3,.26,8,0],['wisteria',-.12,.6,.24,-6,1],['pansy',.82,.72,.18,12,1],['tk1',.04,.95,.3,-5,0],['stars',.6,.97,.12,0,1]]];
/* ===== 随信附上：照片 / 明信片 / 票根 / 压花 …… ===== */
let ATT=[];
const ATT_OPTS=[['pol1','拍立得'],['pol2','拍立得'],['pol0','拍立得'],['postcard','明信片'],['card','卡片'],['tk0','票根'],['tk2','票根'],['stamp3','邮票'],['stamp6','邮票'],['flower','压花'],['lavender','薰衣草'],['note','便签'],['sepia','老照片'],['key','钥匙']];
const ATT_POS=[[.6,.66,.36,7],[.02,.7,.32,-8],[.68,.08,.3,9],[-.04,.12,.28,-7]];
function toggleAttBar(P){let b=R.querySelector('.attbar');if(b){anim(b,[{opacity:1},{opacity:0,transform:'translateY(14px)'}],{duration:220}).then(()=>b.remove());return}
  b=document.createElement('div');b.className='attbar';
  b.innerHTML=`<div class="at up"><b>＋</b><span>我的照片</span></div>`+ATT_OPTS.map(([k,t])=>`<div class="at ${ATT.includes(k)?'on':''}" data-k="${k}"><img src="${A[k].s}"><span>${t}</span></div>`).join('')+`<div class="hint">最多附 4 件 · 再点一次取消</div>`;
  R.appendChild(b);const chR=R.querySelector('.chips');if(chR){const cr=rectIn(chR);b.style.bottom='auto';b.style.top=(cr.y-82)+'px'}anim(b,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:300,easing:'cubic-bezier(.3,1.2,.5,1)'});
  b.querySelectorAll('.at[data-k]').forEach(x=>x.onclick=()=>{const k=x.dataset.k;if(ATT.includes(k))ATT=ATT.filter(a=>a!==k);else{if(ATT.length>=4)return toast('最多附 4 件');ATT.push(k)}x.classList.toggle('on',ATT.includes(k));drawAtt(P)});
  b.querySelector('.up').onclick=()=>{if(ATT.length>=4)return toast('最多附 4 件');let f=$('#attFile');if(!f){f=document.createElement('input');f.type='file';f.accept='image/*';f.id='attFile';f.hidden=true;document.body.appendChild(f)}
    f.onchange=()=>{const fl=f.files[0];f.value='';if(!fl)return;const im=new Image();im.onload=()=>{const M=520,s=Math.min(1,M/Math.max(im.width,im.height)),w=Math.round(im.width*s),h=Math.round(im.height*s),pad=Math.round(w*.06),c=document.createElement('canvas');
      c.width=w+pad*2;c.height=h+pad*2+Math.round(w*.16);const g=c.getContext('2d');g.fillStyle='#fbf8f1';g.fillRect(0,0,c.width,c.height);g.drawImage(im,pad,pad,w,h);URL.revokeObjectURL(im.src);ATT.push(c.toDataURL('image/jpeg',.84));drawAtt(P);toast('照片会跟信一起寄出')};im.src=URL.createObjectURL(fl)};f.click()};
}
function drawAtt(P){COLS.filter(c=>c.classList.contains('att')).forEach(c=>c.remove());COLS=COLS.filter(c=>!c.classList.contains('att'));
  const pr={x:parseFloat(P.style.left),y:parseFloat(P.style.top),w:parseFloat(P.style.width)};pr.h=P.querySelector('.pimg').clientHeight||pr.w*1.27;
  ATT.forEach((key,n)=>{const [fx,fy,fw,rot]=ATT_POS[n],el=document.createElement('div');el.className='col att';el.appendChild(IMG(key));
    const clip=document.createElement('i');clip.className='aclip';el.appendChild(clip);
    Object.assign(el.style,{left:pr.x+fx*pr.w+'px',top:pr.y+fy*pr.h+'px',width:pr.w*fw+'px',zIndex:37,transform:`rotate(${rot}deg)`});R.appendChild(el);COLS.push(el);
    if(n===ATT.length-1)anim(el,[{opacity:0,transform:`rotate(${rot-20}deg) scale(1.4) translateY(-24px)`},{opacity:1,transform:`rotate(${rot}deg)`}],{duration:420,easing:'cubic-bezier(.3,1.2,.4,1)'})})}
function placeDecos(P,k){COLS.filter(c=>c.classList.contains('deco')).forEach(c=>{anim(c,[{opacity:1},{opacity:0,transform:c.style.transform+' scale(.7)'}],{duration:220}).then(()=>c.remove())});COLS=COLS.filter(c=>!c.classList.contains('deco'));
  const pr={x:parseFloat(P.style.left),y:parseFloat(P.style.top),w:parseFloat(P.style.width)};pr.h=P.querySelector('.pimg').clientHeight||pr.w*1.27;
  DECO_SETS[k%DECO_SETS.length].forEach(([key,fx,fy,fw,rot,front],n)=>{const el=document.createElement('div');el.className='col deco'+(key==='butterfly'?' flut':'');el.appendChild(IMG(key));
    Object.assign(el.style,{left:pr.x+fx*pr.w+'px',top:pr.y+fy*pr.h+'px',width:pr.w*fw+'px',zIndex:front?35:25,transform:`rotate(${rot}deg)`});R.appendChild(el);COLS.push(el);
    anim(el,[{opacity:0,transform:`rotate(${rot-25}deg) scale(1.6) translateY(-30px)`},{opacity:1,transform:`rotate(${rot+3}deg) scale(.94)`,offset:.7},{opacity:1,transform:`rotate(${rot}deg)`}],{duration:520,delay:200+n*70,easing:'cubic-bezier(.3,1.1,.4,1)'})})}
async function compose(rt){if(busy)return;replyTo=rt;const W=app.clientWidth,H=app.clientHeight;
  if(PAPER)anim(PAPER,[{transform:'none',opacity:1},{transform:'translateX(-70px) rotate(-7deg)',opacity:0}],{duration:440,easing:'cubic-bezier(.5,0,.7,.4)'});COLS.forEach((c,k)=>anim(c,[{opacity:1},{opacity:0}],{duration:300,delay:k*30}));
  R.querySelectorAll('.fly').forEach(f=>anim(f,[{opacity:1},{opacity:0,transform:'translateY(60px)'}],{duration:340}));
  showRead();await wait(440);clearRead();
  const pi=st.paper,pw=W*.74,P=makePaper({},pi);P.querySelector('.body').remove();const pf_=P.querySelector('.pflower');pf_&&pf_.remove();const top=Math.max(104,H*.12);Object.assign(P.style,{left:(W-pw)/2+'px',top:top+'px',width:pw+'px'});
  const rcp=rt?rt.from:'未来的我';
  P.insertAdjacentHTML('beforeend',`<div class="salute"><span class="rcp">${rcp}</span><span class="colon">：</span></div><div class="greet">展信佳。</div><textarea id="ta" placeholder="想说的话写在这里……"></textarea>`);
  P.querySelector('.sign').textContent=st.signName||(st.name&&st.name!=='MAKE AGAIN'?st.name:'我');P.querySelector('.sd').textContent=today();
  P.querySelectorAll('.sign,.sd,.rcp,.greet').forEach(el=>{el.contentEditable='plaintext-only';if(el.contentEditable!=='plaintext-only')el.contentEditable='true';el.spellcheck=false;el.classList.add('ed');
    el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();el.blur()}})});
  P.querySelector('.rcp').addEventListener('blur',e=>{if(!e.target.textContent.trim())e.target.textContent='未来的我'});
  P.querySelectorAll('.sign,.sd').forEach(el=>el.addEventListener('blur',()=>{if(!el.textContent.trim())el.textContent=el.classList.contains('sign')?'我':today()}));
  R.appendChild(P);PAPER=P;
  anim(P,[{transform:'translateX(70px) rotate(6deg)',opacity:0},{transform:'translateX(-6px) rotate(-.8deg)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:700,easing:'cubic-bezier(.3,1,.35,1)'});
  await wait(30);placeDecos(P,decoK);
  const chips=document.createElement('div');chips.className='chips';['展信佳。','见字如面。','展信舒颜。','近来可好？','不写问候'].forEach(t=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{const g=P.querySelector('.greet');g.textContent=t==='不写问候'?'':t;g.classList.toggle('none',t==='不写问候');chips.querySelectorAll('button:not(.dice)').forEach(x=>x.classList.toggle('on',x===b))};chips.appendChild(b)});
  chips.firstChild.classList.add('on');ATT=[];
  const ab=document.createElement('button');ab.className='attb';ab.textContent='📎 随信附上';ab.onclick=()=>toggleAttBar(P);chips.appendChild(ab);
  const dice=document.createElement('button');dice.className='dice';dice.textContent='换一组装饰';dice.onclick=()=>{decoK++;placeDecos(P,decoK)};chips.appendChild(dice);R.appendChild(chips);
  setTimeout(()=>{const t=$('#ta');t&&t.focus()},480);setBar([['取消',async()=>{if(busy)return;await hideRead();if(view==='stack'){app.classList.add('tray');renderPile(false)}}],['寄出',send,true]])}


/* ================= 寄出：三折信纸 → 小物收拢 → 塞进袋口 → 贴封条 → 翻面盖火漆 → 投进邮筒 ================= */
function buildFold(P){const pr=rectIn(P),rig=document.createElement('div');rig.className='rig';Object.assign(rig.style,{left:pr.x+'px',top:pr.y+'px',width:pr.w+'px',height:pr.h+'px'});
  const panel=(k)=>{const p=document.createElement('div');p.className='panel';Object.assign(p.style,{top:k*pr.h/3+'px',height:pr.h/3+'px'});
    const f=document.createElement('div');f.className='pf';const c=P.cloneNode(true);c.style.cssText=`position:absolute;left:0;top:${-k*pr.h/3}px;width:${pr.w}px;transform:none;opacity:1`;f.appendChild(c);
    const b=document.createElement('div');b.className='pb';const bi=IMG('paper'+st.paper);bi.style.cssText=`position:absolute;left:0;top:${-(2-k)*pr.h/3}px;width:${pr.w}px;transform:scaleY(-1)`;b.appendChild(bi);p.append(f,b);rig.appendChild(p);return p};
  const top=panel(0),mid=panel(1),bot=panel(2);top.style.transformOrigin='50% 100%';bot.style.transformOrigin='50% 0';top.style.zIndex=3;bot.style.zIndex=2;R.appendChild(rig);return{rig,top,mid,bot,pr}}
async function send(){const ta=$('#ta');if(!ta||!ta.value.trim()){toast('先写点什么吧');anim(PAPER,[{transform:'none'},{transform:'translateX(-8px)'},{transform:'translateX(8px)'},{transform:'translateX(-4px)'},{transform:'none'}],{duration:360,easing:'ease'});return}
  if(busy)return;busy=true;ta.blur();const body=ta.value.trim(),W=app.clientWidth,H=app.clientHeight,P=PAPER;$('#bar').innerHTML='';const ch=R.querySelector('.chips');ch&&anim(ch,[{opacity:1},{opacity:0}],{duration:240}).then(()=>ch.remove());const abar=R.querySelector('.attbar');abar&&anim(abar,[{opacity:1},{opacity:0}],{duration:240}).then(()=>abar.remove());
  const sgn=(P.querySelector('.sign').textContent||'').trim()||'我',dt=(P.querySelector('.sd').textContent||'').trim()||today();st.signName=sgn;save();
  const rcpT=(P.querySelector('.rcp').textContent||'').trim()||'未来的我',gr=(P.querySelector('.greet').textContent||'').trim();
  P.querySelectorAll('.ed').forEach(e=>{e.contentEditable='false';e.classList.remove('ed')});const tv=document.createElement('div');tv.className='tav';tv.textContent=body;ta.replaceWith(tv);
  const l={from:sgn,to:'给 '+rcpT,date:dt,body:`${rcpT}：\n${gr?gr+'\n':''}\n${body}`};if(ATT.length)l.att=ATT.slice();
  // 素面朝上、开着口的信封从下面滑上来
  const ew=W*.84,ex=(W-ew)/2,ey=H*.62,fly=document.createElement('div');fly.className='fly';fly.style.zIndex=20;fly.appendChild(makeEnv(l,st.sent.length+7,{back:true,open:true,noSeal:true}));Object.assign(fly.style,{left:ex+'px',top:ey+'px',width:ew+'px'});R.appendChild(fly);FLY=fly;
  const ev=Q(fly,'.ev');Q(ev,'.inside .ip').style.visibility='hidden';
  anim(fly,[{transform:'translateY(320px) rotate(4deg)',opacity:0},{transform:'translateY(-8px) rotate(-.6deg)',opacity:1,offset:.75},{transform:'none',opacity:1}],{duration:720,easing:'cubic-bezier(.3,1,.35,1)'});
  // ① 信纸先往后卷起一半；② 装饰和附件飞过来贴在还露着的上半截上；③ 一起卷好、一起塞进袋口
  const packs=COLS.filter(c=>c.classList.contains('deco')||c.classList.contains('att'));
  await wait(240);
  const pr=rectIn(P),rig=curlRig(P,pr.w,pr.h);rig.style.transform=`translate(${pr.x}px,${pr.y}px)`;R.appendChild(rig);P.remove();PAPER=null;
  const holder=rig.panels[0];
  packs.forEach((d,k)=>{const r=rectIn(d),m=getComputedStyle(d).transform;d.getAnimations().forEach(x=>x.cancel());
    const ang=(m&&m!=='none')?Math.atan2(+m.split(',')[1],+m.split('(')[1].split(',')[0])*180/Math.PI:0;
    const isAtt=d.classList.contains('att'),w0=parseFloat(d.style.width),sc=isAtt?.62:.5,w1=w0*sc,h1=r.h/ (Math.abs(Math.cos(ang*Math.PI/180))+.0001)*sc*0+d.offsetHeight*sc;
    // 目标：上半截信纸的一条带子里，错落地叠在一起
    const n=packs.length,cx=pr.w*(.14+.72*(n>1?k/(n-1):.5)),cy=pr.h*(isAtt?.13:(k%2?.06:.17)),rot=(k%2?1:-1)*(6+k*3);
    const fromX=r.x-pr.x+r.w/2,fromY=r.y-pr.y+r.h/2;
    Object.assign(d.style,{left:cx-w1/2+'px',top:cy-h1/2+'px',width:w1+'px',zIndex:isAtt?12:11,transform:`translateZ(${isAtt?3:2}px) rotate(${rot}deg)`});holder.appendChild(d);
    anim(d,[{transform:`translate(${fromX-cx}px,${fromY-cy}px) translateZ(2px) rotate(${ang}deg) scale(${1/sc})`},{transform:`translate(${(fromX-cx)*.3}px,${(fromY-cy)*.3-26}px) translateZ(2px) rotate(${rot*1.6}deg) scale(${(1/sc+1)/2})`,offset:.55},{transform:`translateZ(${isAtt?3:2}px) rotate(${rot}deg) scale(1.06)`,offset:.85},{transform:`translateZ(${isAtt?3:2}px) rotate(${rot}deg)`}],{duration:720,delay:120+k*55,easing:'cubic-bezier(.4,0,.2,1)'})});
  await tween(760,(e)=>setCurl(rig,-120*e,3),easeIO);
  await wait(Math.max(0,120+packs.length*55+720-760)+80);
  // 一起轻轻压一下，像把东西按在纸上
  await wait(120);
  const mouth=rectIn(Q(ev,'.mouth')),er=rectIn(ev),sc=(er.w*.78)/pr.w,tgtX=er.x+er.w*.11,tgtY=mouth.y-pr.h*sc*.42;
  await tween(1150,(e,q)=>{const X=pr.x+(tgtX-pr.x)*e,Y=pr.y+(tgtY-pr.y)*e-Math.sin(q*Math.PI)*40,s_=1+(sc-1)*e,rot=10*Math.sin(Math.min(1,q*1.2)*Math.PI);
    rig.style.transform=`translate(${X}px,${Y}px) scale(${s_}) rotate(${rot}deg)`;setCurl(rig,-120-130*e,Math.max(1,Math.round(3-2*e)))},easeIO);
  const box2=document.createElement('div');box2.className='slotbox';box2.style.height=mouth.y+2+'px';R.appendChild(box2);box2.appendChild(rig);
  // 顺滑地滑进去：先慢、中间顺、最后轻轻落底；信封只轻轻「接」一下
  const sine=t=>-(Math.cos(Math.PI*t)-1)/2;let rec=false;
  await tween(900,e=>{rig.style.transform=`translate(${tgtX}px,${tgtY+(pr.h*sc*.62+14)*e}px) scale(${sc})`;
    if(!rec&&e>.55){rec=true;anim(ev,[{transform:'rotateY(180deg)'},{transform:'rotateY(180deg) translateY(2px) scale(1.006,.996)'},{transform:'rotateY(180deg)'}],{duration:700,easing:'ease-in-out'}).then(()=>ev.getAnimations().forEach(a=>a.cancel()))}},sine);
  rig.remove();
  box2.remove();COLS=[];
  await wait(260);
  // 贴上封条：从右往左一路压平
  ev.classList.remove('torn');const strip=Q(ev,'.strip'),tab=Q(ev,'.tab');strip.style.display='';tab.style.display='';
  tab.style.opacity=0;
  const sA=anim(strip,[{clipPath:'inset(0 0 0 100%)',transform:'translateY(-6px) scaleY(1.2)'},{clipPath:'inset(0 0 0 0%)',transform:'translateY(-2px) scaleY(1.06)',offset:.8},{clipPath:'inset(0 0 0 0%)',transform:'none'}],{duration:1500,easing:'cubic-bezier(.4,0,.3,1)'});
  // 小花标签和封条同时落位（不再等封条贴完才蹦出来）
  anim(tab,[{transform:'scale(1.25) rotate(-14deg)',opacity:0},{transform:'scale(.96) rotate(2deg)',opacity:1,offset:.75},{transform:'none',opacity:1}],{duration:520,delay:80,easing:'cubic-bezier(.3,1.2,.5,1)'}).then(()=>tab.style.opacity='');
  await sA;
  await wait(160);await flip(ev,false);
  const se=Q(ev,'.seal');se.style.opacity=1;await anim(se,[{transform:'translate(-50%,-50%) translateY(-90px) scale(1.7) rotate(-24deg)',opacity:0},{transform:'translate(-50%,-50%) scale(.86)',opacity:1,offset:.68},{transform:'translate(-50%,-50%) scale(1.04)',offset:.84},{transform:'translate(-50%,-50%) scale(1)',opacity:1}],{duration:620,easing:'cubic-bezier(.5,0,.4,1)'});
  const ring=document.createElement('div');ring.className='ring once';Q(ev,'.face.f').appendChild(ring);setTimeout(()=>ring.remove(),700);squash(fly,.35);await wait(460);
  // 回到信箱：抛物线飞到投信口，被吸进去
  const fr0=rectIn(fly);app.appendChild(fly);fly.style.zIndex=60;Object.assign(fly.style,{left:fr0.x+'px',top:fr0.y+'px'});fly.getAnimations().forEach(a=>a.cancel());
  anim(RBG,[{opacity:1},{opacity:0}],{duration:420}).then(()=>{R.classList.remove('on');RBG.getAnimations().forEach(a=>a.cancel());clearRead()});
  $('#stack').classList.remove('on');if(box.classList.contains('open'))closeDoor();
  app.classList.remove('tray');$('#back').classList.add('hide');view='home';
  await wait(80);const g=GEO[st.mat],br=rectIn(box),slot={x:br.x+g.slot[0]*br.w,y:br.y+g.slot[1]*br.h,w:g.slot[2]*br.w,h:g.slot[3]*br.h},fr=rectIn(fly);
  const s=slot.w*.9/fr.w,tX2=slot.x+slot.w*.05-fr.x,tY2=slot.y+slot.h*.5-fr.h*s-fr.y;
  fly.style.transformOrigin='0 0';
  await anim(fly,[{transform:'none'},{transform:`translate(${tX2*.5}px,${Math.min(tY2,0)*.5-110}px) scale(${(1+s)/2}) rotate(-10deg)`,offset:.45},{transform:`translate(${tX2}px,${tY2-46}px) scale(${s}) rotate(3deg)`,offset:.82},{transform:`translate(${tX2}px,${tY2-34}px) scale(${s})`}],{duration:1000,easing:'cubic-bezier(.4,0,.2,1)'});
  const fx=box.querySelector('.slotfx');fx.animate([{opacity:0},{opacity:1},{opacity:0}],{duration:680});
  await anim(fly,[{transform:`translate(${tX2}px,${tY2-34}px) scale(${s})`,clipPath:'inset(0 0 0 0)'},{transform:`translate(${tX2}px,${tY2-40}px) scale(${s})`,clipPath:'inset(0 0 0 0)',offset:.2},{transform:`translate(${tX2}px,${tY2+fr.h*s}px) scale(${s})`,clipPath:'inset(0 0 100% 0)'}],{duration:560,easing:'cubic-bezier(.55,0,.8,.45)'});
  fly.remove();FLY=null;await squash(box,.9);const o=$('#orb');if(o)o.animate([{transform:'scale(1)'},{transform:'scale(1.18,.82)'},{transform:'scale(.94,1.06)'},{transform:'none'}],{duration:520});
  st.sent.unshift(l);save();refresh();toast('已寄出 ✉︎');busy=false}
function toast(t){const T=$('#toast');T.textContent=t;T.classList.add('on');clearTimeout(T._t);T._t=setTimeout(()=>T.classList.remove('on'),1800)}

/* ================= 顶栏 / 菜单 ================= */
$('#back').onclick=()=>{if(busy)return;if(R.classList.contains('on'))closeLetter();else if(view==='stack')closeStack()};
$('#more').onclick=e=>{e.stopPropagation();$('#menu').classList.toggle('on')};
document.addEventListener('click',e=>{if(!e.target.closest('#menu,#more'))$('#menu').classList.remove('on')});
$('#menu').onclick=e=>{const a=e.target.closest('[data-a]');if(!a||busy)return;$('#menu').classList.remove('on');const k=a.dataset.a;
  if(k==='settings')openSheet('#sheet');else if(k==='inbox'||k==='unread'){if(view==='home')box.click()}else if(k==='write')compose(null);
  else if(k==='sent'){if(!st.sent.length)return toast('还没有寄出的信');const l=st.sent[0];showRead();clearRead();const W=app.clientWidth,pw=W*.76,P=makePaper(l,st.paper);Object.assign(P.style,{left:(W-pw)/2+'px',top:'112px',width:pw+'px'});
    P.querySelector('.body').textContent=l.body;P.querySelector('.sign').textContent=l.from;P.querySelector('.sd').textContent=l.date;R.appendChild(P);PAPER=P;anim(P,[{transform:'translateY(40px)',opacity:0},{transform:'none',opacity:1}],{duration:600});if(l.att&&l.att.length)setTimeout(()=>burst(P,0,{x:W/2,y:app.clientHeight*.9},l.att),300);setBar([['收起',hideRead]])}};
function openSheet(s){$(s).classList.add('on');$('#scrim').classList.add('on')}
function closeSheets(){document.querySelectorAll('.sheet').forEach(x=>x.classList.remove('on'));$('#scrim').classList.remove('on')}
$('#scrim').onclick=closeSheets;document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{if(b.closest('#picker')){$('#picker').classList.remove('on')}else closeSheets()});

/* ================= 设置 ================= */
let rebuildT=0;
function setColor(h,instant){h=h.toUpperCase();st.color=h;app.style.setProperty('--box',h);app.style.setProperty('--tray',rgb2hex(hex2rgb(h).map(v=>v*.42+18)));
  const n=PRESETS.find(p=>p[1]===h);$('#cname').textContent=(n?n[0]:'自定义')+' · '+h;$('#hex').value=h;$('#cur').style.background=h;
  document.querySelectorAll('#sw button[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===h));
  cancelAnimationFrame(rebuildT);rebuildT=requestAnimationFrame(()=>{buildBox();buildSealOpts();if(view==='stack')renderPile(false)});save()}
PRESETS.forEach(([n,c])=>{const b=document.createElement('button');b.dataset.c=c;b.title=n;b.style.setProperty('--c',c);const [h,s,l]=rgb2hsl(...hex2rgb(c));b.style.background=`radial-gradient(circle at 35% 30%,${rgb2hex(hsl2rgb(h,s,Math.min(.92,l+.18)))},${c} 62%)`;
  b.onclick=()=>{setColor(c);addRecent(c);squash(box,.5)};$('#sw').appendChild(b)});
const rb=document.createElement('button');rb.className='rb';rb.title='全盘调色';rb.style.setProperty('--c','#A893EE');rb.onclick=()=>{openSheet('#picker');syncPicker()};$('#sw').appendChild(rb);
$('#hex').addEventListener('keydown',e=>{if(e.key==='Enter'){let v=e.target.value.trim();if(v[0]!=='#')v='#'+v;if(/^#[0-9a-f]{6}$/i.test(v)){setColor(v);addRecent(v)}else toast('请输入 6 位色值')}});
function addRecent(c){st.recent=[c,...st.recent.filter(x=>x!==c)].slice(0,6);save();renderRecent()}
function renderRecent(){const r=$('#recent');r.innerHTML='<span style="font-size:12px;color:#A99BB8;margin-right:4px">最近</span>';st.recent.forEach(c=>{const b=document.createElement('button');b.style.background=c;b.onclick=()=>{setColor(c);syncPicker()};r.appendChild(b)})}
/* 全盘调色板：色相条 + 饱和度/明度方块 */
let HSV=[270,.3,.8];
function hsv2rgb(h,s,v){const f=n=>{const k=(n+h/60)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1))};return[f(5)*255,f(3)*255,f(1)*255]}
function rgb2hsv(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}return[h,mx?d/mx:0,mx]}
function drawSV(){const c=$('#svc'),x=c.getContext('2d'),[r,g,b]=hsv2rgb(HSV[0],1,1);x.fillStyle=`rgb(${r},${g},${b})`;x.fillRect(0,0,c.width,c.height);
  let gr=x.createLinearGradient(0,0,c.width,0);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,c.width,c.height);
  gr=x.createLinearGradient(0,0,0,c.height);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'#000');x.fillStyle=gr;x.fillRect(0,0,c.width,c.height)}
function syncPicker(){HSV=rgb2hsv(...hex2rgb(st.color));drawSV();placeKnobs();renderRecent()}
function placeKnobs(){const k=$('#svk');k.style.left=HSV[1]*100+'%';k.style.top=(1-HSV[2])*100+'%';k.style.background=st.color;const hk=$('#huek');hk.style.left=HSV[0]/360*100+'%';hk.style.background=rgb2hex(hsv2rgb(HSV[0],1,1))}
function dragOn(el,fn){const go=e=>{const r=el.getBoundingClientRect();fn(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)))};
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);go(e);el.onpointermove=go});el.addEventListener('pointerup',()=>{el.onpointermove=null;addRecent(st.color)})}
dragOn($('#sv'),(x,y)=>{HSV[1]=x;HSV[2]=1-y;setColor(rgb2hex(hsv2rgb(...HSV)));placeKnobs()});
dragOn($('#hue'),x=>{HSV[0]=x*359.9;drawSV();setColor(rgb2hex(hsv2rgb(...HSV)));placeKnobs()});
function seg(id,key,after){const el=$(id);const upd=()=>el.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===String(st[key])));upd();el.onclick=e=>{const b=e.target.closest('button');if(!b)return;st[key]=b.dataset.v;save();upd();after&&after()}}
seg('#mat','mat',()=>{buildBox();anim(box,[{transform:'scale(.9)',opacity:.3},{transform:'none',opacity:1}],{duration:600})});
function applyMode(){const h=new Date().getHours(),d=st.mode==='dark'||st.mode==='auto'&&(h<6||h>=18);app.classList.toggle('dark',d)}
seg('#mode','mode',applyMode);
function buildSealOpts(){const o=$('#seals');o.innerHTML='';[0,1,2,3,4,5,6,7,'box'].forEach(v=>{const b=document.createElement('button');b.classList.toggle('on',String(st.seal)===String(v));
  if(v==='box'){b.appendChild(tint('seal0',st.color,'g'))}else b.appendChild(IMG('seal'+v));b.onclick=()=>{st.seal=v;save();buildSealOpts();if(view==='stack')renderPile(false)};o.appendChild(b)})}
(function(){const o=$('#papers');[0,1,2,3,4].forEach(v=>{const b=document.createElement('button');b.appendChild(IMG('paper'+v));b.classList.toggle('on',st.paper===v);b.onclick=()=>{st.paper=v;save();o.querySelectorAll('button').forEach((x,i)=>x.classList.toggle('on',i===v))};o.appendChild(b)})})();
$('#name').value=st.name;$('#name').addEventListener('input',e=>{st.name=e.target.value.trim()||'MAKE AGAIN';save();refresh()});

/* ================= 启动 ================= */
(async function(){await Promise.all(Object.keys(A).map(k=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>{A[k]._img=i;r()};i.src=A[k].s})));
  applyMode();setColor(st.color);buildBox();buildFX($('#home'));buildFX($('#read'));petalsInit();buildSealOpts();renderRecent();
  anim(box,[{transform:'translateY(36px) scale(.92,.72)',opacity:0},{transform:'translateY(-10px) scale(.98,1.04)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:980,easing:'cubic-bezier(.3,1.1,.4,1)'});
  const o=$('#orb');if(o)anim(o,[{transform:'translateY(-200px) scale(.5)',opacity:0},{transform:'translateY(5px) scale(1.1,.88)',opacity:1,offset:.72},{transform:'none',opacity:1}],{duration:1000,delay:560,easing:'cubic-bezier(.35,.9,.4,1)'}).then(()=>o.getAnimations().forEach(a=>{if(a.effect.getKeyframes().length>2)a.cancel()}));
})();

}
