(()=>{
'use strict';
const $=s=>document.querySelector(s),canvas=$('#game'),c=canvas.getContext('2d',{alpha:false});
const {radius:R,clamp,sector,zone,name,bars,hit}=Course;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const music=$('#music'),pauseBox=$('#pauseBox'),keys=new Set();
const blue='#54dcff',pink='#ff3769',tau=Math.PI*2;
function read(key){try{return Math.max(0,parseInt(localStorage.getItem(key),10)||0)}catch{return 0}}
function write(k,v){try{localStorage.setItem(k,String(v))}catch{}}
let best=read('blueDotRunBest'),unlocked=read('blueDotSector'),legacy=read('blueDotBestScore');
let mode='title',map=Course.map(0),seed=0,x=200,target=200,y=0,t=0,age=0,score=0,bonus=0,locks=0,reason='';
let practice=false,shield=false,grace=0,pace=1,paceTime=0,particle=[],trail=[],rooms=map.near(0),flash=0;
let owner=null,lastX=0,scale,W,H,center,py,backdrop,track,prev=0,carry=0,toast=0,deadAt=0,recordAtStart=0;
const sy=wy=>py+y-wy;
function currentSpeed(){
  const room=map.get(y);
  const puzzle=room.gate?.puzzle;
  if(puzzle&&!room.gate.open&&!puzzle.failed){
    const row=puzzle.rows[puzzle.step];
    const start=puzzle.rows[puzzle.step-1]?.y??room.at;
    return (row.y-start)/row.seconds;
  }
  const speed=Math.min(246,184+zone(y)*11+(y%sector)/235);
  return Math.min(267,speed*pace);
}
function puzzleHint(){
  const gate=map.get(y).gate;
  if(!gate||gate.open||y>=gate.y)return '';
  if(!gate.puzzle)return 'Collect the key';
  const {rows,rule,step,failed}=gate.puzzle;
  if(failed)return 'Gate locked';
  if(!rule)return 'Match in order   '+rows.map((r,i)=>i<step?'✓':r.clue).join('   ');
  return (step+1)+' / '+rows.length+'     '+rows[step].clue;
}
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
  if(!w||!h)return;
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  scale=Math.min(w/400,h/610);
  W=w/scale;H=h/scale;center=(W-400)/2;py=H*.657;
  c.setTransform(dpr*scale,0,0,dpr*scale,dpr*scale*center,0);
  backdrop=c.createLinearGradient(200-W*.5,0,200+W*.5,H);
  for(const [v,color] of [[0,'#260e31'],[.47,'#811344'],[1,'#2a0d39']])backdrop.addColorStop(v,color);
  track=c.createLinearGradient(0,0,0,H);
  track.addColorStop(0,'#100d33');track.addColorStop(.65,'#14274a');track.addColorStop(1,'#0b1030');
  rooms=map.near(y,py+260);
}
function circle(a,b,r,fill,stroke,width=1){
  c.beginPath();c.arc(a,b,r,0,tau);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function line(x1,y1,x2,y2,col,w){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function poly(coords,color,stroke,width=1){
  c.beginPath();coords.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();
  if(color){c.fillStyle=color;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function burst(a,b,col,n=10){
  if(reduced)return;
  for(let i=0;i<n;i++){
    const ang=tau*(i+Math.random())/n,speed=40+Math.random()*125;
    particle.push({x:a,y:b,dx:speed*Math.cos(ang),dy:speed*Math.sin(ang),life:.32+Math.random()*.25,col});
  }
}
function message(text,duration=1.1){
  $('#message').textContent=text;toast=duration;
}
function hud(){
  const n=zone(y);
  const values={'#points':score.toLocaleString(),'#chain':locks+(locks===1?' gate':' gates'),'#sector':(n+1)+' · '+name(n),
    '#status':[practice?'Practice':'',shield?'Shield':grace>0?'Protected':'',paceTime>0?(pace>1?'Rush':'Slow motion'):''].filter(Boolean).join(' · ')};
  values['#puzzle']=puzzleHint();
  for(const k in values){const el=$(k);if(el.textContent!==values[k])el.textContent=values[k]}
  $('#meter i').style.transform='scaleX('+(y%sector/sector)+')';
}
function record(){
  $('#record').textContent='Best '+best.toLocaleString()+' pts'+(legacy?'  ·  Classic '+legacy:'');
  $('#practice').hidden=!unlocked;
  $('#practice').textContent='Practice · '+name(unlocked);
}
function clearInput(){owner=null;keys.clear();target=x}
function begin(training=false){
  if(Arcade.paused||pauseBox.open||mode==='crash')return;
  practice=training;recordAtStart=best;
  seed=Math.floor(Math.random()*0xffffff);map=Course.map(seed);
  y=training?unlocked*sector:0;
  startAt=y;
  rooms=map.near(y,py+260);
  x=200;clearInput();
  reason='';locks=bonus=score=flash=grace=t=paceTime=carry=age=0;
  pace=1;shield=false;trail=[];particle=[];mode='ready';
  $('#menu').hidden=true;$('#hud').hidden=false;
  message('Drag to start',Infinity);hud();
  music.currentTime=0;music.volume=.6;
  Arcade.play('glass',3);
}
function run(){
  if(mode!=='ready')return;
  mode='run';message('',0);prev=performance.now();carry=0;
  music.play().catch(()=>{});
}
function pause(){
  if(!['run','ready'].includes(mode)||Arcade.paused)return;
  clearInput();mode='pause';music.pause();pauseBox.showModal();
}
function resume(){
  if(mode!=='pause')return;
  pauseBox.close();mode='ready';message('Drag to resume',Infinity);
}
// The shared arcade menu also listens for Escape. Avoid two open dialogs.
pauseBox.addEventListener('keydown',e=>{if(e.code==='KeyP')resume()});
$('#resume').onclick=resume;
pauseBox.oncancel=e=>{e.preventDefault();resume()};
$('#restart').onclick=()=>{pauseBox.close();begin(practice)};
$('#pause').onclick=pause;
$('#start').onclick=()=>begin();
$('#practice').onclick=()=>begin(true);
function saveScore(){
  if(!practice&&score>best){best=score;write('blueDotRunBest',best)}
}
function damage(locked=false){
  if((!locked&&grace>0)||mode!=='run')return;
  if(locked)reason=map.get(y).kind==='cipher'?'Code missed':'Key missed';
  if(!locked&&shield){
    shield=false;grace=1.25;burst(x,y,blue,24);message('Shield saved you');Arcade.play('wood',2);
    const safe=map.sample(y).route;
    x=target=safe;trail=[];return;
  }
  mode='crash';clearInput();flash=.35;deadAt=age;
  burst(x,y,'#b8f9ff',25);burst(x,y,pink,17);music.pause();
  saveScore();Arcade.play('loss',0,.2);message('',0);
}
function results(){
  mode='over';$('#hud').hidden=true;$('#menu').hidden=false;
  $('#kicker').textContent=reason||(practice?'Practice':score>recordAtStart?'New best':'Run over');
  $('h1').textContent=score.toLocaleString();
  $('#hint').textContent=name(zone(y))+'  ·  '+locks+(locks===1?' gate':' gates')+'  ·  '+Math.floor((y-startAt)/10)+' m';
  $('#start').textContent=practice?'New run':'Retry';record();
}
function openGate(gate){
  gate.open=true;locks++;bonus+=100;
  message('Unlocked  +100',.7);
  Arcade.play('win',0,.13);
  for(let i=-2;i<=2;i++)burst(gate.x+i*50,gate.y,blue,6);
}
function solve(gate){
  const puzzle=gate.puzzle;
  if(puzzle.failed||gate.open)return;
  const row=puzzle.rows[puzzle.step];
  if(y<row.y)return;
  const chosen=row.choices.find(o=>Math.abs(x-o.x)<=31);
  for(const o of row.choices)o.used=true;
  if(!chosen||chosen.value!==row.answer){
    puzzle.failed=true;
    Arcade.play('wood',1);message(chosen?'Wrong orb':'Missed orb',.65);
    return;
  }
  burst(chosen.x,chosen.y,blue,14);bonus+=25;
  Arcade.play('bell',3+puzzle.step*2,.18);
  if(++puzzle.step===puzzle.rows.length)openGate(gate);
}
function collect(o){
  o.used=true;
  burst(o.x,o.y,blue,18);
  Arcade.play('bell',7,.18);
  if(o.type==='shield'){bonus+=shield?50:10;message(shield?'+50':'Shield ready');shield=true}
  if(o.type==='key')openGate(o.gate);
  if(o.type==='slow'||o.type==='rush'){
    pace=o.type==='slow'?.58:1.22;paceTime=o.type==='slow'?2.8:1.65;
    if(o.type==='rush')bonus+=100;
    message(o.type==='slow'?'Time slowed':'Rush  +100',.7);
  }
}
function step(dt){
  age+=dt;
  if(mode==='ready'||mode==='title'||mode==='over')return;
  if(Number.isFinite(toast)&&toast>0&&(toast-=dt)<=0)message('',0);
  flash=Math.max(0,flash-dt);
  for(const p of particle){p.x+=p.dx*dt;p.y+=p.dy*dt;p.life-=dt}
  if(particle.length)particle=particle.filter(p=>p.life>0);
  if(mode==='crash'&&age-deadAt>.46)results();
  if(mode!=='run')return;
  t+=dt*Math.min(1,pace);
  if(paceTime>0&&(paceTime-=dt)<=0)pace=1;
  grace=Math.max(0,grace-dt);
  const dir=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
  if(dir)target=clamp(x+dir*438*dt,R,400-R);
  const dx=dir?target-x:clamp((target-x)*(1-Math.exp(-42*dt)),-690*dt,690*dt);
  const oldZone=zone(y);
  x+=dx;y+=currentSpeed()*dt;
  const gate=map.get(y).gate;
  if(gate?.puzzle)solve(gate);
  if(zone(y)!==oldZone){
    const n=zone(y);
    if(!practice&&n>unlocked){unlocked=n;write('blueDotSector',n)}
    bonus+=100;message(name(n)+'  +100');Arcade.play('win',0,.1);
  }
  if(rooms.at(-1).at+Course.length<y+py+180)rooms=map.near(y,py+260);
  // Sample the actual disk from top to bottom, including the sloped edges.
  if(!grace){
    for(let off=-9;off<=9;off+=3){
      const point=map.sample(y+off);
      if(Math.abs(x-point.x)+Math.sqrt(81-off*off)>point.w+.5){damage();return}
    }
  }
  for(const room of rooms){
    if(room.at>y+180||room.at+Course.length<y-180)continue;
    for(const o of room.items){
      if(o.used||Math.abs(y-o.y)>165)continue;
      if(o.r){
        if((!grace||o.type==='lock')&&bars(o,t).some(b=>hit(x,y,b))){damage(o.type==='lock');return}
      }else if(o.type!=='choice'&&Math.hypot(x-o.x,y-o.y)<26)collect(o);
    }
  }
  score=Math.floor((y-startAt)/10)+bonus;
  if(zone(y)!==oldZone)saveScore();
  if(!trail.length||y-trail.at(-1).y>=2)trail.push({x,y});
  while(trail.length&&y-trail[0].y>88)trail.shift();
}
let startAt=0;
canvas.onpointerdown=e=>{
  if(Arcade.paused||owner!==null||e.button!==0||!['ready','run'].includes(mode))return;
  owner=e.pointerId;lastX=e.clientX;target=x;canvas.setPointerCapture(owner);run();
};
canvas.onpointermove=e=>{
  if(e.pointerId!==owner||mode!=='run')return;
  target=clamp(target+(e.clientX-lastX)*1.18/scale,R,400-R);lastX=e.clientX;
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(e.pointerId!==owner)return;
  owner=null;if(e.type==='pointercancel')pause();
};
addEventListener('keydown',e=>{
  if(mode==='pause'&&['KeyP','Escape'].includes(e.code))return;
  if(e.target.closest?.('button,a,dialog')&&['Enter','Space'].includes(e.code))return;
  if(Arcade.paused||pauseBox.open)return;
  if(['ArrowLeft','ArrowRight','KeyA','KeyD','Space','Enter'].includes(e.code)){
    e.preventDefault();if(e.repeat)return;
    if(mode==='title'||mode==='over')begin();
    if(mode==='ready')run();
    keys.add(e.code);
  }
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('arcadepause',()=>{clearInput();saveScore()});
addEventListener('arcaderesume',()=>{carry=0;prev=performance.now();if(mode==='run'){mode='ready';music.pause();message('Drag to resume',Infinity)}});
addEventListener('blur',()=>{if(!document.hidden)pause()});
addEventListener('pagehide',saveScore);
addEventListener('resize',resize);

function background(){
  const left=-center;
  c.fillStyle=backdrop;c.fillRect(left-1,-1,W+2,H+2);
  c.lineWidth=1.4;c.strokeStyle='#ff59932a';c.beginPath();
  for(let b=-W+(y*.4)%38;b<H+38;b+=38){c.moveTo(left,b);c.lineTo(left+W,b+W)}
  c.stroke();
  // Offset chevrons, panel seams and faint contour lines move behind the road.
  for(let i=0;i<42;i++){
    const px=left+((i*179.6)%W),b=(i*43+y*.24)%(H+30)-15;
    c.fillStyle=i%3?'#ff6b9f26':'#ffbdd039';c.fillRect(px,b,3,3);
  }
  const points=[],lo=Math.floor((y+py-H-20)/5)*5;
  for(let a=lo;a<=y+py+24;a+=5)points.push({...map.sample(a),b:sy(a)});
  function boundary(side,offset){
    c.beginPath();for(const p of points)c.lineTo(p.x+side*(p.w+offset),p.b);c.stroke();
  }
  for(const side of [-1,1]){
    c.strokeStyle='#ff6d9d30';c.lineWidth=1.4;boundary(side,20);boundary(side,26);
    c.strokeStyle='#ff86ac35';c.setLineDash([12,22]);boundary(side,39);c.setLineDash([]);
  }
  c.beginPath();for(const p of points)c.lineTo(p.x-p.w,p.b);
  for(let i=points.length-1;i>=0;i--){const p=points[i];c.lineTo(p.x+p.w,p.b)}
  c.closePath();c.lineJoin='round';
  c.lineWidth=16;c.strokeStyle='#ff256f34';c.stroke();
  c.lineWidth=10;c.strokeStyle='#ff2370a8';c.stroke();
  c.lineWidth=4;c.strokeStyle='#ff93ae';c.stroke();c.fillStyle=track;c.fill();
  c.save();c.clip();
  c.fillStyle='#80baff2b';
  for(let a=0;a<=400;a+=32)for(let b=y%32;b<H;b+=32)c.fillRect(a,b,2,2);
  c.lineWidth=1.6;c.strokeStyle='#7fc6ff43';c.beginPath();c.setLineDash([4,11]);c.lineDashOffset=lo%15;
  for(const p of points)c.lineTo(p.x,p.b);c.stroke();c.setLineDash([]);
  for(const room of rooms){
    const at=room.at,b=sy(at);
    if(at>0&&at%sector===0){
      const color=['#5eaaff','#58ffd2','#db9cff','#ffd277','#97fff7','#bdacff'][zone(at)%6];
      c.fillStyle=color+'28';c.fillRect(0,b-40,400,60);
      for(let j=0;j<22;j++)c.fillRect(90+10*j,b+(j%2)*9,10,9);
      c.font='900 16px system-ui';c.fillStyle=color;c.textAlign='center';c.fillText(name(zone(at)).toUpperCase(),200,b-12);
    }
    for(let j=0;j<8;j++){
      const wy=at+35+79*j,p=room.sample(wy);
      const a=p.x+(j%2?1:-1)*(p.w-14);
      c.save();c.translate(a,sy(wy));c.rotate(j*2+room.index+age*(reduced?0:.2));
      c.fillStyle='#78b4ff36';c.fillRect(-4,-4,8,8);c.restore();
    }
  }
  c.restore();
}
function obstacle(o){
  const b=sy(o.y);
  if(o.open){
    for(const sign of [-1,1])circle(o.x+sign*o.half,b,6,'#2187ff','#b3ffff',2);
    return;
  }
  c.lineCap='round';
  for(const [x1,y1,x2,y2,r] of bars(o,t)){
    const a=sy(y1),d=sy(y2);
    if(x1===x2&&a===d){
      circle(x1,a,r+4,'#ff1c5238');circle(x1,a,r,'#eb1748','#ff9fb2',2);
      circle(x1,a,r*.69,'#810e3a','#ff5375',1.5);
      c.save();c.translate(x1,a);c.rotate(reduced?0:t*.7);
      for(let i=0;i<4;i++){c.rotate(Math.PI/2);line(0,-r*.94,0,-r*.68,'#ffe2df',2.4)}
      c.restore();
      if(o.type==='pin'){
        line(x1-4,a-4,x1+4,a+4,'#ff91a9',2.5);line(x1-4,a+4,x1+4,a-4,'#ff91a9',2.5);
      }else circle(x1,a,4,'#ff8293');
    }else{
      line(x1,a,x2,d,'#f02b583e',2*r+8);line(x1,a,x2,d,'#ff8ba7',2*r+1);
      line(x1,a,x2,d,'#ea154d',2*r-3);line(x1,a,x2,d,'#860f3b',Math.max(3,2*r-10));
      c.setLineDash([4,9]);line(x1,a,x2,d,'#ff709466',3);c.setLineDash([]);
      circle(x1,a,4,'#ffabc0');circle(x2,d,4,'#ffabc0');
    }
  }
  if(o.type==='lock'){
    circle(o.x,b,15,'#680e33','#ff84a2',2);circle(o.x,b-2,3,'#fff');line(o.x,b,o.x,b+5,'white',3);
  }
  if(o.type==='island'){
    c.fillStyle='#ff8099';c.textAlign='center';c.font='bold 32px system-ui';c.fillText('‹  ›',o.x,b+9);
  }
  c.lineCap='butt';
}
function pickup(o){

  const a=o.x,b=sy(o.y),pulse=reduced?0:Math.sin(4*age+o.y);
  if(o.type==='choice'){
    const puzzle=map.get(o.y).gate.puzzle;
    const active=puzzle.rows[puzzle.step]?.y===o.y&&!puzzle.failed;
    if(a<200){
      c.save();c.textAlign='center';c.textBaseline='middle';
      c.font='800 18px system-ui';c.fillStyle=active?'#fff5ac':'#98bedf';
      c.fillText(puzzle.rule?o.clue:'Match '+o.clue,200,b-40,210);
      c.restore();
    }
    if(active)circle(a,b,26,null,'#fff5ac',2);
    circle(a,b,26,'#2798ff32');circle(a,b,19,'#1261d6','#a6f8ff',2);
    c.save();c.textAlign='center';c.textBaseline='middle';c.font='900 21px system-ui';
    c.fillStyle='white';c.fillText(o.value,a,b);c.restore();return;
  }
  circle(a,b,21+pulse*2,'#2494ff2a','#65caff66',1.5);
  circle(a,b,15,'#1161c5','#eeffff',2);
  c.lineCap='round';
  if(o.type==='shield'){
    poly([[a,b-8],[a+7,b-5],[a+6,b+3],[a,b+9],[a-6,b+3],[a-7,b-5]],'#65dfff','#fff',1.6);
  }else if(o.type==='key'){
    circle(a-3,b-3,4,null,'white',2.5);line(a,b,a+6,b+6,'white',2.5);line(a+4,b+4,a+7,b+1,'white',2.5);
  }else if(o.type==='slow'){
    circle(a,b,8,null,'white',2);line(a,b,a,b-4,'white',2);line(a,b,a+4,b+1,'white',2);
  }else for(let i=-1;i<2;i+=2){
    line(a-6,b+4*i+2,a,b+4*i-2,'white',2.5);line(a,b+4*i-2,a+6,b+4*i+2,'white',2.5);
  }
  c.lineCap='butt';
}
function player(){
  const idle=mode==='title'||mode==='ready';
  if(mode==='crash'||mode==='over')return;
  if(idle){
    for(let i=0;i<16;i++)circle(x,py+60-i*3.65,1+i*.56,'#2798ff30');
    if(!reduced)circle(x,py,14+age*19%26,null,'rgba(87,210,255,'+(.52*(1-age*19%26/26))+')',1.7);
  }
  for(const point of trail){
    const amount=1-(y-point.y)/90;
    circle(point.x,sy(point.y),amount*9,'rgba(32,146,255,'+amount*.32+')');
  }
  const glow=c.createRadialGradient(x,py,2,x,py,30);
  glow.addColorStop(0,'#36bcffbc');glow.addColorStop(1,'#36bcff00');
  circle(x,py,30,glow);
  if(shield||grace>0)circle(x,py,17,'#5adaff26',shield?'white':'#80dcff',2);
  const dot=c.createRadialGradient(x-3,py-4,0,x,py,11);
  dot.addColorStop(0,'#cbfeff');dot.addColorStop(.28,'#308dff');dot.addColorStop(1,'#0464ec');
  circle(x,py,idle?12:R,dot,'#adfaff',2);
}
function draw(){
  background();
  for(const room of rooms)for(const o of room.items){
    if(o.used||sy(o.y)<-165||sy(o.y)>H+165)continue;
    if(o.r)obstacle(o);else pickup(o);
  }
  player();
  for(const p of particle){c.globalAlpha=clamp(p.life*3,0,1);circle(p.x,sy(p.y),2.4,p.col)}
  c.globalAlpha=1;
  if(flash&&!reduced){c.fillStyle='rgba(255,35,95,'+flash*.45+')';c.fillRect(-center,0,W,H)}
}
function frame(now){
  const dt=clamp((now-prev)/1000,0,.075);prev=now;
  if(!Arcade.paused&&mode!=='pause'){
    carry+=dt;
    while(carry>=1/120){step(1/120);carry-=1/120}
    draw();if(mode==='run')hud();
  }
  requestAnimationFrame(frame);
}
resize();record();requestAnimationFrame(frame);
})();
