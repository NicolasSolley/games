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
      const delta=row<3?1:row>9&&Math.random()<.52?2:1;
      path=row===1?0:row===2?-1:clamp(path+direction*delta,-2,2);
      objects.push({kind:ramp?'ramp':'gate',x:path,z:next});
      if(ramp)objects.push({kind:'mine',x:path,z:next+9});
      else if(row>=3){
        const options=[-2,-1,0,1,2].filter(n=>abs(n-path)>=1.5);
        const count=row<7?1:row<15?2:3;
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
  function step(dt){
    time+=dt;
    for(let i=spray.length-1;i>=0;i--){
      const p=spray[i];p.life-=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=3.4*dt;
      if(p.life<=0)spray.splice(i,1);
    }
    if(state==='crash'){crash+=dt;if(crash>.72)finish();return}
    if(state!=='race')return;
    music(dt);
    if(right||left)aim=clamp(aim+dt*(right-left)*5.4,-2.16,2.16);
    const old=x;
    x+=(aim-x)*(1-exp(-16*dt));
    velocity+=(clamp((x-old)/dt,-6,6)-velocity)*(1-exp(-12*dt));
    jump=max(0,jump-dt);boost=max(0,boost-dt);invincible=max(0,invincible-dt);
    const before=dist;
    dist+=dt*(17+min(14,dist*.012)+7*min(1,boost*3));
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
        g.fillStyle=k?'#171646':'#422277';g.fillRect(xx,y,bw,bh+1);
        g.fillRect(xx+bw*.17,y-5,bw*.66,7);
        if(bh>h*.29){
          line(g,'#311657',1.8,xx+bw*.4,y,xx+bw*.4,y-bh*.18);
          oval(g,'#ff617c',xx+bw*.4,y-bh*.18,1.6);
          g.fillStyle=xx<W/2?'#ff4fa3':'#81eeff';g.fillRect(xx,y,1.5,bh);
        }
        for(let yy=y+6;yy<h;yy+=6)for(let j=2;j<bw-3;j+=5){
          if(rand()<.47)continue;
          g.fillStyle=rand()<.5?'#ff9090':'#84deff99';g.fillRect(xx+j,yy,2.6,2);
        }
        xx+=bw+rand()*3;
      }
    }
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
  function palm(s){
    poly(c,'#120e32',-.08,0,-.04,-.58,.09,-1,.135,-1,.055,-.58,.07,0);
    line(c,'#c0578d',.022,.068,-.04,.052,-.55,.135,-1);
    for(let i=0;i<7;i++){
      c.save();c.translate(.107,-1);c.rotate((i-3)*.67-PI*.5+.08*sin(s));
      const len=.41+.21*hash(s+i);
      c.scale(len,i<3?-len:len);
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.61,-.49,1,.27);
      c.lineTo(.76,.085);c.lineTo(.66,-.032);c.lineTo(.7,.065);
      c.lineTo(.51,.005);c.lineTo(.41,-.102);c.lineTo(.45,-.016);
      c.lineTo(.2,-.031);c.closePath();c.fillStyle='#100d31';c.fill();
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.61,-.49,1,.27);
      c.strokeStyle='#92256f';c.lineWidth=.018;c.stroke();c.restore();
    }
  }
  function bay(scroll){
    const progress=(state==='menu'||state==='over')?0:dist/400;
    const zone=floor(progress)%3,blend=clamp((progress%1-.88)/.12,0,1);
    function layer(i){
      c.drawImage(sky[i],0,0,W,horizon+1);c.fillStyle=water[i];
      c.fillRect(0,horizon,W,H-horizon);
    }
    layer(zone);
    if(blend){c.globalAlpha=blend;layer((zone+1)%3);c.globalAlpha=1}
    // Wind ripples and a broken column of sunlight.
    for(let i=0;i<205;i++){
      const f=(i*.618034+scroll*.009)%1,depth=f*f;
      const y=horizon+depth*(H-horizon),len=U*(.008+depth*.074)*hash(i);
      const px=i%3?W*hash(i+75):W/2+U*(hash(i)-.5)*(.27+.14*f);
      c.fillStyle=i%3?(i%2?'#51e8ff47':'#090e4f61'):(depth<.27?'#ffedacaa':'#fc81d953');
      c.fillRect(px+sin(i+time*3)*6,y,len,1+depth*2);
    }
    for(const dir of [-1,1]){
      const side=dir===1?W:0;
      const edge=z=>center(z,project(z))+dir*lane*3.12*project(z);
      for(let j=23;j>=-2;j--){
        const z=j*6-scroll%6;
        const a=project(z),b=project(z+6),x1=edge(z),x2=edge(z+6);
        const y1=seaY(a),y2=seaY(b);
        if(y2>H+20)continue;
        const n=j+floor(scroll/6),color=dir>0?'#ff429b':'#28efff';
        poly(c,'#101337',x1,y1,side,y1,side,y2-1,x2,y2-1);
        const glowWidth=U*a*.125;
        poly(c,dir>0?'#ff208232':'#15ceff38',x1,y1,x1-dir*glowWidth,y1,x2-dir*glowWidth*b/a,y2,x2,y2);
        poly(c,'#312365',x1,y1,x1,y1-a*U*.055,x2,y2-b*U*.055,x2,y2);
        line(c,n%2?color:'#f6d7ff',max(1,a*U*.009),x1,y1-a*U*.04,x2,y2-b*U*.04);
        if(n%4===0&&x1>-U*.6&&x1<W+U*.6){
          c.save();c.translate(x1+dir*a*U*.063,y1-a*U*.042);
          const scale=U*a*(.53+.29*hash(n));
          c.scale(-dir*scale,scale);palm(n);c.restore();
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
      oval(c,'#400b45aa',0,0,.59,.11);
      c.translate(0,-.32+.036*sin(time*6+o.z));c.rotate(.09*sin(time*4+o.z));
      for(let i=0;i<8;i++){
        c.rotate(PI/4);poly(c,'#fa2856',-.1,-.31,0,-.528,.1,-.31);
      }
      oval(c,'#ff3462',0,0,.396);oval(c,'#390e38',0,0,.334);
      line(c,'#ff4962',.116,-.155,-.155,.155,.155);
      line(c,'#ff4962',.116,-.155,.155,.155,-.155);
      oval(c,'#fff6bd',-.151,-.293,.046);
    }
    c.restore();
  }
  // Twin hulls, inset canopy and independent prop wash. The path of the
  // wake bends opposite the current turn and narrows when airborne.
  function boat(px,py,scale,air){
    const [,body,shade,accent]=paints[paint];
    const roll=velocity/6;
    c.save();c.translate(px,py);c.scale(scale,scale);
    oval(c,'#080b3280',0,.06,.55,.145);
    if(state!=='crash'&&air<.06){
      for(const s of [-1,1]){
        const tail=max(2,(H-py)/scale+.22);
        for(let i=0;i<6;i++){
          const width=.12+i*.064;
          c.beginPath();
          for(let j=0;j<=20;j++){
            const t=j/20,dy=tail*t,foam=.027*sin(dy*12-time*17+i);
            const dx=s*(.32+width*dy+foam)-roll*t*t*1.2;
            c.lineTo(dx,dy);
          }
          c.strokeStyle=i%3===0?'#e2ffff99':'#5adfff77';c.lineWidth=.085;c.stroke();
        }
        for(let i=0;i<42;i++){
          const f=(time*2.45+i*.618)%1;
          const ox=.38+f*(.3+hash(i)*.78),oy=.07+f*(hash(i+6)*1.4-.64)+f*f*.61;
          oval(c,i%2?'#fffeeaaf':'#78f6ffbc',s*ox-roll*f*f,oy,.009+hash(i)*.026);
        }
      }
    }
    c.translate(0,-air+sin(time*7)*.014);
    c.rotate(roll*.18+sin(time*2)*.012);
    if(state==='crash'){
      c.rotate(crash*5);c.scale(max(0,1-crash*2.6),max(0,1-crash*2.6));
    }
    if(invincible&&floor(time*12)%2)c.globalAlpha=.4;
    if(shield){
      oval(c,'#4afafa24',0,-.34,.815,.88);
      c.lineWidth=.026;c.strokeStyle='#6cfff9';c.stroke();
      for(const s of [-1,1])oval(c,'white',s*.815*cos(time*3),-.34+s*.88*sin(time*3),.037);
    }
    poly(c,'#140f35',0,-1.14,.24,-.92,.54,-.12,.46,.14,-.46,.14,-.54,-.12,-.24,-.92);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      if(paint===1){
        poly(c,shade,.27,-.54,.61,-.79,.49,-.04,.27,-.03);
        line(c,accent,.029,.57,-.7,.464,-.24);
      }else if(paint===2){
        poly(c,body,.29,-.49,.67,.044,.35,-.078);
        poly(c,accent,.29,-.41,.59,-.028,.4,-.093);
      }else if(paint===3){
        poly(c,accent,.21,-.71,.455,-.93,.4,-.38,.63,-.13,.38,-.09);
        poly(c,shade,.34,-.66,.42,-.82,.37,-.31);
      }
      poly(c,body,-.006,-1.09,.213,-.88,.452,-.175,.39,-.043,-.006,-.07);
      poly(c,shade,.225,-.798,.523,-.114,.445,.097,.27,.055);
      poly(c,'#fff3cb',.044,-.981,.195,-.815,.344,-.289,.287,-.328,.153,-.8);
      poly(c,accent,.32,-.67,.55,-.19,.51,.036,.398,-.098);
      poly(c,shade,.345,-.51,.452,-.183,.375,-.113,.3,-.32);
      line(c,'#fff7b8',.018,.328,-.62,.535,-.19);
      poly(c,'#221136',.086,-.25,.361,-.242,.445,-.071,.048,-.103);
      for(let i=0;i<3;i++)line(c,'#ffce88',.017,.19,-.21+i*.04,.34,-.21+i*.04);
      poly(c,'#fff4dc',.06,-.103,.433,-.075,.408,-.015,.056,-.04);
      poly(c,'#0f1137',.102,-.056,.319,-.056,.349,.153,.088,.153);
      oval(c,'#766699',.217,.077,.114,.083);oval(c,'#191838',.217,.084,.089,.063);
      oval(c,boost?'#ffffc2':'#37e6ff',.217,.09,.062,.038);
      if(boost)poly(c,'#fff9a6ad',.138,.11,.209,.64+sin(time*32)*.067,.29,.11);
      c.restore();
    }
    poly(c,'#200f35',0,-.825,.143,-.716,.281,-.34,.19,-.225,-.19,-.225,-.281,-.34,-.143,-.716);
    poly(c,gradient(c,-.78,.49,'#f9f3ff','#65d6ff','#2943a4','#170f46'),0,-.79,.122,-.688,.226,-.36,.15,-.296,-.15,-.296,-.226,-.36,-.122,-.688);
    poly(c,'#ffffffab',-.126,-.614,.056,-.707,-.164,-.464);
    poly(c,accent,0,-.35,.084,-.098,0,.13,-.084,-.098);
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
      active?lane*.844:U*(landscape?.235:.304),air);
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
