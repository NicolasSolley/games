// World coordinates never depend on the display or frame rate.
const Course=(()=>{
  const length=640, sector=length*4, radius=9;
  const zones=[
    ['Neon Bend','bend','slalom','fork','relay'],
    ['Switchyard','wave','relay','pistons','split'],
    ['Spin City','orbit','slalom','wheel','fork'],
    ['Slipstream','boost','wave','split','gates'],
    ['Prism Vault','relay','orbit','pistons','wheel'],
    ['Overdrive','gates','boost','wheel','split']
  ];
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const zone=y=>Math.floor(Math.max(0,y)/sector);
  const name=n=>zones[n%zones.length][0];
  const smooth=t=>t*t*(3-2*t);
  // Each room joins the next with a centered, flat opening. The blue line
  // is a playable route even if the player misses switches or shields.
  function room(index,seed){
    const n=zone(index*length),slot=index%4,lap=Math.floor(n/zones.length);
    const kind=zones[n%zones.length][1+(slot+lap)%4];
    const sign=(index===0?1:((seed>>>(index%24))^index)&1?-1:1);
    const at=index*length,items=[],knots=[];
    function node(y,x=0,width=100,route=x){knots.push([y,200+sign*x,width,200+sign*route])}
    function add(type,y,x,extra={}){let o={type,y:y+at,x:200+x*sign,side:sign,...extra};items.push(o);return o}
    function pin(y,x,r=18){add('pin',y,x,{r})}
    node(0);
    switch(kind){
      case 'bend':
        node(110,0,106);node(290,66,105);node(490,-54,112);
        pin(258,-12,21);pin(460,31,19);add('shield',355,37);break;
      case 'wave':
        node(160,79,83);node(354,-89,81);node(530,29,86);
        pin(132,139);pin(360,-148);add('slow',268,-14);break;
      case 'slalom':
        node(105,0,132,49);node(270,0,144,-59);node(445,0,140,62);node(560,0,116,26);
        pin(120,-18,29);pin(279,24,31);pin(450,-16,32);break;
      case 'fork':case 'split':{
        node(110,0,149,78);node(290,0,163,92);node(470,0,148,78);
        add('island',290,0,{r:39,half:98});
        for(let j=0;j<5;j++)add('gem',155+65*j,-89,{branch:-1});
        add(kind==='fork'?'shield':'slow',320,-89);
        if(kind==='split'){pin(178,141,20);pin(405,-142,22)}
        break;
      }
      case 'relay':{
        node(130,0,135,60);node(245,0,142,24);node(400,0,148,-76);node(525,0,120,-44);
        const gate=add('lock',401,45,{half:100,r:11});
        add('key',132,60,{gate});add('bonus',465,54,{gate});
        pin(180,-69,22);break;
      }
      case 'pistons':
        node(100,0,140,58);node(280,0,144,-60);node(475,0,140,55);
        [110,285,475].forEach((y,i)=>add('piston',y,i===1?96:-96,{r:15,half:53,dir:(i===1?1:-1)*sign}));
        break;
      case 'wheel':case 'orbit':
        node(115,0,152,92);node(215,0,155,95);node(403,0,155,-99);node(510,0,155,-88);
        add('wheel',176,-20,{r:9,half:57,rate:kind==='orbit'?1.65:2.4});
        add('wheel',455,20,{r:9,half:57,rate:-2.1});add('shield',315,-6);break;
      case 'boost':
        node(114,0,98);node(310,58,128);node(520,-48,126);
        add('rush',119,0);pin(310,-46,19);pin(513,58,19);break;
      case 'gates':
        node(105,0,149,47);node(291,0,155,-47);node(479,0,149,47);
        [105,291,479].forEach((y,i)=>add('slide',y,i===1?-47:47,{r:9,half:68}));break;
    }
    node(length);
    function sample(y){
      const v=clamp(y-at,0,length);
      let i=1;while(i<knots.length-1&&knots[i][0]<v)i++;
      const a=knots[i-1],b=knots[i],t=smooth((v-a[0])/(b[0]-a[0]));
      const mix=k=>a[k]+(b[k]-a[k])*t;
      return {x:mix(1),w:mix(2),route:mix(3)};
    }
    for(let y=60;y<length-16;y+=58){
      const x=sample(y+at).route;
      if(!items.some(o=>Math.hypot(o.x-x,o.y-y-at)<47)){
        items.push({type:'gem',x,y:y+at,branch:kind==='fork'||kind==='split'?1:0});
      }
    }
    return {items,sample,kind,index,at};
  }
  // Both paint and collision use the same moving capsules.
  function bars(o,t){
    const {type,x,y,half:h,r}=o;
    if(type==='pin')return [[x,y,x,y,r]];
    if(type==='island')return [[x,y-h,x,y+h,r]];
    if(type==='wheel'){
      const a=t*o.rate*o.side,dx=h*Math.cos(a),dy=h*Math.sin(a);
      return [[x-dx,y-dy,x+dx,y+dy,r],[x,y,x,y,15]];
    }
    if(type==='lock'&&!o.open)return [[x-h,y,x+h,y,r]];
    if(type==='slide'){
      const mid=x+Math.sin(t*2.4+y)*30;
      return [[45,y,mid-h,y,r],[mid+h,y,355,y,r]];
    }
    if(type==='piston')return [[200+o.dir*143,y,x-o.dir*(h+Math.sin(t*3+y)*40),y,r]];
    return [];
  }
  function hit(x,y,[a,b,c,d,r]){
    const u=c-a,v=d-b,t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v||1),0,1);
    return (x-a-t*u)**2+(y-b-t*v)**2<=(radius+r)**2;
  }
  function map(seed){
    const rooms=new Map();
    function get(y){
      const k=Math.max(0,Math.floor(y/length));
      if(!rooms.has(k))rooms.set(k,room(k,seed));
      return rooms.get(k);
    }
    function near(y,front=1100){
      const k=Math.max(0,Math.floor((y-400)/length));
      for(const j of rooms.keys())if(j<k)rooms.delete(j);
      const list=[];
      for(let i=k;i<=Math.floor((y+front)/length);i++)list.push(get(i*length));
      return list;
    }
    return {get,near,sample:y=>get(y).sample(y)};
  }
  return {map,room,bars,hit,zone,name,sector,length,clamp,radius};
})();
if(typeof module!=='undefined')module.exports=Course;
