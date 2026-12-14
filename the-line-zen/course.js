// World coordinates never depend on the display or frame rate.
const Course=(()=>{
  const length=640, sector=length*4, radius=9;
  const zones=[
    ['Neon Bend','bend','slalom','cipher','fork'],
    ['Switchyard','wave','cipher','pistons','relay'],
    ['Spin City','orbit','slalom','wheel','cipher'],
    ['Slipstream','boost','wave','cipher','gates'],
    ['Prism Vault','relay','orbit','pistons','wheel'],
    ['Overdrive','gates','cipher','wheel','split']
  ];
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const zone=y=>Math.floor(Math.max(0,y)/sector);
  const name=n=>zones[n%zones.length][0];
  const smooth=t=>t*t*(3-2*t);
  // Each room joins the next with a centered, flat opening. The route is
  // used for collision tests and shield recovery. It is never shown to the player.
  function room(index,seed){
    const n=zone(index*length),slot=index%4,lap=Math.floor(n/zones.length);
    const kind=zones[n%zones.length][1+(slot+lap)%4];
    const sign=(index===0?1:((seed>>>(index%24))^index)&1?-1:1);
    const at=index*length,items=[],knots=[];
    function node(y,x=0,width=100,route=x){
      const clearance=Math.abs(route-x)+32;
      const tight=Math.max(clearance,width-24-Math.min(17,n*3));
      knots.push([y,200+sign*x,tight,200+sign*route]);
    }
    function add(type,y,x,extra={}){let o={type,y:y+at,x:200+x*sign,side:sign,...extra};items.push(o);return o}
    function pin(y,x,r=18){add('pin',y,x,{r})}
    node(0);
    switch(kind){
      case 'bend':
        node(100,0,94);node(266,83,89);node(480,-81,93);
        pin(258,23,23);pin(463,-15,24);pin(570,-100,22);break;
      case 'wave':
        node(160,79,83);node(354,-89,81);node(530,29,86);
        pin(132,139);pin(360,-148);add('slow',268,-14);break;
      case 'slalom':
        node(105,0,132,49);node(270,0,144,-59);node(445,0,140,62);node(560,0,116,26);
        pin(120,-18,40);pin(279,24,42);pin(450,-16,41);break;
      case 'fork':case 'split':{
        node(110,0,149,78);node(290,0,163,92);node(470,0,148,78);
        add('island',290,0,{r:47,half:108});
        pin(217,128,17);pin(366,-130,18);
        add(kind==='fork'?'shield':'slow',320,-89);
        if(kind==='split'){pin(414,131,20);pin(159,-128,21)}
        break;
      }
      case 'cipher':{
        // Pair placements come from the run seed. The answer swaps sides
        // independently of the room mirror, so memorizing a lane won't work.
        const rule=n===0?0:1, gate=add('lock',548,0,{half:125,r:11,open:false});
        const count=n===0?2:3;
        const rows=[];
        for(let j=0;j<count;j++){
          const bits=(seed>>>((index+5*j)%20))^((index+11)*71+j*19);
          const lane=((bits&1)?1:-1)*71,wy=count===2?160+j*213:125+j*158;
          const a=1+(bits>>>2)%5,b=1+(bits>>>5)%4;
          let answer,wrong,clue;
          // Mix logic and visual patterns within each gate. Keep the opening tutorial.
          const type=n===0?0:n===1&&j===0?1:1+((n-1)*3+j+seed%11)%11;
          const shapes=['■','●','▲','◆'],s=shapes[a%4],q=shapes[(a+1)%4];
          if(type===0){
            answer=['■','●','▲'][(bits>>>3)%3];
            wrong=['■','●','▲'][((bits>>>3)%3+1+(bits&1))%3];clue=answer;
          }else if(type===1){
            answer=a*2;wrong=b*2-1;clue='Even number';
            if(bits&2){[answer,wrong]=[wrong,answer];clue='Odd number'}
          }else if(type===2){
            answer=a+b;wrong=answer+(bits&2?1:-1);clue=a+' + '+b+' = ?';
          }else if(type===3){
            answer=a;wrong=a+1;clue=(a+b)+' − '+b+' = ?';
          }else if(type===4){
            answer=a+3*b;wrong=answer+1;clue=[a,a+b,a+2*b,'?'].join(', ');
          }else if(type===5){
            answer=s;wrong=q;clue=s+' '+q+' '+s+' '+q+'  ?';
          }else if(type===6){
            answer=a*b;wrong=answer+b;clue=a+' × '+b+' = ?';
          }else if(type===7){
            answer=b;wrong=b+1;clue=a+' + ? = '+(a+b);
          }else if(type===8){
            answer=['↑','→','↓','←'][a%4];wrong=['↓','←','↑','→'][a%4];clue='Opposite of '+wrong;
          }else if(type===9){
            answer=b*3;wrong=answer+1;clue='Multiple of 3';
          }else if(type===10){
            answer=a;wrong=a+2;clue='Between '+(a-1)+' and '+(a+1);
          }else{
            answer=a;wrong=a+b;clue='Lower';
            if(bits&4){[answer,wrong]=[wrong,answer];clue='Higher'}
          }
          node(wy,0,167,lane);
          const row={seconds:[2,3,4,6,7,9,10].includes(type)?4.6:3.6,y:at+wy,clue,answer,index:j,choices:[]};
          for(const pos of [-71,71])row.choices.push(add('choice',wy,pos,{clue,value:pos===lane?answer:wrong}));
          rows.push(row);
        }
        node(548,0,151,0);
        gate.puzzle={rows,rule,step:0,failed:false};
        break;
      }
      case 'relay':{
        node(115,0,156,73);node(261,0,154,-59);node(435,0,152,42);node(548,0,128,44);
        const gate=add('lock',458,0,{half:122,r:11});
        add('key',115,73,{gate});pin(256,13,38);pin(120,-88,23);break;
      }
      case 'pistons':
        node(100,0,140,58);node(280,0,144,-60);node(475,0,140,55);
        [110,285,475].forEach((y,i)=>add('piston',y,i===1?96:-96,{r:17,half:63,dir:(i===1?1:-1)*sign}));
        break;
      case 'wheel':case 'orbit':
        node(115,0,152,92);node(215,0,155,95);node(403,0,155,-99);node(510,0,155,-88);
        add('wheel',176,-20,{r:9,half:57,rate:kind==='orbit'?2.5:3.45});
        add('wheel',455,20,{r:9,half:57,rate:-2.1});if(kind==='orbit')add('slow',315,-6);break;
      case 'boost':
        node(114,0,98);node(310,58,128);node(520,-48,126);
        add('rush',119,0);pin(310,-3,27);pin(513,16,27);break;
      case 'gates':
        node(105,0,149,47);node(291,0,155,-47);node(479,0,149,47);
        [105,291,479].forEach((y,i)=>add('slide',y,i===1?-47:47,{r:10,half:43}));break;
    }
    node(length);
    function sample(y){
      const v=clamp(y-at,0,length);
      let i=1;while(i<knots.length-1&&knots[i][0]<v)i++;
      const a=knots[i-1],b=knots[i],t=smooth((v-a[0])/(b[0]-a[0]));
      const mix=k=>a[k]+(b[k]-a[k])*t;
      return {x:mix(1),w:mix(2),route:mix(3)};
    }
    const gate=items.find(o=>o.type==='lock');
    return {items,sample,kind,index,at,gate};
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
      const mid=x+Math.sin(t*3.2+y)*18;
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
