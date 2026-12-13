// Pre-render the glass, rim lighting and faces at high resolution.
const Reef = (() => {
  const tau=Math.PI*2, {sin,cos}=Math;
  function circle(c,x,y,r,fill,edge,width=1){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  function glow(c,x,y,r,...colors){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  const shades=[
    ['#72fff1','#059ec7','#173baf'],['#fff780','#ffaf14','#de4c13'],
    ['#ffbfec','#fa61d6','#8e20ac'],['#c0ff65','#54dc54','#008478'],
    ['#e0daff','#9274ff','#4832cb'],['#ff705b','#fc113f','#730546']
  ];
  const sprites=shades.map(([a,b,d],k)=>{
    const el=document.createElement('canvas');el.width=el.height=160;
    const c=el.getContext('2d');c.translate(80,80);
    const red=k===5;
    circle(c,0,0,80,glow(c,0,0,80,b+'ac',b+'6b',b+'00'));
    if(red)for(let i=0;i<10;i++){
      c.rotate(tau/10);c.beginPath();c.moveTo(-16,-39);c.quadraticCurveTo(0,-102,16,-39);
      c.fillStyle=glow(c,-3,-66,26,'#ffab72','#ff2344','#94032e');c.fill();
      c.strokeStyle='#ff8281';c.lineWidth=1.6;c.stroke();
    }
    circle(c,0,0,48,glow(c,-12,-20,72,a,b,d,a),red?'#ffa290':'#dcffff',2.6);
    if(!red){
      circle(c,0,0,44,glow(c,4,33,48,'#ffffffe6',a+'a8',b+'05'));
      c.beginPath();c.arc(0,0,40,.22,2.26);c.strokeStyle=a;c.lineWidth=3;c.stroke();
    }else{
      for(const sign of [-1,1]){
        c.save();c.scale(sign,1);
        circle(c,17,0,14,'#fffceb','#950530',2);
        circle(c,13,1,8,'#23102e');circle(c,15,-2,3,'white');
        c.lineCap='round';c.beginPath();c.moveTo(3,-3);c.lineTo(30,-17);
        c.lineWidth=9;c.strokeStyle='#640f2e';c.stroke();c.restore();
      }
      c.beginPath();c.arc(0,34,14,3.88,5.54);c.strokeStyle='#54072b';c.lineWidth=5;c.stroke();
    }
    c.beginPath();c.ellipse(-17,-30,red?10:16,red?5:9,-.53,0,tau);
    c.fillStyle='#ffffffe6';c.fill();circle(c,4,-36,4,'white');
    return el;
  });
  function orb(c,o,r,t){
    const w=r*1.66;
    c.save();c.translate(o.x,o.y);
    if(o.red)c.rotate(.13*sin(t*3+o.seed));
    if(o.risk>0){
      circle(c,0,0,r*1.65,'#ff003733','#ff5a68',2);
      c.beginPath();c.arc(0,0,r*1.65,-Math.PI/2,tau*o.risk-Math.PI/2);
      c.strokeStyle='white';c.lineWidth=3;c.stroke();
    }
    c.drawImage(sprites[o.k],-w,-w,2*w,2*w);
    c.restore();
  }
  function current(c,x,y,R,t,danger){
    c.save();c.translate(x,y);c.scale(R/100,R/100);
    const light=danger?'#ff9082':'#84ffff';
    circle(c,0,0,100,glow(c,0,0,100,'#032463ee','#0776d773','#19dfff12','#a8faff45'),light,1.4);
    c.rotate(t*2.8);
    for(let i=0;i<9;i++){
      c.rotate(tau/9);
      c.beginPath();c.moveTo(93,0);c.bezierCurveTo(92,46,15,70,-20,14);
      c.bezierCurveTo(6,55,72,54,93,0);c.fillStyle=light+'71';c.fill();
      const f=(i*.43+t*1.4)%1;
      circle(c,(90-68*f)*cos(f*2),(90-68*f)*sin(f*2),1.8-f,'#e2ffff');
    }
    circle(c,0,0,35,glow(c,0,0,35,'#000525','#041145','#073697',light),'white',2);
    for(let j=0;j<3;j++){
      c.rotate(tau/3);c.beginPath();c.arc(0,0,40+3*sin(t*6),0,1.7);
      c.strokeStyle='white';c.lineWidth=2;c.stroke();
    }
    c.restore();
  }
  function water(c,W,H,t){
    for(let i=0;i<62;i++){
      const y=H-((i*181+t*(10+i%23))%(H+24));
      const x=W*((i*.618)%1)+sin(t+i)*9;
      if(i%4)circle(c,x,y,1+i%2,'#adffff58');
      else{
        const r=3+i%7;
        circle(c,x,y,r,'#85fff915','#b1f7ff66');
        circle(c,x-r*.38,y-r*.55,r*.18,'#efffffab');
      }
    }
  }
  return {orb,current,water,circle,shades};
})();
