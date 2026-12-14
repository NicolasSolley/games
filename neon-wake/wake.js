(() => {
  'use strict';
  const $=q=>document.querySelector(q), canvas=$('canvas'), c=canvas.getContext('2d',{alpha:false});
  const menu=$('main'), start=$('#start'), run=$('#run'), call=$('#call');
  const {sin,cos,PI,abs,min,max,exp,floor}=Math, tau=PI*2;
  const clamp=(n,a,b)=>min(b,max(a,n));
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const paints=[
    ['Sunset',0,'#ff422c','#b71947','#ffbf33'],
    ['Lagoon',5,'#26fff7','#097ccb','#deff74'],
    ['Orchid',15,'#ff62ee','#7528dd','#ffce5c'],
    ['Gold rush',30,'#ffdc2e','#ed5a0b','#fffaca']
  ];
  let best=0,record=0,paint=0;
  try{
    const saved=JSON.parse(localStorage.getItem('wake.v1')||'{}');
    best=+saved.best||0;record=+saved.record||0;paint=+saved.paint||0;
    if(!paints[paint]||paints[paint][1]>record)paint=0;
  }catch{}
  function save(){
    try{localStorage.setItem('wake.v1',JSON.stringify({best,record,paint}))}catch{}
  }
  let W,H,U,lane,horizon,ratio,landscape;
  let state='menu',time=0,dist=0,x=0,aim=0,velocity=0,jump=0,boost=0,shield=false,
      chain=0,gates=0,bonus=0,row=0,path=0,next=0,objects=[],spray=[],invincible=0,
      crash=0,notice=0,owner=null,anchor=0,base=0,left=false,right=false,last=0,carry=0;
  function choose(dir){
    paint=(paint+dir+paints.length)%paints.length;
    const [name,needed]=paints[paint];
    $('#paint').textContent=needed>record?name+' · '+needed+' gates':name;
    start.disabled=needed>record;
    $('#help').textContent=start.disabled?'Best run · '+record+' of '+needed+' gates':'Drag to steer · Dodge red mines';
    if(!start.disabled)save();
    if(dir)Arcade.play('glass',paint+2);
  }
  $('#prev').onclick=()=>choose(-1);
  $('#next').onclick=()=>choose(1);
  $('#best b').textContent=best;
  choose(0);

  // Three looping recordings synthesized by art/sound.py. The shared bus owns mute and pause.
  const voices={}
  function startSound(){
    for(const name of ['motor','swell','spray']){
      if(voices[name])continue
      try{
        const a=Arcade.context()
        voices[name]={}
        fetch(name+'.mp3').then(r=>r.arrayBuffer()).then(data=>a.decodeAudioData(data)).then(buffer=>{
          const node=a.createBufferSource(),gain=a.createGain()
          node.buffer=buffer;node.loop=true;gain.gain.value=0
          const pan=name==='spray'&&a.createStereoPanner?.()
          node.connect(gain)
          if(pan)gain.connect(pan).connect(Arcade.bus)
          else gain.connect(Arcade.bus)
          node.start()
          voices[name]={node,gain,pan,a}
        }).catch(()=>delete voices[name])
      }catch{}
    }
  }
  function mixWater(){
    const race=state==='race',speed=clamp(dist*.012/14,0,1),turn=abs(bank)
    const bite=jump>0?0:1,load=min(1,boost*2)
    function mix(name,level,rate){
      const {node,gain,pan,a}=voices[name]||{}
      if(!node)return
      gain.gain.setTargetAtTime(level,a.currentTime,name==='spray'?.038:.115)
      node.playbackRate.setTargetAtTime(rate,a.currentTime,.105)
      if(pan)pan.pan.setTargetAtTime(-bank*.79,a.currentTime,.052)
    }
    mix('swell',.22+.06*abs(heave),1)
    mix('motor',race?.37+.073*load:0,race?.78+.46*speed+.19*load+.12*(1-bite)-.065*turn+.025*pitch:.44)
    mix('spray',race?bite*(.094+.28*turn+.08*speed+.38*slap):state==='crash'?.42*max(0,1-crash*2):0,.82+.31*turn+.15*speed)
  }
  let bank=0,heave=0,rise=0,pitch=0,slap=0,foam=0
  const drops=[]
  function swellAt(z,t){return .083*sin(z*.32+t*1.6)+.042*sin(z*.571-t*1.27)+.021*sin(z*.92+t*2.9)}
  function ride(dt,landed){
    const target=swellAt(dist,time)
    const old=rise
    rise+=(235*(target-heave)-18*rise)*dt
    heave+=rise*dt
    pitch+=((swellAt(dist+2,time)-swellAt(dist-2,time))*1.13-pitch)*(1-exp(-13*dt))
    bank+=(velocity/6-bank)*(1-exp(-12*dt))
    slap*=exp(-7*dt)
    if(landed){slap=1;rise=-1.9}
    else if(old<0&&rise>=0&&heave<-.053)slap=max(slap,.27)
    const turn=abs(bank)
    if(!jump)foam+=dt*(reduced?85:348)*(turn+slap*1.9)
    while(foam>=1){
      foam--
      const side=Math.random()<.5+.42*bank?-1:1
      const force=clamp(.24+turn*.84+slap,0,1.25)*(.38+Math.random()*.67)
      drops.push({x:x*.8+side*.38,y:-.28-heave+Math.random()*.29,vx:side*(1+force*2.94),
        vy:-force*5.7,age:0,r:.007+Math.random()*.034})
    }
    for(let i=drops.length-1;i>=0;i--){
      const p=drops[i]
      p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=19*dt
      if(p.age>.62||p.y>.37)drops.splice(i,1)
    }
  }
  // Short stereo-free synth voices share the arcade limiter and mute switch.
  let beat=0,beatTime=0;
  function note(freq,duration,level,type='sine',end=freq){
    if(Arcade.muted)return;
    try{
      const a=Arcade.context(),t=a.currentTime,o=a.createOscillator(),g=a.createGain();
      o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+duration);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level*.47,t+.014);
      g.gain.exponentialRampToValueAtTime(.0001,t+duration);
      o.connect(g).connect(Arcade.bus);o.start(t);o.stop(t+duration+.01);
    }catch{}
  }
  function music(dt){
    beatTime-=dt;
    if(beatTime>0)return;
    beatTime+=.14;
    const root=[55,43.654,65.406,48.999][floor(beat/16)%4];
    if(beat%4===0){note(128,.19,.105,'sine',36);note(root,.49,.075,'triangle')}
    if(beat%2||boost>0)note(root*[4,6,8,6,10,8,6,8][floor(beat/2)%8],.22,.028,'triangle');
    if(dist>130&&beat%4===2)note(root*2,.15,.05,'triangle',root);
    if(dist>330&&beat%4===1)note(root*[12,16,15,12,10,8,6,8][floor(beat/4)%8],.36,.022);
    beat++;
  }

  // Each row has an open line. A ramp clears the extra mine directly ahead
  // of it even at the lowest speed. Adjacent lanes stay open for a bypass.
  function populate(){
    while(next<dist+135){
      row++;
      const ramp=row%5===4;
      const direction=abs(path)===2?-Math.sign(path):Math.random()<.5?-1:1;
      const delta=row<3?1:row>9&&Math.random()<.52?2:1;
      path=row===1?0:row===2?-1:clamp(path+direction*delta,-2,2);
      objects.push({kind:ramp?'ramp':'gate',x:path,z:next});
      if(ramp)objects.push({kind:'mine',x:path,z:next+9});
      else if(row>=3){
        const options=[-2,-1,0,1,2].filter(n=>abs(n-path)>=1.5);
        const count=row<7?1:row<15?2:3;
        for(let i=0;i<count&&options.length;i++){
          objects.push({kind:'mine',x:options.splice(floor(Math.random()*options.length),1)[0],z:next});
        }
      }
      next+=max(22,30-row*.21);
    }
  }
  function race(){
    if(start.disabled||state==='race'||state==='crash')return;
    startSound();drops.length=0;bank=heave=rise=pitch=slap=foam=0;state='race';menu.hidden=true;run.hidden=false;
    left=right=shield=false;owner=null;objects=[];spray=[];
    x=aim=velocity=dist=jump=boost=chain=gates=bonus=path=row=invincible=crash=beat=beatTime=0;
    next=29;populate();hud();say('3 GATES = SHIELD',1.45);
    note(96,.64,.14,'triangle',470);
  }
  start.onclick=race;
  window.addEventListener('pagehide',()=>{
    if(state==='race'||state==='crash'){
      best=max(best,floor(dist)+bonus);record=max(record,gates);save();
    }
  });
  function hud(){
    run.querySelector('strong').textContent=floor(dist)+bonus;
    run.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('on',shield||chain>i));
    $('#combo').textContent=shield?'SHIELD':chain?chain+' / 3':'';
  }
  function say(text,len=.8){
    call.textContent=text;notice=len;call.style.opacity=1;
  }
  function finish(){
    state='over';drops.length=0;bank=heave=rise=pitch=slap=0;
    const score=floor(dist)+bonus,prev=record;
    record=max(record,gates);
    const unlocked=paints.find(p=>p[1]>prev&&p[1]<=record);
    $('#verdict').textContent=score>best?'NEW BEST':'RUN OVER';
    best=max(best,score);save();$('#best b').textContent=best;
    $('h1').textContent=score;
    $('#stats').textContent=unlocked?unlocked[0]+' unlocked!':gates+' gates · '+floor(dist)+' m';
    run.hidden=true;$('#logo').setAttribute('hidden','');menu.hidden=$('#results').hidden=false;
    start.innerHTML='Race again <span>▶</span>';
    choose(0);x=aim=velocity=0;shield=false;jump=boost=0;objects=[];spray=[];
    call.style.opacity=0;
  }
  function burst(color,n,power=1){
    for(let i=0;i<n;i++){
      const a=Math.random()*tau,v=(.25+Math.random())*power;
      spray.push({x:0,y:0,vx:cos(a)*v,vy:sin(a)*v-.48,life:.28+Math.random()*.36,color,r:.009+Math.random()*.022});
    }
  }
  function cross(o){
    const d=abs(o.x-x);
    if(o.kind==='gate'){
      if(d<=.84){
        o.clean=true;
        gates++;chain++;bonus+=25;burst('#80ffff',12,.55);
        if(chain===3){
          chain=0;bonus+=75;
          say(shield?'PERFECT +100':'SHIELD READY');shield=true;Arcade.play('win',4,.1);
        }else{say('+25');Arcade.play('bell',chain*2+1,.16)}
      }else{chain=0;say('MISSED',.43)}
      hud();
    }else if(o.kind==='ramp'&&d<.78){
      jump=.94;boost=1.48;bonus+=50;say('AIR +50');note(124,.56,.16,'triangle',830);
      burst('#ffdc85',17);
    }else if(o.kind==='mine'&&d<.68&&jump<.1&&invincible<=0){
      burst('#ff915f',32,1.5);note(140,.48,.28,'sawtooth',36);
      if(shield){
        shield=false;chain=0;invincible=1.05;say('SHIELD USED');hud();
      }else{state='crash';crash=0;owner=null;call.style.opacity=0;Arcade.play('loss')}
    }
  }
  function step(dt){
    time+=dt;
    for(let i=spray.length-1;i>=0;i--){
      const p=spray[i];p.life-=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=3.4*dt;
      if(p.life<=0)spray.splice(i,1);
    }
    if(state==='crash'){crash+=dt;if(crash>.72)finish();return}
    if(state!=='race')return;
    music(dt);
    if(right||left)aim=clamp(aim+dt*(right-left)*5.4,-2.16,2.16);
    const old=x;
    x+=(aim-x)*(1-exp(-16*dt));
    velocity+=(clamp((x-old)/dt,-6,6)-velocity)*(1-exp(-12*dt));
    const landed=jump>0&&jump<=dt
    jump=max(0,jump-dt);boost=max(0,boost-dt);invincible=max(0,invincible-dt);
    const before=dist;
    dist+=dt*(17+min(14,dist*.012)+7*min(1,boost*3));
    ride(dt,landed)
    if(floor(before)!==floor(dist))run.querySelector('strong').textContent=floor(dist)+bonus;
    if(floor(dist/400)>floor(before/400)){
      const zone=floor(dist/400);
      say(['CORAL KEYS','SUNSET BAY','MOONLIGHT MILE','DAWN REEF'][zone%4]+' · '+zone*400+' m',1.3);
      Arcade.play('win',4,.09);
    }
    if(notice>0){notice-=dt;if(notice<.2)call.style.opacity=max(0,notice*5)}
    for(const o of objects){
      if(o.z>dist)break;
      if(o.z>before){cross(o);o.passed=true;if(state!=='race')return}
    }
    while(objects[0]?.z<dist-10)objects.shift();
    populate();
  }
  // Keep the same drag sensitivity with a mouse or a finger. Clamping
  // the anchor at the edge lets the player immediately reverse course.
  canvas.onpointerdown=e=>{
    if(state!=='race'||owner!==null||e.button!==0)return;
    owner=e.pointerId;anchor=e.clientX;base=aim;
    canvas.setPointerCapture(owner);
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==owner)return;
    const goal=base+(e.clientX-anchor)/(lane*.74);
    aim=clamp(goal,-2.16,2.16);
    if(goal!==aim){anchor=e.clientX;base=aim}
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(owner===e.pointerId)owner=null;
  };
  function release(){owner=null;left=right=false;last=0;carry=0}
  window.addEventListener('arcadepause',release);
  window.addEventListener('arcaderesume',release);
  window.addEventListener('blur',release);
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    const down=type==='keydown';
    if(e.code==='ArrowLeft'||e.code==='KeyA')left=down;
    else if(e.code==='ArrowRight'||e.code==='KeyD')right=down;
    else if(e.code==='Space'&&e.target===document.body){if(down&&!e.repeat)race()}
    else return;
    e.preventDefault();
  });

  // The course, wakes and islands share a perspective projection.
  function poly(g,color,...pts){
    g.beginPath();
    for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    g.closePath();g.fillStyle=color;g.fill();
  }
  function oval(g,color,cx,cy,rx,ry=rx){
    g.fillStyle=color;g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,tau);g.fill();
  }
  function line(g,color,width,...pts){
    g.beginPath();
    for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function gradient(g,y,h,...colors){
    const gr=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((col,i)=>gr.addColorStop(i/(colors.length-1),col));return gr;
  }
  let quality=1,frames=0,slow=0
  function seaSize(){
    const k=min(1.48,ratio,Math.sqrt(345000/(W*(H-horizon))))*quality
    sea.width=Math.round(W*k)
    sea.height=Math.round((H-horizon)*k)
    pixels=sg.createImageData(sea.width,sea.height)
  }
  function resize(){
    if(W===canvas.clientWidth&&H===canvas.clientHeight)return;
    W=canvas.clientWidth;H=canvas.clientHeight;
    ratio=min(devicePixelRatio||1,2.65,max(1,Math.sqrt(1750000/(W*H))));
    canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
    landscape=W>H;U=min(W,H*.95);lane=U*.194;
    horizon=H*(landscape?.35:.365);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
    seaSize()
    release();draw();
  }
  const project=z=>19/(19+z);
  const curve=z=>(sin((dist+z)/43)-sin(dist/43))*1.54+(sin((dist+z)/19)-sin(dist/19))*.41;
  const center=(z,p)=>W/2+lane*p*(curve(z)-x*.25);
  const seaY=p=>horizon+p*(H*.76-horizon);
  const hash=n=>{const v=sin(n*736.31+5)*7254.32;return v-floor(v)};
  // Bake tropical shoreline sprites once. The near beaches move in course space.
  function surface(w,h){
    const a=document.createElement('canvas');a.width=w;a.height=h;return a
  }
  function island(seed){
    const a=surface(920,620),g=a.getContext('2d')
    let j=seed*1234+33
    const rnd=()=>hash(j++)
    function palm(x,y,h,bend){
      g.save();g.translate(x,y);g.scale(h/400,h/400)
      for(let k=0;k<48;k++){
        const f=k/48,dx=bend*(f*1.7-.7*f*f)
        const w=13-f*7
        oval(g,k%3?'#715139':'#553429',dx,-400*f,w,10)
        oval(g,k%3?'#bd9462':'#96714a',dx+3,-400*f,w*.53,7)
      }
      g.translate(bend,-396)
      for(let i=0;i<15;i++){
        const side=i%2?1:-1,reach=55+rnd()*156,high=104+rnd()*108-i*10,drop=30+rnd()*106-i*13
        const color=['#164832','#277037','#468629','#5a9d32','#93bc3c'][floor(rnd()*5)]
        const y=t=>-high*t*(1-t)*2-drop*t*t
        g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(reach*side*.5,-high,reach*side,-drop)
        g.strokeStyle=color;g.lineWidth=4;g.stroke()
        for(let k=0;k<50;k++){
          const t=k/50,v=sin(t*PI)**.65,l=(22+rnd()*52)*v
          const u=side*reach*t,b=y(t)
          poly(g,k%4?color:'#346429',u,b,u+side*11,b+(y(t+.05)-b),u+side*(l*.54+5),b+l)
          if(k%4===0)line(g,'#e2ed6866',1.7,u,b,u+side*l*.44,b+l*.91)
        }
      }
      for(let i=0;i<6;i++)oval(g,'#664021',rnd()*32-16,rnd()*21,7,9)
      g.restore()
    }
    oval(g,'#afffeb88',460,575,448,38)
    oval(g,'#fffde7',460,566,411,33)
    oval(g,gradient(g,495,96,'#97774b','#e1aa66','#ffedb1'),460,551,403,39)
    for(let k=0;k<7;k++)palm(205+rnd()*499,538,100+rnd()*165,rnd()*126-63)
    if(seed===3){
      // A whitewashed lighthouse, red gallery and lantern.
      poly(g,'#bc4e31',325,526,363,189,475,189,513,526)
      for(let i=0;i<3;i++){
        const y=212+107*i,w=59+i*12
        poly(g,gradient(g,y,61,'#fffefa','#d2dfe5'),419-w,y,419+w,y,426+w,y+61,412-w,y+61)
        oval(g,'#274256',423,y+24,10,17)
      }
      g.fillStyle='#243946';g.fillRect(339,173,160,23)
      g.fillStyle='#fff6ac';g.fillRect(374,103,90,70)
      for(let i=0;i<4;i++)line(g,'#253249',8,374+i*30,100,374+i*30,177)
      poly(g,'#d64f2f',350,109,419,50,488,109)
      palm(609,536,251,105)
    }else if(seed===7){
      palm(580,525,321,-77);palm(383,552,202,-116)
      palm(620,534,225,101)
    }else{
      palm(366,536,365,-104);palm(526,546,288,114);palm(444,525,253,27)
    }
    for(let i=0;i<650;i++){
      const u=rnd()*626+136,v=1-abs(u-450)/330,b=540-rnd()*v*66
      oval(g,['#134838','#30733a','#579b36','#98b937'][floor(rnd()*4)],u,b,5+rnd()*14,4+rnd()*11)
    }
    for(let i=0;i<30;i++){
      const u=120+rnd()*660,v=525+rnd()*38,r=3+rnd()**3*26
      oval(g,gradient(g,v-r,r*2,'#ad9267','#554336','#312f35'),u,v,r,r*.73)
    }
    for(let i=0;i<90;i++)oval(g,'#ffffff99',60+rnd()*795,584+8*rnd(),2+rnd()*12,1)
    return a
  }
  const beaches=[island(1),island(3),island(7)]
  function shadeLayer(source){
    const a=surface(source.width,source.height),g=a.getContext('2d')
    g.drawImage(source,0,0);g.globalCompositeOperation='source-atop'
    g.fillStyle='#071741c9';g.fillRect(0,0,a.width,a.height);return a
  }
  const shadows=beaches.map(shadeLayer)
  const cloud=surface(580,200),cg=cloud.getContext('2d')
  for(let i=0;i<240;i++){
    const u=80+hash(i)*420,r=15+hash(i+71)*47,v=136-hash(i+32)*84*sin((u-80)*PI/420)
    const l=cg.createRadialGradient(u,v,0,u,v,r)
    l.addColorStop(0,'#ffffff85');l.addColorStop(.66,'#ffffff28');l.addColorStop(1,'#ffffff00')
    oval(cg,l,u,v,r)
  }
  const ridge=surface(2048,320),rg=ridge.getContext('2d')
  for(let j=0;j<3;j++){
    for(let i=0;i<2048;i++){
      const a=i*tau/2048
      const u=sin(a*4+j)+.54*sin(a*7+2*j)+.26*cos(a*13-j)+.11*sin(a*37)+.05*sin(a*77+j)
      const y=16+max(0,u+.42)*(75-j*20)+hash(i)*6
      rg.fillStyle=['#528ca9','#337c8b','#196863'][j]
      rg.fillRect(i,320-y,1,y)
      rg.fillStyle='rgba(194,240,162,'+hash(i)*.059+')';rg.fillRect(i,320-y,1,y*.64)
    }
  }
  // Two independently advected normal fields, projected onto the water plane.
  const normal=new Float32Array(65536)
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const u=i*tau/256,v=j*tau/256+.1*sin(u*3-j*tau/128)+.043*cos(u*7+j*tau/64)
    normal[j*256+i]=.48*sin(7*v+2*u)+.28*cos(14*v-5*u+sin(3*u))+.16*sin(28*v+9*u)+.08*cos(55*v-14*u)
  }
  const sea=surface(1,1),sg=sea.getContext('2d')
  let pixels
  function sample(u,row,next,v){
    const l=floor(u),t=u-l,a=l&255,b=(l+1)&255
    const low=normal[row+a]*(1-t)+normal[row+b]*t
    return low+(normal[next+a]*(1-t)+normal[next+b]*t-low)*v
  }
  let lightColors,daylight=1
  function ocean(scroll,sunX,colors){
    const w=sea.width,h=sea.height,d=pixels.data,S=sunX/W
    const [,,deep,shoal,light]=colors
    let q=0
    for(let j=0;j<h;j++){
      const f=(j+.5)/h,depth=1/(.035+f),z=depth*95+scroll*4.6
      const a=z+time*9,rowB=z*1.81-time*14,va=a-floor(a),vb=rowB-floor(rowB)
      const dz=(floor(a)&255)<<8,rz=(floor(rowB)&255)<<8
      const world=scroll+19*((seaY(1)-horizon)/(H-horizon)/f-1)
      const swell=swellAt(world,time)*1.87
      const fine=clamp((f-.08)*3.5,0,1)*.49
      const span=295*depth*W/H,dx=span/w,fade=min(1,4*f)
      const r=deep[0]+(shoal[0]-deep[0])*f,g=deep[1]+(shoal[1]-deep[1])*f,b=deep[2]+(shoal[2]-deep[2])*f
      let u=-span*.5+x*41+time*3
      for(let i=0;i<w;i++,u+=dx){
        const n=fade*(sample(u,dz,(dz+256)&65535,va)+fine*sample(u*2.07-time*11,rz,(rz+256)&65535,vb)+swell)
        const lens=(i/w-S+n*.084)*3.6
        const glare=1/(1+lens*lens*14+f*f*7)
        const shine=max(0,n+.12),spec=min(1,glare*(.23+shine*shine*2.4)+max(0,n-1.02)*.85*fade)
        const shade=1+n*fade*.28
        d[q++]=r*shade+light[0]*spec;d[q++]=g*shade+light[1]*spec;d[q++]=b*shade+light[2]*spec;d[q++]=255
      }
    }
    sg.putImageData(pixels,0,0)
    c.drawImage(sea,0,horizon-1,W,H-horizon+1)
  }
  const skies=[
    [[6,117,218],[167,241,250],[14,112,167],[7,200,183],[255,251,209]],
    [[59,93,170],[255,158,91],[117,94,132],[20,96,117],[255,183,97]],
    [[4,12,47],[59,83,149],[18,40,83],[4,74,94],[146,199,248]],
    [[69,125,212],[255,214,165],[34,124,161],[9,175,174],[255,222,182]]
  ]
  const nightRidge=shadeLayer(ridge)
  // Snapshot static layers once. Keep the original canvas as a fallback on older browsers.
  const coast=[cloud,ridge,nightRidge,...beaches,...shadows]
  if(typeof createImageBitmap==='function'){
    coast.forEach((layer,i)=>createImageBitmap(layer).then(bitmap=>{coast[i]=bitmap}).catch(()=>{}))
  }
  const rgb=v=>'rgb('+v.join(',')+')'
  // Keep wildlife outside the five racing lanes, clear of every gate.
  const wildlifeSeed=floor(Math.random()*20000)
  function dolphins(scroll){
    if(reduced)return
    const leg=floor(scroll/185),key=leg+wildlifeSeed
    const side=hash(key)<.5?-1:1
    const phase=(scroll%185-34-hash(key+3)*67)/36
    if(phase<0||phase>1.45)return
    for(let i=0;i<3;i++){
      const t=phase-i*.22
      if(t<=0||t>=1)continue
      const p=.36-i*.047,z=19*(1/p-1)
      c.save()
      c.translate(center(z,p)+side*lane*p*(5.3-t*1.89),seaY(p))
      c.scale(-side*lane*p,lane*p)
      const h=4*t*(1-t)
      oval(c,'#d1ffff9e',0,0,.28,.044)
      for(let j=0;j<8;j++)oval(c,'#ffffffb5',hash(j)*.57-.28,-(1-h)*hash(j+2)*.25,.022)
      c.beginPath();c.rect(-2,-3,4,3);c.clip()
      c.translate(0,-h*.81+.17);c.rotate(1.95*(t-.5))
      c.fillStyle=gradient(c,-.14,.26,'#1c4560','#517f93','#d3ece9')
      c.beginPath();c.moveTo(-.62,.15);c.quadraticCurveTo(-.31,-.13,-.07,-.13)
      c.lineTo(-.12,-.27);c.lineTo(.07,-.14);c.quadraticCurveTo(.42,-.14,.5,.01)
      c.lineTo(.64,.05);c.quadraticCurveTo(.4,.14,.09,.09);c.lineTo(-.06,.23)
      c.lineTo(-.01,.07);c.quadraticCurveTo(-.32,.04,-.62,.15);c.fill()
      poly(c,'#275773',-.53,.11,-.78,.05,-.61,.16,-.67,.26)
      c.restore()
    }
  }
  function bay(scroll){
    const moving=state==='race'||state==='crash'
    const phase=(dist/400)%4,zone=floor(phase),t=clamp((phase-zone-.34)/.66,0,1),blend=t*t*(3-2*t)
    const colors=skies[zone].map((v,k)=>v.map((n,i)=>Math.round(n+(skies[(zone+1)%4][k][i]-n)*blend)))
    const night=zone===1?blend:zone===2?1-blend:0
    lightColors=colors;daylight=1-night
    const sunX=W*(.73+.082*sin(scroll*.006)-x*.036)
    const sunY=horizon*(.43+.45*(zone===0?blend:zone===1?1-blend:0))
    c.fillStyle=gradient(c,0,horizon,rgb(colors[0]),rgb(colors[1]));c.fillRect(0,0,W,horizon+1)
    c.save()
    if(night>.01){
      for(let i=0;i<110;i++){
        c.globalAlpha=night*(.68+.31*sin(time*2+i))
        oval(c,'white',W*hash(i),horizon*hash(i+200),.3+hash(i+400)*1.15)
      }
    }
    c.globalAlpha=1
    const glow=c.createRadialGradient(sunX,sunY,0,sunX,sunY,U*.35)
    glow.addColorStop(0,'#ffffeb');glow.addColorStop(.26,'#fff4c264');glow.addColorStop(1,'#fff8cc00')
    oval(c,glow,sunX,sunY,U*.35);oval(c,'#fffef0',sunX,sunY,U*.051)
    c.globalAlpha=(1-night*.89)*.79
    for(let i=0;i<9;i++){
      const size=(.29+.45*hash(i+8))*U
      c.drawImage(coast[0],(hash(i+29)*(W+U)+time*(2+hash(i)*2))%(W+U)-U*.74-x*8,horizon*(.08+.68*hash(i+4)),size,size*.345)
    }
    c.globalAlpha=.74
    const offset=(.5+.17*sin(scroll/106)+.033*x)*H
    for(let i=0;i<2;i++){
      c.globalAlpha=.82
      c.drawImage(coast[1],i*H*2-offset,horizon-H*.294,H*2+1,H*.294)
      if(night){c.globalAlpha=night;c.drawImage(coast[2],i*H*2-offset,horizon-H*.294,H*2+1,H*.294)}
    }
    c.restore()
    ocean(scroll,sunX,colors)
    // Sailboats on the horizon pass behind the beaches.
    for(let j=0;j<2;j++){
      const u=(time*.012+j*.52+.21)%1.2-.1
      c.save();c.translate(u*W,horizon+.032*U);c.scale(U*.042,U*.042)
      c.rotate(.06*sin(time+j));poly(c,'#283f55',-.54,0,.35,0,.59,-.21,-.65,-.21)
      poly(c,night>.55?'#7396af':'#fffced',-.49,-.26,.07,-1.55,.07,-.26)
      poly(c,j?'#ffc456':'#ea6c3a',.14,-1.39,.52,-.26,.14,-.26)
      c.restore()
    }
    const stride=47,base=floor(scroll/stride)
    for(let i=base+5;i>=base-1;i--){
      const z=i*stride+13-scroll+hash(i)*7
      if(z< -5||hash(i+22)<.18&&i>2)continue
      const p=project(z),side=i%2?-1:1
      const width=lane*p*(9+hash(i+5)*4)
      const mid=moving?center(z,p):W*.5
      const cx=mid+side*(width*.445+lane*p*(3.08+hash(i)*.71))
      const y=seaY(p)
      if(cx-width*.5>W||cx+width*.5<0)continue
      const fade=clamp((211-z)/79,0,1)*clamp((z+5)/8,0,1),key=i%7===2?1:hash(i+1)<.55?0:2
      c.globalAlpha=fade
      c.drawImage(coast[3+key],cx-width*.5,y-width*.64,width,width*.674)
      if(night){
        c.globalAlpha=night*fade
        c.drawImage(coast[6+key],cx-width*.5,y-width*.64,width,width*.674)
        if(key===1)oval(c,'#fff4b3',cx-width*.045,y-width*.49,width*.049,width*.03)
      }
    }
    c.globalAlpha=1
    if(moving)dolphins(scroll)
    if(night>.3&&!reduced){
      const t=(time%6)/.73
      if(t<1){
        c.globalAlpha=sin(t*PI)*night
        line(c,'#e2ffff',1.2,W*(.9-t*.51),H*(.05+t*.17),W*(.78-t*.51),H*(.09+t*.17));c.globalAlpha=1
      }
    }
    for(let i=0;i<7;i++){
      const u=((time*.039+hash(i)*.3+.22) % 1.26)-.13
      const v=horizon*(.41+.26*hash(i+11)+.05*sin(time+i))
      const wing=U*(.009+hash(i+8)*.012),flap=sin(time*4+i)*wing*.57
      c.save();c.translate(W*u-x*6,v)
      c.beginPath();c.moveTo(-wing,flap);c.quadraticCurveTo(-wing*.55,flap-3,0,1.4)
      c.quadraticCurveTo(wing*.55,flap-3,wing,flap);c.strokeStyle=night>.46?'#c3d5ed':'#1b4561';c.lineWidth=1.6;c.stroke();c.restore()
    }
  }
  function obstacle(o,z){
    const p=project(z),scale=p*lane;
    c.save();c.translate(center(z,p)+scale*o.x,seaY(p));c.scale(scale,scale);
    if(o.kind==='gate'){
      const col=o.clean?'#ffdc5b':'#09ccb2';
      for(const s of [-1,1]){
        c.save();c.scale(s,1);
        oval(c,'#100e4999',.96,0,.28,.065);
        poly(c,'#083e58',.78,0,.91,-1.13,1.09,-1.13,1.14,0);
        poly(c,col,.83,-.13,.938,-1.09,1.02,-1.09,.965,-.13);
        line(c,'#efffff',.029,.85,-.14,.95,-1.08);
        poly(c,col,.89,-1.16,.51,-1.16,.7,-1.04,.51,-.91,.89,-.91);
        poly(c,'#a5ffff',.86,-.13,1.13,-.13,1.2,0,.75,0);
        poly(c,'#33fff485',.84,.03,1.1,.03,1.13,.34,.95,.19);
        c.restore();
      }
      poly(c,'#efffff19',-.82,0,-.89,-.9,.89,-.9,.82,0);
      line(c,'#65fff485',.08,-.83,0,.83,0);
      line(c,'#eaffff',.014,-.83,0,.83,0);
      for(let i=-2;i<=2;i++)oval(c,'#98fffd',i*.27,-.08-(time*.64+i*.4+4)%1*.52,.023);
    }else if(o.kind==='ramp'){
      poly(c,'#321943',-.96,0,-.79,-.6,.79,-.6,.96,0);
      poly(c,'#ff9d22',-.9,0,-.75,-.56,.75,-.56,.9,0);
      for(const y of [-.06,-.3])line(c,'#fffbd3',.098,-.48,y,0,y-.16,.48,y);
      line(c,'#fff3a5',.04,-.75,-.56,.75,-.56);
    }else{
      oval(c,'#400b45aa',0,0,.59,.11);
      c.translate(0,-.32+.036*sin(time*6+o.z));c.rotate(.09*sin(time*4+o.z));
      for(let i=0;i<8;i++){
        c.rotate(PI/4);poly(c,'#fa2856',-.1,-.31,0,-.528,.1,-.31);
      }
      const danger=c.createRadialGradient(-.13,-.14,.02,0,0,.67);
      danger.addColorStop(0,'#ff9795');danger.addColorStop(.43,'#d10440');danger.addColorStop(.58,'#ff1445');danger.addColorStop(1,'#ff004400');
      oval(c,danger,0,0,.67);oval(c,gradient(c,-.32,.64,'#842858','#210834','#4c0938'),0,0,.322);
      c.strokeStyle='#ff8181';c.lineWidth=.023;c.stroke();
      line(c,'#ff4962',.116,-.155,-.155,.155,.155);
      line(c,'#ff4962',.116,-.155,.155,.155,-.155);
      oval(c,'#fff6bd',-.151,-.293,.046);
    }
    c.restore();
  }
  // Orthographic Blender renders share a pivot at the stern. Mirror the
  // bank angles for left turns, with a larger three-quarter view in port.
  const fleet=paints.map((_,skin)=>[0,1,2,3].map(i=>{
    const image=new Image();image.src='boat-'+skin+'-'+i+'.webp';return image;
  }));
  let vessel
  try{vessel=makeVessel()}catch{}
  function boat(px,py,scale,air){
    const racing=state==='race'||state==='crash';
    const roll=bank,turn=abs(roll),side=roll<0?-1:1;
    const pose=racing?(turn>.64?2:turn>.18?1:0):3;
    const frame=fleet[paint][pose],im=frame.naturalWidth?frame:fleet[paint][0];
    c.save();c.translate(px,py);c.scale(scale,scale);
    c.save();c.translate(0,-.31);c.rotate(racing?roll*.29:.45);oval(c,'#002b3e66',0,0,.4,.57);c.restore();
    if(state==='race'&&air<.06){
      const tail=(H-py)/scale+.3;
      for(const s of [-1,1]){
        for(let i=0;i<5;i++){
          const width=.14+i*.084;
          c.beginPath();
          for(let j=0;j<=27;j++){
            const t=j/27,y=tail*t,foam=.048*sin(y*11-time*16+i)+.062*hash(i*93+j+floor(time*16));
            c.lineTo(s*(.26+width*y+foam)-roll*t*t*1.2,y-.12);
          }
          c.strokeStyle=i%2?'#e4ffff58':'#afffff65';c.lineWidth=.12;c.stroke();
        }
        for(let i=0;i<92;i++){
          const f=(time*1.9+i*.618)%1;
          const ox=.38+f*(.22+hash(i)*.78),oy=.02+f*(hash(i+6)*1.3-.84)+f*f*.75;
          c.globalAlpha=1-f;
          oval(c,i%2?'#fffeea':'#78f6ff',s*ox-roll*f*f,oy,.007+hash(i)*.031,.014+hash(i+2)*.039);
        }
        c.globalAlpha=1;
        const plume=gradient(c,-.01,boost?.95:.55,boost?'#fffcbd':'#ddffff','#3ddfff8c','#64ccff00');
        poly(c,plume,s*.11,0,s*.36,0,s*.55,.97,s*.17,.97);
      }
    }
    if(state==='race'&&!jump){
      for(const s of [-1,1]){
        const force=clamp(-s*roll+slap,0,1)
        if(force<.035)continue
        c.save();c.scale(s,1);c.translate(.37,-.25-heave)
        const crest=gradient(c,-force*.71,force+.28,'#ffffff00','#ffffffab','#8ff6ff23')
        c.fillStyle=crest;c.beginPath();c.moveTo(0,.15)
        c.quadraticCurveTo(.37,-.04,.98*force,-force*.71)
        c.quadraticCurveTo(.81*force,.04,force*1.25,.56)
        c.lineTo(.03,.36);c.fill();c.restore()
      }
    }
    const lift=racing?heave:.042*sin(time*2.7)
    const trim=racing?pitch+.21*sin(PI*jump/.94)*cos(PI*jump/.94):.036*sin(time*2)
    const mesh=vessel?.(paint,clamp(Math.ceil(scale*ratio*2.1/32)*32,160,576),
      racing?roll*.365:.48+.044*sin(time*.83),trim,racing?roll*.235+.029*sin(time*5):.04*sin(time*1.32),lightColors,daylight)
    if(mesh&&air<.03){
      // Reflect narrow strips of the transom, breaking them up as the prop wash grows.
      c.save()
      for(let j=0;j<10;j++){
        c.globalAlpha=(1-j/10)*(racing?.095:.27)
        c.drawImage(mesh,0,mesh.height*(.705-j*.023),mesh.width,mesh.height*.023,
          -.99+(.02+.011*j)*sin(time*5+j*1.8),-.036+j*.028,1.98,.03)
      }
      c.restore()
    }
    c.translate(0,-air-lift*(reduced?.38:1));
    if(racing&&!mesh)c.scale(side,1);
    if(!mesh)c.rotate((racing?turn*.085:.035*sin(time*1.3))+sin(time*2)*.012);
    if(state==='crash'){
      c.rotate(crash*5);c.scale(max(0,1-crash*2.6),max(0,1-crash*2.6));
    }
    if(invincible&&floor(time*12)%2)c.globalAlpha=.4;
    if(shield){
      const shell=c.createRadialGradient(0,-.39,.25,0,-.39,.82);
      shell.addColorStop(0,'#44ffff00');shell.addColorStop(.84,'#00eaff13');shell.addColorStop(1,'#5bffff91');
      oval(c,shell,0,-.39,.83,.88);
      c.lineWidth=.018;c.strokeStyle='#8cfff6';c.stroke();
      for(const s of [-1,1])oval(c,'white',s*.83*cos(time*3),-.39+s*.88*sin(time*3),.027);
    }
    if(mesh){
      c.drawImage(mesh,-.99,-1.43,1.98,1.98)
    }else if(im.naturalWidth){
      c.scale(1,1+trim*.56)
      const width=racing?1.55:1.64;
      c.drawImage(im,-width*.5+(racing?turn*.157:.11),-width*.855,width,width);
    }else{
      poly(c,paints[paint][2],0,-1.08,.46,0,-.46,0);
      oval(c,'#191d55',0,-.38,.19,.31);
    }
    c.restore();
    if(state==='race'){
      c.save();c.translate(px,py);c.scale(scale,scale)
      for(const p of drops){
        const u=p.x-x*.8
        c.globalAlpha=clamp(1-p.age*1.61,0,1)
        line(c,'#f0ffff',p.r,u,p.y,u+p.vx*.011,p.y+p.vy*.011)
      }
      c.restore()
    }
    for(const p of spray){
      oval(c,p.color,px+p.x*scale,py+scale*(p.y-.24),p.r*scale*min(1,p.life*5));
    }
  }
  function draw(){
    const active=state==='race'||state==='crash';
    bay(active?dist:dist+2*sin(time*.22));
    if(active){
      for(let i=objects.length-1;i>=0;i--){
        const o=objects[i],z=o.z-dist;
        if(z>124||z< -8||(o.passed&&o.kind==='mine'))continue;
        c.globalAlpha=clamp((124-z)/34,0,1);
        obstacle(o,z);
      }
      c.globalAlpha=1;
      if(boost>.1&&!reduced){
        for(let i=0;i<24;i++){
          const f=(time*1.7+hash(i))%1;
          const dx=(hash(i+53)-.5)*W*2;
          line(c,'#e5ffff77',1.6,W/2+dx*f,horizon+f*H*.7,W/2+dx*(f+.09),horizon+(f+.09)*H*.7);
        }
      }
    }
    const air=1.48*sin(PI*jump/.94);
    boat(W/2+x*lane*.75,active?seaY(1):H*(landscape?.745:.666),
      active?lane*.94:U*(landscape?.237:.318),air);
    if(state==='crash'){
      c.fillStyle='rgba(255,107,103,'+max(0,.44-crash*2.5)+')';c.fillRect(0,0,W,H);
    }
  }
  function frame(now){
    requestAnimationFrame(frame);
    if(Arcade.paused)return;
    mixWater()
    if(last&&state==='race'){
      frames++;if(now-last>23)slow++
      if(frames>=100){
        const k=slow>29?max(.64,quality-.12):slow<3?min(1,quality+.06):quality
        if(k!==quality){quality=k;seaSize()}
        slow=frames=0
      }
    }
    if(last)carry+=clamp((now-last)*.001,0,.08);
    last=now;
    while(carry>=1/120){step(1/120);carry-=1/120}
    draw();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();requestAnimationFrame(frame);
})();
