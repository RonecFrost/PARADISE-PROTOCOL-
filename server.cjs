"use strict";
const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{spawn}=require("node:child_process"),{WebSocketServer,WebSocket}=require("ws"),PP=require("./web/engine.js");
const port=Number(process.env.PORT||8787),rooms=new Map(),maxLobbies=24;
const server=http.createServer((req,res)=>{let file;try{let p=new URL(req.url,"http://localhost").pathname;file=p==="/"||p==="/index.html"?"index.html":p==="/engine.js"?"engine.js":null}catch{}if(!file||req.method!=="GET"){res.writeHead(404);return res.end("Not found")}res.writeHead(200,{"Content-Type":file.endsWith(".js")?"application/javascript":"text/html; charset=utf-8","Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"});fs.createReadStream(path.join(__dirname,"web",file)).pipe(res)});
const wss=new WebSocketServer({server,path:"/ws",maxPayload:8192});
const err=(ws,message)=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"error",message}))};
function state(l){const msg=JSON.stringify({type:"state",state:l.state});for(let ws of l.clients)if(ws.readyState===WebSocket.OPEN&&ws.bufferedAmount<256000)ws.send(msg)}
wss.on("connection",ws=>{let lobby=null,id=null,count=0,windowStart=Date.now();const timer=setTimeout(()=>{if(!lobby)ws.close()},15000);
ws.on("error",()=>{});
ws.on("message",raw=>{if(Date.now()-windowStart>1000){count=0;windowStart=Date.now()}if(++count>40)return;let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m!=="object")return;
if(!lobby){if(m.type==="host"){if(rooms.size>=maxLobbies)return err(ws,"Server lobby limit reached");let code;do{code=crypto.randomBytes(4).toString("hex").toUpperCase()}while(rooms.has(code));lobby={code,state:PP.create(),clients:new Set()};rooms.set(code,lobby)}else if(m.type==="join"){let l=rooms.get(String(m.code||"").toUpperCase());if(!l)return err(ws,"Lobby not found");if(l.clients.size>=4)return err(ws,"Lobby full");lobby=l}else return;id=crypto.randomUUID();clearTimeout(timer);lobby.clients.add(ws);PP.addPlayer(lobby.state,id,m.name);ws.send(JSON.stringify({type:"welcome",id,code:lobby.code,state:lobby.state}));return}
if(m.type==="command"){let ok=PP.command(lobby.state,id,m.command);if(!ok&&m.command?.type==="build")err(ws,"Invalid construction placement");}
});
ws.on("close",()=>{clearTimeout(timer);if(lobby){lobby.clients.delete(ws);PP.removePlayer(lobby.state,id);if(!lobby.clients.size)rooms.delete(lobby.code)}})
});
let last=Date.now(),acc=0;setInterval(()=>{let now=Date.now(),dt=Math.min(.15,(now-last)/1000);last=now;acc+=dt;for(let l of rooms.values())PP.tick(l.state,dt);if(acc>=.1){acc=0;for(let l of rooms.values())state(l)}},40);
let child=null,closing=false,tries=0;function tunnel(){if(closing)return;let local=path.join(__dirname,"cloudflared.exe");let bin=fs.existsSync(local)?local:"cloudflared";child=spawn(bin,["tunnel","--url","http://127.0.0.1:"+port,"--no-autoupdate"],{windowsHide:true,stdio:["ignore","pipe","pipe"]});let log="",found=false;const read=d=>{log=(log+d.toString()).slice(-8000);let match=log.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/i);if(match&&!found){found=true;console.log("PUBLIC GAME URL: "+match[0]+" — share with crew; lobby code is separate.")}};child.stdout.on("data",read);child.stderr.on("data",read);child.on("error",e=>console.error("Cloudflare unavailable: "+e.message));child.on("close",()=>{if(!closing&&tries++<3){console.log("Tunnel closed. Retrying; URL may change.");setTimeout(tunnel,3000*tries)}})}
server.listen(port,process.argv.includes("--lan")?"0.0.0.0":"127.0.0.1",()=>{console.log("Paradise Protocol: http://localhost:"+port);if(process.argv.includes("--tunnel"))tunnel()});
function stop(){closing=true;if(child)child.kill();for(let ws of wss.clients)ws.terminate();server.close(()=>process.exit(0))}
process.on("SIGINT",stop);process.on("SIGTERM",stop);
