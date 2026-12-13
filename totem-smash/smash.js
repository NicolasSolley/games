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
  let blocks,pieces,particles,attack,death,impact,queue=[];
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
    blocks=[]; pieces=[]; particles=[]; queue=[]; side=-1; attack=null;
    death=null; impact=-10; score=0;
    while(blocks.length<Math.ceil(base/step)+4)addBlock();
    count.textContent=0; record.textContent='BEST '+best; hints.hidden=false;
  }
  reset();
  function begin(dir){
    const carry=attack && side===dir ? recovery(clock-attack.start) : 0;
    side=dir;
    attack={start:clock,hit:false,carry};
  }
  function tap(dir){
    if(Arcade.paused||death!==null)return;
    hints.hidden=true;
    if(!attack||(attack.hit&&!queue.length&&clock-attack.start>=cycle))begin(dir);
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
    attack.hit=true; impact=attack.start+contact;
    const removed=blocks.shift();
    pieces.push({face:removed.face,t:impact,dir:side,split:Array.from({length:11},()=>Math.random()*.084-.042)});
    addBlock();
    count.textContent=++score;
    count.animate([{transform:'scale(1.27)'},{transform:'scale(1)'}],160);
    if(score>best){
      record.textContent='BEST '+(best=score);
      try{localStorage.setItem(key,best)}catch{}
    }
    for(let i=0;i<14;i++){
      const angle=Math.random()*2.8-2.7, v=1+Math.random()*2.6;
      particles.push({t:impact,dir:side,angle,vx:-side*v*Math.cos(angle),vy:v*Math.sin(angle)-.35,
        spin:(Math.random()-.5)*29,life:.19+Math.random()*.18,r:.019+Math.random()*.058,
        color:['#904025','#ac5528','#ec9c45'][i%3]});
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
    // Hold briefly at contact, accelerate into the plinth, then settle.
    const f=clamp((age-.018)/.103);
    const drop=step*(1-f*f+.027*Math.sin(clamp((age-.121)/.058)*Math.PI));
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
  // Render each broken half from the original carving, split at the strike.
  function fragments(){
    pieces=pieces.filter(p=>clock-p.t<.34);
    for(const p of pieces){
      const t=clock-p.t;
      const run=t*5.2;
      const [top,bottom]=crops[p.face],height=(step+2)/(bottom-top);
      for(const up of [-1,1]){
        ctx.save();
        ctx.translate(x-p.dir*size*run*(up<0?1.08:.87),base+size*(-.43+(up<0?-2.4:.21)*t+6*t*t));
        ctx.rotate(-p.dir*t*(up<0?4.2:-3.6));
        ctx.globalAlpha=1-smooth((t-.12)/.205);
        ctx.beginPath();
        for(let j=0;j<=10;j++)ctx.lineTo(size*(j-5)*.1,size*p.split[j]);
        ctx.lineTo(size*.5,up*step*.5);ctx.lineTo(-size*.5,up*step*.5);ctx.closePath();
        ctx.clip();
        if(art[p.face].naturalWidth)ctx.drawImage(art[p.face],-size/2,step/2-height*bottom,size,height);
        ctx.beginPath();
        for(let j=0;j<=10;j++)ctx.lineTo(size*(j-5)*.1,size*p.split[j]);
        ctx.lineWidth=.076*size;ctx.strokeStyle='#8a452d';ctx.stroke();
        ctx.lineWidth=.046*size;ctx.strokeStyle='#f4b960';ctx.stroke();
        ctx.restore();
      }
    }
  }
  function chips(){
    particles=particles.filter(p=>clock-p.t<p.life);
    for(const p of particles){
      const t=clock-p.t,f=t/p.life;
      ctx.save();ctx.translate(x+size*(p.dir*.433+t*p.vx),base+size*(-.435+t*p.vy+6*t*t));
      ctx.rotate(p.angle+t*p.spin);
      ctx.scale(p.r*size,p.r*size);ctx.globalAlpha=1-smooth((f-.45)/.55);
      ctx.fillStyle=p.color;
      ctx.beginPath();ctx.moveTo(-1,0);ctx.lineTo(.4,-.38);ctx.lineTo(1,.05);
      ctx.lineTo(-.31,.37);ctx.closePath();ctx.fill();
      ctx.fillStyle='#ffe2a4';ctx.beginPath();ctx.moveTo(-1,0);ctx.lineTo(.4,-.38);ctx.lineTo(.82,0);ctx.fill();
      ctx.restore();
    }
    const age=clock-impact;
    if(age<.082){
      ctx.save();ctx.translate(x+side*size*.427,base-size*.44);
      const r=size*(.17+.09*age/.082);ctx.scale(r,r);
      ctx.globalAlpha=1-age/.082;
      ctx.beginPath();
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8,dist=j%2?.21:j%4?.68:1;
        ctx.lineTo(Math.cos(a)*dist,Math.sin(a)*dist);
      }
      ctx.fillStyle='#ffefaa';ctx.fill();ctx.restore();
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
  const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
  const contact=.095, cycle=.165;
  const recovery=t=>1-smooth((t-contact-.012)/.105);
  // Local units are one block wide. Positive X always points toward the pole.
  function hero(t){
    const wind=smooth(t/.034)*(1-smooth((t-.034)/.052));
    const drive=smooth((t-.034)/(contact-.034));
    const swing=drive*recovery(t)+(attack?.carry||0)*(1-smooth(t/.034));
    const settle=Math.sin(clamp((t-.184)/.14)*Math.PI);
    const fall=death===null?0:clock-death;
    const breath=Math.sin(clock*3.7)*.009;
    const lean=.075*swing-.056*wind-.016*settle;
    const lift=breath-.025*wind+.045*swing;
    const ink='#30172a';
    function line(ax,ay,bx,by,width,color){
      ctx.strokeStyle=color;ctx.lineWidth=width;
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
    }
    function oval(cx,cy,rx,ry,color){
      ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    }
    function shape(points,color,edge=.015){
      ctx.beginPath();
      for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
      if(edge){ctx.lineWidth=edge;ctx.strokeStyle=ink;ctx.stroke()}
    }
    ctx.save();
    ctx.translate(x+side*size*.95,base);
    ctx.scale(-side*size,size);
    ctx.lineCap='round';ctx.lineJoin='round';
    oval(0,.002,.33,.043,'#1b142aaa');
    ctx.translate(-fall*1.38,fall*(3*fall-1.1));
    ctx.rotate(-fall*2.9);
    // Braced legs with both soles planted while the torso twists.
    for(const d of [1,-1]){
      const foot=d*.157;
      line(lean+d*.1,-.34+lift,foot,-.07,.157,ink);
      line(lean+d*.1,-.34+lift,foot,-.07,.121,'#54354a');
      ctx.save();ctx.translate(foot,-.008);
      shape([-.082,0,-.068,-.17,.056,-.17,.074,-.098,.132,-.069,.139,0],'#683634');
      line(-.065,-.151,.052,-.151,.037,'#eab777');
      line(.065,-.08,.11,-.06,.018,'#bd7051');
      line(-.082,0,.136,0,.03,ink);ctx.restore();
    }
    const gx=-.125+.267*swing-.105*wind,gy=-.429+.002*swing-.016*wind;
    const angle=-.41-.33*wind+.38*swing-.055*settle;
    const ux=Math.cos(angle),uy=Math.sin(angle);
    // Both grips live on the same rigid shaft. Solve each bent elbow from
    // the shoulder and hand positions, so the fists follow the blade.
    function arm(near){
      const sx=lean+(near?-.153:.121),sy=-.719+lift;
      const hand=near?-.048:.081;
      const hx=gx+ux*hand,hy=gy+uy*hand;
      const dx=hx-sx,dy=hy-sy,len=Math.max(.001,Math.hypot(dx,dy));
      const bend=Math.sqrt(Math.max(0,.241**2-len*len*.25));
      const ex=(sx+hx)/2-bend*dy/len,ey=(sy+hy)/2+bend*dx/len;
      line(sx,sy,ex,ey,.19,ink);line(ex,ey,hx,hy,.16,ink);
      line(sx,sy,ex,ey,.159,near?'#c35034':'#893139');
      line(sx,sy,(sx+ex)/2,(sy+ey)/2,.165,near?'#ec8050':'#c56641');
      line(sx-.031,sy-.03,(sx+ex)/2-.034,(sy+ey)/2-.024,.051,'#ffa965');
      line(.4*sx+.6*ex,.4*sy+.6*ey,.34*sx+.66*ex,.34*sy+.66*ey,.16,'#a63830');
      line(ex,ey,hx,hy,.13,near?'#8a4240':'#562d38');
      line(ex,ey,ex*.64+hx*.36,ey*.64+hy*.36,.137,'#ce7444');
      line(ex-.02,ey-.036,hx-.016,hy-.035,.022,'#ec9b59');
    }
    arm(false);
    ctx.save();ctx.translate(lean,lift);
    shape([-.2,-.72,-.125,-.84,.134,-.838,.206,-.69,.19,-.4,.236,-.238,
      .014,-.207,-.207,-.25,-.194,-.44],'#a83c29');
    shape([-.094,-.75,.102,-.77,.122,-.244,-.05,-.235],'#e57937',0);
    line(-.193,-.342,.191,-.333,.092,ink);
    line(-.19,-.351,.189,-.342,.052,'#814034');
    shape([.031,-.391,.137,-.386,.135,-.299,.027,-.299],'#ffbd50');
    oval(.085,-.344,.026,.024,'#642f2a');
    for(let j=0;j<7;j++)oval(-.192+j*.062,-.777+.076*Math.sin(j*.52),.063,.076,'#ffe1a3');
    // Keep the painted helmet, face and beard independent of the arms.
    ctx.translate(.02+lean*.55,-.81);
    ctx.rotate(.13*swing-.095*wind+.031*settle);
    ctx.beginPath();
    ctx.moveTo(-.328,-.59);ctx.lineTo(.34,-.59);ctx.lineTo(.34,.19);
    ctx.lineTo(.093,.19);ctx.lineTo(-.053,.102);ctx.lineTo(-.111,-.095);ctx.lineTo(-.12,-.198);
    ctx.lineTo(-.328,-.265);ctx.closePath();ctx.clip();
    ctx.scale(-1,1);
    if(art[10].naturalWidth)ctx.drawImage(art[10],-.321,-.56,.642,1.365);
    ctx.restore();
    arm(true);
    // Sweep from the raised side of the body through a shallow arc.
    if(t>.046&&t<.15){
      ctx.save();ctx.globalAlpha=.74*(1-smooth((t-.094)/.056));
      const end=angle+.08;
      ctx.translate(gx,gy);
      for(let i=0;i<2;i++){
        ctx.strokeStyle=i?'#ffffffbc':'#ffe0937a';
        ctx.lineWidth=i?.013:.051;
        ctx.beginPath();ctx.arc(0,0,.434+i*.037,end-.65*drive,end);ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();ctx.translate(gx,gy);ctx.rotate(angle);
    line(-.158,0,.376,0,.066,ink);
    line(-.158,0,.376,0,.04,'#b96733');
    line(-.145,-.009,.362,-.009,.012,'#ffce75');
    const steel=ctx.createLinearGradient(.26,-.117,.44,.112);
    steel.addColorStop(0,'#f1feff');steel.addColorStop(.31,'#9ac0ce');
    steel.addColorStop(.33,'#60869b');steel.addColorStop(.8,'#304866');steel.addColorStop(1,'#bfebff');
    ctx.beginPath();ctx.moveTo(.274,-.064);ctx.lineTo(.452,-.12);
    ctx.quadraticCurveTo(.518,.012,.428,.153);
    ctx.lineTo(.321,.096);ctx.lineTo(.313,.042);ctx.lineTo(.274,.038);ctx.closePath();
    ctx.fillStyle=steel;ctx.fill();ctx.lineWidth=.018;ctx.strokeStyle=ink;ctx.stroke();
    ctx.beginPath();ctx.moveTo(.447,-.099);ctx.quadraticCurveTo(.498,.007,.426,.134);
    ctx.lineWidth=.025;ctx.strokeStyle='#f4ffff';ctx.stroke();
    line(.318,-.063,.318,.033,.034,'#d28d37');
    oval(.365,-.007,.023,.023,ink);oval(.365,-.009,.013,.013,'#ffd774');
    for(const u of [.081,-.048]){
      oval(u,0,.076,.079,ink);oval(u,-.002,.06,.062,'#71393d');
      line(u-.034,-.025,u+.026,-.035,.024,'#bc6f54');
      line(u+.007,-.002,u+.021,.036,.01,'#44212f');
    }
    ctx.restore();ctx.restore();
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
    if(attack&&!attack.hit&&t>=contact)hit();
    if(queue.length&&attack.hit&&t>=cycle){begin(queue.shift());t=0}
    if(t>.36)attack=null;
    const age=clock-impact;
    scenery();
    ctx.save();
    foundation();
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,w,base+1);ctx.clip();
    tower(age);
    ctx.restore();
    fragments();hero(t);chips();
    ctx.restore();
    if(death!==null){
      ctx.fillStyle='rgba(216,36,41,'+.34*(1-clamp((clock-death)/.32))+')';
      ctx.fillRect(0,0,w,h);
    }
  }
  requestAnimationFrame(frame);
})();
