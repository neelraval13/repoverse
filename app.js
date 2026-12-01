"use strict";
const $=id=>document.getElementById(id);
const canvas=$("space"),ctx=canvas.getContext("2d");
const W=1000,H=650,CX=500,CY=325;
const compact=new Intl.NumberFormat("en",{notation:"compact",maximumFractionDigits:1});
const num=n=>Number.isFinite(n)?compact.format(n):"—";
const exact=n=>Number.isFinite(n)?n.toLocaleString("en"):"Unavailable";
const pct=n=>(n*100).toFixed(1)+"%";
const colors={JavaScript:"#f7df1e",TypeScript:"#67a8ff",Python:"#62c1f2",HTML:"#ff895d",CSS:"#bc9aff",Rust:"#eab391",Go:"#65d4ee",Java:"#ffb465",Shell:"#9bdc78",Ruby:"#ee7784","C++":"#f88bb2",C:"#a4b3c9"};
const palette=["#72e6ef","#a99bff","#ff8eab","#ffd074","#6ee8a8","#81a8ff","#f0a4fa","#aab8cc"];

// Version-pinned Devicon SVGs and GitHub's public contributor avatars.
// Anonymous CORS keeps the canvas origin-clean for future image export.
const iconNames=Object.freeze({
 "JavaScript":"javascript","TypeScript":"typescript","Python":"python","HTML":"html5","CSS":"css3","Rust":"rust","Go":"go","Java":"java","Ruby":"ruby","C++":"cplusplus","C":"c","C#":"csharp","Swift":"swift","Kotlin":"kotlin","PHP":"php","Dart":"dart","Scala":"scala","Lua":"lua","Perl":"perl","R":"r","Haskell":"haskell","Elixir":"elixir","Erlang":"erlang","Clojure":"clojure","Objective-C":"objectivec/plain","OCaml":"ocaml","Julia":"julia","Solidity":"solidity","Zig":"zig","Nim":"nim","Vue":"vuejs","Svelte":"svelte","Dockerfile":"docker","CMake":"cmake","Markdown":"markdown","YAML":"yaml","JSON":"json","PowerShell":"powershell","Fortran":"fortran","MATLAB":"matlab","Groovy":"groovy","F#":"fsharp","TeX":"latex","SCSS":"sass","Sass":"sass","Less":"less/plain-wordmark","CoffeeScript":"coffeescript","Elm":"elm","Crystal":"crystal","Visual Basic .NET":"visualbasic","Visual Basic 6.0":"visualbasic","Shell":"bash"
});
function languageIcon(name){
 if(!Object.prototype.hasOwnProperty.call(iconNames,name))return null;
 const [slug,variant="original"]=iconNames[name].split("/");
 return "https://cdn.jsdelivr.net/npm/devicon@2.16.0/icons/"+slug+"/"+slug+"-"+variant+".svg";
}
function avatarUrl(value){
 if(typeof value!=="string")return null;
 try{
  const u=new URL(value);
  if(u.protocol!=="https:"||u.username||u.password||u.port||!(u.hostname==="avatars.githubusercontent.com"||/^avatars[0-9]+\.githubusercontent\.com$/.test(u.hostname)||u.hostname==="github.com"||u.hostname==="githubusercontent.com"))return null;
  if(u.hostname==="github.com"&&!/^\/[^/]+\.png$/.test(u.pathname))return null;
  u.searchParams.set("s","128");return u.href;
 }catch{return null}
}
const imageCache=new Map();
function imageFor(url){
 if(!url)return null;
 if(imageCache.has(url))return imageCache.get(url);
 const entry={image:new Image(),state:"loading",listeners:[]};
 imageCache.set(url,entry);
 // Limit the cache while retaining image objects already referenced by nodes.
 if(imageCache.size>200)imageCache.delete(imageCache.keys().next().value);
 entry.image.crossOrigin="anonymous";
 entry.image.onload=()=>{entry.state="ready";entry.listeners.splice(0).forEach(fn=>fn())};
 entry.image.onerror=()=>{entry.state="error";entry.listeners.splice(0).forEach(fn=>fn())};
 entry.image.src=url;return entry;
}
function shortMark(n){
 if(n.type==="repo")return "✦";
 if(n.type==="language"){if(n.name==="Other")return "···";if(n.name==="Shell")return ">_";if(n.name==="JavaScript")return "JS";if(n.name==="TypeScript")return "TS";if(n.name==="Python")return "Py";return n.name.slice(0,3)}
 return n.name.replace(/\[bot\]$/i,"").slice(0,2).toUpperCase()||"?";
}
function nodeBadge(n){
 const badge=document.createElement("span");badge.className="node-badge "+n.type;
 badge.style.setProperty("--node-color",n.color);badge.setAttribute("aria-hidden","true");
 const mark=document.createElement("span");mark.className="node-mark";mark.textContent=shortMark(n);badge.append(mark);
 const entry=n.asset;
 if(entry){
  const addImage=()=>{
   if(entry.state!=="ready"||!entry.image.naturalWidth)return;
   const img=document.createElement("img");img.alt="";img.crossOrigin="anonymous";img.draggable=false;
   img.onload=()=>{mark.hidden=true};img.onerror=()=>{img.remove();mark.hidden=false};
   badge.append(img);img.src=entry.image.src;
  };
  if(entry.state==="loading")entry.listeners.push(addImage);else addImage();
 }
 return badge;
}

const featuredRepos=['obra/superpowers','HKUDS/CLI-Anything','jingyaogong/minimind','firecrawl/firecrawl'];
let data,nodes=[],selected="sun",hovered=null,hits=[],zoom=1,paused=matchMedia("(prefers-reduced-motion: reduce)").matches,phase=0,lastTime=0,width=0,height=0,dpr=1,requestId=0,controller=null;
let seed=91027;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const stars=Array.from({length:280},()=>({x:rnd()*W,y:rnd()*H,r:.4+rnd()*1.1,a:.15+rnd()*.65,t:rnd()*6.28}));

function parseRepo(input){
 let s=input.trim();
 if(!s)throw Error("Enter a GitHub repository URL or owner/repo.");
 if(/^github\.com\//i.test(s))s="https://"+s;
 if(/^https?:\/\//i.test(s)){
  const u=new URL(s);
  if(u.hostname.toLowerCase()!=="github.com"||u.username||u.password||u.port)throw Error("Use a public repository on github.com.");
  s=u.pathname.replace(/^\/+|\/+$/g,"");
 }
 s=s.replace(/\/+$/,"").replace(/\.git$/i,"");
 const m=s.match(/^([A-Za-z0-9-]+)\/([A-Za-z0-9_.-]+)$/);
 if(!m||m[2]==="."||m[2]==="..")throw Error("Use owner/repo or a repository URL without a branch or file path.");
 return {owner:m[1],repo:m[2],full:m[1]+"/"+m[2]};
}
async function api(path,signal){
 const r=await fetch("https://api.github.com"+path,{headers:{Accept:"application/vnd.github+json"},signal});
 if(r.status===204)return [];
 if(r.status===403||r.status===429)throw Error("GitHub API access is restricted or rate-limited. Please retry later.");
 if(r.status===404)throw Error("Repository not found or not public.");
 if(!r.ok)throw Error("GitHub returned HTTP "+r.status+". Please retry.");
 return r.json();
}
function status(message,error=false){$("status").textContent=message;$("status").classList.toggle("error",error)}
function loading(value){$("launch").disabled=value;$("launch").textContent=value?"Exploring…":"Explore ↗";$("repoForm").setAttribute("aria-busy",String(value))}
async function loadRepo(raw){
 let parsed;
 try{parsed=parseRepo(raw)}catch(e){status(e.message,true);return}
 $("repoInput").value=parsed.full;
 if(controller)controller.abort();
 const active=new AbortController();controller=active;const id=++requestId;
 const timeout=setTimeout(()=>active.abort(),15000);
 loading(true);status("Mapping "+parsed.full+"…");
 try{
  const base="/repos/"+encodeURIComponent(parsed.owner)+"/"+encodeURIComponent(parsed.repo);
  const repo=await api(base,active.signal);
  if(id!==requestId)return;
  const [langs,people]=await Promise.allSettled([api(base+"/languages",active.signal),api(base+"/contributors?per_page=10",active.signal)]);
  if(id!==requestId)return;
  const warnings=[];
  if(langs.status!=="fulfilled")warnings.push("Language data unavailable");
  if(people.status!=="fulfilled")warnings.push("Contributor data unavailable");
  const languageData=langs.status==="fulfilled"&&langs.value&&!Array.isArray(langs.value)?langs.value:{};
  const personData=people.status==="fulfilled"&&Array.isArray(people.value)?people.value.slice(0,8):[];
  renderData({name:repo.full_name||parsed.full,description:repo.description||"No description provided.",url:"https://github.com/"+(repo.full_name||parsed.full),stars:repo.stargazers_count,forks:repo.forks_count,issues:repo.open_issues_count,languages:languageData,langUnavailable:langs.status!=="fulfilled",people:personData.map(p=>({login:p.login,contributions:p.contributions,avatar:avatarUrl(p.avatar_url),url:p.login?"https://github.com/"+encodeURIComponent(p.login):null})),demo:false});
  status(warnings.length?warnings.join(" · ")+". Available data is displayed.":"Universe mapped from live GitHub data.");
 }catch(e){
  if(id===requestId)status((e.name==="AbortError"?"Request timed out. Try again.":e.message||"Unable to reach GitHub.")+(data?" Previous universe retained.":" Try another repository."),true);
 }finally{
  clearTimeout(timeout);
  if(id===requestId){loading(false);controller=null}
 }
}
function selectTrending(repo){loadRepo(repo)}
function renderTrending(repos,mode){
 const list=$("trendingList");list.replaceChildren();
 repos.slice(0,5).forEach((repo,i)=>{
  const button=document.createElement("button");button.type="button";button.dataset.repo=repo;button.title=repo;
  button.textContent=(mode==="live"||mode==="cached"?"#"+(i+1)+" ":"")+repo.split("/")[1];
  button.addEventListener("click",()=>selectTrending(repo));list.append(button);
 });
 $("trendingLabel").textContent=mode==="live"?"GitHub Trending · Today":mode==="cached"?"Last retrieved GitHub Trending":"Featured repositories · Trending unavailable";
 $("trendingDate").textContent=mode==="live"?"Ranked by GitHub's daily trending page.":mode==="cached"?"Using a previously retrieved ranking.":"Live rankings could not be retrieved; showing real featured repositories.";
}
async function initTrending(){
 const start=requestId;let repos,mode="live";
 const valid=a=>Array.isArray(a)&&a.length>0&&a.every(x=>typeof x==="string"&&/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(x));
 try{
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6500);
  try{
   const r=await fetch("/api/trending",{signal:abort.signal});if(!r.ok)throw Error("Trending unavailable");
   const payload=await r.json();if(!valid(payload.repositories))throw Error("Invalid ranking");
   repos=payload.repositories;
   try{localStorage.setItem("repoverse-trending",JSON.stringify({repos,at:Date.now()}))}catch{}
  }finally{clearTimeout(timer)}
 }catch{
  mode="cached";
  try{const saved=JSON.parse(localStorage.getItem("repoverse-trending")||"null");if(saved&&valid(saved.repos)&&Date.now()-saved.at<86400000)repos=saved.repos}catch{}
  if(!repos){repos=featuredRepos;mode="featured"}
 }
 renderTrending(repos,mode);
 if(requestId===start)await loadRepo(repos[0]);
}

function createNodes(d){
 const entries=Object.entries(d.languages||{}).filter(([,v])=>Number.isFinite(v)&&v>0).sort((a,b)=>b[1]-a[1]);
 const total=entries.reduce((sum,entry)=>sum+entry[1],0);
 const shown=entries.slice(0,7);
 if(entries.length>7)shown.push(["Other",entries.slice(7).reduce((sum,entry)=>sum+entry[1],0)]);
 const result=[{id:"sun",type:"repo",name:d.name,color:"#ffc46d",radius:49}];
 shown.forEach(([name,bytes],i)=>{
  result.push({id:"lang-"+i,type:"language",name,bytes,share:bytes/total,color:Object.prototype.hasOwnProperty.call(colors,name)?colors[name]:palette[i%palette.length],asset:imageFor(languageIcon(name)),radius:19+Math.sqrt(bytes/total)*31,orbit:117+i*35,angle:-.9+i*2.399963,velocity:(.15+i*.014)*(i%2===0?1:-1)});
 });
 const people=(d.people||[]).filter(p=>p.login).slice(0,8);
 people.forEach((p,i)=>{
  result.push({id:"person-"+i,type:"contributor",name:p.login,contributions:p.contributions,url:p.url,asset:imageFor(p.avatar),color:"#a99bff",radius:18+Math.min(8,Math.sqrt(Math.max(0,p.contributions||0))/9),angle:2*Math.PI*i/people.length-.65,orbit:402+(i%2)*31});
 });
 return result;
}
function addItem(container,n,value){
 const b=document.createElement("button");b.type="button";b.className="item";b.dataset.node=n.id;b.setAttribute("aria-pressed","false");
 const swatch=nodeBadge(n);
 const label=document.createElement("span");label.className="item-label";label.textContent=n.name;label.title=n.type==="contributor"?n.name+" · Select, then click again to open GitHub":n.name;
 const v=document.createElement("span");v.className="value";v.textContent=value;
 b.append(swatch,label,v);b.addEventListener("click",()=>activateNode(n.id));container.append(b);
}
function empty(container,message){const p=document.createElement("div");p.className="empty";p.textContent=message;container.append(p)}
function renderData(d){
 data=d;nodes=createNodes(d);zoom=1;phase=0;hovered=null;yaw=.28;pitch=.61;
 $("repoName").textContent=d.name;$("repoDesc").textContent=d.description;
 $("repoLink").hidden=!d.url;if(d.url)$("repoLink").href=d.url;
 for(const [id,value] of [["stars",d.stars],["forks",d.forks],["issues",d.issues]]){$(id).textContent=num(value);$(id).title=exact(value)}
 $("langCount").textContent=d.langUnavailable?"—":String(Object.keys(d.languages||{}).length);
 $("source").textContent="Live GitHub data";$("source").classList.toggle("live",true);
 $("sceneTitle").textContent="3D universe / "+d.name;
 const langList=$("languageList"),people=$("peopleList"),bar=$("languageBar");langList.replaceChildren();people.replaceChildren();bar.replaceChildren();
 const langs=nodes.filter(n=>n.type==="language");
 langs.forEach(n=>{const segment=document.createElement("span");segment.style.flexGrow=String(n.share);segment.style.background=n.color;segment.title=n.name+" "+pct(n.share);bar.append(segment);addItem(langList,n,pct(n.share))});
 if(!langs.length)empty(langList,d.langUnavailable?"Language data unavailable.":"No language bytes reported.");
 const contributors=nodes.filter(n=>n.type==="contributor");
 contributors.forEach(n=>addItem(people,n,num(n.contributions)));
 if(!contributors.length)empty(people,"No contributor data available.");
 selectNode("sun");updateControls();
}
function activateNode(id){
 const n=nodes.find(x=>x.id===id);if(!n)return;
 if(n.type==="contributor"&&selected===id&&n.url){
  window.open(n.url,"_blank","noopener,noreferrer");
  return;
 }
 selectNode(id);
}
function selectNode(id){
 const n=nodes.find(x=>x.id===id);if(!n)return;selected=id;
 $("selDot").replaceChildren(nodeBadge(n));
 $("selType").textContent=n.type==="repo"?"Repository sun":n.type==="language"?"Language · code composition":"Contributor · GitHub profile";
 $("selName").textContent=n.name;
 if(n.type==="repo")$("selDetails").textContent=exact(data.stars)+" stars · "+exact(data.forks)+" forks · "+exact(data.issues)+" open issues and pull requests";
 else if(n.type==="language")$("selDetails").textContent=pct(n.share)+" of reported language bytes · "+exact(n.bytes)+" bytes"+(n.name==="Other"?" (remaining languages)":"");
 else $("selDetails").textContent="GitHub reports "+exact(n.contributions)+" contributions. Tap the selected avatar again to open their GitHub profile.";
 const link=n.type==="repo"?data.url:n.type==="contributor"?n.url:null;
 $("selLink").hidden=!link;if(link)$("selLink").href=link;
 document.querySelectorAll("[data-node]").forEach(b=>{const active=b.dataset.node===id;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});
}

function resize(){
 const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;dpr=Math.min(window.devicePixelRatio||1,2);
 canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
}
function rgba(hex,a){const h=hex.slice(1);return "rgba("+parseInt(h.slice(0,2),16)+","+parseInt(h.slice(2,4),16)+","+parseInt(h.slice(4,6),16)+","+a+")"}
// Real 3D world coordinates, perspective camera and depth-sorted sphere rendering.
// Canvas 2D is the rasterizer; no WebGL or external libraries are required.
let yaw=.28,pitch=.61;
const cameraDistance=1040;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function rotate(x,y,z){
 const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch);
 const rx=x*a-z*b,rz=x*b+z*a;
 return {x:rx,y:y*c-rz*d,z:y*d+rz*c};
}
function project(x,y,z){
 const p=rotate(x,y,z);
 const base=Math.min(width/940,height/720)*zoom;
 const factor=cameraDistance/(cameraDistance-p.z);
 return {x:width/2+p.x*base*factor,y:height/2+p.y*base*factor,z:p.z,scale:base*factor};
}
function position(n){
 if(n.type==="repo")return {x:0,y:0,z:0};
 const a=n.angle+phase*(n.type==="language"?n.velocity:.035);
 const i=Number(n.id.split("-")[1])||0;
 const inclination=n.type==="language"?.06*Math.sin(i*2.4):.23*Math.sin(i*2.1);
 return {x:Math.cos(a)*n.orbit,y:Math.sin(a)*n.orbit*Math.sin(inclination),z:Math.sin(a)*n.orbit*Math.cos(inclination)};
}
function circle(x,y,r){ctx.beginPath();ctx.arc(x,y,Math.max(.1,r),0,Math.PI*2)}
function glow(x,y,r,color,strength){
 if(r<.2)return;
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,rgba(color,strength));g.addColorStop(1,rgba(color,0));ctx.fillStyle=g;circle(x,y,r);ctx.fill();
}
function textLabel(text,x,y,color,size){
 ctx.font="600 "+size+"px system-ui, sans-serif";ctx.textAlign="center";ctx.textBaseline="top";
 ctx.lineWidth=3.5;ctx.strokeStyle="#050810";ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y);
}
function ring(n,front){
 const orbit=n.orbit,inclination=.06*Math.sin((Number(n.id.split("-")[1])||0)*2.4);
 ctx.beginPath();let drawing=false;
 for(let j=0;j<=96;j++){
  const a=j*Math.PI/48,p=project(Math.cos(a)*orbit,Math.sin(a)*orbit*Math.sin(inclination),Math.sin(a)*orbit*Math.cos(inclination));
  if((p.z>0)!==front){drawing=false;continue}
  if(drawing)ctx.lineTo(p.x,p.y);else{ctx.moveTo(p.x,p.y);drawing=true}
 }
 ctx.strokeStyle=rgba(n.color,n.id===selected?.57:front?.27:.12);ctx.lineWidth=n.id===selected?1.5:.85;ctx.stroke();
}
function sphere(n,p,r){
 const isSun=n.type==="repo",active=n.id===selected||n.id===hovered;
 glow(p.x,p.y,r*(isSun?4:2.1),n.color,isSun?.48:.23);
 // Central illumination follows the sun, with a subtle fill for night sides.
 const sun=project(0,0,0),dx=sun.x-p.x,dy=sun.y-p.y,dist=Math.hypot(dx,dy)||1;
 const lx=isSun?-.32:dx/dist*.46,ly=isSun?-.4:dy/dist*.46;
 const g=ctx.createRadialGradient(p.x+r*lx,p.y+r*ly,r*.025,p.x,p.y,r*1.08);
 g.addColorStop(0,isSun?"#fffde0":"#f7f9ff");g.addColorStop(.25,n.color);
 g.addColorStop(.65,isSun?"#ff8a24":rgba(n.color,.92));g.addColorStop(1,isSun?"#b7400b":"#111426");
 ctx.fillStyle=g;circle(p.x,p.y,r);ctx.fill();
 // Procedural gas bands / molten surface, clipped to the projected sphere.
 ctx.save();circle(p.x,p.y,r);ctx.clip();ctx.translate(p.x,p.y);ctx.rotate(-.22+(n.orbit||0)*.002);
 for(let i=0;i<9;i++){
  const v=-.87+i*.22,yy=v*r+Math.sin(phase*.4+i+(n.orbit||0))*.06*r;
  ctx.beginPath();ctx.ellipse(0,yy,r*1.2,Math.max(.6,r*(.065+(i%3)*.014)),0,0,Math.PI*2);
  ctx.fillStyle=i%2===0?"rgba(255,255,255,0.075)":"rgba(0,0,25,0.10)";ctx.fill();
 }
 if(isSun){
  for(let i=0;i<13;i++){const a=i*2.399963+phase*.13;const x=Math.cos(a)*r*.66,y=Math.sin(a)*r*.58;glow(x,y,r*.38,"#fff2ad",.16)}
 }
 ctx.restore();
 circle(p.x,p.y,r);ctx.strokeStyle=rgba(n.color,isSun?.95:.65);ctx.lineWidth=isSun?1.5:.9;ctx.stroke();
 if(active){ctx.setLineDash([3,4]);circle(p.x,p.y,r+5);ctx.strokeStyle=n.color;ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([])}
}
// Billboards are depth-sorted in the same 3D scene as the central sun.
// Language logos use a light glass disc for contrast, contributor images are circular.
function visualNode(n,p,r){
 const active=n.id===selected||n.id===hovered,person=n.type==="contributor";
 const border=person?"#a99bff":n.color;
 glow(p.x,p.y,r*2.5,border,active?.48:.20);
 // Offset shadow and colored halo give each badge depth against the starfield.
 circle(p.x+1.2,p.y+2.2,r+2);ctx.fillStyle="rgba(0,0,0,.63)";ctx.fill();
 circle(p.x,p.y,r+1.5);ctx.fillStyle="#111a2c";ctx.fill();ctx.strokeStyle=rgba(border,active?1:.74);ctx.lineWidth=active?2:1.2;ctx.stroke();
 const hasImage=n.asset&&n.asset.state==="ready"&&n.asset.image.naturalWidth>0&&n.asset.image.naturalHeight>0;
 ctx.save();circle(p.x,p.y,r-1);ctx.clip();
 const g=ctx.createLinearGradient(p.x-r,p.y-r,p.x+r,p.y+r);
 g.addColorStop(0,person?"#303556":"#f6f8ff");g.addColorStop(1,person?"#131b32":"#cdd9ec");
 ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
 if(hasImage){
  const im=n.asset.image;
  if(person){
   const side=Math.min(im.naturalWidth,im.naturalHeight);
   ctx.drawImage(im,(im.naturalWidth-side)/2,(im.naturalHeight-side)/2,side,side,p.x-r,p.y-r,r*2,r*2);
  }else{
   const max=r*1.40,s=max/Math.max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;
   ctx.drawImage(im,p.x-w/2,p.y-h/2,w,h);
  }
 }else{
  ctx.fillStyle=person?"#f2efff":"#17263e";ctx.font="800 "+Math.max(9,r*.71)+"px system-ui, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText(shortMark(n),p.x,p.y,r*1.65);
 }
 ctx.restore();
 circle(p.x,p.y,r-.5);ctx.strokeStyle="rgba(255,255,255,.22)";ctx.lineWidth=.9;ctx.stroke();
 if(active){ctx.setLineDash([3,4]);circle(p.x,p.y,r+5);ctx.strokeStyle=border;ctx.lineWidth=1.3;ctx.stroke();ctx.setLineDash([])}
}
function draw(timestamp){
 const dt=Math.max(0,Math.min(.05,(timestamp-lastTime)/1000||0));lastTime=timestamp;if(!paused)phase+=dt;
 if(width&&height){
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  ctx.fillStyle="#03050e";ctx.fillRect(0,0,width,height);
  glow(width*.62,height*.48,Math.max(width,height)*.72,"#282561",.44);
  glow(width*.19,height*.7,width*.51,"#233b75",.24);
  glow(width*.82,height*.2,width*.46,"#783d8a",.18);
  for(const s of stars){
   const x=((s.x/W+Math.sin(yaw)*.036*(.4+s.r)+1)%1)*width,y=((s.y/H+Math.sin(pitch)*.027*(.4+s.r)+1)%1)*height;
   const a=s.a*(.8+.2*Math.sin(phase+s.t));
   ctx.fillStyle="rgba(211,226,255,"+a+")";circle(x,y,s.r*.8);ctx.fill();
   if(s.r>1.38)glow(x,y,4,"#bbc6ff",.18);
  }
  const planets=nodes.filter(n=>n.type==="language");
  for(const n of planets)ring(n,false);
  for(const n of planets)ring(n,true);
  const objects=nodes.map(n=>{const w=position(n),p=project(w.x,w.y,w.z);return {n,p,r:Math.max(n.type==="repo"?18:n.type==="contributor"?12:13,n.radius*p.scale)}}).sort((a,b)=>a.p.z-b.p.z);
  hits=[];
  for(const {n,p,r} of objects){
   if(n.type==="repo")sphere(n,p,r);else visualNode(n,p,r);
   hits.push({id:n.id,x:p.x,y:p.y,r:Math.max(13,r+5)});
  }
  const labels=[];
  const labelObjects=[...objects].sort((a,b)=>(b.n.id===selected?100:0)-(a.n.id===selected?100:0)||b.r-a.r);
  for(const {n,p,r} of labelObjects){
   const active=n.id===selected||n.id===hovered;
   if(n.type==="contributor"&&!active&&width<650)continue;
   const str=n.type==="repo"?"REPOSITORY":n.type==="contributor"?"@"+n.name:n.name;
   const size=n.type==="repo"?10:active?12:11;
   const x=p.x,y=p.y+r+5,w=str.length*size*.62;
   if(x-w/2<3||x+w/2>width-3||y+size>height-26||y<35)continue;
   const box={x:x-w/2,y,w,h:size+3};
   if(!active&&labels.some(q=>box.x<q.x+q.w&&box.x+box.w>q.x&&box.y<q.y+q.h&&box.y+box.h>q.y))continue;
   textLabel(str,x,y,n.type==="contributor"?"#e3e0ff":n.color,size);labels.push(box);
  }
 }
 requestAnimationFrame(draw);
}

function hit(event){const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;return [...hits].reverse().find(h=>Math.hypot(h.x-x,h.y-y)<=h.r)}
function updateControls(){
 $("pause").textContent=paused?"▶ Play":"Ⅱ Pause";$("pause").setAttribute("aria-pressed",String(paused));$("pause").title=paused?"Resume orbital motion":"Pause orbital motion";
 $("zoomOut").disabled=zoom<=.65;$("zoomIn").disabled=zoom>=2.5;
}
const pointers=new Map();let moved=false,startX=0,startY=0,pinchDistance=0;
canvas.addEventListener("pointerdown",e=>{
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);
 if(pointers.size===1){moved=false;startX=e.clientX;startY=e.clientY;canvas.style.cursor="grabbing"}
 else if(pointers.size===2){const a=[...pointers.values()];pinchDistance=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);moved=true}
});
canvas.addEventListener("pointermove",e=>{
 const old=pointers.get(e.pointerId);
 if(!old){hovered=hit(e)?.id||null;canvas.style.cursor=hovered?"pointer":"grab";return}
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){
  const a=[...pointers.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);
  if(pinchDistance>0)zoom=clamp(zoom*d/pinchDistance,.65,2.5);pinchDistance=d;updateControls();return;
 }
 if(Math.hypot(e.clientX-startX,e.clientY-startY)>5)moved=true;
 if(moved){yaw+=(e.clientX-old.x)*.008;pitch=clamp(pitch+(e.clientY-old.y)*.008,-1.48,1.48);hovered=null}
});
function endPointer(e){
 if(!pointers.has(e.pointerId))return;
 if(e.type==="pointerup"&&pointers.size===1&&!moved){const h=hit(e);if(h)activateNode(h.id)}
 pointers.delete(e.pointerId);pinchDistance=0;
 if(pointers.size===0)canvas.style.cursor="grab";
}
canvas.addEventListener("pointerup",endPointer);canvas.addEventListener("pointercancel",endPointer);
canvas.addEventListener("lostpointercapture",endPointer);
canvas.addEventListener("pointerleave",()=>{if(!pointers.size){hovered=null;canvas.style.cursor="grab"}});
canvas.addEventListener("wheel",e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.65,2.5);updateControls()},{passive:false});
canvas.addEventListener("keydown",e=>{
 const delta=.15;
 if(e.key==="ArrowLeft")yaw-=delta;else if(e.key==="ArrowRight")yaw+=delta;else if(e.key==="ArrowUp")pitch=clamp(pitch-delta,-1.48,1.48);else if(e.key==="ArrowDown")pitch=clamp(pitch+delta,-1.48,1.48);else return;e.preventDefault()
});
$("pause").addEventListener("click",()=>{paused=!paused;updateControls()});
$("zoomIn").addEventListener("click",()=>{zoom=clamp(zoom*1.18,.65,2.5);updateControls()});
$("zoomOut").addEventListener("click",()=>{zoom=clamp(zoom/1.18,.65,2.5);updateControls()});
$("reset").addEventListener("click",()=>{zoom=1;phase=0;yaw=.28;pitch=.43;selectNode("sun");updateControls()});
$("repoForm").addEventListener("submit",e=>{e.preventDefault();loadRepo($("repoInput").value)});
new ResizeObserver(resize).observe($("scene"));window.addEventListener("resize",resize);resize();updateControls();requestAnimationFrame(draw);
status("Finding today's top trending repository…");initTrending();
