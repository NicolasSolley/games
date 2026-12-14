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
    cam=vel=combo=peak=score=impact=dead=0;caption=null;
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
  const fade=value=>{const a=Math.max(0,Math.min(1,value));return a*a*(3-2*a)};
  const mix=(a,b,u)=>'rgb('+[16,8,0].map(n=>Math.round((a>>n&255)*(1-u)+(b>>n&255)*u)).join(',')+')';
  function tree(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);
    shape('#85432b',-5,0,-2,-71,3,-72,6,0);
    shape('#573634',0,0,2,-37,22,-65,4,-45,4,0);
    shape('#763c2a',0,-22,-23,-58,1,-33);
    for(const [a,b,r] of [[-15,-60,20],[15,-58,17],[0,-78,26],[-6,-92,15]]){
      disk(a,b,r,'#197854');disk(a+2,b-5,r*.9,'#36ad52');disk(a+6,b-10,r*.68,'#84cf45');
      disk(a+11,b-14,r*.3,'#bbe854');
    }
    c.restore();
  }
  function city(h,t){
    if(reduce)t=0;
    const alt=cam/floor,orbit=fade((alt-12)/43),night=fade((alt-28)/45);
    c.fillStyle=gradient(0,0,0,h,mix(0x1374da,0x070821,fade(alt/42)),
      mix(0x42bef9,0x17103a,orbit),mix(0x94eaff,0x22225b,orbit),mix(0xfff9be,0x347bcd,night));
    c.fillRect(0,0,400,h);
    if(orbit>0){
      c.save();c.globalAlpha=orbit;
      halo(304,h*.42,225,'#9255ec57');halo(21,h*.23,162,'#2185f149');
      for(let i=0;i<135;i++){
        c.globalAlpha=orbit*(.67+.27*Math.sin(t*1.7+i*31));
        const x=i*137%400,y=(i*97+cam*.025)%h;
        disk(x,y,i%6?.69:1.4,'#fff');
        if(i%17===0){c.fillStyle='#bbedff';c.fillRect(x-3,y-.45,6,1);c.fillRect(x-.45,y-3,1,6)}
      }
      c.globalAlpha=orbit;
      const moon=h*.24+Math.sin(alt*.034)*36;
      halo(63,moon,81,'#8cbdff5c');disk(63,moon,31,'#c7d6ff');disk(70,moon-5,25,'#edf3ff');
      for(const [dx,dy,r] of [[14,-3,6],[9,12,3],[-5,-15,5],[-6,4,2]])disk(63+dx,moon+dy,r,'#c6d3f0');
      const horizon=h*(.58+.24*night);
      c.globalAlpha=fade((alt-31)/17);
      c.save();c.beginPath();c.arc(190,horizon+550,550,0,tau);c.clip();
      c.fillStyle=gradient(0,horizon,0,horizon+155,'#fff','#64faff','#2492ec','#183992','#0a1656');
      c.fillRect(0,horizon,400,h);
      for(let i=0;i<38;i++){
        const x=i*143%451-23;
        c.fillStyle='#c4fbff4d';c.beginPath();c.ellipse(x,horizon+26+i*59%82,9+i%29,1+i%4,(x-190)*.0016,0,tau);c.fill();
      }
      c.restore();
      const px=(t*14)%540-70,py=h*.36+Math.sin(t*.6)*13;
      c.translate(px,py);c.rotate(-.38);
      c.fillStyle='#ffc768';c.fillRect(-25,-1,50,2);c.fillRect(-6,-8,12,16);
      for(let i=-3;i<=3;i++)if(i){c.fillStyle='#6ba0ff';c.fillRect(i*8-3,-6,6,12)}
      c.restore();
    }
    c.globalAlpha=1-orbit;
    const sunY=h*.208+cam*.085;
    halo(313,sunY,119,'#fffaafa1');disk(313,sunY,32,'#fffdda');
    for(let i=0;i<13;i++){
      const x=((i*179+t*(4+i%3*3))%630)-110,y=h*(.17+i*.117% .59)+cam*(.23+.036*(i%4))-Math.floor(i/6)*h*.65;
      if(y<-50||y>h+35)continue;
      c.save();c.translate(x,y);const k=.52+i%4*.25;c.scale(k,k);
      for(const [a,b,r] of [[-41,1,14],[-22,-5,22],[0,-12,26],[25,-4,19],[44,3,11]]){
        disk(a,b,r,'#c3eaff');disk(a,b-5,r*.94,'#fffefa')
      }
      c.fillStyle='#e9faff';c.fillRect(-45,0,93,13);c.restore()
    }
    c.globalAlpha=1;
    if(alt<25){
      for(let layer=0;layer<3;layer++){
        const base=h*(.71+.088*layer)+cam*(.38+.19*layer);
        c.fillStyle=['#75bed1','#3ea8a0','#65c565'][layer];
        c.beginPath();c.moveTo(0,h);
        for(let x=0;x<=400;x+=4)c.lineTo(x,base+Math.sin(x*.019+layer*4)*31+Math.sin(x*.043)*9);
        c.lineTo(400,h);c.fill();
      }
      const yard=h-Math.min(76,h*.1)+cam;
      c.fillStyle='#9bdf4d';c.fillRect(0,yard-31,400,34);
      if(yard<h+136){
        for(let j=0;j<16;j++)tree(j*29,yard-28,.39+.14*Math.cos(j*14));
        for(const [a,k] of [[66,.78],[330,.83],[16,1.3],[381,1.19]])tree(a,yard-12,k);
        for(let i=0;i<60;i++)disk(i*153%400,yard-12-i*7%10,1.9,i%3?'#fffdd1':'#ff804d')
      }
      c.globalAlpha=1-fade((alt-8)/14);
      for(let j=0;j<7;j++){
        const x=((t*23+119+j*32)%590)-79,y=h*.44+cam*.18+Math.sin(t*1.7+j)*4+Math.abs(j-3)*12;
        const dy=Math.sin(t*6+j*2)*5;
        c.strokeStyle='#154874';c.lineWidth=1.9;c.beginPath();c.moveTo(x-9,y+dy);c.quadraticCurveTo(x-3,y-3,x,y+2);c.quadraticCurveTo(x+3,y-3,x+9,y+dy);c.stroke()
      }
      c.globalAlpha=1;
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
    const baseY=h-Math.min(76,h*.1)+cam;
    if(baseY<h+14){
      // The plinth stays fixed to street level as the camera climbs.
      const y=baseY;
      c.fillStyle=gradient(0,y,0,y+75,'#67839b','#49597a','#39465d');
      c.fillRect(0,y-11,400,h-y+11);
      shape('#d2dee1',0,y-11,400,y-11,400,y,0,y);
      c.fillStyle='#161938';c.fillRect(0,y+5,400,5);
      c.fillStyle='#ffce83';
      for(let i=-9;i<400;i+=46)c.fillRect(i,y+29,25,3);
      c.fillStyle='#44476d';c.fillRect(0,y+52,400,3);
      shape('#253057',77,y,91,y-12,335,y-12,321,y);
      c.fillStyle='#181f40';c.fillRect(77,y,244,10);
      c.fillStyle='#7adff8';c.fillRect(77,y,244,2);
    }
    const bounce=reduce?0:Math.sin(impact*Math.PI*2)*impact*5;
    for(let i=Math.max(0,Math.floor((baseY-h)/floor)-2);i<tower.length;i++){
      const b=tower[i];block(b.x,baseY-(i+1)*floor+(i?bounce:0),b.w,b.hue,impact>.65&&i===tower.length-1&&combo);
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
    c.save();c.shadowColor='#103470';c.shadowBlur=7;c.shadowOffsetY=2;
    if(phase==='menu'){
      label('Stack Up',200,h*.32,59);
      label('Tap when the edges line up',200,h*.32+58,17,'#fff2de',650);
    }else{
      label(score,200,h*.115,58+impact*5);
      label('BEST  '+best+'     /     FLOOR  '+(tower.length-1),200,h*.115+50,14,'#ffffff');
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
    c.restore();
  }
  reset();start();
  window.__stackup={get score(){return score}, get state(){return phase},get best(){return best},get blocks(){return tower.length}};
})();
