(() => {
  const canvas=document.querySelector('#game'),button=document.querySelector('#startBtn');
  const {c,reduce,tau,shape,disk,halo,gradient,label,start}=makeStage(canvas,step,paint);
  const floor=31,base=214;
  let tower,moving,fragments,dust,cam,vel,combo,peak,score,impact,dead,caption,phase='menu',best=0;
  try{best=Math.max(0,parseInt(localStorage.getItem('stackUp.best'),10)||0);}catch{}
  function spawn(){
    const prev=tower.at(-1),dir=tower.length%2?1:-1;
    // Keep a sliver recoverable. The next floor still needs to overlap it.
    const w=Math.min(base,Math.max(22,prev.w+(combo?10:0)));
    moving={x:dir===1?-w*.28:400-w*.72,w,dir,hue:(195+tower.length*9)%360,age:0};
  }
  function reset(){
    tower=[{x:93,w:base,hue:195}];
    altitude=opening=0;cam=vel=combo=peak=score=impact=dead=0;caption=null;
    fragments=[];dust=[];spawn();
  }
  function begin(){
    button.hidden=true;phase='play';reset();Arcade.play('bell',3);
  }
  function slice(x,w,d){
    if(w<.1)return;
    fragments.push({x,w,hue:moving.hue,y:tower.length*floor,vy:48,dir:d,age:0});
  }
  function drop(){
    if(phase==='menu'){begin();return;}
    if(phase==='miss'){if(dead>.32){reset();phase='play';}return;}
    const prev=tower.at(-1),m=moving;
    const left=Math.max(prev.x,m.x),right=Math.min(prev.x+prev.w,m.x+m.w);
    const center=prev.x+prev.w/2,offset=m.x+m.w/2-center;
    if(right<=left) {
      slice(m.x,m.w,Math.sign(offset));phase='miss';dead=0;Arcade.play('loss');return;
    }
    let perfect=Math.abs(offset)<=Math.min(7,Math.max(4,prev.w*.47));
    const n=tower.length;
    if(perfect){
      combo++; peak=Math.max(combo,peak);
      m.x=center-m.w/2;
      caption={text:combo===1?'Perfect':'Perfect ×'+combo,age:0};
      Arcade.play('bell',Math.min(10,combo+1),.23);
    } else {
      combo=0;
      slice(m.x,left-m.x,-1);slice(right,m.x+m.w-right,1);
      m.w=Math.max(5,right-left);
      m.x=(left+right-m.w)/2;
      Arcade.play('wood',n%5,.3);
    }
    score+=Math.max(1,combo);
    if(score>best){best=score;try{localStorage.setItem('stackUp.best',best);}catch{}}
    if(n%10===0){caption={text:'Floor '+n,age:0};Arcade.play('win');}
    tower.push(m);impact=1;
    for(let i=0;i<(perfect?26:9);i++) {
      const side=i%2?1:-1;
      dust.push({x:m.x+(side>0?m.w:0),y:n*floor,dx:side*(22+Math.random()*110),dy:32+Math.random()*142,t:0});
    }
    spawn();
  }
  button.onclick=begin;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||phase==='menu')return;
    e.preventDefault();drop();
  };
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    if(['Space','Enter','ArrowDown'].includes(e.code)){e.preventDefault();drop();}
    if(e.code==='KeyR'&&phase!=='menu'){reset();phase='play';}
  });
  function step(dt,h) {
    opening+=dt;
    altitude+=(tower.length-1-altitude)*(reduce?1:1-Math.exp(-4*dt));
    if(phase==='miss')dead+=dt;
    if(phase!=='miss'){
      const m=moving;
      m.age+=dt;
      m.x+=m.dir*Math.min(350,151+tower.length*3)*dt;
      const min=-m.w*.28,max=400-m.w*.72;
      if(m.x<min||m.x>max){m.dir*=-1;m.x=Math.max(min,Math.min(max,m.x));}
    }
    // Damped camera and independent landing recoil. Neither changes overlap.
    const target=Math.max(0,tower.length*floor-h*.41);
    vel+=(177*(target-cam)-25*vel)*dt;cam+=vel*dt;
    impact=Math.max(0,impact-dt*4.8);
    if(caption && (caption.age+=dt)>.84)caption=null;
    for(const s of fragments){
      s.age+=dt;s.vy-=1480*dt;s.y+=s.vy*dt;s.x+=s.dir*88*dt;
    }
    fragments=fragments.filter(s=>s.age<1.5);
    for(const p of dust){p.t+=dt;p.x+=p.dx*dt;p.dy-=426*dt;p.y+=p.dy*dt;}
    dust=dust.filter(p=>p.t<.52);
  }
  let altitude=0,opening=0;
  function city(h,t){
    const sat=v=>Math.min(1,Math.max(0,v));
    const dusk=sat(altitude/7),night=sat((altitude-6)/7),space=sat((altitude-12)/7);
    if(reduce)t=0;
    function sky(alpha,...colors){
      if(!alpha)return;
      c.globalAlpha=alpha;c.fillStyle=gradient(0,0,0,h,...colors);c.fillRect(0,0,400,h);
    }
    sky(1,'#2462ae','#75c9ee','#ffe7be');
    sky(dusk,'#272560','#cc5886','#ffb652');
    sky(night,'#090c31','#33246b','#458ca6');
    sky(space,'#040719','#160e38','#092459');
    c.globalAlpha=1-night;
    const sun=h*(.39+dusk*.32);
    halo(302,sun,138,'#ffe2a391');disk(302,sun,39,'#fff0ad');
    for(let i=0;i<6;i++){
      const x=((i*153+t*6)%560)-80,y=h*(.13+i*.077)+cam*.4;
      for(let j=-2;j<=2;j++)disk(x+j*16,y,23-5*Math.abs(j),'#fff7ed44');
    }
    c.globalAlpha=space;
    halo(66,h*.52,241,'#5434ae85');halo(350,h*.28,176,'#007c9875');
    for(let i=0;i<165;i++){
      c.globalAlpha=night*(.63+.24*Math.sin(t*1.9+i));
      const x=i*137%400,y=(i*97+cam*.09)%h;
      disk(x,y,i%6?.7:1.6,'#fffde9');
      if(i%18===0){c.fillStyle='#a7ecff';c.fillRect(x-4,y-.4,8,.8);c.fillRect(x-.4,y-4,.8,8)}
    }
    c.globalAlpha=space;
    if(space){
      for(let i=0;i<2;i++){
        c.save();c.translate(i?55:331,h*(i?.51:.25)+32*Math.sin(cam*.001+i));c.rotate(-.33);
        const r=i?28:51;
        halo(0,0,r*1.6,i?'#4ec7ff87':'#ff955987');
        const ring=(a,b)=>{c.beginPath();c.ellipse(0,0,r*1.54,r*.28,0,a,b);c.strokeStyle='#ffd299b0';c.lineWidth=6;c.stroke()};
        if(!i)ring(Math.PI,tau);
        disk(0,0,r,i?gradient(-r,-r,r,r,'#bbffff','#2869be','#110f40'):gradient(-r,-r,r,r,'#fff29c','#ed866a','#421653','#110d2b'));
        c.save();c.clip();
        for(let j=-3;j<4;j++){c.fillStyle='#fff4ce25';c.fillRect(-r,j*r*.24,2*r,j%2?3:7)}
        c.restore();if(!i)ring(0,Math.PI);c.restore();
      }
      for(let i=0;i<9;i++){
        c.save();c.translate((i*171+t*4)%490-45,(i*117+cam*.4+t*6)%(h+90)-45);c.rotate(i+t*.07);
        const r=5+i%4*3;c.scale(r,r);
        shape('#655779',-1,0,-.4,-.9,.6,-.7,1,.4,.2,.8,-.6,.7);
        shape('#a591af',-1,0,-.4,-.9,.6,-.7,0,-.25);disk(.2,.15,.29,'#403957');c.restore();
      }
      c.save();c.translate((t*17+115)%540-70,h*.34+18*Math.sin(t*.5));c.rotate(.35);
      for(const s of [-1,1]){
        c.fillStyle='#81bdf3';c.fillRect(0,-1,s*39,3);
        for(let i=0;i<3;i++){c.fillStyle='#5294dc';c.fillRect(s*(12+i*9),-9,s*8,18);c.fillStyle='#b6e4fd';c.fillRect(s*(12+i*9),-1,s*8,1)}
      }
      c.fillStyle='#ffcf62';c.fillRect(-8,-12,16,24);disk(0,-11,6,'#fff4d7');c.restore();
      c.save();c.translate(38+((t*27+75)%360),h+65-((t*86+h*.3)%(h+160)));c.rotate(.31);
      halo(0,24,35,'#ff733ccc');shape('#ffae3b',-6,14,0,37+4*Math.sin(t*21),6,14);
      shape('#ff624d',-13,19,-6,-3,6,-3,13,19,0,12);
      shape('#dbf6ff',-7,14,-7,-10,0,-24,7,-10,7,14);
      shape('#ff624d',-7,-10,0,-24,7,-10);disk(0,-3,4,'#205284');c.restore();
    }
    c.globalAlpha=1-space;
    const ground=h*.84+cam;
    for(let layer=0;layer<3;layer++){
      const unit=19+layer*12;
      for(let i=-1;i*unit<400;i++){
        const rise=reduce?1:1-(1-sat((opening-.04*((i+3)%5)-layer*.09)/.8))**3;
        const x=i*unit,roof=h*.84+cam*(.35+.2*layer)-rise*(h*(.32-.085*layer)+Math.sin(i*41+layer*13)*52);
        if(roof>h+40)continue;
        c.fillStyle=['#6669a4','#3c427a','#20274b'][layer];
        c.fillRect(x,roof,unit+1,h);c.fillRect(x+4,roof-7,unit*.54,9);
        c.fillStyle='#ffc48b55';c.fillRect(x,roof,3,h);
        if(i%4===1){c.fillRect(x+10,roof-31,2,31);disk(x+11,roof-32,1.7,'#ff8987')}
        for(let j=1;roof+j*12<h;j++)for(let col=0;col<3;col++){
          c.fillStyle=Math.sin(i*63+j*14+col*32)<dusk-.62?'#ffd391':'#a0e2ff61';
          c.fillRect(x+4+col*unit*.28,roof+j*12,unit*.16,4);
        }
      }
    }
    c.globalAlpha=1;
    if(ground<h){
      c.fillStyle='#595477';c.fillRect(0,ground,400,h);
      c.fillStyle='#24263f';c.fillRect(0,ground+16,400,52);
      c.fillStyle='#f8daac';for(let x=0;x<400;x+=42)c.fillRect(x,ground+41,23,2);
      for(let i=0;i<2;i++){
        const x=i?430-(t*51+70)%480:(t*68+44)%480-40,y=ground+31+i*24;
        c.fillStyle=i?'#f86459':'#ffbe3b';c.fillRect(x,y-8,33,9);c.fillRect(x+6,y-14,19,7);
        c.fillStyle='#34567a';c.fillRect(x+8,y-13,14,5);for(let j of [6,26])disk(x+j,y,4,'#121424');
      }
    }
  }
  function block(x,y,w,hue,lit){
    const tint=l=>'hsl('+hue+' 84% '+l+'%)';
    shape(tint(79),x,y,x+14,y-11,x+w+14,y-11,x+w,y);
    shape(tint(32),x+w,y,x+w+14,y-11,x+w+14,y+floor-11,x+w,y+floor);
    c.fillStyle=gradient(x,y,x,y+floor,tint(66),tint(45));
    c.fillRect(x,y,w,floor);
    c.fillStyle='#ffffff95';c.fillRect(x,y,w,2);
    const count=Math.floor(w/15);
    for(let k=0;k<count;k++){
      const left=x+(w-count*15)/2+k*15+2;
      c.fillStyle='#14205288';c.fillRect(left,y+7,10,17);
      c.fillStyle=lit||Math.sin(k*67+hue)>.44?'#fff0ba':'#bcfaff78';
      c.fillRect(left+1,y+8,8,13);
      c.fillStyle='#1420524a';c.fillRect(left,y+14,10,1.5);
    }
    c.fillStyle='#10133342';c.fillRect(x,y+floor-3,w,3);
  }
  function paint(h,t){
    city(h,t);
    const baseY=h*.84+cam;
    const bounce=reduce?0:Math.sin(impact*Math.PI*2)*impact*5;
    for(let i=Math.max(0,Math.floor((baseY-h)/floor)-2);i<tower.length;i++){
      const b=tower[i];block(b.x,baseY-(i+1)*floor+bounce,b.w,b.hue,impact>.65&&i===tower.length-1&&combo);
    }
    const y=baseY-(tower.length+1)*floor;
    if(phase!=='miss'){
      const m=moving,prev=tower.at(-1);
      const up=reduce?0:Math.max(0,1-m.age*5)**2*22;
      c.save();c.setLineDash([4,4]);c.strokeStyle='#fff9';c.lineWidth=1.6;
      c.strokeRect(prev.x,y,prev.w,floor);c.restore();
      const center=prev.x+prev.w/2;
      const linedUp=Math.abs(m.x+m.w/2-center)<=Math.min(7,Math.max(4,prev.w*.47));
      block(m.x,y-up,m.w,m.hue,linedUp);
      if(phase==='play'){
        // Two center marks meet even when a recovery floor is wider than its support.
        const ink=linedUp?'#fff27a':'#f4faff';
        const mx=m.x+m.w/2;
        shape(ink,mx-6,y-up-21,mx+6,y-up-21,mx,y-up-12);
        shape(ink,center-6,y+floor+10,center+6,y+floor+10,center,y+floor+1);
      }
    }
    for(const s of fragments){
      c.save();c.translate(s.x+s.w/2,baseY-s.y-floor/2);c.rotate(s.dir*s.age*3.8);
      block(-s.w/2,-floor/2,s.w,s.hue,false);c.restore();
    }
    if(!reduce)for(const p of dust){
      disk(p.x,baseY-p.y,2.5*(1-p.t/.52),'#fff4c5');
    }
    if(phase==='menu'){
      label('Stack Up',200,h*.32,59);
      label('Tap when the edges line up',200,h*.32+58,17,'#fff2de',650);
    }else{
      label(score,200,h*.115,58+impact*5);
      label('BEST  '+best+'     /     FLOOR  '+(tower.length-1),200,h*.115+50,14,'#e9dcff');
      if(caption&&phase==='play') {
        c.globalAlpha=Math.min(1,(.84-caption.age)*5);
        label(caption.text,200,y-48-caption.age*35,22,'#fff7b4');c.globalAlpha=1;
      }
      if(phase==='miss'){
        c.fillStyle='rgba(12,11,44,'+Math.min(.65,dead*2)+')';c.fillRect(0,0,400,h);
        label(score+' points',200,h*.39,46);
        label((tower.length-1)+' floors'+(peak?'   ·   Best combo ×'+peak:''),200,h*.39+54,17,'#e4daff');
        if(dead>.32)label('Tap to rebuild',200,h*.59,21,'#ffda7d');
      }
    }
  }
  reset();start();
  window.__stackup={get score(){return score}, get state(){return phase},get best(){return best},get blocks(){return tower.length}};
})();
