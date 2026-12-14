(() => {
  'use strict';
  const $=q=>document.querySelector(q), canvas=$('canvas'), c=canvas.getContext('2d',{alpha:false});
  const menu=$('main'), start=$('#start'), run=$('#run'), call=$('#call');
  const {sin,cos,PI,abs,min,max,exp,floor}=Math, tau=PI*2;
  const clamp=(n,a,b)=>min(b,max(a,n));
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const paints=[
    ['Sunset',0,'#ff422c','#b71947','#ffbf33'],
    ['Lagoon',5,'#26fff7','#097ccb','#deff74'],
    ['Orchid',15,'#ff62ee','#7528dd','#ffce5c'],
    ['Gold rush',30,'#ffdc2e','#ed5a0b','#fffaca']
  ];
  let best=0,record=0,paint=0;
  try{
    const saved=JSON.parse(localStorage.getItem('wake.v1')||'{}');
    best=+saved.best||0;record=+saved.record||0;paint=+saved.paint||0;
    if(!paints[paint]||paints[paint][1]>record)paint=0;
  }catch{}
  function save(){
    try{localStorage.setItem('wake.v1',JSON.stringify({best,record,paint}))}catch{}
  }
  let W,H,U,lane,horizon,water,ratio,sky,landscape;
  let state='menu',time=0,dist=0,x=0,aim=0,velocity=0,jump=0,boost=0,shield=false,
      chain=0,gates=0,bonus=0,row=0,path=0,next=0,objects=[],spray=[],invincible=0,
      crash=0,notice=0,owner=null,anchor=0,base=0,left=false,right=false,last=0,carry=0;
  function choose(dir){
    paint=(paint+dir+paints.length)%paints.length;
    const [name,needed]=paints[paint];
    $('#paint').textContent=needed>record?name+' · '+needed+' gates':name;
    start.disabled=needed>record;
    $('#help').textContent=start.disabled?'Best run · '+record+' of '+needed+' gates':'Drag to steer · Dodge red mines';
    if(!start.disabled)save();
    if(dir)Arcade.play('glass',paint+2);
  }
  $('#prev').onclick=()=>choose(-1);
  $('#next').onclick=()=>choose(1);
  $('#best b').textContent=best;
  choose(0);

  // Short stereo-free synth voices share the arcade limiter and mute switch.
  let beat=0,beatTime=0;
  function note(freq,duration,level,type='sine',end=freq){
    if(Arcade.muted)return;
    try{
      const a=Arcade.context(),t=a.currentTime,o=a.createOscillator(),g=a.createGain();
      o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+duration);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.014);
      g.gain.exponentialRampToValueAtTime(.0001,t+duration);
      o.connect(g).connect(Arcade.bus);o.start(t);o.stop(t+duration+.01);
    }catch{}
  }
  function music(dt){
    beatTime-=dt;
    if(beatTime>0)return;
    beatTime+=.14;
    const root=[55,43.654,65.406,48.999][floor(beat/16)%4];
    if(beat%4===0){note(128,.19,.105,'sine',36);note(root,.49,.075,'triangle')}
    if(beat%2||boost>0)note(root*[4,6,8,6,10,8,6,8][floor(beat/2)%8],.22,.028,'triangle');
    if(dist>130&&beat%4===2)note(root*2,.15,.05,'triangle',root);
    if(dist>330&&beat%4===1)note(root*[12,16,15,12,10,8,6,8][floor(beat/4)%8],.36,.022);
    beat++;
  }

  // Each row has an open line. A ramp clears the extra mine directly ahead
  // of it even at the lowest speed. Adjacent lanes stay open for a bypass.
  function populate(){
    while(next<dist+135){
      row++;
      const ramp=row%5===4;
      const direction=abs(path)===2?-Math.sign(path):Math.random()<.5?-1:1;
      const intensity=clamp((dist+bonus-3000)/17000,0,1);
      const delta=row>9&&Math.random()<.52+.26*intensity?2:1;
      path=row===1?0:row===2?-1:clamp(path+direction*delta,-2,2);
      objects.push({kind:ramp?'ramp':'gate',x:path,z:next});
      if(ramp)objects.push({kind:'mine',x:path,z:next+9});
      else if(row>=3){
        const options=[-2,-1,0,1,2].filter(n=>abs(n-path)>=(row%5!==0&&intensity>.32&&row%3===0?1:1.5));
        const count=row<7?1:row<15?2:intensity>.65&&row%3===0?4:3;
        for(let i=0;i<count&&options.length;i++){
          objects.push({kind:'mine',x:options.splice(floor(Math.random()*options.length),1)[0],z:next});
        }
      }
      next+=max(22,30-row*.21);
    }
  }
  function race(){
    if(start.disabled||state==='race'||state==='crash')return;
    state='race';menu.hidden=true;run.hidden=false;
    left=right=shield=false;owner=null;objects=[];spray=[];
    x=aim=velocity=dist=jump=boost=chain=gates=bonus=path=row=invincible=crash=beat=beatTime=0;
    next=29;populate();hud();say('3 GATES = SHIELD',1.45);
    note(96,.64,.14,'triangle',470);
  }
  start.onclick=race;
  window.addEventListener('pagehide',()=>{
    if(state==='race'||state==='crash'){
      best=max(best,floor(dist)+bonus);record=max(record,gates);save();
    }
  });
  function hud(){
    run.querySelector('strong').textContent=floor(dist)+bonus;
    run.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('on',shield||chain>i));
    $('#combo').textContent=shield?'SHIELD':chain?chain+' / 3':'';
  }
  function say(text,len=.8){
    call.textContent=text;notice=len;call.style.opacity=1;
  }
  function finish(){
    state='over';
    const score=floor(dist)+bonus,prev=record;
    record=max(record,gates);
    const unlocked=paints.find(p=>p[1]>prev&&p[1]<=record);
    $('#verdict').textContent=score>best?'NEW BEST':'RUN OVER';
    best=max(best,score);save();$('#best b').textContent=best;
    $('h1').textContent=score;
    $('#stats').textContent=unlocked?unlocked[0]+' unlocked!':gates+' gates · '+floor(dist)+' m';
    run.hidden=true;$('#logo').setAttribute('hidden','');menu.hidden=$('#results').hidden=false;
    start.innerHTML='RETRY <span>▶</span>';
    choose(0);x=aim=velocity=0;shield=false;jump=boost=0;objects=[];spray=[];
    call.style.opacity=0;
  }
  function burst(color,n,power=1){
    for(let i=0;i<n;i++){
      const a=Math.random()*tau,v=(.25+Math.random())*power;
      spray.push({x:0,y:0,vx:cos(a)*v,vy:sin(a)*v-.48,life:.28+Math.random()*.36,color,r:.009+Math.random()*.022});
    }
  }
  function cross(o){
    const d=abs(o.x-x);
    if(o.kind==='gate'){
      if(d<=.84){
        o.clean=true;
        gates++;chain++;bonus+=25;burst('#80ffff',12,.55);
        if(chain===3){
          chain=0;bonus+=75;
          say(shield?'PERFECT +100':'SHIELD READY');shield=true;Arcade.play('win',4,.1);
        }else{say('+25');Arcade.play('bell',chain*2+1,.16)}
      }else{chain=0;say('MISSED',.43)}
      hud();
    }else if(o.kind==='ramp'&&d<.78){
      jump=.94;boost=1.48;bonus+=50;say('AIR +50');note(124,.56,.16,'triangle',830);
      burst('#ffdc85',17);
    }else if(o.kind==='mine'&&d<.68&&jump<.1&&invincible<=0){
      burst('#ff915f',32,1.5);note(140,.48,.28,'sawtooth',36);
      if(shield){
        shield=false;chain=0;invincible=1.05;say('SHIELD USED');hud();
      }else{state='crash';crash=0;owner=null;call.style.opacity=0;Arcade.play('loss')}
    }
  }
  // Keep early acceleration while reserving the top end for long runs.
  function cruise(points){
    return 17+min(12,points*.006)+clamp((points-2000)/18000,0,1)*17;
  }
  function step(dt){
    time+=dt;
    for(let i=spray.length-1;i>=0;i--){
      const p=spray[i];p.life-=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=3.4*dt;
      if(p.life<=0)spray.splice(i,1);
    }
    if(state==='crash'){crash+=dt;if(crash>.72)finish();return}
    if(state!=='race')return;
    music(dt);
    if(right||left)aim=clamp(aim+dt*(right-left)*(5.4+max(0,cruise(dist+bonus)-30)*.08),-2.16,2.16);
    const old=x;
    x+=(aim-x)*(1-exp(-16*dt));
    velocity+=(clamp((x-old)/dt,-6,6)-velocity)*(1-exp(-12*dt));
    jump=max(0,jump-dt);boost=max(0,boost-dt);invincible=max(0,invincible-dt);
    const before=dist;
    const speed=cruise(dist+bonus)+7*min(1,boost*3);
    dist+=dt*speed;
    const speedLabel=Math.round(speed*3.6)+' KM/H';
    if($('#speed').textContent!==speedLabel)$('#speed').textContent=speedLabel;
    if(floor(before)!==floor(dist))run.querySelector('strong').textContent=floor(dist)+bonus;
    if(floor(dist/400)>floor(before/400)){
      const zone=floor(dist/400);
      say(['SUNSET BAY','MOONLIGHT MILE','CORAL KEYS'][zone%3]+' · '+zone*400+' m',1.3);
      Arcade.play('win',4,.09);
    }
    if(notice>0){notice-=dt;if(notice<.2)call.style.opacity=max(0,notice*5)}
    for(const o of objects){
      if(o.z>dist)break;
      if(o.z>before){cross(o);o.passed=true;if(state!=='race')return}
    }
    while(objects[0]?.z<dist-10)objects.shift();
    populate();
  }
  // Keep the same drag sensitivity with a mouse or a finger. Clamping
  // the anchor at the edge lets the player immediately reverse course.
  canvas.onpointerdown=e=>{
    if(state!=='race'||owner!==null||e.button!==0)return;
    owner=e.pointerId;anchor=e.clientX;base=aim;
    canvas.setPointerCapture(owner);
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==owner)return;
    const goal=base+(e.clientX-anchor)/(lane*.74);
    aim=clamp(goal,-2.16,2.16);
    if(goal!==aim){anchor=e.clientX;base=aim}
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(owner===e.pointerId)owner=null;
  };
  function release(){owner=null;left=right=false;last=0;carry=0}
  window.addEventListener('arcadepause',release);
  window.addEventListener('arcaderesume',release);
  window.addEventListener('blur',release);
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    const down=type==='keydown';
    if(e.code==='ArrowLeft'||e.code==='KeyA')left=down;
    else if(e.code==='ArrowRight'||e.code==='KeyD')right=down;
    else if(e.code==='Space'&&e.target===document.body){if(down&&!e.repeat)race()}
    else return;
    e.preventDefault();
  });

  // Draw the distant skyline once at the current resolution. All moving
  // scenery below the horizon shares the same perspective as the course.
  function poly(g,color,...pts){
    g.beginPath();
    for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    g.closePath();g.fillStyle=color;g.fill();
  }
  function oval(g,color,cx,cy,rx,ry=rx){
    g.fillStyle=color;g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,tau);g.fill();
  }
  function line(g,color,width,...pts){
    g.beginPath();
    for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function gradient(g,y,h,...colors){
    const gr=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((col,i)=>gr.addColorStop(i/(colors.length-1),col));return gr;
  }
  function skyline(zone){
    const sky=document.createElement('canvas');
    sky.width=canvas.width;sky.height=Math.ceil(horizon*ratio)+2;
    const g=sky.getContext('2d');g.scale(ratio,ratio);
    let seed=813;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const h=horizon,r=min(U*.217,h*.39),cy=h-r*1.04;
    g.fillStyle=gradient(g,0,h,...[
      ['#0a0c35','#44268d','#e24792','#ff9c53'],
      ['#03091c','#14277a','#5233a4','#0cc5de'],
      ['#621658','#e53e79','#ff8b57','#ffdd75']
    ][zone]);
    g.fillRect(0,0,W,h+2);
    for(let i=0;i<100;i++)oval(g,'#fff6ff99',rand()*W,rand()*h*.69,rand()*1.13);
    const glow=g.createRadialGradient(W/2,cy,r*.8,W/2,cy,r*2.1);
    glow.addColorStop(0,zone===1?'#74d5ffba':'#ff894fc4');glow.addColorStop(1,'#fa448b00');
    oval(g,glow,W/2,cy,2.1*r);
    g.save();g.beginPath();g.arc(W/2,cy,r,0,tau);g.clip();
    g.fillStyle=gradient(g,cy-r,2*r,'#fffaa7','#ffcc58','#ff386c');
    if(zone===1){
      g.fillStyle=gradient(g,cy-r,2*r,'#e2ffff','#55caff');
      g.fillRect(W/2-r,cy-r,2*r,2*r);
      oval(g,'#6889dd59',W/2-r*.4,cy-r*.18,r*.23);
      oval(g,'#6889dd59',W/2-r*.19,cy-r*.51,r*.067);
    }
    g.fillRect(W/2-r,cy-r,2*r,.88*r);
    for(let i=0;i<9;i++)g.fillRect(W/2-r,cy+(-.11+i*.13)*r,2*r,r*(.12-.01*i));
    g.restore();
    // A scattering of long, sunset-lit cirrus streaks.
    for(let i=0;i<38;i++){
      const u=rand()*W,v=(.16+rand()*.61)*h;
      const len=(.06+rand()*.35)*U;
      g.globalAlpha=.06+rand()*.14;
      poly(g,zone===1?'#bfe5ff':'#ffe3b9',u-len,v,u+len*.08,v-h*.009,u+len*.37,v-h*.026,u+len*.53,v-h*.014,u+len,v);
    }
    g.globalAlpha=1;
    for(let layer=0;layer<2;layer++){
      for(let i=-2;i<W/U*5+2;i++){
        const xx=i*U*.2,peak=h-(.08+rand()*.23)*h,span=U*.31;
        poly(g,layer?'#6a2887':'#b43c90',xx-span,h,xx,peak,xx+span,h);
        poly(g,layer?'#482278':'#8a3085',xx+span,h,xx,peak,xx+.04*U,peak+.06*h,xx+.022*U,peak+.066*h,xx+.075*U,h);
      }
    }
    for(let k=0;k<2;k++){
      for(let xx=-10;xx<W;){
        const bw=U*(.016+.058*rand()),edge=min(1,abs(xx-W/2)/U*2.5);
        const bh=h*(.035+(.1+rand()*.51)*edge)*(k?.78:1);
        const y=h-bh;
        g.fillStyle=k?gradient(g,y,bh,'#251555','#10123a','#1f2261'):gradient(g,y,bh,'#713c93','#301d70');g.fillRect(xx,y,bw,bh+1);
        g.fillRect(xx+bw*.17,y-5,bw*.66,7);
        const lit=xx<W/2?'#ff478a':'#3cdcff';
        g.fillStyle='#0c0b38ad';g.fillRect(xx+bw*.67,y,bw*.33,bh);
        g.fillStyle=lit;g.fillRect(xx,y,bw,1.1);
        if(bh>h*.22){
          g.shadowColor=lit;g.shadowBlur=7;
          g.fillRect(xx+bw*.68,y,1,bh);
          for(let row=0;row<3;row++)g.fillRect(xx,y+row*3,bw*.54,1);
          g.shadowBlur=0;
        }
        if(bh>h*.29){
          line(g,'#311657',1.8,xx+bw*.4,y,xx+bw*.4,y-bh*.18);
          oval(g,'#ff617c',xx+bw*.4,y-bh*.18,1.6);
          g.fillStyle=xx<W/2?'#ff4fa3':'#81eeff';g.fillRect(xx,y,1.5,bh);
        }
        for(let yy=y+6;yy<h;yy+=4)for(let j=2;j<bw-3;j+=4){
          if(rand()<.47)continue;
          g.fillStyle=rand()<.5?'#ff9090':'#84deff99';g.fillRect(xx+j,yy,2.3,1.4);
        }
        xx+=bw+rand()*3;
      }
    }
    // Twin suspension bridges, baked into each skyline.
    for(const dir of [-1,1]){
      g.save();g.translate(W/2,h);g.scale(dir,1);
      const ink=zone===1?'#78faff':'#ffd597';
      for(let i=0;i<2;i++){
        const xx=U*(.2+i*.24),hh=h*(.21+i*.11);
        g.fillStyle='#181246';g.fillRect(xx,-hh,U*.017,hh);
        line(g,ink,1,xx,-hh,xx,0);oval(g,'#ff487a',xx,-hh,2);
        for(let j=0;j<16;j++){
          const dx=xx-j*U*.015,dy=-hh+hh*.88*Math.sin(j*PI/32);
          line(g,'#241448',1,dx,dy,dx,-h*.02);
          oval(g,ink,dx,dy,1.1);
        }
      }
      line(g,'#211044',5,.08*U,-h*.035,W/2,-h*.035);
      line(g,ink,1,.08*U,-h*.04,W/2,-h*.04);g.restore();
    }
    const mist=gradient(g,h*.68,h*.32,'#ee57ea00',zone===1?'#6aaffb8a':'#ff458473');
    g.fillStyle=mist;g.fillRect(0,h*.68,W,h*.32);
    g.fillStyle='#f78ebe';g.fillRect(0,h-1,W,2);return sky;
  }
  function resize(){
    if(W===canvas.clientWidth&&H===canvas.clientHeight)return;
    W=canvas.clientWidth;H=canvas.clientHeight;
    ratio=min(devicePixelRatio||1,2,max(1,Math.sqrt(940000/(W*H))));
    canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
    landscape=W>H;U=min(W,H*.95);lane=U*.194;
    horizon=H*(landscape?.35:.365);
    water=['#ff647e','#29d9ff','#ffb063'].map((top,i)=>gradient(c,horizon,H-horizon,
      top,['#7144b5','#323ba4','#bf417f'][i],'#2e64b2','#0d427e','#14215b','#090c30'));
    sky=[skyline(0),skyline(1),skyline(2)];release();draw();
  }
  const project=z=>19/(19+z);
  const curve=z=>(sin((dist+z)/43)-sin(dist/43))*1.54+(sin((dist+z)/19)-sin(dist/19))*.41;
  const center=(z,p)=>W/2+lane*p*(curve(z)-x*.25);
  const seaY=p=>horizon+p*(H*.76-horizon);
  const hash=n=>{const v=sin(n*736.31+5)*7254.32;return v-floor(v)};
  // Tileable wave normals. Cache the highlights and troughs, then sample
  // successive strips at the perspective depth of each stretch of water.
  function swell(){
    const tile=document.createElement('canvas');
    tile.width=512;tile.height=512;
    const g=tile.getContext('2d'),data=g.createImageData(512,512);
    for(let j=0;j<256;j++){
      const y=j*tau/256;
      for(let i=0;i<512;i++){
        const u=i*tau/512, v=y+.08*sin(5*u+2*y)+.03*cos(9*u-4*y);
        const n=.45*sin(16*v+4*u+2*cos(3*u+y))+.25*cos(29*v-7*u)+.18*sin(54*v+14*u)+.12*cos(88*v-13*u);
        const id=(j*512+i)*4;
        data.data[id]=n>0?159:6;data.data[id+1]=n>0?228:9;data.data[id+2]=n>0?255:59;
        data.data[id+3]=min(195,abs(n)*97+max(0,n-.5)*234);
      }
    }
    data.data.copyWithin(512*256*4,0,512*256*4);
    g.putImageData(data,0,0);return tile;
  }
  const chop=swell();
  function waterLight(scroll,zone){
    const h=H-horizon,shift=scroll*4+time*6;
    c.save();
    for(let i=0;i<76;i++){
      const f=i/76,depth=f*f,y=horizon+h*depth;
      const len=h*(2*i+1)/5776;
      const sy=((320*Math.log(.045+depth)-shift)%256+256)%256;
      const width=510-245*f;
      c.drawImage(chop,(512-width)*.5+sin(time*1.6+i*.05)*f*9,sy,width,max(1,320*len/(h*(depth+.045))),0,y,W,len+.6);
    }
    c.globalCompositeOperation='lighter';
    for(let i=0;i<105;i++){
      const f=(i*.618034+time*.075)%1,d=f*f;
      const dx=(hash(i)-.5)*U*(.17+.47*f)+sin(i+time*2.2)*U*.028;
      c.globalAlpha=(1-d)*(.21+.15*sin(i+time*4));
      oval(c,zone===1?'#77eaff':'#ffb663',W/2+dx,horizon+h*d,U*(.009+.062*hash(i+9)),.52+2*f);
    }
    c.restore();
  }
  function makePalm(){
    const tree=document.createElement('canvas');
    tree.width=420;tree.height=500;
    const g=tree.getContext('2d');g.translate(188,496);
    g.beginPath();g.moveTo(-16,0);g.quadraticCurveTo(-21,-200,42,-320);
    g.lineTo(54,-318);g.quadraticCurveTo(3,-170,17,0);g.fillStyle='#130d31';g.fill();
    g.beginPath();g.moveTo(16,0);g.quadraticCurveTo(3,-170,54,-318);g.strokeStyle='#e8599c';g.lineWidth=3;g.stroke();
    for(let j=0;j<12;j++){
      g.save();g.translate(47,-317);g.rotate(j*2.4);
      const l=106+44*hash(j);g.scale(l,l);
      g.fillStyle=j%3?'#100e30':'#281035';
      g.beginPath();g.moveTo(0,0);
      for(let i=0;i<=36;i++){
        const t=i/36;
        g.lineTo(t,t*t*.84-t*.71-(i%2?.095:.041)*sin(PI*t));
      }
      for(let i=36;i>0;i--){
        const t=i/36;
        g.lineTo(t,t*t*.84-t*.71+(i%2?.174:.045)*sin(PI*t));
      }
      g.fill();g.strokeStyle='#b74586';g.lineWidth=.007;
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.5,-.36,1,.13);g.stroke();g.restore();
    }
    return tree;
  }
  const palmArt=makePalm();
  function bay(scroll){
    const progress=(state==='menu'||state==='over')?0:dist/400;
    const zone=floor(progress)%3,blend=clamp((progress%1-.88)/.12,0,1);
    function layer(i){
      c.drawImage(sky[i],0,0,W,horizon+1);c.fillStyle=water[i];
      c.fillRect(0,horizon,W,H-horizon);
    }
    layer(zone);
    if(blend){c.globalAlpha=blend;layer((zone+1)%3);c.globalAlpha=1}
    // Reflect the actual skyline in rippling, widening strips.
    c.save();c.globalAlpha=.38;
    for(let i=0;i<24;i++){
      const f=i/24,y=horizon+f*f*H*.29,dh=(2*i+1)*H*.29/576;
      const dx=sin(i*2.8+(reduced?0:time*3))*(2+f*9);
      c.globalAlpha=.45*(1-f);
      c.drawImage(sky[zone],0,sky[zone].height*(.96-f*.64),sky[zone].width,sky[zone].height*.032,dx-W*f*.17,y,W*(1+.34*f),dh+1);
    }
    c.restore();
    waterLight(scroll,zone);
    for(const dir of [-1,1]){
      const side=dir===1?W:0;
      const edge=z=>center(z,project(z))+dir*lane*3.12*project(z);
      for(let j=23;j>=-2;j--){
        const z=j*6-scroll%6;
        const a=project(z),b=project(z+6),x1=edge(z),x2=edge(z+6);
        const y1=seaY(a),y2=seaY(b);
        if(y2>H+20)continue;
        const n=j+floor(scroll/6),color=dir>0?'#ff429b':'#28efff';
        poly(c,'#121037',x1,y1,side,y1,side,y2-1,x2,y2-1);
        for(let k=1;k<=3;k++){
          const offset=U*k*.16*dir;
          line(c,'#452b72',max(1,a*1.6),x1+a*offset,y1,x2+b*offset,y2);
        }
        line(c,'#392960',1,x1,y1,side,y1);
        const glowWidth=U*a*.125;
        poly(c,dir>0?'#ff208232':'#15ceff38',x1,y1,x1-dir*glowWidth,y1,x2-dir*glowWidth*b/a,y2,x2,y2);
        poly(c,'#312365',x1,y1,x1,y1-a*U*.055,x2,y2-b*U*.055,x2,y2);
        line(c,dir>0?'#ff229152':'#15ceff52',max(2,a*U*.036),x1,y1-a*U*.04,x2,y2-b*U*.04);
        line(c,n%2?color:'#f6d7ff',max(1,a*U*.009),x1,y1-a*U*.04,x2,y2-b*U*.04);
        if(n%4===0&&x1>-U*.6&&x1<W+U*.6){
          c.save();c.translate(x1+dir*a*U*.063,y1-a*U*.042);
          const scale=U*a*(.43+.22*hash(n));
          c.scale(-dir*scale,scale);c.drawImage(palmArt,-.59,-1.55,1.3125,1.5625);c.restore();
        }
        if(n%2===0){
          const bar=U*a*.112;
          line(c,'#220f45',a*U*.028,x1,y1,x1,y1-bar);
          line(c,color,a*U*.013,x1,y1-bar*.52,x1,y1-bar);
          line(c,dir>0?'#ff429b55':'#28efff55',a*U*.018,x1,y1,x1,y1+bar*.62);
        }
      }
    }
  }
  function obstacle(o,z){
    const p=project(z),scale=p*lane;
    c.save();c.translate(center(z,p)+scale*o.x,seaY(p));c.scale(scale,scale);
    const tint=o.kind==='gate'?'#25ffed':o.kind==='mine'?'#ff1f55':'#ffbd30';
    c.save();
    for(let i=0;i<7;i++){
      c.globalAlpha*=.8;
      oval(c,tint,.04*sin(i*7+time*5),.035+i*.06,.48-.047*i,.019);
    }
    c.restore();
    if(o.kind==='gate'){
      const col=o.clean?'#ffdc5b':'#25ffed';
      for(const s of [-1,1]){
        c.save();c.scale(s,1);
        oval(c,'#100e4999',.96,0,.28,.065);
        poly(c,'#121537',.78,0,.91,-1.13,1.09,-1.13,1.14,0);
        poly(c,col,.83,-.13,.938,-1.09,1.02,-1.09,.965,-.13);
        line(c,'#efffff',.029,.85,-.14,.95,-1.08);
        poly(c,col,.89,-1.16,.51,-1.16,.7,-1.04,.51,-.91,.89,-.91);
        poly(c,'#a5ffff',.86,-.13,1.13,-.13,1.2,0,.75,0);
        poly(c,'#33fff485',.84,.03,1.1,.03,1.13,.34,.95,.19);
        c.restore();
      }
      const curtain=gradient(c,-1.1,1.1,'#00ffff00','#16ffff18','#24fff754');
      poly(c,curtain,-.82,0,-.89,-1.1,.89,-1.1,.82,0);
      poly(c,'#26ffff29',-.82,0,-.89,-.9,.89,-.9,.82,0);
      line(c,'#65fff485',.08,-.83,0,.83,0);
      line(c,'#eaffff',.014,-.83,0,.83,0);
      for(let i=-2;i<=2;i++)oval(c,'#98fffd',i*.27,-.08-(time*.64+i*.4+4)%1*.52,.023);
    }else if(o.kind==='ramp'){
      poly(c,'#321943',-.96,0,-.79,-.6,.79,-.6,.96,0);
      poly(c,'#ff9d22',-.9,0,-.75,-.56,.75,-.56,.9,0);
      for(const y of [-.06,-.3])line(c,'#fffbd3',.098,-.48,y,0,y-.16,.48,y);
      line(c,'#fff3a5',.04,-.75,-.56,.75,-.56);
    }else{
      c.beginPath();c.ellipse(0,0,.67,.15,0,0,tau);c.lineWidth=.035;c.strokeStyle='#ff5378';c.stroke();
      oval(c,'#400b45aa',0,0,.59,.11);
      c.translate(0,-.32+.036*sin(time*6+o.z));c.rotate(.09*sin(time*4+o.z));
      for(let i=0;i<8;i++){
        c.rotate(PI/4);poly(c,'#fa2856',-.1,-.31,0,-.528,.1,-.31);
      }
      const danger=c.createRadialGradient(-.13,-.14,.02,0,0,.67);
      danger.addColorStop(0,'#ff9795');danger.addColorStop(.43,'#d10440');danger.addColorStop(.58,'#ff1445');danger.addColorStop(1,'#ff004400');
      oval(c,danger,0,0,.67);oval(c,gradient(c,-.32,.64,'#842858','#210834','#4c0938'),0,0,.322);
      c.strokeStyle='#ff8181';c.lineWidth=.023;c.stroke();
      line(c,'#ff4962',.116,-.155,-.155,.155,.155);
      line(c,'#ff4962',.116,-.155,.155,.155,-.155);
      oval(c,'#fff6bd',-.151,-.293,.046);
    }
    c.restore();
  }
  // Orthographic Blender renders share a pivot at the stern. Mirror the
  // bank angles for left turns, with a larger three-quarter view in port.
  const fleet=paints.map((_,skin)=>[0,1,2,3].map(i=>{
    const image=new Image();image.src='boat-'+skin+'-'+i+'.webp';return image;
  }));
  function boat(px,py,scale,air){
    const racing=state==='race'||state==='crash';
    const roll=velocity/6,turn=abs(roll),side=roll<0?-1:1;
    const pose=racing?(turn>.64?2:turn>.18?1:0):3;
    const frame=fleet[paint][pose],im=frame.naturalWidth?frame:fleet[paint][0];
    c.save();c.translate(px,py);c.scale(scale,scale);
    oval(c,'#080b3299',0,-.12,.59,.29);
    if(state!=='crash'&&air<.06){
      const tail=(H-py)/scale+.3;
      const jet=gradient(c,0,tail,paints[paint][2]+'bb',paints[paint][4]+'55','#33faff00');
      poly(c,jet,-.32,0,.32,0,1-roll,tail,-1-roll,tail);
      for(const s of [-1,1]){
        for(let i=0;i<5;i++){
          const width=.14+i*.084;
          c.beginPath();
          for(let j=0;j<=27;j++){
            const t=j/27,y=tail*t,foam=.033*sin(y*11-time*16+i);
            c.lineTo(s*(.26+width*y+foam)-roll*t*t*1.2,y-.12);
          }
          c.strokeStyle=i%2?'#b2faff55':'#5adfff46';c.lineWidth=.12;c.stroke();
        }
        for(let i=0;i<92;i++){
          const f=(time*1.9+i*.618)%1;
          const ox=.38+f*(.22+hash(i)*.78),oy=.02+f*(hash(i+6)*1.3-.84)+f*f*.75;
          c.globalAlpha=1-f;
          oval(c,i%2?'#fffeea':'#78f6ff',s*ox-roll*f*f,oy,.007+hash(i)*.031,.014+hash(i+2)*.039);
        }
        c.globalAlpha=1;
        const plume=gradient(c,-.01,boost?.95:.55,boost?'#fffcbd':'#ddffff','#3ddfff8c','#64ccff00');
        poly(c,plume,s*.11,0,s*.36,0,s*.55,.97,s*.17,.97);
      }
    }
    c.translate(0,-air+sin(time*6)*.017);
    if(racing)c.scale(side,1);
    c.rotate((racing?turn*.085:.035*sin(time*1.3))+sin(time*2)*.012);
    if(state==='crash'){
      c.rotate(crash*5);c.scale(max(0,1-crash*2.6),max(0,1-crash*2.6));
    }
    if(invincible&&floor(time*12)%2)c.globalAlpha=.4;
    if(shield){
      const shell=c.createRadialGradient(0,-.39,.25,0,-.39,.82);
      shell.addColorStop(0,'#44ffff00');shell.addColorStop(.84,'#00eaff13');shell.addColorStop(1,'#5bffff91');
      oval(c,shell,0,-.39,.83,.88);
      c.lineWidth=.018;c.strokeStyle='#8cfff6';c.stroke();
      for(const s of [-1,1])oval(c,'white',s*.83*cos(time*3),-.39+s*.88*sin(time*3),.027);
    }
    if(im.naturalWidth){
      const width=racing?1.55:1.64;
      c.drawImage(im,-width*.5+(racing?turn*.157:.11),-width*.855,width,width);
    }else{
      poly(c,paints[paint][2],0,-1.08,.46,0,-.46,0);
      oval(c,'#191d55',0,-.38,.19,.31);
    }
    c.restore();
    for(const p of spray){
      oval(c,p.color,px+p.x*scale,py+scale*(p.y-.24),p.r*scale*min(1,p.life*5));
    }
  }
  function draw(){
    const active=state==='race'||state==='crash';
    bay(active?dist:time*2);
    if(active){
      for(let i=objects.length-1;i>=0;i--){
        const o=objects[i],z=o.z-dist;
        if(z>124||z< -8||(o.passed&&o.kind==='mine'))continue;
        c.globalAlpha=clamp((124-z)/34,0,1);
        obstacle(o,z);
      }
      c.globalAlpha=1;
      if(boost>.1&&!reduced){
        for(let i=0;i<24;i++){
          const f=(time*1.7+hash(i))%1;
          const dx=(hash(i+53)-.5)*W*2;
          line(c,'#e5ffff77',1.6,W/2+dx*f,horizon+f*H*.7,W/2+dx*(f+.09),horizon+(f+.09)*H*.7);
        }
      }
    }
    const air=1.48*sin(PI*jump/.94);
    boat(W/2+x*lane*.75,active?seaY(1):H*(landscape?.745:.666),
      active?lane*.94:U*(landscape?.237:.318),air);
    if(state==='crash'){
      c.fillStyle='rgba(255,107,103,'+max(0,.44-crash*2.5)+')';c.fillRect(0,0,W,H);
    }
  }
  function frame(now){
    requestAnimationFrame(frame);
    if(Arcade.paused)return;
    if(last)carry+=clamp((now-last)*.001,0,.08);
    last=now;
    while(carry>=1/120){step(1/120);carry-=1/120}
    draw();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();requestAnimationFrame(frame);
})();
