(() => {
  const canvas=document.querySelector('#game');
  const {c,tau,shape,disk,halo,gradient,label,start}=makeStage(canvas,step,paint);
  const X=111,R=11,post=17;
  let S,best=0,deaths=0,owner=null,night=false,shards=[],lastDeath=null;
  try {best=+localStorage.getItem('sky-tunnel-best')||0;}catch{}
  const center=x=>32*Math.sin(x*.0039)+15*Math.sin(x*.008);
  const half=x=>154-Math.min(58,x/180);
  const gap=x=>Math.min(half(x)-25,84-Math.min(30,x/290));
  function reset(){
    S={prevX:0,prevY:center(X),camX:0,y:center(X),vy:0,speed:206,holding:false,atRest:true,score:0,time:0,
       gates:[],next:655,chain:0,trail:[],pulse:0,crash:0,toast:null};
    populate();
  }
  function populate(){
    while(S.next<S.camX+660){
      const x=S.next, size=gap(x);
      const offset=Math.min(29,half(x)-size-10)*Math.sin(.01*x);
      S.gates.push({x,y:center(x)+offset,size,passed:false,coin:true,clean:false});
      S.next+=Math.max(228,302-x*.003)+28*Math.sin(x);
    }
    if(S.gates[0]?.x<S.camX-40) S.gates.shift();
  }
  function press(id){
    if(owner!==null)return;
    if(S.crash>0){
      if(S.crash>.32)return;
      night=!night;reset();
    }
    owner=id;
    if(S.atRest){S.atRest=false; S.vy=-74; Arcade.dismiss();Arcade.play('glass',3);}
    S.holding=true;
  }
  function release(id){if(id===owner){owner=null;S.holding=false;}}
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);press(e.pointerId);
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>release(e.pointerId);
  window.addEventListener('keydown',e=>{
    if(['Space','ArrowUp'].includes(e.code)){e.preventDefault();if(!e.repeat)press(e.code);}
  });
  window.addEventListener('keyup',e=>release(e.code));
  for(const evt of ['blur','arcadepause'])window.addEventListener(evt,()=>release(owner));
  function sparks(x,y,color,n){
    for(let i=0;i<n;i++){
      const a=i*tau/n,speed=45+Math.random()*130;
      shards.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,age:0,color});
    }
  }
  function die(reason){
    lastDeath=reason;deaths++;S.crash=.55;S.holding=false;
    sparks(X,S.y,'#fff',24);
    Arcade.play('loss');
    Arcade.announce('Score · '+S.score,reason==='ceiling'?'Release earlier':reason==='floor'?'Hold a little sooner':'Aim between the gold edges',2500);
  }
  const trailColors=Array.from({length:65},(_,i)=>'rgba(255,255,255,'+(.42*i/64)+')');
  let pendingSave=false;
  function saveBest(){
    pendingSave=false;
    try {localStorage.setItem('sky-tunnel-best',best)}catch{}
  }
  addEventListener('pagehide',saveBest);
  function award(points){
    S.score+=points;S.pulse=1;
    if(S.score>best){
      best=S.score;
      if(!pendingSave){
        pendingSave=true;
        if(window.requestIdleCallback)window.requestIdleCallback(saveBest,{timeout:900});
        else setTimeout(saveBest,100);
      }
    }
  }
  function step(dt){
    for(let i=shards.length-1;i>=0;i--){
      const p=shards[i];p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=290*dt;
      if(p.age>.49)shards.splice(i,1);
    }
    if(S.crash>0){
      S.crash-=dt;
      if(S.crash<=0){night=!night;reset();}
      return;
    }
    if(S.atRest)return;
    S.prevX=S.camX;S.prevY=S.y;
    S.time+=dt;S.speed=Math.min(385,206+S.time*3.3);
    S.camX+=dt*S.speed; populate();
    S.vy+=((S.holding?-865:836)-S.vy*1.5)*dt;
    S.vy=Math.min(320,Math.max(-310,S.vy));
    S.y+=S.vy*dt;
    S.pulse=Math.max(0,S.pulse-3.8*dt);
    S.trail.push(S.y);if(S.trail.length>64)S.trail.shift();
    const wx=S.camX+X;
    if(Math.abs(S.y-center(wx))+R>=half(wx))return die(S.y<center(wx)?'ceiling':'floor');
    for(const gate of S.gates){
      const dx=gate.x-wx,dy=Math.abs(gate.y-S.y);
      // Circle against the actual rounded distance to the gate corners.
      if(Math.hypot(Math.max(0,Math.abs(dx)-post),Math.max(0,gate.size-dy))<R)return die('obstacle');
      if(gate.coin && Math.hypot(dx,dy)<24){
        gate.coin=false;gate.clean=true;award(1);sparks(X,S.y,'#ffdc7a',12);Arcade.play('bell',7);
      }
      if(!gate.passed && dx < -post-R){
        gate.passed=true;
        S.chain=gate.clean?S.chain+1:0;
        const gain=5+Math.min(5,S.chain);
        award(gain);Arcade.play('glass',2+Math.min(S.chain,6));
        S.toast={text:S.chain?'Center ×'+S.chain+'   +'+gain:'Gate   +5',t:S.time};
      }
    }
  }
  // Anchor each cached strip to world coordinates so contour samples stay
  // aligned when advancing into the next 224 units of terrain.
  const hills=[],walls=[];
  const skyColors=[['#79b4bd','#529aaa','#397b96'],['#50458b','#41366f','#302858']];
  const wallColors=[['#fff1bd','#66c39d','#297585','#114657'],['#ffbe97','#a26091','#513568','#211d48']];
  function strip(cache,index,offset,height,getY,depth){
    let tile=cache[index];
    if(!tile||offset<tile.start||offset>tile.start+224||tile.height!==height){
      // Offset the eight rebuilds while keeping all samples on the same grid.
      const phase=index*28;
      const start=Math.floor((offset+phase)/224)*224-phase;
      const path=new Path2D();
      path.moveTo(-4,depth);
      for(let x=-4;x<=636;x+=4)path.lineTo(x,getY(start+x));
      path.lineTo(636,depth);path.closePath();
      cache[index]=tile={start,path,height};
    }
    c.save();c.translate(tile.start-offset,0);c.fill(tile.path);c.restore();
  }
  const mountain=[0,1,2].map(layer=>x=>{
    const z=x*.017+layer*2;
    return 52+layer*32+Math.sin(z)*21+Math.sin(z*2.3)*10;
  });
  const profiles=[-1,1].map(side=>[0,6,19,48].map((inset,layer)=>x=>
    center(x)*side+half(x)+inset+(layer>1?8*Math.sin(x*.038+layer):0)));
  const flecks=new Path2D();
  for(let i=0;i<36;i++){
    const x=i*157%436-18,y=255+(i*97)%230;
    for(const a of [x,x+436]){
      flecks.moveTo(a,y-7);flecks.lineTo(a+3,y);flecks.lineTo(a,y+7);flecks.lineTo(a-3,y);flecks.closePath();
    }
  }
  let theme,sky,sun;
  function background(h,t,camX){
    if(theme!==night){
      theme=night;
      sky=night?gradient(0,-190,0,190,'#1a235c','#5854a0','#ffa18f'):gradient(0,-185,0,175,'#289ed1','#8ed9ee','#ffedb5');
      sun=c.createRadialGradient(291,-55,0,291,-55,100);
      sun.addColorStop(0,night?'#b4bfff88':'#fff095ba');sun.addColorStop(1,night?'#b4bfff00':'#fff09500');
    }
    // Only the 410-unit opening can expose sky. The walls cover the rest.
    c.fillStyle=sky;c.fillRect(0,-205,400,410);
    c.fillStyle=sun;c.fillRect(191,-155,200,200);
    disk(291,-55,26,night?'#e3ebff':'#fff4c3');
    if(night)disk(301,-62,22,'#53539a');
    for(let i=0;i<11;i++){
      let x=((i*173-camX*.085-t*3)%540+540)%540-70,y=-115+(i*79)%190;
      c.fillStyle=night?'#e7e5ff19':'#fff9de77';
      c.beginPath();c.ellipse(x,y,32,6,0,0,tau);c.ellipse(x+4,y-4,14,10,0,0,tau);c.fill();
    }
    const themeIndex=Number(night);
    for(let layer=0;layer<3;layer++){
      c.fillStyle=skyColors[themeIndex][layer];
      strip(hills,layer,camX*(.11+.13*layer),h,mountain[layer],220);
    }
    for(let side=0;side<2;side++){
      c.save();c.scale(1,side?1:-1);
      for(let layer=0;layer<4;layer++){
        c.fillStyle=wallColors[themeIndex][layer];
        strip(walls,side*4+layer,camX,h,profiles[side][layer],layer===3?h/2+1:270);
      }
      c.fillStyle='#ffffff14';c.translate(-((camX*.7)%436),0);c.fill(flecks);c.restore();
    }
  }
  function gate(g,t,camX){
    const x=g.x-camX;
    if(x>424||x< -26)return;
    for(const sign of [-1,1]){
      c.save();c.translate(x,g.y+sign*g.size);c.scale(1,sign);
      const len=half(g.x)+(center(g.x)-g.y)*sign-g.size+32;
      c.fillStyle=gradient(-post,0,post,0,'#162650','#41728b','#2b4b70','#152644');
      c.fillRect(-post,0,post*2,len);
      c.fillStyle='#ffda82';c.fillRect(-post,0,post*2,5);c.fillRect(-post,10,post*2,2);
      shape('#72e9ee',0,17,6,25,0,33,-6,25);
      c.restore();
    }
    if(g.coin){
      c.save();c.translate(x,g.y);halo(0,0,25,'#ffce4899');c.scale(.45+.55*Math.abs(Math.cos(t*3)),1);
      disk(0,0,12,'#cc6d20');disk(0,-1,10.6,'#ffd047');
      shape('#fff6aa',0,-10,3,-4,8,-1,3,2,0,8,-3,2,-8,-1,-3,-4);c.restore();
    }
  }
  function paint(h,t,alpha=1){
    if(S.crash||S.atRest)alpha=1;
    const camX=S.prevX+(S.camX-S.prevX)*alpha;
    c.save();c.translate(0,h/2);
    background(h,t,camX);S.gates.forEach(g=>gate(g,t,camX));
    if(!S.crash){
      for(let i=0;i<S.trail.length;i+=2){
        const f=i/S.trail.length;
        disk(X+(S.camX-camX)-(S.trail.length-i)*S.speed/120,S.trail[i],f*8,trailColors[Math.round(64*f)]);
      }
      const y=S.prevY+(S.y-S.prevY)*alpha+(S.atRest?Math.sin(t*3)*4:0);
      if(S.atRest){
        c.strokeStyle='#fff9';c.lineWidth=2;c.beginPath();c.arc(X,y,30+3*Math.sin(t*3),0,tau);c.stroke();
      }
      c.save();c.translate(X,y);c.rotate(Math.atan2(S.vy,S.speed));
      disk(0,0,R,'#173764');disk(0,-1,10,'#fff');
      disk(1,0,7,'#72e2ec');disk(3,-1,5,'#17558a');disk(5,-3,2,'white');
      c.restore();
    }
    for(const p of shards){c.globalAlpha=1-p.age*2;disk(p.x,p.y,3,p.color);}
    c.restore();
    label(S.score,200,h*.112,54+S.pulse*7);
    label('BEST  '+best,200,h*.112+43,13,'#ace9ef');
    if(S.toast && S.time-S.toast.t<.85)label(S.toast.text,200,h*.26-16*(S.time-S.toast.t),19,'#ffdd79');
    if(S.atRest) {
      label('Sky Tunnel',200,h*.78,34);
      label('Hold to rise   ·   Release to fall',200,h*.78+38,16,'#c5f4ff',650);
    }
    if(S.crash){c.fillStyle='rgba(19,24,57,'+(.45*(1-S.crash/.55))+')';c.fillRect(0,0,400,h);}
  }
  reset();start();
  window.__skyTunnel={getState:()=>({...S,ballY:S.y,deaths,lastDeath,best})};
})();
