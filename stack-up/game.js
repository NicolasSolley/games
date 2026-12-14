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
  function city(h,t){
    c.fillStyle=gradient(0,0,0,h,'#101132','#393675','#ae6490','#ffb578');
    c.fillRect(0,0,400,h);
    const sunset=h*.56+cam*.28;
    halo(283,sunset,154,'#ffc27491');disk(283,sunset,45,'#ffe2a6');
    for(let i=0;i<80;i++){
      c.globalAlpha=.42+.29*Math.sin(t*1.9+i);
      disk(i*137%400,(i*97+cam*.09)%h,i%5?.65:1.35,'#fffde9');
    }
    c.globalAlpha=1;
    for(let layer=0;layer<3;layer++){
      const unit=19+layer*12;
      for(let i=-1;i*unit<400;i++){
        const x=i*unit,roof=h*(.56+.14*layer)+cam*(.25+.18*layer)+Math.sin(i*41+layer*13)*58;
        if(roof>h+60)continue;
        c.fillStyle=['#6c4c83','#3c3163','#201f44'][layer];
        c.fillRect(x,roof,unit+1,h);
        c.fillRect(x+4,roof-8,unit*.54,9);
        if(i%4===1){c.fillRect(x+10,roof-31,2,31);disk(x+11,roof-32,1.7,'#ff8987');}
        for(let j=1;roof+j*12<h;j++){
          for(let col=0;col<3;col++) {
            if(Math.sin(i*63+j*14+col*32)<.25)continue;
            c.fillStyle=(i+j)%3?'#ffc19182':'#a0e2ff87';
            c.fillRect(x+4+col*unit*.28,roof+j*12,unit*.16,4);
          }
        }
      }
    }
    // Drifting air traffic.
    const x=(t*17)%510-65,y=h*.34+Math.sin(t*.51)*8;
    shape('#ffe6cbad',x,y,x-25,y-4,x-16,y,x-25,y+4);
    c.fillStyle='#fff3';c.fillRect(x-79,y-1,53,1);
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
      c.fillStyle=gradient(0,y,0,y+75,'#363e6b','#101129','#080b20');
      c.fillRect(0,y-11,400,h-y+11);
      shape('#767ca0',0,y-11,400,y-11,400,y,0,y);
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
