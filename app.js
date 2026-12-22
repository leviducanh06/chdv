const D=["Ba Đình","Hoàn Kiếm","Tây Hồ","Long Biên","Cầu Giấy","Đống Đa","Hai Bà Trưng","Hoàng Mai","Thanh Xuân","Nam Từ Liêm","Bắc Từ Liêm","Hà Đông","Không xác định"];
const T=["Studio","1n1k","2n1k","3n1k","gác xép","1n1b","Khác"];
const F=[["name","Tên phòng"],["addr","Địa chỉ đầy đủ"],["district","Quận",D],["type","Loại căn hộ",T],["area","Diện tích (m²)","num"],["price","Giá phòng (VND/tháng)","num"],["usd","Giá phòng (USD/tháng)","num"],["free","Ngày trống (Now hoặc ngày)"],["desc","Mô tả","long"],["link","Link ảnh Drive"],["furniture","Nội thất"],["service","Dịch vụ","long"],["fee","Hoa hồng"],["note","Lưu ý","long"],["phone","Số điện thoại chủ nhà","tel"],["code","Mã nguồn"]];
const $=i=>document.getElementById(i);
let db,assets,dl,rooms=[],cur=null,photos=[],busy=0;
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(Boolean));return e};
const money=n=>n?Number(n).toLocaleString("vi-VN"):"Chưa có giá";
const priceText=r=>r.usd?"$"+r.usd:money(r.price);
const urls={};const src=id=>urls[id]||"";
let timer;function say(t){$("msg").firstChild.textContent=t;$("msg").hidden=false;clearTimeout(timer);timer=setTimeout(()=>$("msg").hidden=true,3500)}
function show(id){for(const s of["login","list","detail","form"])$(s).hidden=s!==id;scrollTo(0,0)}

for(const[id,all,items]of[["fd","Tất cả quận",D],["ft","Mọi loại phòng",T]])$(id).append(new Option(all,""),...items.map(x=>new Option(x)));

function filtered(){
 const q=$("q").value.trim().toLowerCase(),a=parseFloat($("min").value.replace(",",".")),b=parseFloat($("max").value.replace(",","."));
 return rooms.filter(r=>(!q||[r.addr,r.code,r.name].join(" ").toLowerCase().includes(q))&&(!$("fd").value||r.district===$("fd").value)&&(!$("ft").value||r.type===$("ft").value)&&(isNaN(a)&&isNaN(b)||(r.price>0&&!(r.price<a*1e6)&&!(r.price>b*1e6))));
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
    p[0]?pic(p[0],""):el("div",{className:"ph"}),
    el("div",{},
     el("div",{className:"mute",textContent:[r.type,r.area&&r.area+" m²",r.name&&"P."+r.name].filter(Boolean).join(" · ")}),
     el("div",{className:"price",textContent:priceText(r)}),
     r.free&&el("div",{textContent:"Trống: "+r.free}),
     el("div",{textContent:r.fee||""}),
     el("div",{textContent:[r.district,r.code].filter(Boolean).join(" - ")}),
     el("div",{className:"mute",textContent:p.length+" ảnh"}))));
 }));
 fill($("cards"));
}
["q","fd","ft","min","max"].forEach(i=>$(i).addEventListener("input",()=>{limit=20;render()}));
$("more").onclick=()=>{limit+=20;render()};

async function save(filename,data){
 if(!dl)return say("Chế độ xem này không tải tệp được. Hãy nhấn giữ vào ảnh để lưu.");
 try{await dl.save({filename,data})}catch(e){say("Chưa lưu được tệp. Bạn có thể nhấn giữ vào ảnh để lưu.")}
}
const blobs=new Map();
function getBlob(id){
 if(!blobs.has(id))blobs.set(id,(async()=>{await sign([id]);const res=await fetch(src(id));if(!res.ok)throw 0;return res.blob()})().catch(e=>{blobs.delete(id);throw e}));
 return blobs.get(id);
}
const fileName=(r,i)=>(r.code||"phong")+"-"+(r.name||"")+"-"+(i+1)+".jpg";
async function savePhoto(id,i,r){
 try{await save(fileName(r,i),await getBlob(id))}catch(e){say("Không tải được ảnh.")}
}
async function saveAll(r){
 say("Đang chuẩn bị ảnh…");
 let files;
 try{files=await Promise.all(r.photos.map(async(id,i)=>new File([await getBlob(id)],fileName(r,i),{type:"image/jpeg"})))}catch(e){return say("Không tải được ảnh.")}
 if(navigator.canShare?.({files})){
  try{await navigator.share({files})}catch(e){if(e.name!=="AbortError")say("Bấm “Lưu tất cả ảnh” lần nữa.")}
  return;
 }
 for(const[i,f]of files.entries())await save(fileName(r,i),f);
}
function open(id){
 const r=rooms.find(x=>x.id===id);if(!r)return show("list");cur=id;
 const dlist=el("dl");
 for(const[k,label]of F){if(!r[k])continue;dlist.append(el("dt",{textContent:label}),el("dd",{},k==="price"?money(r[k])+" VND/tháng":k==="usd"?"$"+r[k]+"/tháng":k==="link"&&/^https:\/\//.test(r[k])?el("a",{href:r[k],target:"_blank",rel:"noopener",textContent:"Mở thư mục ảnh"}):k==="phone"?el("a",{href:"tel:"+String(r[k]).replace(/[^\d+]/g,""),textContent:r[k]}):String(r[k])))}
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
  el("div",{className:"thumbs"},...(r.photos||[]).map((p,i)=>el("figure",{},pic(p,"Ảnh "+(i+1)),el("button",{textContent:"Lưu ảnh",onclick:()=>savePhoto(p,i,r)})))),
  el("div",{className:"card"},dlist),
  el("div",{className:"row",style:"margin-top:12px"},el("button",{className:"pri",textContent:"Sao chép tin gửi khách",onclick:async()=>{
   const text=[["Loại phòng",r.type],["Diện tích",r.area&&r.area+" m²"],["Khu vực",r.district],["Giá",(r.usd||r.price)&&priceText(r)+(r.usd?"/tháng":" VND/tháng")],["Trống từ",r.free],["Mô tả",r.desc],["Nội thất",r.furniture],["Dịch vụ",r.service]].filter(x=>x[1]).map(x=>x[0]+": "+x[1]).join("\n");
   try{await navigator.clipboard.writeText(text);say("Đã sao chép (không kèm số chủ nhà, hoa hồng).")}catch(e){say("Máy không cho sao chép.")}
  }}),del));
 show("detail");
 fill($("detail"));
 blobs.clear();
 if(r.photos?.length){
  $("detail").querySelector(".thumbs").before(el("button",{type:"button",className:"pri",style:"width:100%;margin-bottom:8px",textContent:"Lưu tất cả ảnh ("+r.photos.length+")",onclick:()=>saveAll(r)}));
  r.photos.forEach(p=>getBlob(p).catch(()=>{}));
 }
 $("detail").querySelectorAll("figure img").forEach((img,i)=>img.onclick=async()=>{const full=r.photos[i];await sign([full]);const v=el("div",{style:"position:fixed;inset:0;background:#000e;display:flex;align-items:center;justify-content:center;z-index:9",onclick:()=>v.remove()},el("img",{src:src(full),alt:"",style:"max-width:100%;max-height:100%"}));document.body.append(v)});
}

async function shrink(file,max=1280){
 const url=URL.createObjectURL(file),img=new Image();img.src=url;
 try{await img.decode();const k=Math.min(1,max/Math.max(img.width,img.height)),c=el("canvas",{width:img.width*k,height:img.height*k});c.getContext("2d").drawImage(img,0,0,c.width,c.height);return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(),"image/jpeg",.75))}
 finally{URL.revokeObjectURL(url)}
}
function drawPhotos(){
 $("pv").replaceChildren(...photos.map((p,i)=>el("figure",{},pic(p,""),el("button",{type:"button",textContent:"Bỏ ảnh",onclick:()=>{photos.splice(i,1);drawPhotos()}}))));
 fill($("pv"));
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
  const files=[...file.files];file.value="";busy++;$("ok").disabled=true;const mine=photos,got=[];let next=0,n=0,fail=0;
  say("Đang tải "+files.length+" ảnh…");
  const worker=async()=>{while(next<files.length){const k=next++;try{const a=await assets.upload(await shrink(files[k]));got[k]=a.id;mine.push(a.id);if(mine===photos)drawPhotos()}catch(e){fail++}say("Đã xong "+(++n)+"/"+files.length+" ảnh")}};
  await Promise.all([worker(),worker(),worker(),worker()]);
  const order=got.filter(id=>mine.includes(id));
  mine.splice(0,mine.length,...mine.filter(id=>!order.includes(id)),...order);if(mine===photos)drawPhotos();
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

// ===== LƯU TRÊN SUPABASE =====
const sb=window.supabase?.createClient("https://jeypiwrrbyhjpxipgdwb.supabase.co","sb_publishable_5GsLozES1B7Rdq7ze5RQhQ_2CN6NBw-");
let uid;
const check=r=>{if(r.error)throw r.error;return r};
const bucket=()=>sb.storage.from("photos");
const thumb=p=>p.replace(/\.jpg$/,"_t.jpg");

// chỉ xin link cho ảnh đang cần hiện
async function sign(paths){
 const need=paths.filter(p=>!urls[p]);
 for(let i=0;i<need.length;i+=100){
  const{data}=check(await bucket().createSignedUrls(need.slice(i,i+100),604800));
  for(const x of data)if(x.signedUrl)urls[x.path]=x.signedUrl;
 }
}
async function fill(root){
 const imgs=[...root.querySelectorAll("img[data-p]")];
 try{await sign(imgs.map(i=>i.dataset.p))}catch(e){return say("Chưa tải được ảnh, kiểm tra mạng.")}
 for(const i of imgs){
  const full=i.dataset.p.replace(/_t\.jpg$/,".jpg");
  i.onerror=async()=>{i.onerror=null;await sign([full]).catch(()=>{});i.src=src(full)};
  if(urls[i.dataset.p])i.src=urls[i.dataset.p];else i.onerror();
 }
}
const pic=(path,alt)=>{const i=el("img",{alt,loading:"lazy"});i.dataset.p=thumb(path);return i};

async function putPhoto(path,blob){
 const small=await shrink(blob,400);
 await Promise.all([[path,blob],[thumb(path),small]].map(async([p,b])=>{check(await bucket().upload(p,b,{contentType:"image/jpeg",cacheControl:"31536000",upsert:true}));urls[p]=URL.createObjectURL(b)}));
}
db={doc:path=>{const id=path.split("/")[1];return{
 set:async v=>check(await sb.from("rooms").upsert({id,user_id:uid,data:v})),
 delete:async()=>check(await sb.from("rooms").delete().eq("id",id))}}};
assets={
 upload:async blob=>{const id=uid+"/"+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+".jpg";await putPhoto(id,blob);return{id}},
 delete:async id=>check(await bucket().remove([id,thumb(id)]))};
dl={save:async({filename,data})=>{
 const blob=data instanceof Blob?data:new Blob([data],{type:"text/csv;charset=utf-8"});
 const file=new File([blob],filename,{type:blob.type});
 if(navigator.canShare?.({files:[file]})){try{return await navigator.share({files:[file]})}catch(e){if(e.name==="AbortError")return}}
 const a=el("a",{href:URL.createObjectURL(blob),download:filename});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}};


// ===== ĐĂNG NHẬP, TẢI, SAO LƯU, KHÔI PHỤC =====
async function load(){
 try{
  const all=[];
  for(let from=0;;from+=1000){const{data}=check(await sb.from("rooms").select("id,data").order("id").range(from,from+999));all.push(...data);if(data.length<1000)break}
  rooms=all.map(x=>({...x.data,id:x.id})).sort((a,b)=>b.at-a.at);
  $("add").hidden=$("csv").hidden=false;render();
 }catch(e){$("count").textContent="Không tải được dữ liệu. Kiểm tra mạng rồi mở lại trang."}
}
function enter(session){uid=session.user.id;show("list");load()}
$("login").onsubmit=async e=>{
 e.preventDefault();
 const{data,error}=await sb.auth.signInWithPassword({email:$("em").value.trim(),password:$("pw").value});
 if(error)return say("Sai email hoặc mật khẩu, hoặc mất mạng.");
 $("pw").value="";enter(data.session);
};
$("out").onclick=async()=>{await sb.auth.signOut();location.reload()};
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&uid&&!$("list").hidden)load()});

const toData=blob=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(blob)});
$("backup").onclick=async()=>{
 const ids=rooms.flatMap(r=>r.photos||[]),parts=['{"rooms":',JSON.stringify(rooms),',"photos":{'];
 try{
  for(const[i,id]of ids.entries()){
   say("Đang sao lưu ảnh "+(i+1)+"/"+ids.length);
   const{data}=check(await bucket().download(id));
   parts.push((i?",":"")+JSON.stringify(id)+":"+JSON.stringify(await toData(data)));
  }
 }catch(e){return say("Sao lưu bị lỗi, thử lại.")}
 parts.push("}}");
 const data=new Blob(parts,{type:"application/json"});
 const b=el("button",{type:"button",className:"pri",textContent:"Lưu tệp sao lưu",onclick:async()=>{await dl.save({filename:"kho-phong-sao-luu.json",data});b.remove()}});
 $("backup").parentNode.append(b);say("Bấm “Lưu tệp sao lưu”");
};
$("restore").onclick=()=>$("rfile").click();
$("rfile").onchange=async()=>{
 const f=$("rfile").files[0];$("rfile").value="";if(!f)return;
 try{
  const d=JSON.parse(await f.text());
  const list=d.rooms.filter(r=>!/^demo\d/.test(r.id));
  for(const[n,{id,...v}]of list.entries()){
   say("Đang tải lên phòng "+(n+1)+"/"+list.length);
   const photos=[];
   for(const old of v.photos||[]){
    if(!d.photos?.[old])continue;
    const path=uid+"/"+old.split("/").pop().replace(/\.jpg$/,"")+".jpg";
    await putPhoto(path,await(await fetch(d.photos[old])).blob());photos.push(path);
   }
   await db.doc("rooms/"+id).set({...v,photos});
  }
  await load();say("Đã khôi phục "+list.length+" phòng");
 }catch(e){say("Khôi phục bị lỗi. Chọn lại tệp để chạy tiếp.")}
};
(async()=>{
 if(!sb){show("login");return say("Không tải được thư viện. Kiểm tra mạng rồi mở lại.")}
 const{data}=await sb.auth.getSession();
 data.session?enter(data.session):show("login");
})();
