'use strict'
const chapters=[
 ['Clover Ruins','Fern Path|Old Mill|Briar Fork|Rain Garden|Mossbell|Twin Oaks|Orchard Bend|Ivy Court|Rose Hollow|Bramble Watch|Acorn Trail|Dew Pond|Elm Hollow|Root Cellar|Wildwood|Petal Maze|Thistle Hill|Elder Gate|Vine Chapel|Thorn Crown','#164056','#32817a','#7ac89b','#b5fc78'],
 ['Twilight Fen','Firefly Bank|Reed Walk|Mirror Pool|Hushed Ferry|Lotus Ring|Foxfire|Moth Crossing|Glass Mire|Wisp Grove|Willow Warden|Lantern Pool|Rush Bend|Frog Hollow|Moon Dock|Mist Tower|Lilypad Isle|Bog Garden|Eel Creek|Last Ferry|Dusk Spire','#25225a','#594993','#ad83ec','#ff9bea'],
 ['Sunfall Temple','Amber Steps|Ochre Hall|Sun Dial|Brass Bridge|Gold Vault|Fallen Arch|Glassworks|Ember Walk|Lion Gate|Gilded Idol|Jade Market|Sand Vault|Oasis|Dune Stair|Sphinx Court|Dawn Hall|Bronze Well|Palm Gate|Zenith|Solar Throne','#612e43','#a9574b','#ef996a','#ffe170'],
 ['Rime Coast','First Snow|Salt Flats|Whale Road|Ice Shelf|Sealed Lake|White Pines|Blue Fissure|Tide Gate|Cold Beacon|Frost Ward|Drift Ice|Seal Cove|Pale Shore|Sleet Pass|North Star|Whiteout|Ice Tunnel|Glacier Bay|Snow Crown|Aurora Keep','#12315c','#33709a','#81cde1','#abffff'],
 ['Cinder Rift','Ash Road|Red Quarry|Iron Climb|Smoke Pit|Black Forge|Flint Ridge|Sulfur Bend|Lava Crossing|Caldera|Molten Bell|Coal Track|Rust Valley|Smeltworks|Glass Ridge|Ember King|Obsidian|Flame Pit|Fire River|Fault Line|Magma Heart','#301e43','#643751','#bb6664','#ff9746'],
 ['Astral Isles','Last Light|Nova Rise|Twin Moons|Comet Trail|Star Bridge|Halo Steps|Quiet Orbit|Prism Ring|Eclipse|Moon Warden|Meteor Rain|Blue Shift|Twin Suns|Nebula|Pulsar Core|Void Steps|Sky Reef|Infinite Sea|Afterglow|Nightfall','#171942','#393981','#827aed','#ffdf96']
].map(([name,maps,...colors])=>({name,maps:maps.split('|'),colors}))
const chapterLength=chapters[0].maps.length
let chapter=0
const mapName=()=>chapters[chapter].maps[level-1]
const address=()=> (chapter+1)+'–'+level
const bossMap=()=>level%5===0
const elder=()=>(chapter+[1,0,2,0][level/5-1])%3
// Coordinates use the walkable area. The central strip stays clear for the exit.
const routes=[
 [],[[22,46],[78,46]],[[27,29],[73,62]],[[18,32],[82,32],[32,57],[68,57]],
 [[23,53],[77,53]],[[24,24],[24,53],[76,39],[76,68]],
 [[20,34],[34,49],[20,64],[75,49]],[[30,29],[70,29],[17,52],[83,52],[30,70],[70,70]],
 [[17,33],[32,33],[68,58],[83,58]],[[17,24],[83,24],[17,65],[83,65]],
 [[18,28],[32,40],[68,52],[82,64]],[[19,43],[31,27],[31,61],[81,43]],
 [[17,28],[17,62],[32,46],[68,46],[83,28],[83,62]],
 [[30,21],[70,36],[30,51],[70,66]],[[18,41],[32,41],[68,41],[82,41]],
 [[18,25],[32,25],[68,25],[82,25],[25,60],[75,60]],
 [[26,24],[26,44],[26,64],[73,35],[73,55]],
 [[19,52],[32,36],[68,36],[81,52],[32,67],[68,67]],
 [[18,29],[32,29],[32,57],[68,40],[68,68],[82,68]],
 [[20,30],[80,30],[30,55],[70,55]]
]
function layout(){
 const index=(level-1+chapter*3)%routes.length
 walls=routes[index].map(([x,y],i)=>{
  if(chapter%2)x=100-x
  if(chapter>=2)y=92-y
  x+=Math.sin(level+i+chapter)*1.6
  return {x:margin+(w-2*margin)*x/100,y:topY+(lowY-topY)*y/100,r:19}
 })
}
function atlas(){
 const rows=chapters.map((c,i)=>{
  const best=profile.progress[i],locked=i>profile.unlocked
  return [c.name,()=>routePanel(i),'pick',i+1,c.colors[1],locked?'Finish '+chapters[i-1].name:best===chapterLength?'Complete  ✓':best+' / '+chapterLength+' levels cleared']
 })
 panel('Chapters',chapters.length*chapterLength+' levels  ·  '+profile.progress.reduce((a,b)=>a+b,0)+' cleared',rows.concat([['Back',menu]]),'STARBLOOM')
 $('panel').querySelectorAll('.pick').forEach((el,i)=>el.disabled=i>profile.unlocked)
}
function routePanel(i){
 const c=chapters[i],cp=profile.saves[i]
 const actions=[]
 if(cp)actions.push(['Continue '+(i+1)+'–'+cp.level,()=>start(i),'gold'])
 actions.push([cp?'Restart chapter':'Begin chapter',()=>{
  if(cp)panel('Start over?','This replaces your checkpoint in '+c.name+'. Your stars and unlocked chapters stay.',[['Start over',()=>start(i,true),'gold'],['Cancel',()=>routePanel(i)]])
  else start(i,true)
 },cp?'':'gold'],['Chapters',atlas])
 panel(c.name,c.maps.map((name,n)=>'<span class="stop '+(n<profile.progress[i]?'done':'')+'">'+(n<profile.progress[i]?'✓ ':n+1+'  ')+name+((n+1)%5===0?'  ♛':'')+'</span>').join(''),actions,'CHAPTER '+(i+1))
}
function checkpoint(){
 profile.saves[chapter]={level}
 profile.active=chapter
 save()
}
function start(i=profile.active,restart=false){
 if(i>profile.unlocked)return
 if(!profile.owned.includes(selected))selected=profile.hero
 chapter=i
 const cp=!restart&&profile.saves[i]
 profile.hero=selected;kills=run=combo=0;lastKill=-10;unlock()
 level=cp?cp.level:1
 p={x:0,y:0,r:13,hp:10,max:10,damage:22,speed:215,count:1,rate:.86,charge:0,crit:.06,rays:0,guard:0,pierce:0,chain:0,turn:1,cast:0,perks:{},pulse:0,angle:-Math.PI/2}
 $('menu').hidden=true;$('layer').hidden=true;document.querySelector('header').hidden=true;enter()
}
function finish(win){
 state='end';pointer=null;loot.forEach(collect);loot=[]
 const next=chapter+1,more=next<chapters.length
 profile.saves[chapter]=null
 if(win){
  profile.wins++;profile.gems+=50;run+=50;profile.progress[chapter]=chapterLength
  if(more)profile.active=profile.unlocked=max(profile.unlocked,next)
  chime()
 }
 save()
 const choices=win&&more?[['Next chapter',()=>start(next),'gold']]:[[win?'Replay chapter':'Retry chapter',()=>start(chapter,true),'gold']]
 panel(win?(more?'Chapter complete':'Nightfall cleared'):'Run over',kills+' defeated  ·  ✦ '+run+' stars earned'+(win?' including a 50-star bonus.':' · Restart at level 1 with no blessings.'),choices.concat([['Keepers & chapters',menu]]),address()+'  ·  '+mapName())
}

// Inlaid paths and landmarks are drawn once per map into the terrain buffer.
function landmarks(cx,cy,rand){
 const [dark,stone,cap,gem]=chapters[chapter].colors
 const reach=(w-2*margin)/2
 const radius=min(97,reach*.52,h*.18)
 const sides=[6,8,4,6,5,8][chapter]
 g.save()
 g.translate(cx,cy)
 g.globalAlpha=.38
 const style=level%5
 for(const side of [-1,1]){
  const edge=reach*side
  const y=(lowY-topY)*.255
  if(style===1||style===4){
   for(let j=-2;j<=2;j++){
    const v=j*13+side*y
    line(-reach,v,reach,v,dark,12)
    line(-reach,v-5,reach,v-5,cap,1.5)
    for(let i=-reach+16;i<reach;i+=46)dot(i,v,1.5,gem)
   }
  }
  if(style===2||style===4){
   for(let j=0;j<3;j++)line(edge*.62+j*side*8,-h,edge*.62+j*side*8,h,j===1?cap:dark,j===1?2:5)
  }
  if(style===3||style===0){
   for(const d of [-1,1]){
    line(edge*.95,y*d,0,0,dark,23)
    line(edge*.95,y*d,0,0,cap,2)
    ring(edge*.93,y*d,35,gem,2)
   }
  }
  if(chapter===1||chapter===4){
   for(let i=0;i<8;i++){
    const x=edge+side*(rand()*34-18),v=(rand()-.5)*h
    dot(x,v,33,dark,52);dot(x,v,29,chapter===4?'#f45921':'#2574ae',46)
    for(let k=0;k<5;k++)line(x-21+rand()*12,v+k*11-28,x+10,v+k*11-28,gem,2)
   }
  }
 }
 g.globalAlpha=.53
 dot(0,0,radius,dark);ring(0,0,radius-4,cap,2);ring(0,0,radius*.76,stone,4)
 g.rotate(level*.28)
 for(let n=0;n<sides;n++){
  g.rotate(tau/sides)
  switch(chapter){
   case 0: dot(radius*.31,0,radius*.29,cap,radius*.126);break
   case 1: ring(radius*.36,0,radius*.23,gem,2);break
   case 2: box(0,-radius*.34,radius*.6,radius*.68,stone,4);star(radius*.41,0,11,gem);break
   case 3: line(0,0,radius*.63,0,gem,3);for(const d of [-1,1])line(radius*.33,0,radius*.49,d*12,gem,2);break
   case 4: line(radius*.17,0,radius*.46,9,cap,6);line(radius*.46,9,radius*.7,-6,gem,3);break
   case 5: ring(radius*.38,0,radius*.36,cap,1.3);star(radius*.63,0,5,gem)
  }
  star(radius*.86,0,bossMap()?8:4,gem)
 }
 star(0,0,13,gem);g.restore()
}
function landmarkProp(x,y){
 const [dark,stone,cap,gem]=chapters[chapter].colors
 dot(x,y+12,25,'#10173680',14)
 if(chapter===1){
  box(x-9,y-18,18,31,'#ffe5cb',8)
  dot(x,y-14,23,dark,16);dot(x,y-18,23,'#ad55cc',16)
  for(let i=-1;i<=1;i++)dot(x+i*12,y-20+i*4,4,'#ffe4fa')
 }else if(chapter===3||chapter===5){
  for(let i=-1;i<=1;i++){
   g.save();g.translate(x+i*8,y+11);g.rotate(i*.46)
   const height=i?30:48
   for(const side of [-1,1]){
    g.fillStyle=side===1?cap:gem;g.beginPath();g.moveTo(0,0);g.lineTo(11*side,-height*.63);g.lineTo(0,-height);g.fill()
   }
   g.restore()
  }
 }else{
  box(x-21,y-15,42,39,'#142044',9);box(x-20,y-19,40,37,stone,8)
  box(x-20,y-25,40,28,cap,7);box(x-16,y-23,32,22,stone,6)
  if(chapter===4){
   dot(x,y-13,16,dark,12);dot(x,y-14,13,'#ff6526',9)
   glow(x,y-14,38,'#ff7721ae')
  }
  star(x,y-12,10,gem)
 }
}
