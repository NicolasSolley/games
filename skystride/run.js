(()=>{
'use strict';
const $=s=>document.querySelector(s),canvas=$('canvas'),c=canvas.getContext('2d'),menu=$('main'),hud=$('header'),tip=$('aside');
const {sin,cos,PI,min,max,abs}=Math,reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let w,h,u,sky,mode='menu',d=0,lane=0,x=0,jump=0,slide=0,coins=0,rows=[],bend=0,bank=0,best=0,elapsed=0,last=0,next=32,id=0,drag;
try{best=Number(localStorage.skystrideBest)||0}catch{}
$('#best').textContent=best?'BEST  '+best+' m':'';
function poly(fill,...pts){
  c.beginPath();for(const [a,b] of pts)c.lineTo(a,b);c.closePath();c.fillStyle=fill;c.fill();
}
function line(col,width,...pts){
  c.strokeStyle=col;c.lineWidth=width;c.beginPath();for(const [a,b] of pts)c.lineTo(a,b);c.stroke();
}
function disc(color,x,y,r){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
function resize(){
  w=innerWidth;h=innerHeight;u=min(w,h*.72);
  const ratio=min(devicePixelRatio,2);
  canvas.width=w*ratio;canvas.height=h*ratio;c.setTransform(ratio,0,0,ratio,0,0);
  sky=document.createElement('canvas');sky.width=canvas.width;sky.height=canvas.height;
  const g=sky.getContext('2d');g.scale(ratio,ratio);
  const grad=g.createLinearGradient(0,0,0,h);
  ['#262558','#8767bd','#ff8974','#ffce89','#99548b','#303672','#091739'].forEach((v,i)=>grad.addColorStop(i/6,v));
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  const sx=w*.63,sy=h*.32,r=u*.182;
  g.shadowColor='#ffe979';g.shadowBlur=50;g.fillStyle='#fff4bf';g.beginPath();g.arc(sx,sy,r,0,7);g.fill();g.shadowBlur=0;
  for(let i=0;i<55;i++){
    g.fillStyle='#ffebc329';g.fillRect(w*((i*.7143)%1),h*(.12+(i*.317%1)*.28),u*(.06+.24*abs(sin(i))),1+i%4);
  }
  for(let k=0;k<3;k++)for(let i=0;i<w/(u*.065);i++){
    const a=i*u*.065,b=h*(.43+k*.08)-(.07+.29*abs(a/w-.5))*h*abs(sin(i*65+k*112));
    g.fillStyle=['#c0728b','#754987','#383369'][k];g.fillRect(a,b,u*.068,h);
    g.fillRect(a+u*.02,b-u*.026,u*.03,u*.03);g.fillRect(a+u*.03,b-u*.09,1,u*.09);
    g.fillStyle='#ffd091';g.fillRect(a,b,2,h-b);
    for(let j=0;j<22;j++){g.fillStyle=j%4?'#ffbb9b59':'#ffd1a4';g.fillRect(a+4,b+j*9+6,u*.036,2)}
  }
}
resize();addEventListener('resize',resize);
const speed=()=>min(27,12+d*.009);
function populate(){
  while(next<d+155){
    const turn=id%6===5;
    const kind=turn?'turn':['block','jump','slide','block','jump','slide','block'][(id+Math.floor(id/6))%7];
    const side=turn?(Math.random()<.5?-1:1):id===0?0:Math.floor(Math.random()*3)-1;
    const open=side===0?1:0;
    rows.push({z:next,kind,side,open,double:kind==='block'&&id>7&&id%2===0});
    for(let j=1;j<=3;j++)rows.push({z:next+j*2,kind:'coin',side:kind==='block'?open:0});
    next+=max(turn||id%6===4?30:21,speed()*(turn||id%6===4?1.85:1.22));id++;
  }
}
function reset(){
  d=lane=x=jump=slide=coins=bank=bend=id=0;rows=[];next=32;populate();
}
reset();
function start(){
  reset();mode='run';menu.hidden=true;hud.hidden=false;tip.textContent='';Arcade.play('glass',3);
}
$('main button').onclick=start;
function lose(reason){
  mode='over';best=max(best,Math.floor(d));try{localStorage.skystrideBest=best}catch{}
  menu.hidden=false;hud.hidden=true;tip.textContent='';$('small').textContent=reason;
  $('h1').textContent=Math.floor(d)+' m';$('#best').textContent='BEST '+best+' m   ·   '+coins+' crystals';
  $('main button').textContent='RETRY ▶';Arcade.play('loss');
}
function action(dir){
  if(mode!=='run'||Arcade.paused)return;
  const turn=rows.find(o=>!o.done&&o.kind==='turn'&&o.z-d<speed()*1.45);
  if(dir==='up'){if(!jump){jump=.84;slide=0;Arcade.play('glass',2)}}
  else if(dir==='down'){jump=0;slide=.83}
  else if(turn){turn.input=dir;Arcade.play('bell',2)}
  else lane=max(-1,min(1,lane+dir));
}
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{
  if(!drag)return;
  const a=e.clientX-drag[0],b=e.clientY-drag[1];if(max(abs(a),abs(b))<min(29,u*.063))return;
  action(abs(a)>abs(b)?Math.sign(a):b<0?'up':'down');drag=null;
};
canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
addEventListener('keydown',e=>{
  if(e.repeat||Arcade.paused)return;
  const key={ArrowUp:'up',ArrowDown:'down',ArrowLeft:-1,ArrowRight:1,Space:'up'}[e.code];
  if(!key)return;e.preventDefault();
  if(mode!=='run'){if(e.code==='Space')start()}else action(key);
});
function step(dt){
  elapsed+=dt;if(mode!=='run')return;
  d+=dt*speed();x+=(lane-x)*(1-Math.exp(-17*dt));jump=max(0,jump-dt);slide=max(0,slide-dt);
  bank*=Math.exp(-4*dt);
  rows=rows.filter(o=>o.z>d-7);populate();
  let hint='';bend=0;
  for(const o of rows){
    if(o.done)continue;
    const z=o.z-d;
    if(o.kind==='turn'&&z<54)bend=o.side*(1-max(0,z)/54);
    if(z>0){
      if(z<speed()*1.45&&o.kind==='turn')hint=(o.side<0?'◀ TURN LEFT':'TURN RIGHT ▶')+(o.input===o.side?' ✓':'');
      if(z<speed()*.94&&o.kind==='jump')hint='↑ JUMP';
      if(z<speed()*.94&&o.kind==='slide')hint='↓ SLIDE';
      if(z<speed()*1.2&&o.kind==='block'&&o.z===32)hint='← DODGE →';
      continue;
    }
    o.done=true;
    if(o.kind==='coin'){if(abs(x-o.side)<.52){coins++;Arcade.play('glass',coins%6,.13)}continue}
    if(o.kind==='turn'){
      if(o.input!==o.side)return lose('MISSED TURN');
      bank=o.side;bend=0;lane=0;Arcade.play('win',1,.2);
    }
    if(o.kind==='block'&&(o.double?abs(x-o.open)>.54:abs(x-o.side)<.61))return lose('BLOCKED');
    if(o.kind==='jump'&&(jump<.1||jump>.78))return lose('JUMP THE BARRIER');
    if(o.kind==='slide'&&!slide)return lose('SLIDE UNDER');
  }
  tip.textContent=hint;
  hud.textContent=Math.floor(d)+' m  ·  ◆ '+coins;
}
// Perspective projection in track space, banked at signed turns.
function point(a,b,z){
  const q=8/(8+z),curve=bend*min(1,max(0,z/35))**2;
  return [w/2+u*((a-.46*x)*q*.143+curve*.37-x*.026),h*(.37+.423*q)-u*b*q*.148];
}
function box(a,b,z,width,height,depth,front,top,side){
  const l=a-width/2,r=a+width/2,y=b+height,f=z+depth;
  const A=point(l,b,z),B=point(r,b,z),C=point(r,y,z),D=point(l,y,z);
  if(a>0)poly(side,A,D,point(l,y,f),point(l,b,f));else poly(side,B,C,point(r,y,f),point(r,b,f));
  poly(top,D,C,point(r,y,f),point(l,y,f));poly(front,A,B,C,D);
}
function track(){
  for(let i=44;i>=-1;i--){
    const z=i*3-d%3,n=i+Math.floor(d/3),p=(a,b=0,f=0)=>point(a,b,z+f);
    for(const s of [-1,1]){
      if(n%3===0&&z>-3){
        const ht=1+4*abs(sin(n*4+s));
        box(s*5,-10,z,2.8,10+ht,6,'#232251','#a678ac','#403868');
        for(let j=0;j<10;j++)line(j%4?'#625384':'#ffd488',max(1,18/(8+z)),p(s*3.8,ht-j*.67),p(s*6.1,ht-j*.67));
        line('#64efff',2,p(s*3.7,ht),p(s*3.7,-6));
      }
    }
    poly(n%2?'#393957':'#363554',p(-3),p(3),p(3,0,3),p(-3,0,3));
    for(const s of [-1,1]){
      poly('#192442',p(s*2.65),p(s*3),p(s*3,0,3),p(s*2.65,0,3));
      line(n%3?'#63faff':'#ffbd57',max(1,38/(8+z)),p(s*2.8),p(s*2.8,0,3));
      line('#a9c9ff66',max(1,18/(8+z)),p(s*.86),p(s*.86,0,2));
      if(n%2===0)box(s*2.93,0,z,.14,.56,.24,'#74edf5','#fff','#2992c2');
    }
  }
}
function item(o){
  const z=o.z-d;if(z< -2||z>115||o.done&&o.kind==='coin')return;
  const q=8/(8+z),k=u*q*.143,a=o.side*1.72;
  const p=(x,y)=>point(x,y,z);
  if(o.kind==='coin'){
    const [X,Y]=p(a,.66+.08*sin(elapsed*5+z));
    c.save();c.translate(X,Y);c.scale(.42+.58*abs(cos(elapsed*4+o.z*.1)),1);
    poly('#ffb42f',[0,-k*.31],[k*.22,0],[0,k*.31],[-k*.22,0]);
    poly('#fffaa4',[0,-k*.31],[0,k*.15],[-k*.22,0]);c.restore();
  }else if(o.kind==='block'){
    for(const j of [-1,0,1])if(o.double?j!==o.open:j===o.side){
      const m=j*1.72;
      box(m,0,z,1.59,2.32,1.35,'#921644','#ff9677','#481536');
      for(let i=0;i<3;i++)line('#ff805e',k*.1,p(m-.7,.14+i*.71),p(m+.7,.74+i*.71));
      line('#ffded1',k*.06,p(m-.76,0),p(m-.76,2.31),p(m+.76,2.31),p(m+.76,0));
    }
  }else if(o.kind==='turn'){
    box(0,2.25,z,5.7,1.12,.18,'#182051','#8efaff','#005789');
    for(let j=-2;j<3;j++)line(o.input===o.side?'#71ffbb':'#ffdc54',k*.18,p(j-o.side*.2,2.44),p(j+o.side*.2,2.8),p(j-o.side*.2,3.17));
  }else{
    const y=o.kind==='jump'?0:1;
    box(0,y,z,5.63,.85,.45,'#e34b37','#ffdb7f','#9c1641');
    for(let i=-2;i<=2;i++)line('#fff5c6',k*.115,p(i-.34,y+(y?.67:.2)),p(i,y+(y?.2:.67)),p(i+.34,y+(y?.67:.2)));
    if(y)for(const s of [-1,1])box(s*2.7,0,z,.2,1,.24,'#f97949','#fff','#833');
  }
}
function runner(){
  const [X,Y]=point(x*1.72,0,0),r=u*.128;
  const phase=d*1.27,air=sin(PI*jump/.84);
  c.save();c.translate(X,Y);c.scale(r,r);
  c.fillStyle='#0a092877';c.beginPath();c.ellipse(0,0,.52,.13,0,0,7);c.fill();
  c.translate(0,-air*1.86);c.rotate((lane-x)*.2);
  if(slide){c.scale(1.1,.48);c.rotate(-.38)}
  c.lineCap='round';
  for(const s of [-1,1]){
    const swing=jump?s*.65:s*sin(phase);
    const knee=[s*.22,-.57+.21*swing],foot=[s*.24,-.1-.49*max(0,swing)];
    line('#121634',.26,[s*.13,-1.03],knee,foot);line('#44f4ed',.08,knee,[s*.24,knee[1]+.12]);
    line('#ff7744',.19,foot,[foot[0]+s*.08,foot[1]]);line('#fff',.056,[foot[0]-.08,foot[1]+.08],[foot[0]+.12,foot[1]+.08]);
    line('#161633',.23,[s*.29,-1.64],[s*.49,-1.31-.18*swing],[s*.46,-1.14-.38*swing]);
    disc('#f96731',s*.46,-1.14-.38*swing,.128);
  }
  poly('#f25423',[-.39,-1.73],[.39,-1.73],[.25,-.94],[-.25,-.94]);
  poly('#162448',[-.27,-1.64],[.27,-1.64],[.22,-1.04],[-.22,-1.04]);
  line('#73fff3',.069,[-.15,-1.35],[0,-1.5],[.15,-1.35]);
  poly('#ffbe35',[-.18,-1.8],[-.56,-1.72],[-1.01,-1.43+.12*sin(phase)],[-.45,-1.55],[.2,-1.68]);
  disc('#171832',0,-1.98,.345);disc('#485083',0,-2.05,.298);
  line('#8bfdf8',.076,[-.32,-2.01],[0,-1.97],[.32,-2.01]);
  line('#fff',.048,[-.22,-2.23],[-.09,-2.29],[.11,-2.29]);c.restore();
}
function frame(t){
  let dt=min(.07,(t-last)/1000);last=t;
  if(!Arcade.paused){
    while(dt>0){step(min(dt,1/120));dt-=1/120}
    c.save();if(!reduce&&bank){c.translate(w/2,h/2);c.rotate(bank*.08);c.scale(1.2,1.2);c.translate(-w/2,-h/2)}
    c.drawImage(sky,0,0,w,h);track();
    for(let i=rows.length-1;i>=0;i--)item(rows[i]);
    runner();c.restore();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
