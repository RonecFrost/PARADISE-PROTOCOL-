const assert=require("node:assert/strict"),P=require("./web/engine.js");
const s=P.create(123),p=P.addPlayer(s,"p","Tester"),mine=s.rooms.find(r=>r.type==="Mine"),fab=s.rooms.find(r=>r.type==="Fab"),core=s.rooms.find(r=>r.type==="Core");
function advance(t){for(let i=0;i<Math.ceil(t*20);i++)P.tick(s,.05)}
function use(r){assert(P.command(s,"p",{type:"room",id:r.id}));advance(3)}
use(mine);assert.equal(p.station,mine.id);let a=s.asteroids[0];assert(P.command(s,"p",{type:"mine",id:a.id}));assert(mine.stock>0);
P.command(s,"p",{type:"leave"});advance(4);use(mine);assert.equal(p.cargo,"ore");assert(p.count>0);let n=p.count;
use(fab);assert.equal(p.count,0);advance(n*2);use(fab);assert.equal(p.cargo,"parts");let before=s.materials;use(core);assert(s.materials>before);
advance(110);assert.equal(s.phase,"warp");let piece=s.offer[0];let spots=[];for(let x=-10;x<10;x++)for(let y=-10;y<10;y++)if(P.valid(s,piece,x,y,0))spots.push([x,y]);assert(spots.length);let [x,y]=spots[0];let bank=s.materials;assert(P.command(s,"p",{type:"build",piece,x,y,rot:0}));assert.equal(s.materials,bank-P.COST[piece]);assert(!P.command(s,"p",{type:"build",piece,x,y,rot:0}));assert(P.command(s,"p",{type:"depart",route:"Dense belt"}));assert.equal(s.sector,2);
const p2=P.addPlayer(s,"p2","Tester 2");assert.equal(Object.keys(s.players).length,2);P.removePlayer(s,"p2");assert.equal(Object.keys(s.players).length,1);
console.log("Simulation checks passed: movement, mining, carrying, fabrication, building, travel and crew joins.");
