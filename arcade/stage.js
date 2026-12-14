// A 400-unit wide playfield. Simulation time is independent of display refresh.
function makeStage(canvas, update, paint) {
  const c=canvas.getContext('2d'), tau=2*Math.PI;
  let height, last, accumulator=0, clock=0;
  function resize() {
    const r=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,Number(canvas.dataset.maxDpr)||2.5);
    if(!r.width||!r.height)return;
    height=400*r.height/r.width;
    canvas.width=Math.round(r.width*dpr);
    canvas.height=Math.round(r.height*dpr);
    c.setTransform(canvas.width/400,0,0,canvas.height/height,0,0);
    paint(height,clock,accumulator*120);
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(ts) {
    const dt=last?Math.min(.08,(ts-last)*.001):0;
    last=ts;
    if(!Arcade.paused){
      accumulator+=dt;
      while(accumulator>=1/120) {
        clock+=1/120;
        update(1/120,height,clock);
        accumulator-=1/120;
      }
      paint(height,clock,accumulator*120);
    }
    requestAnimationFrame(frame);
  }
  function gradient(x,y,w,h,...colors) {
    const g=c.createLinearGradient(x,y,w,h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function shape(fill,...pts) {
    c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function disk(x,y,r,fill) {
    c.beginPath();c.arc(x,y,Math.max(0,r),0,tau);c.fillStyle=fill;c.fill();
  }
  function halo(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function label(str,x,y,size,color='#fff',weight=800){
    c.textAlign='center';c.textBaseline='middle';
    c.font=weight+' '+size+'px system-ui,sans-serif';
    c.fillStyle=color;c.fillText(str,x,y,376);
  }
  function start(){
    resize();window.addEventListener('resize',resize);
    window.addEventListener('arcaderesume',()=>{last=0;});
    requestAnimationFrame(frame);
  }
  return {c,reduce,tau,shape,disk,halo,gradient,label,start};
}
