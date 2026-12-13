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
  let w,h,x,base,size,step,scene=8,score,side,from,clock=0,last=0;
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
    blocks=[]; particles=[]; queue=[]; side=from=-1; attack=null;
    death=null; impact=-10; score=0;
    while(blocks.length<Math.ceil(base/step)+4)addBlock();
    count.textContent=0; record.textContent='BEST '+best; hints.hidden=false;
  }
  reset();
  function begin(dir){
    from=side; side=dir;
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
  // Pose in character-height units. Keep boots planted while the shoulders
  // turn and the arms extend from the painted cuffs to the moving grip.
  function hero(t){
    const height=step*1.55, im=art[10];
    const travel=1-(1-clamp(t/.084))**3;
    const pos=from+(side-from)*travel;
    const wind=clamp(t/.045), strike=clamp((t-.045)/.065)**1.6;
    const recover=clamp((t-.15)/.20);
    const settle=1-recover*recover*(3-2*recover);
    const drive=strike*settle, back=wind*(1-strike);
    const fall=death===null?0:clock-death;
    ctx.save();
    ctx.translate(x+pos*(size*.5+height*.28),base+3);
    ctx.scale(side*height,height);
    ctx.fillStyle='#1e0b2055';ctx.beginPath();ctx.ellipse(0,0,.25,.044,0,0,7);ctx.fill();
    ctx.translate(fall*.95,fall*(2*fall-.71));
    ctx.rotate(fall*2.3);
    ctx.translate(0,-.12);
    ctx.rotate(.16*back-.19*drive);
    ctx.scale(1,1-.075*drive+.008*Math.sin(clock*3));
    ctx.translate(0,.12);
    if(im.naturalWidth)ctx.drawImage(im,-.235,-1,.47,1);
    const gx=-.034-.119*drive+.018*back, gy=-.273-.17*back-.022*drive;
    ctx.lineCap='round';
    function stroke(ax,ay,bx,by,width,color){
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    stroke(.058,-.30,gx,gy,.106,'#3b1c26');
    stroke(.058,-.30,gx,gy,.082,'#844447');
    ctx.translate(gx,gy);
    const angle=.68+back*.78-drive*.70;
    if(t>.045&&t<.18){
      ctx.globalAlpha=.76*(1-clamp((t-.11)/.07));
      ctx.beginPath();ctx.arc(0,0,.39,Math.PI+angle,Math.PI+1.49);
      ctx.lineWidth=.045;ctx.strokeStyle='#ffedb0';ctx.stroke();
      ctx.globalAlpha=1;
    }
    ctx.rotate(angle);
    stroke(.103,0,-.374,0,.053,'#351a20');
    stroke(.103,0,-.374,0,.029,'#db8b42');
    ctx.lineJoin='round';ctx.lineWidth=.014;ctx.strokeStyle='#281c2d';
    ctx.beginPath();ctx.moveTo(-.30,-.095);ctx.lineTo(-.42,-.072);
    ctx.quadraticCurveTo(-.485,.044,-.419,.15);
    ctx.lineTo(-.28,.091);ctx.lineTo(-.31,.03);ctx.closePath();
    ctx.fillStyle='#8194aa';ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(-.417,-.061);ctx.quadraticCurveTo(-.47,.048,-.416,.136);
    ctx.lineWidth=.024;ctx.strokeStyle='#f5fcff';ctx.stroke();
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
    ctx.translate(0,Math.sin(age*68)*Math.exp(-age*22)*4);
    tower(age);hero(t);chips();
    ctx.restore();
    if(death!==null){
      ctx.fillStyle='rgba(216,36,41,'+.34*(1-clamp((clock-death)/.32))+')';
      ctx.fillRect(0,0,w,h);
    }
  }
  requestAnimationFrame(frame);
})();
