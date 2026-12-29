// Plays one real table on the live game: a TV and phones join, one is kicked, the game
// starts, one phone drops and comes back. Run it after a deploy, or when "Lost connection"
// shows up:  node scripts/check-live.mjs [host]   (localhost:1999 checks pnpm run dev:server)
const HOST=process.argv[2] ?? 'undercover-mob-boss.briggsy007.workers.dev', secure=!/^(localhost|127)/.test(HOST), room='ZZ'+String.fromCharCode(65+Math.random()*26|0,65+Math.random()*26|0);
const ws=(secure?'wss://':'ws://')+HOST+'/parties/main/'+room, http=(secure?'https://':'http://')+HOST+'/parties/main/'+room;
const wait=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,c,x='')=>{console.log((c?'ok   ':'FAIL ')+n,x); if(!c)fails++};
class C{constructor(name){this.name=name;this.msgs=[];}
 open(token){return new Promise((res,rej)=>{this.closed=null;this.w=new WebSocket(ws+'?_pk='+crypto.randomUUID());const t=setTimeout(()=>rej(Error('timeout '+this.name)),12000);
  this.w.onopen=()=>this.w.send(JSON.stringify({type:'join',payload:{name:this.name,sessionToken:token}}));
  this.w.onclose=e=>{this.closed=e.code}; this.w.onerror=()=>{};
  this.w.onmessage=e=>{const m=JSON.parse(e.data);this.msgs.push(m);if(m.type==='joined'){this.id=m.payload.playerId;this.token=m.payload.sessionToken;clearTimeout(t);res(this)}if(m.type==='error'){this.err=m.payload.code;clearTimeout(t);res(this)}}})}
 last(t){return this.msgs.filter(m=>m.type===t).at(-1)?.payload} send(m){this.w.send(JSON.stringify(m))}}
const tv=await new C('🎬 Host').open(); ok('TV joined',!!tv.token,'room '+room);
const ps=[]; for(const n of ['Ann','Bob','Cat','Dan','Eve','Fay'])ps.push(await new C(n).open()); await wait(400);
ok('lobby shows 6',tv.last('state-update').playerCount===6); ok('room code',tv.last('state-update').roomCode===room);
tv.send({type:'kick',payload:{targetPlayerId:ps[5].id}}); await wait(500); ok('kick reaches the phone',ps[5].err==='KICKED'||ps[5].last('error')?.code==='KICKED','close '+ps[5].closed);
const j=await (await fetch(http)).json(); ok('status page',j.roomCode===room&&j.players>=6,JSON.stringify(j));
if(secure)tv.send({type:'spawn-test-players',payload:{count:1}}); await wait(300); ok('test shortcuts off online',secure? tv.last('error')?.message==='Dev features not available' : true, secure?'':'(local: on)');
tv.send({type:'start-game',payload:{}}); await wait(600); const s=tv.last('state-update'); ok('game started',s.phase!=='lobby',s.phase+'/'+s.subPhase);
ok('every phone got a secret role',ps.slice(0,5).every(p=>p.last('private-update')));
ok('no role on the TV',!/"role"/.test(JSON.stringify(s)));
ps[1].w.close(); await wait(700); const st=x=>x.players.find(p=>p.id===ps[1].id); ok('TV sees Bob drop',st(tv.last('state-update')).isConnected===false);
const old=ps[1].id; await ps[1].open(ps[1].token); await wait(400); ok('Bob rejoins as Bob',ps[1].id===old&&st(tv.last('state-update')).isConnected===true);
ps[0].send({type:'ping',payload:{}}); await wait(300); ok('ping answered',!!ps[0].last('pong'));
for(const p of ps.slice(0,5))p.send({type:'action',payload:{type:'acknowledge-role'}}); await wait(600); ok('play moves on after roles are seen',tv.last('state-update').subPhase!==s.subPhase||tv.last('state-update').phase!==s.phase,tv.last('state-update').phase+'/'+tv.last('state-update').subPhase);
for(const c of [tv,...ps])try{c.w.close()}catch{}; console.log(fails?fails+' FAILED':'ALL GOOD'); process.exit(fails?1:0)
