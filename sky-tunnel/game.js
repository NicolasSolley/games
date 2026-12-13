(() => {
  const canvas=document.querySelector('#game');
  const {c,reduce,tau,shape,disk,halo,gradient,label,start}=makeStage(canvas,step,paint);
  const X=111,R=11,post=17;
  let S,best=0,deaths=0,owner=null,night=false,shards=[],lastDeath=null;
  try {best=+localStorage.getItem('sky-tunnel-best')||0;}catch{}
  const center=x=>32*Math.sin(x*.0039)+15*Math.sin(x*.008);
  const half=x=>154-Math.min(58,x/180);
  const gap=x=>Math.min(half(x)-25,84-Math.min(30,x/290));
  function reset(){
    S={camX:0,y:center(X),vy:0,speed:206,holding:false,atRest:true,score:0,time:0,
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
  function award(points){
    S.score+=points;S.pulse=1;
    if(S.score>best){best=S.score;try{localStorage.setItem('sky-tunnel-best',best);}catch{}}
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
  function background(h,t){
    c.fillStyle=night?gradient(0,-190,0,190,'#1a235c','#5854a0','#ffa18f'):gradient(0,-185,0,175,'#289ed1','#8ed9ee','#ffedb5');
    c.fillRect(0,-h,400,h*2);
    halo(291,-55,100,night?'#b4bfff88':'#fff095ba');
    disk(291,-55,26,night?'#e3ebff':'#fff4c3');
    if(night)disk(301,-62,22,'#53539a');
    for(let i=0;i<11;i++){
      let x=((i*173-S.camX*.085-t*3)%540+540)%540-70,y=-115+(i*79)%190;
      c.fillStyle=night?'#e7e5ff19':'#fff9de77';
      c.beginPath();c.ellipse(x,y,32,6,0,0,tau);c.ellipse(x+4,y-4,14,10,0,0,tau);c.fill();
    }
    for(let layer=0;layer<3;layer++){
      c.fillStyle=(night?['#50458b','#41366f','#302858']:['#79b4bd','#529aaa','#397b96'])[layer];
      const off=S.camX*(.11+.13*layer);
      c.beginPath();c.moveTo(-5,220);
      for(let x=-5;x<=410;x+=4){
        let z=(x+off)*.017+layer*2;
        c.lineTo(x,52+layer*32+Math.sin(z)*21+Math.sin(z*2.3)*10);
      }
      c.lineTo(410,220);c.fill();
    }
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      for(let layer=0;layer<4;layer++){
        c.beginPath();c.moveTo(-4,h);
        for(let x=-4;x<410;x+=4){
          const wx=x+S.camX;
          c.lineTo(x,center(wx)*side+half(wx)+[0,6,19,48][layer]+(layer>1?8*Math.sin(wx*.038+layer):0));
        }
        c.lineTo(410,h);
        c.fillStyle=(night?['#ffbe97','#a26091','#513568','#211d48']:['#fff1bd','#66c39d','#297585','#114657'])[layer];c.fill();
      }
      for(let i=0;i<36;i++){
        const x=((i*157-S.camX*.7)%436+436)%436-18,y=255+(i*97)%230;
        shape('#ffffff14',x,y-7,x+3,y,x,y+7,x-3,y);
      }
      c.restore();
    }
  }
  function gate(g,t){
    const x=g.x-S.camX;
    if(x>424)return;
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
  function paint(h,t){
    c.save();c.translate(0,h/2);
    background(h,t);S.gates.forEach(g=>gate(g,t));
    if(!S.crash){
      for(let i=0;i<S.trail.length;i+=2){
        const f=i/S.trail.length;
        disk(X-(S.trail.length-i)*S.speed/120,S.trail[i],f*8,'rgba(255,255,255,'+(.42*f)+')');
      }
      // Short prediction uses exactly the same integration as flight.
      if(!S.atRest&&!reduce){
        let py=S.y,vy=S.vy;
        for(let n=1;n<=36;n++){
          vy+=((S.holding?-865:836)-vy*1.5)/120;
          vy=Math.min(320,Math.max(-310,vy));py+=vy/120;
          const dx=n*S.speed/120,wx=S.camX+X+dx;
          const blocked=Math.abs(py-center(wx))+R>=half(wx)||
            S.gates.some(g=>Math.abs(wx-g.x)<post+R&&Math.abs(py-g.y)>g.size-R);
          if(blocked){disk(X+dx,py,4,'#ff896c');break;}
          if(n%7===0)disk(X+dx,py,3-n*.045,'#fff9');
        }
      }
      const y=S.y+(S.atRest?Math.sin(t*3)*4:0);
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
