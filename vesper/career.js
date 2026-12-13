// Local single-player profile. Store progress on transactions and at checkpoints.
const $=id=>document.getElementById(id)
const money=n=>'$'+Math.floor(n).toLocaleString('en-US')
export const rides={
 Cycle:[500,9,'Pedal through narrow lanes'],
 Moto:[10000,17,'Quick turns and acceleration'],
 Coupe:[18000,23,'Take passengers across town'],
 Skimmer:[25000,20,'Explore the harbor by water'],
 Aero:[250000,32,'Fly above traffic along the avenues']
}
const districts=['Ember Row','Ion Heights','Lantern Ward','Pulse Square','Jade Canal','Violet Mile']
const icons={
 Today:'M3 10 12 3l9 7v11H3z M9 21v-8h6v8',
 Work:'M3 7h18v13H3z M8 7V4h8v3 M3 12q9 4 18 0 M12 12v3',
 Garage:'M3 16V10l3-5h12l3 5v8H3z M3 10h18 M6 14h2 M16 14h2 M5 18v2 M19 18v2',
 Market:'M4 7h16l1 14H3z M8 10V6a4 4 0 0 1 8 0v4',
 City:'M3 20V8l6-4 6 4 6-4v12l-6 4-6-4z M9 4v12 M15 8v12',
 People:'M4 20v-2a6 6 0 0 1 12 0v2z M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q5 3 0 6 M18 13q3 1 3 6'
}
const fresh=()=>({cash:50,owned:[],jobs:0,inventory:[],friends:[0,0,0],job:null,clock:19*60+20,weather:'Auto',visits:[],messages:['Mira · I’m at the first crossing. Talk to me for your first paid delivery.'],bonus:0,steps:0,record:0})
const key='vesper.city.1'
export function career({player,town,venues,tip,tone,controls,route,travel,canRide,stage}){
 let data=fresh(),volatile=false
 try{
 const old=JSON.parse(localStorage.getItem(key))
 if(old&&Number.isFinite(old.cash))Object.assign(data,old)
 else if(stage){data.cash+=stage*250;data.friends=data.friends.map((_,i)=>+(i<stage))}
 }catch{}
 const has=item=>data.owned.includes(item)
 let ride='',page='Today',speed=0,checkpoint=0,lastStatus='',lastSlot=-1
 const modal=$('phone'),feed=$('feed')
 const shown=()=>!modal.hidden
 function save(){
 try{localStorage.setItem(key,JSON.stringify(data))}catch{volatile=true}
 $('balance').textContent=$('phoneOpen').textContent=money(data.cash)
 }
 save()
 window.addEventListener('pagehide',save)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
 function message(text){data.messages.unshift(text);data.messages.length=Math.min(8,data.messages.length)}
 function earn(n,why){
 data.cash+=n;message(why+' · +'+money(n));tip(why+'  +'+money(n));tone(659,.45);save()
 }
 function spend(amount){
 if(data.cash<amount){note('Earn another '+money(amount-data.cash)+' to unlock this.');return false}
 data.cash-=amount;return true
 }
 function note(t){$('note').textContent=t;feed.scrollTop=0}
 function close(){modal.hidden=true;controls();$('phoneOpen').focus({preventScroll:true})}
 function open(name='Today'){
 controls();modal.hidden=false;render(name);$('closePhone').focus({preventScroll:true})
 }
 $('phoneOpen').onclick=()=>open()
 $('closePhone').onclick=close
 modal.onclick=e=>{if(e.target===modal)close()}
 window.addEventListener('keydown',e=>{
 if(e.repeat)return
 if(e.code==='KeyP'){shown()?close():open()}
 if(e.code==='Escape'&&shown())close()
 })
 for(const [name,path] of Object.entries(icons)){
 const b=document.createElement('button')
 b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+name
 b.onclick=()=>render(name);$('tabs').append(b)
 }
 function text(tag,content){const el=document.createElement(tag);el.textContent=content;feed.append(el);return el}
 function item(title,body,value,fn,feature=false){
 const b=document.createElement('button'),s=document.createElement('span'),e=document.createElement('em')
 s.textContent=title;e.textContent=value
 if(body){const sub=document.createElement('small');sub.textContent=body;s.append(sub)}
 b.append(s,e);b.disabled=!fn;if(fn)b.onclick=fn
 if(feature)b.className='feature'
 feed.append(b)
 }
 function buy(name,price,detail){
 item(name,detail,has(name)?'Owned':money(price),has(name)?null:()=>{
 if(!spend(price))return
 data.owned.push(name);message('Purchased '+name);save();render(page);note(name+' added.')
 })
 }
 const place=(name,detail,where)=>item(name,detail,'Visit ›',()=>{close();ride='';speed=0;travel(where)})
 function target(){return data.job?.stops[0]||null}
 function start(type){
 const i=Math.round(player.x/48),j=Math.round(player.z/56)
 const dir=data.jobs%2?-1:1
 const point=(x,z,name)=>({x:(i+x)*48,z:(j+z)*56,name})
 const fare=type==='Night cab',loop=type==='Circuit'
 const stops=fare?[point(dir,0,'Pick up'),point(dir,-2,'Drop off')]:loop?[point(0,-dir,'Gate 1'),point(dir,-dir,'Gate 2'),point(dir,0,'Gate 3'),point(0,0,'Finish')]:[point(0,-dir,'Collect'),point(-dir,-dir,'Deliver')]
 data.job={type,stops,pay:payout(type),elapsed:0}
 save();route();close();tip('Follow the gold arrow through the glowing rings.')
 }
 function payout(type){
 return Math.round((type==='Night cab'?6500:type==='Circuit'?2300:950)*(1+Math.min(data.jobs,18)*.15)*(has('Dispatch office')?2:1))
 }
 const canCab=()=>['Coupe','Aero'].includes(ride)
 function render(name){
 page=name;feed.replaceChildren();feed.scrollTop=0
 for(const tab of $('tabs').children)tab.setAttribute('aria-pressed',tab.textContent===name)
 text('div','').id='note'
 const job=data.job
 if(name==='Today'){
 text('h2','Welcome to Vesper')
 item(job?job.type:'Find work',job?target().name+' · '+money(job.pay):'Earn money with deliveries, races and taxi fares.',job?'Resume':'Jobs ›',()=>{if(job){route();close()}else render('Work')},true)
 item('Garage',ride?'Driving '+ride:'Buy a ride or take one out for a spin.',ride||'Open',()=>render('Garage'))
 item('Your neighborhood',data.visits.length+' shops visited · '+data.jobs+' contracts completed','Explore',()=>render('City'))
 text('h3','Messages')
 for(const msg of data.messages)text('p',msg)
 text('p',volatile?'Storage unavailable. Progress lasts only for this session.':'Progress saves automatically on this device.')
 }
 if(name==='Work'){
 text('h2','Dispatch')
 text('p','Cross each glowing ring. The map and arrow show the next stop.')
 if(job){
 item(job.type,target().name+' · '+money(job.pay),'Resume',()=>{route();close()},true)
 item('Cancel job','No penalty. Unfinished work pays nothing.','Cancel',()=>{data.job=null;save();render(name)})
 }else{
 for(const [kind,desc] of [['Parcel run','Collect a package and carry it to the next block.'],['Circuit','Four checkpoints. Finish under 32 seconds for double pay.'],['Night cab','Pick up a rider and drive two blocks. Requires a coupe or Aero.']]){
 item(kind,desc,money(payout(kind)),()=>{if(!canRide())return note('Stand in the street before starting work.')
 if(kind==='Night cab'&&!canCab())return note('Select a coupe or Aero in Garage first.')
 start(kind)},kind==='Parcel run')
 }
 }
 text('h3','Other work')
 item('Seed run','Visit Mira, Sol and Ivo. Each handoff pays $250.',stage===3?'Complete':'Track',stage===3?null:()=>{route();close()})
 item('Signal','Play at Pixel Palace. Faster reactions earn bigger payouts.','City ›',()=>render('City'))
 }
 if(name==='Garage'){
 text('h2','Garage')
 text('p','Deploy on a street. Push up to accelerate, down to brake or reverse. Steer left and right. Drag to look.')
 if(ride)item('Return to foot','Park your current ride.','Park',()=>{const dock=ride==='Skimmer';ride='';speed=0;close();if(dock)travel('Harbor')})
 for(const [id,[price,max,desc]] of Object.entries(rides)){
 if(!has(id))buy(id,price,desc+' · '+Math.round(max*3.6)+' km/h')
 else item(id,desc,ride===id?'In use':'Drive',()=>{
 if(id!=='Skimmer'&&!canRide())return note('Stand on the street, clear of shops and furniture.')
 close();speed=0;ride=id
 if(id==='Skimmer')travel('Harbor')
 else travel('Drive')
 },true)
 }
 }
 if(name==='Market'){
 text('h2','Night market')
 text('h3','Gear & food')
 buy('Runner boots',350,'Walk 30% faster.')
 buy('City scanner',750,'Shows interactive shops on the map.')
 item('Street noodles','Two minutes of faster walking.',money(30),()=>{if(spend(30)){data.bonus+=120;save();render(name);note('Energy boost active.')}})
 text('h3','Real estate')
 buy('Apartment',2500,'A furnished studio with a working lift.')
 if(has('Apartment'))buy('Studio upgrade',1500,'Add plants, a rug, wall art and a sound system.')
 buy('Dispatch office',50000,'Double future contracts. Collect $2,000 after each completed job.')
 if(has('Dispatch office')&&data.due)item('Collect dividends','Office earnings',money(data.due),()=>{const n=data.due;data.due=0;earn(n,'Dividend');render(name)})
 buy('Penthouse',1000000,'A panoramic suite above the city.')
 text('h3','Inventory')
 text('p',[...data.owned,...data.inventory].join(' · ')||'Nothing collected yet.')
 }
 if(name==='City'){
 text('h2','City guide')
 place('Ember Row','Return to the central intersection.','Street')
 place('Metro','Explore the underground station and catch an express.','Metro')
 place('Harbor','Walk the waterfront or launch your skimmer.','Harbor')
 if(has('Apartment'))place('Apartment','Ride the lift to level 18.','Apartment')
 if(has('Penthouse'))place('Penthouse','Take the private lift to level 72.','Penthouse')
 if(!has('Apartment'))item('Apartments','Buy a home and customize it.','Market',()=>render('Market'))
 text('h3','Shop directions')
 for(const v of venues)item(v.name,v.action,data.visits.includes(v.name)?'Visited ›':'Go ›',()=>{close();ride='';travel('Street');route(v)})
 text('h3','Sky & weather')
 item('Advance time','Skip six hours. A full day lasts 24 minutes.','+6 h',()=>{data.clock+=360;save();status()})
 for(const w of ['Auto','Clear','Rain','Fog','Storm'])item(w,'',data.weather===w?'Selected':'Set',()=>{data.weather=w;save();render(name)})
 }
 if(name==='People'){
 text('h2','Contacts')
 text('p','Complete handoffs and bring friends a gift. Higher trust unlocks a neighborhood tip and a keepsake.')
 town.agents.forEach((a,i)=>{
 const n=data.friends[i]
 item(a.name,['Night courier','Botanist','Nursery owner'][i]+' · '+['New contact','Acquaintance','Friend','Trusted'][n],'Track ›',()=>{close();travel('Street');route(a)})
 if(n>0&&n<3)item('Send a gift','A record from Side B.',money(120),()=>{if(spend(120)){bond(i);render(name);note(data.messages[0])}})
 if(n===3)text('p',a.name+' · '+secrets[i])
 })
 }
 }
 const secrets=['Check the far end of the metro platform for my cache.','Watch Fern Lab bloom for a rare specimen.','Look for my gold beacon in the harbor.']
 function bond(i){
 const name=town.agents[i].name
 data.friends[i]=Math.min(3,data.friends[i]+1)
 if(data.friends[i]===3){
 const souvenir=['Courier pin','Glass orchid','Brass compass'][i]
 if(!data.inventory.includes(souvenir))data.inventory.push(souvenir)
 message(name+' · '+secrets[i])
 }else message(name+' · Thanks for looking out for me.')
 save()
 }
 function handoff(i){stage=i+1;bond(i);earn(250,'Seed delivery')}
 function collect(name,reward){
 if(data.inventory.includes(name))return
 data.inventory.push(name);earn(reward,name)
 }
 function status(){
 const m=Math.floor(data.clock)%1440,slot=Math.floor(data.clock/180)
 const weather=data.weather==='Auto'?['Fog','Clear','Clear','Rain','Clear','Storm','Rain','Clear'][slot%8]:data.weather
 const stamp=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+' · '+weather
 if(stamp!==lastStatus){$('cityTime').textContent=stamp;lastStatus=stamp}
 if(lastSlot>=0&&slot!==lastSlot&&data.weather==='Auto')tip(weather+' over '+districts[slot%6])
 lastSlot=slot
 return {weather,hour:m/60,stamp}
 }
 function tick(dt,street){
 if(!shown()){
 data.clock+=dt;data.bonus=Math.max(0,data.bonus-dt)
 if((checkpoint+=dt)>10){save();checkpoint=0}
 const job=data.job
 if(job&&street){
 job.elapsed+=dt
 const goal=target()
 if(Math.hypot(player.x-goal.x,player.z-goal.z)<3.9&&(job.type!=='Night cab'||canCab())){
 job.stops.shift()
 if(!job.stops.length){
 data.job=null;data.jobs++
 if(has('Dispatch office'))data.due=(data.due||0)+2000
 earn(job.pay*(job.type==='Circuit'&&job.elapsed<32?2:1),job.type+' complete')
 }else{save();tone(830,.42);tip('Next stop · '+target().name)}
 }
 }
 }
 return status()
 }
 function drive(dt,throttle){
 const top=rides[ride][1],desired=throttle*top*(throttle<0?.36:1)
 speed+=(desired-speed)*(1-Math.exp(-dt*(speed*throttle<0?7:throttle?2.5:4)))
 return speed
 }
 return {data,shown,open,tick,save,earn,collect,has,target,handoff,drive,get speed(){return speed},get ride(){return ride},
 stop(){speed=0},park(){ride='';speed=0},
 visit(name){if(!data.visits.includes(name)){data.visits.push(name);save()}},
 arcade(ms){data.record=Math.min(data.record||Infinity,ms);earn(ms<400?300:80,'Signal win')}}
}
