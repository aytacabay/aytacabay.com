// Local fixture for the same Postgres migration. No production project or credentials.
import {PGlite} from "@electric-sql/pglite";
import {readFileSync} from "node:fs";
import {createServer} from "node:http";
import assert from "node:assert/strict";
const db=new PGlite();
const uid='11111111-1111-4111-8111-111111111111',sid='22222222-2222-4222-8222-222222222222';
await db.exec(`create role anon;create role authenticated;create schema auth;
create table auth.users(id uuid primary key); create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
create table public.site_admins(user_id uuid primary key);insert into auth.users values('${uid}');
insert into public.site_admins values('${uid}');insert into auth.sessions values('${sid}','${uid}',null);
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id','${sid}')$$;`);
await db.exec(readFileSync(process.argv[2],'utf8'));
function invoke(owner,{op,room_id,ticket,client_key,payload}){
  return db.transaction(async tx=>{
    await tx.exec(`set local test.uid='${owner?uid:''}'; set local role ${owner?"authenticated":"anon"};`);
    return (await tx.query('select public.site_live($1,$2,$3,$4,$5) as val',
      [op,room_id||null,ticket||null,client_key||null,payload||null])).rows[0].val;
  });
}
const sample={room_id:"33333333-3333-4333-8333-333333333333",ticket:"a".repeat(64),payload:"b".repeat(64)};
const guest={...sample,client_key:"c".repeat(64)};
const test=async (owner,op,state,params=sample)=>{
  assert.equal((await invoke(owner,{...params,op})).state,state);
};
await test(false,"status","denied",{});
await test(false,"create","denied");
await test(true,"create","waiting");
await test(true,"create","busy");
await test(false,"peek","closed",{...sample,ticket:"e".repeat(64)});
await test(false,"join","pending",guest);
await test(false,"join","closed",{...guest,client_key:"f".repeat(64)});
await test(false,"poll","denied",sample);
await test(false,"offer","denied",guest);
await test(false,"revoke","denied",guest);
await test(false,"close","denied",{...guest,client_key:"f".repeat(64)});
await test(true,"offer","offered");
await test(false,"answer","answered",guest);
await test(true,"connected","connected");
await test(true,"revoke","closed");
await test(false,"poll","closed",guest);
await test(true,"create","waiting");
await db.exec("update live_private.room set expires=now()-interval '1 second'");
await test(false,"join","closed",guest);
for(const role of ["anon","authenticated"]){
  await assert.rejects(db.transaction(async tx=>{
    await tx.exec("set local role "+role+";select * from live_private.room");
  }),/permission denied/);
}
console.log("Access checks passed");
const server=createServer(async (req,res)=>{
  try{
    let str="";for await(const chunk of req)str+=chunk;
    const owner=req.headers.authorization==="Bearer DEMO";
    res.setHeader("Content-Type","application/json");
    if(req.url.includes("/user"))return res.end(JSON.stringify({id:uid}));
    if(req.url.includes("site_admins"))return res.end(JSON.stringify([{user_id:uid,username:"tester"}]));
    res.end(JSON.stringify(await invoke(owner,JSON.parse(str))));
  }catch(e){console.error(e.message);res.writeHead(500);res.end();}
});
server.listen(38644,"127.0.0.1",()=>console.log("ready"));
