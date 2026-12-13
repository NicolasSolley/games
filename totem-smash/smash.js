(() => {
  'use strict';
  const field=document.querySelector('main'), canvas=field.querySelector('canvas');
  const ctx=canvas.getContext('2d'), count=field.querySelector('strong');
  const record=field.querySelector('small'), hints=field.querySelector('footer');
  const art=JSON.parse(document.getElementById('art').textContent).map(src=>{
    const im=new Image(); im.src=src; return im;
  });
  const crops=[[.009,.992],[.145,.858],[.117,.979],[.012,.77],[.009,.988],[.008,.994]];
  const key='totem-smash-best';
  let best=0;
  try { best=Number(localStorage.getItem(key))||0; } catch {}
  let w,h,x,base,size,step,scene=8,score,side,clock=0,last=0;
  let blocks,particles,attack,death,impact,queue=[];
  function resize(){
    w=field.clientWidth; h=field.clientHeight;
    const d=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*d); canvas.height=Math.round(h*d);
    ctx.setTransform(d,0,0,d,0,0);
    x=w/2; base=h*.73; size=Math.min(w*.306,h*.196,180); step=size*.88;
  }
  new ResizeObserver(resize).observe(field);
  resize();
  function addBlock(){
    const previous=blocks.at(-1);
    const wing=blocks.length<2||previous.wing||Math.random()>.58?0:Math.random()<.5?-1:1;
    blocks.push({wing,face:((previous?.face||0)+1+Math.floor(Math.random()*5))%6});
  }
  function reset(){
    blocks=[]; particles=[]; queue=[]; side=-1; attack=null;
    death=null; impact=-10; score=0;
    while(blocks.length<Math.ceil(base/step)+4)addBlock();
    count.textContent=0; record.textContent='BEST '+best; hints.hidden=false;
  }
  reset();
  function begin(dir){
    side=dir;
    attack={start:clock,hit:false};
  }
  function tap(dir){
    if(Arcade.paused||death!==null)return;
    hints.hidden=true;
    if(!attack||(attack.hit&&!queue.length&&clock-attack.start>=.14))begin(dir);
    else queue.push(dir);
  }
  field.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    tap(Number(e.target.dataset.side)|| (e.clientX<x?-1:1));
  });
  hints.addEventListener('click',e=>{if(!e.detail&&e.target.dataset.side)tap(Number(e.target.dataset.side))});
  window.addEventListener('keydown',e=>{
    if(e.repeat)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault(); tap(e.key==='ArrowLeft'?-1:1);
    }
  });
  window.addEventListener('arcadepause',()=>{last=0});
  window.addEventListener('arcaderesume',()=>{last=0});
  function hit(){
    attack.hit=true; impact=clock;
    blocks.shift(); addBlock();
    count.textContent=++score;
    count.animate([{transform:'scale(1.27)'},{transform:'scale(1)'}],160);
    if(score>best){
      record.textContent='BEST '+(best=score);
      try{localStorage.setItem(key,best)}catch{}
    }
    for(let i=0;i<22;i++){
      const a=Math.random()*Math.PI*2, v=.6+Math.random()*3;
      particles.push({t:clock,dir:side,vx:v*Math.cos(a),vy:v*Math.sin(a)-1.5,r:.015+Math.random()*.06});
    }
    if(blocks[0].wing===side){
      queue=[]; death=clock; Arcade.play('loss');
      Arcade.announce(score+' chops','Best '+best,860);
    }else Arcade.play('wood',score%4,.2);
  }
  const clamp=t=>Math.min(1,Math.max(0,t));
  function scenery(){
    const im=art[scene];
    if(im.naturalWidth){
      const scale=Math.max((w+4)/im.naturalWidth,(h+4)/im.naturalHeight);
      const dw=im.naturalWidth*scale,dh=im.naturalHeight*scale;
      ctx.drawImage(im,(w-dw)/2,(h-dh)*.71,dw,dh);
    }else{ctx.fillStyle='#171320';ctx.fillRect(0,0,w,h)}
    const shade=ctx.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#150d2599');shade.addColorStop(.32,'#150d2500');
    shade.addColorStop(.7,'#150d2500');shade.addColorStop(1,'#150d25ad');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  }
  function tower(age){
    while(blocks.length<Math.ceil(base/step)+4)addBlock();
    const drop=step*(1-clamp(age/.112))**2;
    for(let i=0;i<blocks.length;i++){
      const y=base-i*step-drop;
      if(y<-step)break;
      const {wing,face}=blocks[i];
      if(wing&&art[6].naturalWidth){
        ctx.save();ctx.translate(x,y-step*.64);ctx.scale(wing,1);
        ctx.drawImage(art[6],size*.43,-size*.18,size,.37*size);ctx.restore();
      }
      const [top,bottom]=crops[face], height=(step+2)/(bottom-top);
      if(art[face].naturalWidth)ctx.drawImage(art[face],x-size/2,y+1-height*bottom,size,height);
    }
  }
  function chips(){
    particles=particles.filter(p=>clock-p.t<.43);
    for(const p of particles){
      const t=clock-p.t;
      ctx.save();ctx.translate(x+size*(p.dir*.46+t*p.vx),base+size*(-.42+t*p.vy+5*t*t));
      ctx.rotate(t*p.vx*7);ctx.globalAlpha=1-t/.43;
      ctx.fillStyle=p.r<.04?'#fff1aa':'#e49142';
      ctx.fillRect(0,0,size*p.r*1.7,size*p.r);ctx.restore();
    }
  }
  // A shared stone plinth seats the pole and both standing positions.
  function foundation(){
    ctx.save();
    ctx.translate(x,base);
    ctx.scale(size,size);
    const oval=(cx,cy,rx,ry,color)=>{
      ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);
      ctx.fillStyle=color;ctx.fill();
    };
    const slab=(width,y,depth,top,edge,foot)=>{
      const half=width/2;
      const g=ctx.createLinearGradient(0,y,0,y+depth);
      g.addColorStop(0,edge);g.addColorStop(1,foot);
      ctx.beginPath();ctx.roundRect(-half,y,width,depth,.046);
      ctx.fillStyle=g;ctx.fill();ctx.lineWidth=.019;ctx.strokeStyle='#151421';ctx.stroke();
      ctx.beginPath();ctx.roundRect(-half,y-.043,width,.083,.039);
      ctx.fillStyle=top;ctx.fill();
      ctx.beginPath();ctx.moveTo(-half+.04,y+.036);ctx.lineTo(half-.04,y+.036);
      ctx.strokeStyle='#ffdc8c88';ctx.lineWidth=.009;ctx.stroke();
    };
    oval(0,.28,1.47,.115,'#050c1b77');
    oval(0,.26,1.34,.075,'#090e1baf');
    slab(2.59,.19,.091,'#667075','#424959','#232332');
    slab(2.4,.07,.15,'#75685e','#554353','#322b3c');
    slab(2.62,.005,.107,'#ad9571','#7a6355','#433841');
    for(const d of [-1,1]){
      ctx.save();ctx.scale(d,1);
      for(const u of [.43,.8,1.1]){
        ctx.fillStyle='#221d32';ctx.fillRect(u,.11,.017,.102);
        ctx.fillStyle='#bca47f66';ctx.fillRect(u+.017,.11,.012,.092);
      }
      for(let i=0;i<6;i++){
        const u=1.29-i*.047, v=.028+.01*Math.sin(i*7);
        oval(u,v,.053,.052-i*.004,'#224641');
        oval(u,v-.018,.05,.031,'#578044');
        oval(u,v-.038,.026,.011,'#b7bc59');
      }
      ctx.restore();
    }
    slab(1.18,.005,.165,'#eab860','#955234','#442132');
    ctx.fillStyle='#f4c367';ctx.fillRect(-.55,.125,1.1,.014);
    for(let i=-3;i<=3;i++){
      ctx.save();ctx.translate(i*.152,.084);ctx.rotate(Math.PI/4);
      ctx.fillStyle='#4a2631';ctx.fillRect(-.049,-.049,.098,.098);
      ctx.fillStyle=i?'#e1a54b':'#8afadf';ctx.fillRect(-.029,-.029,.058,.058);
      ctx.restore();
    }
    oval(0,0,.51,.038,'#321522b3');
    ctx.restore();
  }
  // The sprite faces the trunk. Project a horizontal swing into the screen
  // by shortening the handle on the backswing, then extending it on contact.
  function hero(t){
    const height=step*1.55, im=art[10];
    const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
    const swing=ease((t-.024)/.086)*(1-ease((t-.125)/.155));
    const fall=death===null?0:clock-death;
    ctx.save();
    ctx.translate(x+side*(size*.5+height*.28),base+size*.008);
    ctx.scale(side*height,height);
    ctx.fillStyle='#1e0b2080';ctx.beginPath();ctx.ellipse(0,0,.25,.035,0,0,7);ctx.fill();
    ctx.translate(fall*.95,fall*(2*fall-.71));
    ctx.rotate(fall*2.3);
    if(im.naturalWidth)ctx.drawImage(im,-.235,-1,.47,1);
    const gx=-.04-.116*swing, gy=-.278-.024*swing;
    ctx.lineCap='round';
    function stroke(ax,ay,bx,by,width,color){
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    stroke(.058,-.30,gx,gy,.106,'#3b1c26');
    stroke(.058,-.30,gx,gy,.082,'#844447');
    if(t>.05&&t<.17){
      ctx.globalAlpha=.78*(1-ease((t-.11)/.06));
      for(const y of [-.35,-.26]){
        stroke(-.1,y,-.14-.24*swing,y-.015,.012,'#fff1aa');
      }
      ctx.globalAlpha=1;
    }
    ctx.translate(gx,gy);
    ctx.rotate(.17-.13*swing);
    const reach=.14+.15*swing;
    stroke(.103,0,-reach,0,.053,'#351a20');
    stroke(.103,0,-reach,0,.029,'#db8b42');
    ctx.save();
    ctx.translate(.374-reach,0);
    ctx.lineJoin='round';ctx.lineWidth=.014;ctx.strokeStyle='#281c2d';
    ctx.beginPath();ctx.moveTo(-.30,-.095);ctx.lineTo(-.42,-.072);
    ctx.quadraticCurveTo(-.485,.044,-.419,.15);
    ctx.lineTo(-.28,.091);ctx.lineTo(-.31,.03);ctx.closePath();
    ctx.fillStyle='#8194aa';ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(-.417,-.061);ctx.quadraticCurveTo(-.47,.048,-.416,.136);
    ctx.lineWidth=.024;ctx.strokeStyle='#f5fcff';ctx.stroke();
    ctx.restore();
    stroke(-.024,0,.022,0,.096,'#341927');
    stroke(-.024,0,.022,0,.076,'#844448');
    ctx.restore();
  }
  function frame(now){
    requestAnimationFrame(frame);
    if(Arcade.paused)return;
    if(last)clock+=Math.min(.05,(now-last)/1000);
    last=now;
    if(death!==null&&clock-death>.94){
      scene=scene===9?7:scene+1;reset();
    }
    let t=attack?clock-attack.start:1;
    if(attack&&!attack.hit&&t>=.11)hit();
    if(queue.length&&attack.hit&&t>=.14){begin(queue.shift());t=0}
    if(t>.36)attack=null;
    const age=clock-impact;
    scenery();
    ctx.save();
    foundation();
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,w,base+1);ctx.clip();
    tower(age);
    ctx.restore();
    hero(t);chips();
    ctx.restore();
    if(death!==null){
      ctx.fillStyle='rgba(216,36,41,'+.34*(1-clamp((clock-death)/.32))+')';
      ctx.fillRect(0,0,w,h);
    }
  }
  requestAnimationFrame(frame);
})();
