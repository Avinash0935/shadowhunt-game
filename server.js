const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const crypto = require("crypto");
const app = express(), server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.use(express.static(path.join(__dirname,"public")));
const rooms = new Map();
const code = () => crypto.randomBytes(3).toString("hex").toUpperCase();
const now = () => Date.now();
function pub(room){
  return {code:room.code,hostId:room.hostId,phase:room.phase,mode:room.mode,
    startedAt:room.startedAt,players:[...room.players.values()].map(p=>({
      id:p.id,name:p.name,team:p.team,ready:p.ready,online:true,
      lat:p.lat, lng:p.lng, lastSeen:p.lastSeen
    })),safeRadius:room.safeRadius};
}
function emitRoom(room){io.to(room.code).emit("state",pub(room));}
function getRoom(socket){const r=rooms.get(socket.data.room);if(!r)throw Error("Room not found");return r;}
function startRoom(room){
  room.phase="playing";room.startedAt=now();room.safeRadius=1500;room.nextShrink=room.startedAt+600000;
  room.nextPing=room.startedAt+180000;room.lastPing=0;emitRoom(room);
}
io.on("connection",socket=>{
 socket.on("createRoom",({name,mode="manhunt"})=>{
  const c=code(),room={code:c,hostId:socket.id,phase:"lobby",mode,startedAt:null,safeRadius:1500,nextShrink:null,nextPing:null,lastPing:0,players:new Map()};
  room.players.set(socket.id,{id:socket.id,name:String(name||"Hunter").slice(0,18),team:"hunter",ready:true,lat:null,lng:null,lastSeen:now()});
  rooms.set(c,room);socket.join(c);socket.data.room=c;socket.emit("joined",{code:c,team:"hunter",host:true});emitRoom(room);
 });
 socket.on("joinRoom",({code:c,name,team})=>{
  const room=rooms.get(String(c||"").toUpperCase());if(!room)return socket.emit("errorMsg","Room code not found.");
  if(room.phase!=="lobby")return socket.emit("errorMsg","This match has already started.");
  if(room.players.size>=16)return socket.emit("errorMsg","Room is full (16 players max).");
  const chosen=team==="hunter"?"hunter":"hider";
  room.players.set(socket.id,{id:socket.id,name:String(name||"Player").slice(0,18),team:chosen,ready:true,lat:null,lng:null,lastSeen:now()});
  socket.join(room.code);socket.data.room=room.code;socket.emit("joined",{code:room.code,team:chosen,host:false});emitRoom(room);
 });
 socket.on("startMatch",()=>{
  let room;try{room=getRoom(socket)}catch{return}
  if(room.hostId!==socket.id)return socket.emit("errorMsg","Only the room host can start.");
  if(room.players.size<2)return socket.emit("errorMsg","Invite at least one more player first.");
  if(room.phase!=="lobby")return;
  startRoom(room);
 });
 socket.on("location",pos=>{
  let room;try{room=getRoom(socket)}catch{return}
  const p=room.players.get(socket.id);if(!p||!Number.isFinite(pos.lat)||!Number.isFinite(pos.lng))return;
  p.lat=pos.lat;p.lng=pos.lng;p.lastSeen=now();
  // Only reveal hiders to hunters during scheduled ping windows or after the head start.
  const elapsed=now()-room.startedAt;
  const reveal=room.phase==="playing" && (elapsed>=180000 || elapsed>=0 && room.lastPing && now()-room.lastPing<12000);
  const visible=[...room.players.values()].filter(x=>x.lat!==null && (x.team==="hunter" || reveal || x.id===socket.id))
    .map(x=>({id:x.id,name:x.name,team:x.team,lat:x.lat,lng:x.lng}));
  io.to(room.code).emit("positions",{players:visible,revealHiders:reveal});
 });
 socket.on("disconnect",()=>{
  const c=socket.data.room,room=rooms.get(c);if(!room)return;
  room.players.delete(socket.id);
  if(room.players.size===0){rooms.delete(c);return}
  if(room.hostId===socket.id)room.hostId=room.players.keys().next().value;
  emitRoom(room);
 });
});
setInterval(()=>{
 for(const room of rooms.values()){
  if(room.phase!=="playing")continue;
  const t=now(),elapsed=t-room.startedAt;
  if(elapsed>=180000 && t>=room.nextPing){room.lastPing=t;room.nextPing=t+180000;io.to(room.code).emit("ping",{message:"HIDER LOCATIONS REVEALED!",duration:12});}
  if(t>=room.nextShrink){room.safeRadius=Math.max(100,room.safeRadius-250);room.nextShrink=t+600000;io.to(room.code).emit("zone",{radius:room.safeRadius});}
  if(elapsed>=1800000){room.phase="ended";io.to(room.code).emit("matchEnd",{message:"Match time is over."});emitRoom(room);}
 }
},1000);
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log("ShadowHunt server listening on "+PORT));
