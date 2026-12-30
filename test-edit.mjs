// Local isolated end-to-end check. Does not modify blogged_dev.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import mongoose from "mongoose";
const database="blogged_edit_test_"+Date.now();
const uri="mongodb://127.0.0.1:27017/"+database;
const port=8127;
const base="http://127.0.0.1:"+port;
const secret=randomBytes(48).toString("hex");
const child=spawn(process.execPath,["app.js"],{
  env:{...process.env,PORT:String(port),MONGO_URL:uri,JWT_SECRET:secret}, windowsHide:true,
  stdio:["ignore","pipe","pipe"]
});
let logs="";
child.stdout.on("data",chunk=>{logs+=chunk;});
child.stderr.on("data",chunk=>{logs+=chunk;});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const http=(path,opt={})=>fetch(base+path,{redirect:"manual",...opt});
const signup=async(name)=>{
  const r=await http("/user/signup",{method:"POST",body:new URLSearchParams({username:name,email:name+"@blogged.example",password:randomBytes(24).toString("hex")})});
  assert.equal(r.status,302);
  const cookie=r.headers.get("set-cookie")?.split(";")[0];assert.ok(cookie?.startsWith("token="));return cookie;
};
const form=fields=>{const f=new FormData();for(const [key,val] of Object.entries(fields))f.set(key,val);return f;};
try{
  for(let i=0;i<40&&!logs.includes("Connected to MongoDB");i++){if(child.exitCode!==null)throw new Error("Test server exited: "+logs);await sleep(250);}
  assert.ok(logs.includes("Connected to MongoDB"),"isolated server ready");
  const a=await signup("Edit Test Author"), b=await signup("Edit Test Stranger");
  const created=await http("/blog/",{method:"POST",headers:{cookie:a},body:form({title:"Original test story",category:"Poems",preview:"First preview",body:"<p>Line one</p><p>Line two</p>"})});
  assert.equal(created.status,302);
  const path=created.headers.get("location");assert.match(path,/^\/blog\/[a-f0-9]{24}$/);
  const edit=path+"/edit";
  const ownerPage=await http(path,{headers:{cookie:a}});assert.equal(ownerPage.status,200);assert.match(await ownerPage.text(),/Edit story/);
  const strangerPage=await http(path,{headers:{cookie:b}});assert.equal(strangerPage.status,200);assert.doesNotMatch(await strangerPage.text(),/Edit story/);
  const guest=await http(edit);assert.equal(guest.status,302);
  const prefilled=await http(edit,{headers:{cookie:a}});assert.equal(prefilled.status,200);const html=await prefilled.text();assert.match(html,/Original test story/);assert.match(html,/Save changes/);assert.match(html,/Line one/);
  assert.equal((await http(edit,{headers:{cookie:b}})).status,403);
  assert.equal((await http(edit,{method:"POST",headers:{cookie:b},body:form({title:"Unauthorized",category:"Poems",body:"Oops",preview:""})})).status,403);
  console.log("PASS: owner sees prefilled form; other account and anonymous visitors cannot edit.");
  const invalid=await http(edit,{method:"POST",headers:{cookie:a},body:form({title:"",category:"Poems",body:"",preview:""})});assert.equal(invalid.status,400);
  const update=await http(edit,{method:"POST",headers:{cookie:a},body:form({title:"Revised test story",category:"Freestyles",body:"<p>Revised first line</p><p>Second line</p><script>alert('bad')</script>",preview:"A fresh preview"})});assert.equal(update.status,302);assert.equal(update.headers.get("location"),path);
  const updated=await http(path,{headers:{cookie:a}});assert.equal(updated.status,200);const rendered=await updated.text();assert.match(rendered,/Revised test story/);assert.match(rendered,/Revised first line/);assert.doesNotMatch(rendered,/alert\('bad'\)/);
  const listing=await http("/?genre=Freestyles");assert.match(await listing.text(),/Revised test story/);
  console.log("PASS: validation, saved title/body/genre/preview, filtered listing and script sanitization.");
  const likePath=path+"/like";
  const like=(cookie,liked)=>http(likePath,{method:"POST",headers:{cookie,Accept:"application/json"},body:new URLSearchParams({liked:String(liked)})});
  assert.equal((await like("",true)).status,401);
  const [repeat1,repeat2]=await Promise.all([like(a,true),like(a,true)]);
  assert.equal(repeat1.status,200);assert.equal(repeat2.status,200);
  assert.equal((await repeat1.json()).count,1);assert.equal((await repeat2.json()).count,1);
  const secondLike=await like(b,true);assert.deepEqual(await secondLike.json(),{liked:true,count:2});
  const unlike=await like(a,false);assert.deepEqual(await unlike.json(),{liked:false,count:1});
  const repeatUnlike=await like(a,false);assert.deepEqual(await repeatUnlike.json(),{liked:false,count:1});
  const bPage=await http(path,{headers:{cookie:b}});assert.match(await bPage.text(),/aria-pressed="true" aria-label="Remove appreciation"/);
  const aPage=await http(path,{headers:{cookie:a}});assert.match(await aPage.text(),/aria-pressed="false" aria-label="Appreciate story"/);
  console.log("PASS: authenticated like/unlike, duplicate likes remain one, two accounts independent, heart state rendered.");
  await mongoose.connect(uri);
  const story=await mongoose.connection.db.collection("blogs").findOne({title:"Revised test story"});
  assert.equal(story.coverUrl,"/images/defaultCover.png");assert.ok(story.createdBy);assert.ok(story.createdAt);assert.ok(story.updatedAt);
  console.log("PASS: existing cover and authorship preserved when no replacement requested.");
}catch(e){console.error(e.message);if(logs)console.error(logs.slice(-1800));process.exitCode=1;}
finally{
  child.kill();
  await new Promise(resolve=>{if(child.exitCode!==null)resolve();else child.once("exit",resolve);});
  if(mongoose.connection.readyState===0)await mongoose.connect(uri);
  if(mongoose.connection.name===database)await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
