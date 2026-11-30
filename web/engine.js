/* Paradise Protocol 0.1 — shared deterministic-enough simulation, no DOM. */
(function(root,factory){const api=factory();if(typeof module==="object")module.exports=api;else root.PP=api})(globalThis,function(){
"use strict";
const DIR=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,y)=>x+","+y;
const PIECES={I:[[0,0],[1,0],[2,0],[3,0]],L:[[0,0],[0,1],[0,2],[1,2]],T:[[0,0],[1,0],[2,0],[1,1]],S:[[1,0],[2,0],[0,1],[1,1]],O:[[0,0],[1,0],[0,1],[1,1]],Mine:[[0,0],[1,0],[0,1],[1,1]],Fab:[[0,0],[1,0],[0,1],[1,1]],Store:[[0,0],[1,0],[0,1],[1,1]],Chute:[[0,0]],Engine:[[0,0],[1,0],[0,1],[1,1]]};
const COST={I:2,L:2,T:2,S:2,O:2,Mine:8,Fab:8,Store:5,Chute:3,Engine:6};
function rand(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function room(s,type,x,y,cells){let id="r"+s.next++;let r={id,type,x,y,cells,stock:0,input:0,progress:0,active:false};s.rooms.push(r);for(const [a,b] of cells)s.tiles[key(x+a,y+b)]=id;return r}
function create(seed=Date.now()){let s={version:1,seed:seed>>>0,next:1,tiles:{},rooms:[],players:{},items:[],phase:"field",sector:1,time:95,materials:6,oreMined:0,made:0,goal:8,offer:[],route:"Rich field",message:"PARADISE PROTOCOL: Mine ore. Deliver to fabrication. Departure is mandatory.",asteroids:[],elapsed:0};room(s,"Core",0,0,[[0,0],[1,0],[0,1],[1,1]]);room(s,"Hall",0,2,[[0,0],[1,0],[0,1],[1,1],[0,2],[1,2]]);room(s,"Mine",-2,2,PIECES.Mine);room(s,"Fab",2,3,PIECES.Fab);room(s,"Engine",0,5,PIECES.Engine);field(s,"Rich field");return s}
function field(s,route){s.phase="field";s.route=route;s.time=route==="Dense belt"?75:95;s.oreMined=0;s.made=0;s.goal=6+s.sector*2;s.asteroids=Array.from({length:route==="Dense belt"?7:5},(_,i)=>({id:i,x:-.9+rand(s)*1.8,y:-.85+rand(s)*1.7,hp:route==="Rich field"?4:3,max:route==="Rich field"?4:3}));s.message="AI: "+route+" detected. Mine "+s.goal+" ore before departure."}
function addPlayer(s,id,name){if(s.players[id])return s.players[id];let p={id,name:String(name||"Crew").slice(0,24),x:.5,y:2.5,cargo:null,count:0,path:[],run:false,action:null,station:null,color:Object.keys(s.players).length%4};s.players[id]=p;return p}
function drop(s,p){if(p.count){s.items.push({id:"i"+s.next++,x:Math.floor(p.x),y:Math.floor(p.y),type:p.cargo,n:p.count});p.cargo=null;p.count=0}}
function removePlayer(s,id){let p=s.players[id];if(p){drop(s,p);delete s.players[id]}}
function path(s,p,x,y){let a=[Math.floor(p.x),Math.floor(p.y)],target=key(x,y),start=key(...a);if(!s.tiles[target])return null;let q=[a],prev=new Map([[start,null]]);for(let i=0;i<q.length;i++){let [cx,cy]=q[i],k=key(cx,cy);if(k===target){let out=[];while(k!==start){let [xx,yy]=k.split(",").map(Number);out.unshift([xx+.5,yy+.5]);k=prev.get(k)}if(!out.length)out.push([x+.5,y+.5]);return out}for(let [dx,dy] of DIR){let nx=cx+dx,ny=cy+dy,nk=key(nx,ny);if(s.tiles[nk]&&!prev.has(nk)){prev.set(nk,k);q.push([nx,ny])}}}return null}
function roomTarget(r){return [r.x+r.cells[0][0],r.y+r.cells[0][1]]}
function move(s,p,x,y,run,action=null){let route=path(s,p,x,y);if(!route)return false;p.path=route;p.run=!!run;p.action=action;p.station=null;return true}
function take(p,type,n){if(p.count&&p.cargo!==type)return 0;let count=Math.min(5-p.count,n);if(count>0){p.cargo=type;p.count+=count}return count}
function interact(s,p,r){if(r.type==="Mine"){if(p.cargo==="ore"||!p.count){let n=take(p,"ore",r.stock);r.stock-=n;if(n)return}if(s.phase==="field"){p.station=r.id;r.active=true}}
else if(r.type==="Fab"){if(p.cargo==="ore"){r.input+=p.count;p.count=0;p.cargo=null}else if(r.stock){r.stock-=take(p,"parts",r.stock)}}
else if(r.type==="Core"||r.type==="Store"){if(p.cargo==="parts"){s.materials+=p.count;p.count=0;p.cargo=null}else if(p.cargo==="ore"&&r.type==="Store"){r.stock+=p.count;p.count=0;p.cargo=null}else if(r.type==="Store"&&r.stock){r.stock-=take(p,"ore",r.stock)}}
else if(r.type==="Chute"){let all=s.rooms.filter(z=>z.type==="Chute"),idx=all.indexOf(r),other=all[idx%2===0?idx+1:idx-1];if(p.count&&other&&(!other.stock||other.cargo===p.cargo)){other.stock+=p.count;other.cargo=p.cargo;p.count=0;p.cargo=null}else if(!p.count&&r.stock){r.stock-=take(p,r.cargo,r.stock)}}}
function arrive(s,p){let a=p.action;p.action=null;if(!a)return;if(a.type==="room"){let r=s.rooms.find(r=>r.id===a.id);if(r)interact(s,p,r)}else if(a.type==="item"){let item=s.items.find(i=>i.id===a.id);if(item){item.n-=take(p,item.type,item.n);if(!item.n)s.items=s.items.filter(i=>i.id!==item.id)}}}
function shape(type,rot){let a=PIECES[type];if(!a)return [];let b=a.map(([x,y])=>{for(let i=0;i<rot;i++)[x,y]=[-y,x];return [x,y]});let minX=Math.min(...b.map(p=>p[0])),minY=Math.min(...b.map(p=>p[1]));return b.map(([x,y])=>[x-minX,y-minY])}
function valid(s,type,x,y,rot){let a=shape(type,rot);if(!a.length||s.phase!=="warp"||s.materials<COST[type]||!s.offer.includes(type)||s.rooms.length>=90||Math.abs(x)>35||Math.abs(y)>35)return false;return a.every(([dx,dy])=>!s.tiles[key(x+dx,y+dy)])&&a.some(([dx,dy])=>DIR.some(([u,v])=>{let id=s.tiles[key(x+dx+u,y+dy+v)];return id&&s.rooms.find(r=>r.id===id)?.type==="Hall"}))}
function warp(s){s.phase="warp";s.time=0;s.offer=["I","L","T","S","O"].map(k=>[rand(s),k]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(a=>a[1]).concat(["Mine","Fab","Store","Engine","Chute"]);s.message="AI: Warp transit. Expand the vessel. Select next destination.";for(let p of Object.values(s.players))p.station=null}
function command(s,id,c){let p=s.players[id];if(!p||!c||typeof c!=="object")return false;let x=c.x,y=c.y;if(c.type==="move"&&Number.isInteger(x)&&Number.isInteger(y))return move(s,p,x,y,c.run);
if(c.type==="room"){let r=s.rooms.find(r=>r.id===c.id);if(r)return move(s,p,...roomTarget(r),false,{type:"room",id:r.id})}
if(c.type==="item"){let i=s.items.find(i=>i.id===c.id);if(i)return move(s,p,i.x,i.y,false,{type:"item",id:i.id})}
if(c.type==="drop"){p.path=[];p.action=null;p.station=null;drop(s,p);return true}
if(c.type==="leave"){p.station=null;return true}
if(c.type==="mine"&&s.phase==="field"){let r=s.rooms.find(r=>r.id===p.station&&r.type==="Mine"),a=s.asteroids.find(a=>a.id===c.id&&a.hp>0);if(r&&a&&(p.lastMine||0)<=s.elapsed){p.lastMine=s.elapsed+.25;a.hp--;r.stock++;s.oreMined++;return true}}
if(c.type==="build"&&Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(c.rot)&&c.rot>=0&&c.rot<4&&valid(s,c.piece,x,y,c.rot)){s.materials-=COST[c.piece];room(s,["I","L","T","S","O"].includes(c.piece)?"Hall":c.piece,x,y,shape(c.piece,c.rot));return true}
if(c.type==="warp"&&s.phase==="field"&&s.time<=0){warp(s);return true}
if(c.type==="depart"&&s.phase==="warp"&&["Rich field","Dense belt","Quiet drift"].includes(c.route)){s.sector++;field(s,c.route);return true}
return false}
function tick(s,dt){s.elapsed+=dt;if(s.phase==="field"){s.time=Math.max(0,s.time-dt);if(!s.time)warp(s)}
for(let p of Object.values(s.players)){let rem=dt*(p.run?4.5:3)*(1-p.count*.08);while(p.path.length&&rem>0){let [x,y]=p.path[0],dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);if(d<=rem){p.x=x;p.y=y;p.path.shift();rem-=d;if(!p.path.length)arrive(s,p)}else{p.x+=dx/d*rem;p.y+=dy/d*rem;rem=0}}}
for(let r of s.rooms){if(r.type==="Fab"&&r.input>0){r.progress+=dt;if(r.progress>=1.6){r.progress-=1.6;r.input--;r.stock++;s.made++}}else if(r.type==="Fab")r.progress=0}
if(s.phase==="field"){let crew=Object.keys(s.players).length;for(let r of s.rooms.filter(r=>r.type==="Mine")){if(r.active&&crew===1){r.progress+=dt;if(r.progress>=3){r.progress=0;let a=s.asteroids.find(a=>a.hp>0);if(a){a.hp--;r.stock++;s.oreMined++}}}}}
}
return {create,addPlayer,removePlayer,command,tick,shape,valid,COST,PIECES,key};
});
