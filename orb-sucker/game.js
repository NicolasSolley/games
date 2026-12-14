(()=>{
'use strict';
const $=s=>document.querySelector(s), canvas=$('#sea'), c=canvas.getContext('2d');
const {sin,cos,hypot,random,PI}=Math, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const bestKey='orb-sucker-best-level', scoreKey='orb-sucker-best-score';
function read(k){try{return Number(localStorage.getItem(k))||0}catch{return 0}}
let best=Math.max(1,read(bestKey)),record=read(scoreKey);
function save(){
  const oldBest=best,oldRecord=record;
  best=Math.max(best,level);record=Math.max(record,score);
  try{if(best>oldBest)localStorage.setItem(bestKey,best);if(record>oldRecord)localStorage.setItem(scoreKey,record)}catch{}
  $('#record').textContent='Best level '+best+'  ·  '+record.toLocaleString()+' pts';
}
let mapId=0;
let W,H,unit,top,bottom,mode='title',time=0,level=1,score=0,hearts=3,left=0;
let orbs=[],fx=[],rings=[],rewards=[],owner=null,chain=0,hold=0,wait=0,notice=0,hit=0;
const p={x:0,y:0,tx:0,ty:0},keys=new Set();
function size(){
  const w=W,h=H,d=Math.min(devicePixelRatio||1,2);
  W=canvas.clientWidth;H=canvas.clientHeight;
  canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);c.setTransform(d,0,0,d,0,0);
  top=parseFloat(getComputedStyle($('header')).top)+53;bottom=H-18;
  Maps.load(mapId,W,H);
  unit=clamp(Math.min(W/390,H/600),.73,1.55);
  for(const o of [...orbs,p]){
    o.x=w?o.x*W/w:W/2;o.y=h?o.y*H/h:H/2;
  }
  p.tx=p.x;p.ty=p.y;fx=[];rings=[];
}
size();addEventListener('resize',size);
const minHold=.3;
function multiplier(){return Math.max(1,chain)}
// The original hold display shows the next catch's multiplier, starting
// at ×2 after the first pearl. Score the current catch with multiplier().
function showMultiplier(){
  const wrap=$('#multiplier-wrap');
  if(owner===null||!chain){
    wrap.style.opacity='0';
    wrap.setAttribute('aria-hidden','true');
    return;
  }
  const badge=$('#multiplier'),m=chain+1;
  const color=m>=10?'#ff7a1a':m>=7?'#ff2fae':m>=4?'#ffd23f':'#2ee6ff';
  badge.textContent='×'+m;
  badge.style.color=color;
  badge.style.textShadow='0 0 22px '+color+', 0 3px 10px rgba(0,0,0,.65)';
  wrap.style.opacity='1';
  wrap.setAttribute('aria-hidden','false');
  const rest=1+Math.min(.35,(m-2)*.035);
  badge.style.transform='scale('+rest+')';
  if(!reduced && badge.animate){
    badge.animate([{transform:'scale('+(rest*1.5)+')'},{transform:'scale('+rest+')'}],
      {duration:230,easing:'cubic-bezier(.2,2.2,.4,1)'});
  }
}
let shownHearts=-1;
function hud(){
  $('#level').textContent='LEVEL '+level;
  $('#score').textContent=score.toLocaleString();
  $('#left b').textContent=left;
  $('#left').setAttribute('aria-label',left+' pearls left');
  if(shownHearts===hearts)return;
  shownHearts=hearts;
  $('#hearts').innerHTML='♥'.repeat(hearts)+'<span>'+'♥'.repeat(3-hearts)+'</span>';
  $('#hearts').setAttribute('aria-label',hearts+' hearts remaining');
}
function say(text,duration){$('#notice').textContent=text;notice=duration}
function radius(){return unit*(74+65*(1-Math.exp(-hold*1.32)))}
function changeMap(id){
  mapId=id;
  canvas.dataset.map=id;
  Maps.load(id,W,H);
  if(id===1)Classic.init();
}
function seed(){
  changeMap((level-1)%Maps.names.length);
  mode='play';chain=0;wait=0;hold=0;orbs=[];hit=0;
  left=Math.min(34,12+4*(level-1));
  const reds=Math.min(9,level+2);
  for(let i=0;i<left+reds;i++){
    let x,y,safest=-Infinity,bx,by;
    for(let j=0;j<100;j++){
      x=26*unit+random()*(W-52*unit);y=top+25*unit+random()*(bottom-top-50*unit);
      // Forest lanes and cove rings spread out into the open water after spawn.
      if(j<35&&mapId===2)x=W*(.16+.34*(i%3))+sin(y/H*7)*W*.06+(random()-.5)*W*.08;
      if(j<35&&mapId===3){
        const angle=i*2.4+j*.32,ring=i%2?.28:.42;
        x=W*(.5+cos(angle)*ring);y=top+(bottom-top)*(.5+sin(angle)*ring);
      }
      let gap=i<reds?hypot(x-p.x,y-p.y)-42*unit:Infinity;
      for(const o of orbs)gap=Math.min(gap,hypot(x-o.x,y-o.y));
      if(gap>safest){safest=gap;bx=x;by=y}
      if(gap>unit*(j<60?61:39))break;
    }
    const red=i<reds,a=random()*2*PI, v=red?60:38;
    orbs.push({x:bx,y:by,vx:cos(a)*v,vy:sin(a)*v,red,k:red?5:i%5,seed:a,near:false,scatter:0});
  }
  save();hud();say(level===1?'Hold to pull  ·  Let go to blast':'Level '+level+'  ·  '+Maps.names[mapId],1.5);
}
function start(){
  $('#cover').hidden=true;$('header').hidden=false;
  level=1;score=0;hearts=3;fx=[];rings=[];rewards=[];
  seed();Arcade.play('glass',2);
}
$('#start').onclick=start;save();addEventListener('pagehide',save);
// A filtered swell follows the hold. Each release has its own short tail.
let wind;
function sound(start,end,duration,gain,kind='sine'){
  try{
    const a=Arcade.context(),o=a.createOscillator(),g=a.createGain(),t=a.currentTime;
    o.type=kind;o.frequency.setValueAtTime(start,t);
    o.frequency.exponentialRampToValueAtTime(end,t+duration);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.025);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g).connect(Arcade.bus);o.start(t);o.stop(t+duration+.02);
  }catch{}
}
function hum(on){
  if(mapId===1){if(on)Classic.vacStart();else Classic.vacStop();return}
  if(wind){wind.stop();wind=null}
  if(!on)return;
  try{
    const a=Arcade.context(),o=a.createOscillator(),g=a.createGain(),t=a.currentTime;
    o.frequency.setValueAtTime(63,t);o.frequency.exponentialRampToValueAtTime(168,t+1.6);
    g.gain.value=0;g.gain.setTargetAtTime(.075,t,.08);o.connect(g).connect(Arcade.bus);o.start();
    wind={stop(){g.gain.setTargetAtTime(0,a.currentTime,.018);o.stop(a.currentTime+.09)}};
  }catch{}
}
function spark(x,y,color,n){
  for(let i=0;i<(reduced?3:n);i++){
    const a=random()*PI*2,v=40+random()*220;
    fx.push({x,y,vx:v*cos(a),vy:v*sin(a),life:.35+random()*.36,color});
  }
}
function begin(id,x,y){
  if(mode!=='play'||owner!==null||wait>0||Arcade.paused)return;
  owner=id;hold=0;chain=0;p.x=p.tx=x;p.y=p.ty=y;hum(true);say('',0);
  if(!checkContact())showMultiplier();
}
function end(blast=false){
  if(owner===null)return;
  owner=null;hum(false);
  if(blast && hold>=minHold){
    const r=radius();let saves=0;
    for(const o of orbs){
      let x=o.x-p.x,y=o.y-p.y,d=hypot(x,y);
      if(d>r+12*unit)continue;
      if(o.red && d<=37*unit)saves++;
      const speed=480+Math.max(0,1-d/r)*370;
      const a=d<1?random()*PI*2:Math.atan2(y,x);
      o.vx=speed*cos(a);o.vy=speed*sin(a);o.scatter=.65;
    }
    if(saves){score+=100*saves;say('Close call  +'+100*saves,.74);hud()}
    rings.push({x:p.x,y:p.y,r,color:'#b7fdff',life:1});
    spark(p.x,p.y,'#bafaff',21);if(mapId===1)Classic.exhale(1.15);else sound(260,44,.28,.2,'triangle');
  }
  orbs.forEach(o=>o.near=false);hold=0;chain=0;showMultiplier();save();
}
canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  begin(e.pointerId,e.clientX,e.clientY);
  if(owner===e.pointerId)canvas.setPointerCapture(owner);
};
canvas.onpointermove=e=>{if(owner===e.pointerId){p.tx=e.clientX;p.ty=e.clientY}};
canvas.onpointerup=e=>{if(owner===e.pointerId)end(true)};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(owner===e.pointerId)end()};
for(const name of ['arcadepause','blur'])addEventListener(name,()=>{keys.clear();end()});
addEventListener('keydown',e=>{
  if(e.target.closest('button')&&e.code==='Space')return;
  if(e.code==='Space'||e.code.startsWith('Arrow')){
    e.preventDefault();keys.add(e.code);
    if(e.code==='Space'&&!e.repeat){
      if(mode==='title'||mode==='over')start();
      else begin('key',p.x,p.y);
    }
  }
});
addEventListener('keyup',e=>{keys.delete(e.code);if(owner==='key'&&e.code==='Space')end(true)});
function absorb(o){
  o.gone=true;left--;chain++;
  const points=10*multiplier();
  showMultiplier();
  score+=points;hud();
  if(!reduced){
    // Combine rapid catches instead of covering the player's next target.
    const prev=rewards.at(-1);
    if(prev && time-prev.t<.17){
      prev.points+=points;prev.t=time;
    }else rewards.push({x:o.x,y:o.y,t:time,points});
  }
  spark(o.x,o.y,Reef.shades[o.k][0],13);
  if(mapId===1)Classic.pop(chain);
  else{
    sound(315+chain*28,650+multiplier()*78,.12,.08);
    Arcade.play('glass',Math.min(10,chain-1),.14);
  }
  if(!left){
    end();mode='clear';wait=1.12;const heal=hearts<3;
    hearts=Math.min(3,hearts+1);hud();
    say((heal?'+1 ♥':'Clear!')+'  ·  Next up — '+Maps.names[level%Maps.names.length],1.12);
    if(mapId===1)Classic.win();else Arcade.play('win');
    spark(p.x,p.y,'#fffca0',44);
  }
}
// Sweep the center against each moving spike so fast drags cannot skip a hit.
const contactRadius=22;
function touches(x,y,dx=0,dy=0){
  const distance2=dx*dx+dy*dy;
  const t=distance2?clamp(-(x*dx+y*dy)/distance2,0,1):0;
  return hypot(x+t*dx,y+t*dy)<=contactRadius*unit;
}
function checkContact(){
  if(owner===null)return false;
  const spike=orbs.find(o=>o.red && touches(p.x-o.x,p.y-o.y));
  if(!spike)return false;
  damage(spike);
  orbs=orbs.filter(o=>!o.gone);
  return true;
}
function breakHeart(){
  const heart=$('#heartbreak'),haze=$('#haze');
  heart.style.left=clamp(p.x,38,W-38)+'px';
  heart.style.top=clamp(p.y-16*unit,top+78,bottom)+'px';
  heart.classList.remove('show');haze.classList.remove('show');
  void heart.offsetWidth;
  heart.classList.add('show');haze.classList.add('show');
}
function damage(o){
  o.gone=true;hearts--;hit=.42;wait=.7;end();hud();
  spark(o.x,o.y,'#ff5166',34);
  if(mapId===1){Classic.redHit();Classic.bubblePop()}
  else sound(165,36,.4,.2,'triangle');
  say('',0);breakHeart();
  if(!hearts){mode='lost';if(mapId===1)Classic.lose();else Arcade.play('loss')}
}
function update(dt){
  time+=dt;hit=Math.max(0,hit-dt);wait=Math.max(0,wait-dt);
  if(notice>0 && (notice-=dt)<=0)say('',0);
  for(const f of fx){f.x+=f.vx*dt*unit;f.y+=f.vy*dt*unit;f.vy-=120*dt;f.life-=dt}
  fx=fx.filter(f=>f.life>0);
  for(const ring of rings)ring.life-=dt*2;
  rings=rings.filter(r=>r.life>0);
  if(mode==='clear'&&!wait){level++;seed()}
  if(mode==='lost'&&!wait){
    mode='over';changeMap(0);save();$('header').hidden=true;$('#cover').hidden=false;
    $('h1').innerHTML='POP<span>GAME OVER</span>';
    $('#instructions').textContent='Level '+level+'  ·  '+score.toLocaleString()+' points';
    $('#start').textContent='Play again';
  }
  if(mode!=='play')return;
  if(owner===null||owner==='key'){
    const dx=keys.has('ArrowRight')-keys.has('ArrowLeft'),dy=keys.has('ArrowDown')-keys.has('ArrowUp');
    if(dx||dy){
      p.tx=clamp(p.tx+dx*dt*unit*365,0,W);p.ty=clamp(p.ty+dy*dt*unit*365,top,bottom);
    }
  }
  const oldX=p.x,oldY=p.y,follow=1-Math.exp(-dt*28);
  p.x+=(p.tx-p.x)*follow;p.y+=(p.ty-p.y)*follow;
  const active=owner!==null;
  if(active)hold+=dt;
  const R=radius();
  for(const o of orbs){
    const dx=p.x-o.x,dy=p.y-o.y,d=Math.max(.1,hypot(dx,dy)),dist=d/unit;
    const pull=active&&hold>=minHold&&d<R;
    o.scatter=Math.max(0,o.scatter-dt);
    if(pull){
      const force=(o.red?520:870)*(1.85-d/R);
      const drag=Math.exp(-dt*3.6);
      o.vx=o.vx*drag+dt*force*(dx-.24*dy)/d;
      o.vy=o.vy*drag+dt*force*(dy+.24*dx)/d;
      if(!o.red&&dist<24){absorb(o);if(!left)break;continue}
    }else if(o.scatter>0){
      o.vx*=Math.exp(-dt*2.3);o.vy*=Math.exp(-dt*2.3);
    }else{
      const speed=hypot(o.vx,o.vy)||1;
      const target=o.red?59+Math.min(82,level*6):38;
      const k=1+(target/speed-1)*(1-Math.exp(-dt*2.7));
      o.vx=o.vx*k+sin(time+o.seed)*dt*15;o.vy=o.vy*k+cos(.8*time+o.seed)*dt*15;
    }
    const mx=o.vx*dt*unit,my=o.vy*dt*unit;
    if(o.red && active){
      if(touches(oldX-o.x,oldY-o.y,p.x-oldX-mx,p.y-oldY-my)){
        damage(o);
        break;
      }
      const near=dist<46;
      if(near && !o.near && mapId!==1)sound(520,235,.17,.06,'triangle');
      o.near=near;
    }
    if(!pull&&!o.scatter){
      if(mapId===2)o.vy-=dt*21;
      if(mapId===3)o.vx+=dt*32*sin(o.y/H*6+time*.65);
    }
    o.x+=mx;o.y+=my;
  }
  orbs=orbs.filter(o=>!o.gone);
  // Split penetration and exchange only the closing normal velocity.
  for(let i=0;i<orbs.length;i++){
    const a=orbs[i];
    for(let j=i+1;j<orbs.length;j++){
      const b=orbs[j],x=b.x-a.x,y=b.y-a.y,min=unit*(32+(a.red+b.red)*5);
      if(x*x+y*y>=min*min)continue;
      const d=hypot(x,y)||.01,nx=x/d,ny=y/d,m=(min-d)*.5;
      const push=.91*Math.max(0,(a.vx-b.vx)*nx+(a.vy-b.vy)*ny);
      a.x-=nx*m;a.y-=ny*m;b.x+=nx*m;b.y+=ny*m;
      a.vx-=nx*push;a.vy-=ny*push;b.vx+=nx*push;b.vy+=ny*push;
    }
    const r=(a.red?22:16)*unit;
    if(a.x<r||a.x>W-r){a.x=clamp(a.x,r,W-r);a.vx=Math.abs(a.vx)*(a.x===r?1:-1)}
    if(a.y<top+r||a.y>bottom-r){a.y=clamp(a.y,top+r,bottom-r);a.vy=Math.abs(a.vy)*(a.y===top+r?1:-1)}
  }
  // Collision separation can also push a spike onto the center.
  checkContact();
}
function draw(){
  c.clearRect(0,0,W,H);
  const t=reduced?0:time;
  Maps.draw(c,mapId,W,H,t);
  if(mode==='title'||mode==='over'){
    const x=W/2,y=H*.485,r=Math.min(W*.245,H*.126);
    for(let i=0;i<7;i++){
      const a=2*PI*i/7+t*.34,k=[5,0,1,4,5,3,2][i];
      Reef.orb(c,{x:x+r*1.26*cos(a),y:y+r*1.08*sin(a),k,red:k===5,seed:i},r*(k===5?.242:.184),t);
    }
    return;
  }
  const active=owner!==null,alert=orbs.some(o=>o.near);
  if(active&&alert){
    c.save();c.strokeStyle='#ffc286';c.lineWidth=3;
    for(const o of orbs)if(o.near){
      const a=Math.atan2(o.y-p.y,o.x-p.x);
      c.beginPath();c.arc(p.x,p.y,radius()+5,a-.36,a+.36);c.stroke();
    }
    c.restore();
  }
  if(active){
    if(mapId===1){
      Maps.halo(c,p.x,p.y,radius(),t);
      Classic.vacUpdate(Math.min(1,hold/2),1+sin(time*3)*.06);
    }else Reef.current(c,p.x,p.y,radius()*Math.min(1,.55+hold*5),t,alert);
  }
  for(const o of orbs){
    if(o.scatter&&!reduced){
      for(let i=1;i<=4;i++)Reef.circle(c,o.x-o.vx*.014*i*unit,o.y-o.vy*.014*i*unit,(10-i*2)*unit,'#ffffff59');
    }
    (mapId===1?Maps.classicOrb:Reef.orb)(c,o,(o.red?17:16)*unit,t);
  }
  for(const r of rings){
    c.globalAlpha=r.life;Reef.circle(c,r.x,r.y,r.r*(1.45-r.life*.98),null,r.color,5*r.life);
  }
  for(const f of fx){
    c.globalAlpha=Math.min(1,f.life*3);
    Reef.circle(c,f.x,f.y,4*unit*f.life,f.color);
  }
  c.globalAlpha=1;
  rewards=rewards.filter(a=>time-a.t<.56);
  c.save();c.textAlign='center';c.lineWidth=3;c.strokeStyle='#092458';
  c.font='900 '+Math.round(16*unit)+'px system-ui';c.fillStyle='#fff5ae';
  for(const a of rewards){
    const age=time-a.t;
    c.globalAlpha=clamp((.56-age)*4,0,1);
    const x=clamp(a.x,30*unit,W-30*unit),y=Math.max(top+16,a.y-(32+age*80)*unit);
    c.strokeText('+'+a.points,x,y);c.fillText('+'+a.points,x,y);
  }
  c.restore();
  if(hit>0&&!reduced){c.fillStyle='rgba(255,40,60,'+hit*.6+')';c.fillRect(0,0,W,H)}
}
let last=performance.now(),carry=0;
function frame(now){
  const dt=clamp((now-last)/1000,0,.08);last=now;
  if(!Arcade.paused){
    carry+=dt;
    while(carry>=1/120){update(1/120);carry-=1/120}
    draw();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
