const D=["Ba Đình","Hoàn Kiếm","Tây Hồ","Long Biên","Cầu Giấy","Đống Đa","Hai Bà Trưng","Hoàng Mai","Thanh Xuân","Nam Từ Liêm","Bắc Từ Liêm","Hà Đông","Không xác định"];
const T=["Studio","1n1k","2n1k","3n1k","gác xép","1n1b","Khác"];
const F=[["name","Tên phòng"],["addr","Địa chỉ đầy đủ"],["district","Quận",D],["type","Loại căn hộ",T],["area","Diện tích (m²)","num"],["price","Giá phòng (VND/tháng)","num"],["furniture","Nội thất"],["service","Dịch vụ","long"],["fee","Hoa hồng"],["note","Lưu ý","long"],["phone","Số điện thoại chủ nhà","tel"],["code","Mã nguồn"]];
const $=i=>document.getElementById(i);
let db,assets,dl,rooms=[],cur=null,photos=[],busy=0;
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(Boolean));return e};
const money=n=>n?Number(n).toLocaleString("vi-VN"):"Chưa có giá";
const urls={};const src=id=>urls[id]||"";
let timer;function say(t){$("msg").firstChild.textContent=t;$("msg").hidden=false;clearTimeout(timer);timer=setTimeout(()=>$("msg").hidden=true,3500)}
function show(id){for(const s of["list","detail","form"])$(s).hidden=s!==id;scrollTo(0,0)}

for(const[id,all,items]of[["fd","Tất cả quận",D],["ft","Mọi loại phòng",T]])$(id).append(new Option(all,""),...items.map(x=>new Option(x)));

function filtered(){
 const q=$("q").value.trim().toLowerCase(),a=parseFloat($("min").value.replace(",",".")),b=parseFloat($("max").value.replace(",","."));
 return rooms.filter(r=>(!q||[r.addr,r.code,r.name].join(" ").toLowerCase().includes(q))&&(!$("fd").value||r.district===$("fd").value)&&(!$("ft").value||r.type===$("ft").value)&&!(r.price<a*1e6)&&!(r.price>b*1e6));
}
let limit=20;
function render(){
 const list=filtered();
 $("more").hidden=list.length<=limit;
 $("count").textContent=rooms.length?list.length+" / "+rooms.length+" phòng":"Chưa có phòng nào. Bấm “Thêm phòng” để bắt đầu.";
 $("cards").replaceChildren(...list.slice(0,limit).map(r=>{
  const p=r.photos||[];
  return el("article",{className:"card"},
   el("h2",{textContent:r.addr||r.name||"(chưa có địa chỉ)"}),
   el("div",{className:"top",onclick:()=>open(r.id)},
    p[0]?el("img",{src:src(p[0]),alt:"",loading:"lazy"}):el("div",{className:"ph"}),
    el("div",{},
     el("div",{className:"mute",textContent:[r.type,r.area&&r.area+" m²",r.name&&"P."+r.name].filter(Boolean).join(" · ")}),
     el("div",{className:"price",textContent:money(r.price)}),
     el("div",{textContent:r.fee||""}),
     el("div",{textContent:[r.district,r.code].filter(Boolean).join(" - ")}),
     el("div",{className:"mute",textContent:p.length+" ảnh"}))));
 }));
}
["q","fd","ft","min","max"].forEach(i=>$(i).addEventListener("input",()=>{limit=20;render()}));
$("more").onclick=()=>{limit+=20;render()};

async function save(filename,data){
 if(!dl)return say("Chế độ xem này không tải tệp được. Hãy nhấn giữ vào ảnh để lưu.");
 try{await dl.save({filename,data})}catch(e){say("Chưa lưu được tệp. Bạn có thể nhấn giữ vào ảnh để lưu.")}
}
async function savePhoto(id,i,r){
 try{const res=await fetch(src(id));if(!res.ok)throw 0;await save((r.code||"phong")+"-"+(r.name||"")+"-"+(i+1)+".jpg",await res.blob())}catch(e){say("Không tải được ảnh.")}
}
function open(id){
 const r=rooms.find(x=>x.id===id);if(!r)return show("list");cur=id;
 const dlist=el("dl");
 for(const[k,label]of F){if(!r[k])continue;dlist.append(el("dt",{textContent:label}),el("dd",{},k==="price"?money(r[k])+" VND/tháng":k==="phone"?el("a",{href:"tel:"+String(r[k]).replace(/[^\d+]/g,""),textContent:r[k]}):String(r[k])))}
 let sure=false;
 const del=el("button",{textContent:"Xóa phòng",onclick:async()=>{
  if(!sure){sure=true;del.textContent="Bấm lần nữa để xóa";return}
  try{await db.doc("rooms/"+id).delete()}catch(e){return say("Chưa xóa được, thử lại.")}
  for(const p of r.photos||[])assets?.delete(p).catch(()=>{});
  rooms=rooms.filter(x=>x.id!==id);render();show("list");
 }});
 $("detail").replaceChildren(
  el("div",{className:"row"},el("button",{textContent:"‹ Quay lại",onclick:()=>show("list")}),el("button",{textContent:"Sửa",onclick:()=>edit(r)})),
  el("h1",{textContent:r.addr||r.name||""}),
  el("div",{className:"thumbs"},...(r.photos||[]).map((p,i)=>el("figure",{},el("img",{src:src(p),alt:"Ảnh "+(i+1)}),el("button",{textContent:"Lưu ảnh",onclick:()=>savePhoto(p,i,r)})))),
  el("div",{className:"card"},dlist),
  el("div",{className:"row",style:"margin-top:12px"},el("button",{className:"pri",textContent:"Sao chép tin gửi khách",onclick:async()=>{
   const text=[["Loại phòng",r.type],["Diện tích",r.area&&r.area+" m²"],["Khu vực",r.district],["Giá",r.price&&money(r.price)+" VND/tháng"],["Nội thất",r.furniture],["Dịch vụ",r.service]].filter(x=>x[1]).map(x=>x[0]+": "+x[1]).join("\n");
   try{await navigator.clipboard.writeText(text);say("Đã sao chép (không kèm số chủ nhà, hoa hồng).")}catch(e){say("Máy không cho sao chép.")}
  }}),del));
 show("detail");
}

async function shrink(file){
 const url=URL.createObjectURL(file),img=new Image();img.src=url;
 try{await img.decode();const k=Math.min(1,1600/Math.max(img.width,img.height)),c=el("canvas",{width:img.width*k,height:img.height*k});c.getContext("2d").drawImage(img,0,0,c.width,c.height);return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(),"image/jpeg",.85))}
 finally{URL.revokeObjectURL(url)}
}
function drawPhotos(){
 $("pv").replaceChildren(...photos.map((p,i)=>el("figure",{},el("img",{src:src(p),alt:""}),el("button",{type:"button",textContent:"Bỏ ảnh",onclick:()=>{photos.splice(i,1);drawPhotos()}}))));
}
function edit(r){
 r=r||{};cur=r.id||null;photos=[...(r.photos||[])];
 const fields=F.map(([k,label,kind])=>{
  let input;
  if(Array.isArray(kind))input=el("select",{},new Option("Chọn…",""),...kind.map(x=>new Option(x)));
  else if(kind==="long")input=el("textarea",{rows:2});
  else input=el("input",{type:kind==="tel"?"tel":"text",inputMode:kind==="num"?"numeric":kind==="tel"?"tel":"text"});
  input.name=k;input.value=r[k]||"";
  return el("label",{},label,input);
 });
 const file=el("input",{type:"file",accept:"image/*",multiple:true,disabled:!assets,onchange:async()=>{
  const files=[...file.files];file.value="";busy++;$("ok").disabled=true;const mine=photos;let n=0,fail=0;
  for(const f of files){say("Đang tải ảnh "+(++n)+"/"+files.length);try{const a=await assets.upload(await shrink(f));mine.push(a.id);if(mine===photos)drawPhotos()}catch(e){fail++}}
  busy--;$("ok").disabled=busy>0;say(fail?fail+" ảnh tải lên bị lỗi":"Đã tải ảnh xong");
 }});
 $("form").replaceChildren(el("h1",{textContent:cur?"Sửa phòng":"Thêm phòng"}),...fields,
  el("label",{},assets?"Ảnh (chọn được nhiều ảnh)":"Chế độ xem này không tải ảnh lên được",file),
  el("div",{className:"thumbs",id:"pv"}),
  el("div",{className:"row",style:"margin-top:12px"},el("button",{type:"button",textContent:"Hủy",onclick:()=>cur?open(cur):show("list")}),el("button",{className:"pri",id:"ok",textContent:"Lưu phòng",disabled:busy>0})));
 drawPhotos();show("form");
}
$("form").onsubmit=async e=>{
 e.preventDefault();
 const v=Object.fromEntries(F.map(([k])=>[k,$("form").elements.namedItem(k).value.trim()]));
 v.price=Number(v.price.replace(/\D/g,""))||0;
 if(!v.addr&&!v.name)return say("Nhập ít nhất địa chỉ hoặc tên phòng.");
 v.photos=[...photos];const id=cur||"r"+Date.now().toString(36);v.at=rooms.find(x=>x.id===id)?.at||Date.now();
 $("ok").disabled=true;
 try{await db.doc("rooms/"+id).set(v)}catch(err){$("ok").disabled=false;return say("Chưa lưu được, thử lại.")}
 rooms=[{...v,id},...rooms.filter(x=>x.id!==id)].sort((a,b)=>b.at-a.at);render();open(id);say("Đã lưu");
};
$("add").onclick=()=>edit();
$("csv").onclick=()=>{
 const cell=s=>{s=String(s??"");if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
 save("kho-phong.csv","\ufeff"+[F.map(f=>f[1]),...filtered().map(r=>F.map(f=>r[f[0]]))].map(x=>x.map(cell).join(",")).join("\n"));
};

// ===== LƯU DỮ LIỆU NGAY TRÊN MÁY (IndexedDB) =====
let idb;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const openDB=()=>new Promise((ok,no)=>{const r=indexedDB.open("kho-phong",1);r.onupgradeneeded=()=>["rooms","photos","meta"].forEach(n=>r.result.createObjectStore(n));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function run(store,mode,fn){return new Promise((ok,no)=>{const t=idb.transaction(store,mode),r=fn(t.objectStore(store));t.oncomplete=()=>ok(r.result);t.onabort=t.onerror=()=>no(t.error)})}
const newId=()=>"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
async function putPhoto(id,blob){await run("photos","readwrite",o=>o.put(blob,id));urls[id]=URL.createObjectURL(blob)}

db={doc:path=>{const id=path.split("/")[1];return{
 set:v=>run("rooms","readwrite",o=>o.put(v,id)),
 delete:()=>run("rooms","readwrite",o=>o.delete(id))}}};
assets={
 upload:async blob=>{const id=newId();await putPhoto(id,blob);return{id}},
 delete:id=>run("photos","readwrite",o=>o.delete(id))};
dl={save:async({filename,data})=>{
 const blob=data instanceof Blob?data:new Blob([data],{type:"text/csv;charset=utf-8"});
 const file=new File([blob],filename,{type:blob.type});
 if(navigator.canShare?.({files:[file]})){try{return await navigator.share({files:[file]})}catch(e){if(e.name==="AbortError")return}}
 const a=el("a",{href:URL.createObjectURL(blob),download:filename});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}};

// ===== ẢNH VÀ PHÒNG DEMO (vẽ sẵn, không phải phòng thật) =====
function demoPhoto(wall,sofa,label){
 const c=el("canvas",{width:900,height:900}),g=c.getContext("2d"),box=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 box(wall,0,0,900,620);box("#a97c50",0,620,900,280);
 for(let x=0;x<900;x+=90)box("#96693f",x,620,3,280);
 box("#fff",90,120,300,270);box("#9fd0ee",105,135,270,240);box("#fff",235,135,10,240);
 box("#3b332c",560,160,200,150);box("#e9d9b8",575,175,170,120);
 box(sofa,130,500,480,170);box(sofa,110,450,90,240);box(sofa,540,450,90,240);box("#f4efe6",230,470,130,90);
 box("#5a4332",650,600,180,30);box("#5a4332",665,630,15,110);box("#5a4332",800,630,15,110);box("#4d8a55",710,510,70,90);
 box("#000a",0,820,900,80);g.fillStyle="#fff";g.font="bold 40px sans-serif";g.textAlign="center";g.fillText("ẢNH DEMO - "+label,450,874);
 return new Promise(ok=>c.toBlob(ok,"image/jpeg",.85));
}
async function seed(){
 const list=[
  ["101","Địa chỉ demo 1","Tây Hồ","Studio","45",7500000,["#efe6d8","#6b6f76"]],
  ["502","Địa chỉ demo 2","Cầu Giấy","2n1k","70",14500000,["#e4ece6","#d9772f"]],
  ["301","Địa chỉ demo 3","Ba Đình","1n1k","55",10000000,["#e6e8f0","#2f6f73"]]];
 for(const[i,[name,addr,district,type,area,price,[wall,sofa]]]of list.entries()){
  const photos=[];
  for(const[j,label]of["Phòng khách","Phòng ngủ","Bếp"].entries()){const id="demo"+i+j;await putPhoto(id,await demoPhoto(j===1?"#f1e3e3":j===2?"#e3eef1":wall,sofa,label));photos.push(id)}
  await db.doc("rooms/demo"+i).set({name,addr,district,type,area,price,furniture:"Full đồ",service:"điện 4k/số, nước 100k/người",fee:"50%/12th",note:"Phòng demo, có thể xóa",phone:"09xx xxx xxx",code:"DEMO"+(i+1),photos,at:Date.now()-i});
 }
}

// ===== TẢI DỮ LIỆU, SAO LƯU, KHÔI PHỤC =====
async function load(){
 const[keys,values]=await Promise.all([run("rooms","readonly",o=>o.getAllKeys()),run("rooms","readonly",o=>o.getAll())]);
 rooms=values.map((v,i)=>({...v,id:keys[i]})).sort((a,b)=>b.at-a.at);
 for(const id of rooms.flatMap(r=>r.photos||[])){
  if(urls[id])continue;
  const blob=await run("photos","readonly",o=>o.get(id));if(blob)urls[id]=URL.createObjectURL(blob);
 }
 render();
}
const toData=blob=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(blob)});
$("backup").onclick=async()=>{
 say("Đang tạo bản sao lưu…");
 const parts=['{"rooms":',JSON.stringify(rooms),',"photos":{'];
 let first=true;
 for(const id of rooms.flatMap(r=>r.photos||[])){
  const blob=await run("photos","readonly",o=>o.get(id));if(!blob)continue;
  parts.push((first?"":",")+JSON.stringify(id)+":"+JSON.stringify(await toData(blob)));first=false;
 }
 parts.push("}}");
 const data=new Blob(parts,{type:"application/json"});
 // nút thứ hai giúp iPhone cho phép mở bảng chia sẻ
 const b=el("button",{className:"pri",textContent:"Lưu tệp sao lưu",onclick:async()=>{await dl.save({filename:"kho-phong-sao-luu.json",data});b.remove()}});
 $("backup").parentNode.append(b);say("Bấm “Lưu tệp sao lưu”");
};
$("restore").onclick=()=>$("rfile").click();
$("rfile").onchange=async()=>{
 const f=$("rfile").files[0];$("rfile").value="";if(!f)return;
 try{
  const d=JSON.parse(await f.text());
  if(!Array.isArray(d.rooms))throw 0;
  for(const[id,url]of Object.entries(d.photos||{}))await putPhoto(id,await(await fetch(url)).blob());
  for(const{id,...v}of d.rooms)await db.doc("rooms/"+id).set(v);
  await load();say("Đã khôi phục");
 }catch(e){say("Tệp sao lưu không hợp lệ hoặc máy đã đầy.")}
};
(async()=>{
 try{
  idb=await openDB();
  navigator.storage?.persist?.();
  if(!await run("meta","readonly",o=>o.get("seeded"))){await seed();await run("meta","readwrite",o=>o.put(1,"seeded"))}
  $("add").hidden=$("csv").hidden=false;
  await load();
 }catch(e){$("count").textContent="Trình duyệt không cho lưu dữ liệu. Hãy tắt chế độ Riêng tư rồi mở lại."}
})();
