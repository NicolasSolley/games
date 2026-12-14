// Backdrops are cached at screen resolution. Only the drifting details animate.
const Maps=(()=>{
  const names=['Coral Reef','Classic','Kelp Forest','Jellyfish Cove'];
  const {sin,cos,PI}=Math,tau=PI*2;
  let plate;
  const dot=Reef.circle;
  function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    dot(c,x,y,r,g);
  }
  function load(id,w,h){
    plate=null;
    if(id===0||!w||!h)return;
    plate=document.createElement('canvas');
    plate.width=w;plate.height=h;
    const c=plate.getContext('2d'),sky=c.createLinearGradient(0,0,0,h);
    const colors=[[],['#3d3659','#2a254a','#28224b'],['#0f948d','#063d4a','#03152b'],['#44277f','#161754','#080e30']][id];
    colors.forEach((v,i)=>sky.addColorStop(i/2,v));
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    if(id===1){
      for(let i=0;i<300;i++)dot(c,w*(i*.618%1),h*(i*.92345%1),.35+i%5*.19,'#fff5fa44');
      return;
    }
    const kelp=id===2;
    glow(c,w*.43,0,w*.83,kelp?'#7ffffa70':'#b898ff5a');
    for(let j=0;j<12;j++){
      const x=w*(j/9-.1);
      const g=c.createLinearGradient(0,0,0,h*.72);
      g.addColorStop(0,kelp?'#afffff28':'#eeaaff18');g.addColorStop(1,'#befaff00');
      c.fillStyle=g;c.beginPath();c.moveTo(x,0);c.lineTo(x+w*.035,0);
      c.lineTo(x+w*.31,h*.75);c.lineTo(x+w*.12,h*.75);c.fill();
    }
    for(let side=0;side<2;side++){
      c.save();if(side){c.translate(w,0);c.scale(-1,1)}
      for(let i=0;i<32;i++){
        const x=(i*.617%1)*w*.37,y=h*(.98+.1*(i%4)/4);
        const ht=h*(.06+(.9-x/w*2.3)*(.5+.5*sin(i*24+side*7)))*(kelp?1:.33);
        const tone=kelp?['#073643','#045559','#0b6865','#09907c']:['#261b57','#342764','#59318a','#823fa2'];
        c.save();c.translate(x,y);c.rotate(.16*sin(i*4));c.strokeStyle=tone[i%4];c.lineWidth=2.8;c.lineCap='round';
        c.beginPath();c.moveTo(0,0);
        for(let k=1;k<=18;k++)c.lineTo(sin(i+k*.48)*9,-ht*k/18);c.stroke();
        for(let k=1;k<=18;k++){
          c.save();c.translate(sin(i+k*.48)*9,-ht*k/18);c.scale(k%2?1:-1,1);
          const a=Math.min(ht*.16,26)*(1-k/28);
          c.fillStyle=tone[(i+1)%4];c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(a,-a*.4,a*.65,-a*1.6);c.quadraticCurveTo(0,-a,0,0);c.fill();c.restore();
        }
        c.restore();
      }
      c.restore();
    }
    for(let j=0;j<100;j++){
      const x=(j*.618%1)*w,y=h-(j%8)*h*.005;
      dot(c,x,y,6+j%19,kelp?'#03283afa':'#100d36eb');
      if(j%4===0)glow(c,x,y-18,12,kelp?'#49efcf96':'#f383ffb5');
    }
  }
  function jelly(c,x,y,r,t){
    c.save();c.translate(x,y);c.scale(r,r);
    glow(c,0,0,2.3,'#ad54ff50');
    c.lineWidth=.034;
    for(let j=-3;j<=3;j++){
      c.beginPath();c.moveTo(j*.23,0);
      for(let i=0;i<22;i++)c.lineTo(j*.23+sin(i*.35+t+j)*.11,i*(.095+.016*cos(j)));
      c.strokeStyle=j%2?'#f790ff9c':'#8bd5ff99';c.stroke();
    }
    const g=c.createLinearGradient(0,-1,0,.2);
    g.addColorStop(0,'#e1adffcc');g.addColorStop(.7,'#a04be95c');g.addColorStop(1,'#76faffc7');
    c.beginPath();c.ellipse(0,0,1,.96+.06*sin(t),0,PI,tau);
    c.bezierCurveTo(.6,.33,-.6,.33,-1,0);c.fillStyle=g;c.fill();c.strokeStyle='#fedaffba';c.stroke();
    for(let i=-2;i<=2;i++)dot(c,i*.3,-.17,.05,'#fff9');c.restore();
  }
  function draw(c,id,w,h,t){
    if(plate)c.drawImage(plate,0,0,w,h);
    if(id===1){
      for(let i=0;i<64;i++){
        const x=w*(i*.3589%1)+12*sin(t*.31+i),y=h*(i*.817%1)+13*cos(t*.2+i);
        if(!(i%4))glow(c,x,y,5,'#fefaff65');
        dot(c,x,y,.75,'#f4edff8a');
      }
    }else Reef.water(c,w,h,t);
    if(id===3)for(let i=0;i<6;i++){
      const a=t*.9+i*17;
      jelly(c,w*(i%2?.92:.08)+sin(a*.6)*17,h+65-((i*.37%1)*(h+210)+t*8)%(h+210),Math.min(w,h)*(.047+.018*(i%3)),a);
    }
    if(id===2)for(let i=0;i<12;i++){
      const x=(i*137+t*15)%(w+80)-40,y=h*(.17+.2*(i%4))+sin(t+i)*8;
      c.fillStyle='#0728386b';c.beginPath();c.ellipse(x,y,10,4,0,0,tau);c.moveTo(x-8,y);c.lineTo(x-15,y-5);c.lineTo(x-15,y+5);c.fill();
    }
  }
  function classicOrb(c,o,r,t){
    c.save();c.translate(o.x,o.y);
    if(o.red){
      c.rotate(o.seed+.45*t);c.beginPath();
      for(let i=0;i<24;i++){let a=i*PI/12,s=i%2?.72:1.32;c.lineTo(r*s*cos(a),r*s*sin(a))}
      c.closePath();c.fillStyle='#ff535c';c.fill();
    }
    const g=c.createRadialGradient(-r*.45,-r*.46,r*.03,0,0,r);
    const colors=o.red?['#fff2cf','#ff7976','#ee2a4c','#b51745']:[
      ['#fff','#ffacec','#ff60cf','#df389e'],['#fff','#fff7ab','#ffdf70','#efb344'],['#fff','#f4acff','#df6afc','#ad4ccd']
    ][o.k%3];
    colors.forEach((v,i)=>g.addColorStop([0,.2,.77,1][i],v));
    dot(c,0,0,r*(o.red?.91:1),g);dot(c,r*.46,r*.4,r*.13,'#ffffff70');c.restore();
  }
  function halo(c,x,y,r,t){
    c.save();c.translate(x,y);
    dot(c,0,0,r,'#77e6ff0c','#b4ffffa8',1);
    dot(c,0,0,r*.82,null,'#87eeff',3);
    for(let i=0;i<6;i++){
      c.rotate(tau/6);c.beginPath();c.moveTo(0,r*.92);
      c.quadraticCurveTo(r*.08,r*.55,r*.18,r*.17);c.strokeStyle='#a0f2ff65';c.lineWidth=1;c.stroke();
    }
    c.rotate(t);dot(c,0,r*.82,3,'white');c.restore();
  }
  return {names,load,draw,classicOrb,halo};
})();
