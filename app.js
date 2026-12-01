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
const demo={name:"andromeda/atlas",description:"A fictional open-source toolkit for exploring the stars. Offline sample data, not a real GitHub repository.",url:null,stars:12480,forks:1846,issues:78,languages:{TypeScript:425000,Python:210000,CSS:98000,HTML:52000,Rust:28000,Shell:9000},people:[{login:"nova",contributions:382},{login:"orion",contributions:294},{login:"vega",contributions:188},{login:"lyra",contributions:104},{login:"sirius",contributions:82},{login:"altair",contributions:61},{login:"cosmo",contributions:45},{login:"sol",contributions:33}],demo:true};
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
 if(r.status===403||r.status===429)throw Error("GitHub API access is restricted or rate-limited. Try the offline demo.");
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
  renderData({name:repo.full_name||parsed.full,description:repo.description||"No description provided.",url:"https://github.com/"+(repo.full_name||parsed.full),stars:repo.stargazers_count,forks:repo.forks_count,issues:repo.open_issues_count,languages:languageData,langUnavailable:langs.status!=="fulfilled",people:personData.map(p=>({login:p.login,contributions:p.contributions,url:p.login?"https://github.com/"+encodeURIComponent(p.login):null})),demo:false});
  status(warnings.length?warnings.join(" · ")+". Available data is displayed.":"Universe mapped from live GitHub data.");
 }catch(e){
  if(id===requestId)status((e.name==="AbortError"?"Request timed out. Try again.":e.message||"Unable to reach GitHub.")+" Previous universe retained.",true);
 }finally{
  clearTimeout(timeout);
  if(id===requestId){loading(false);controller=null}
 }
}
function loadDemo(){requestId++;if(controller)controller.abort();controller=null;loading(false);$("repoInput").value="";renderData(demo);status("Offline demo · Fictional repository and contributor data. Enter a public repository to explore live.");}

function createNodes(d){
 const entries=Object.entries(d.languages||{}).filter(([,v])=>Number.isFinite(v)&&v>0).sort((a,b)=>b[1]-a[1]);
 const total=entries.reduce((sum,entry)=>sum+entry[1],0);
 const shown=entries.slice(0,7);
 if(entries.length>7)shown.push(["Other",entries.slice(7).reduce((sum,entry)=>sum+entry[1],0)]);
 const result=[{id:"sun",type:"repo",name:d.name,color:"#ffc46d",radius:38}];
 shown.forEach(([name,bytes],i)=>{
  result.push({id:"lang-"+i,type:"language",name,bytes,share:bytes/total,color:colors[name]||palette[i%palette.length],radius:8+Math.sqrt(bytes/total)*23,orbit:83+i*29,angle:-.9+i*2.399963,velocity:(.15+i*.014)*(i%2===0?1:-1)});
 });
 const people=(d.people||[]).filter(p=>p.login).slice(0,8);
 people.forEach((p,i)=>{
  result.push({id:"person-"+i,type:"contributor",name:p.login,contributions:p.contributions,url:p.url,color:"#dcd9ff",radius:5+Math.min(4,Math.sqrt(Math.max(0,p.contributions||0))/15),angle:2*Math.PI*i/people.length-.65,orbit:350+(i%2)*30});
 });
 return result;
}
function addItem(container,n,value){
 const b=document.createElement("button");b.type="button";b.className="item";b.dataset.node=n.id;b.setAttribute("aria-pressed","false");
 const swatch=document.createElement("i");swatch.className="swatch";swatch.style.background=n.color;
 const label=document.createElement("span");label.className="item-label";label.textContent=n.name;label.title=n.name;
 const v=document.createElement("span");v.className="value";v.textContent=value;
 b.append(swatch,label,v);b.addEventListener("click",()=>selectNode(n.id));container.append(b);
}
function empty(container,message){const p=document.createElement("div");p.className="empty";p.textContent=message;container.append(p)}
function renderData(d){
 data=d;nodes=createNodes(d);zoom=1;phase=0;hovered=null;
 $("repoName").textContent=d.name;$("repoDesc").textContent=d.description;
 $("repoLink").hidden=!d.url;if(d.url)$("repoLink").href=d.url;
 for(const [id,value] of [["stars",d.stars],["forks",d.forks],["issues",d.issues]]){$(id).textContent=num(value);$(id).title=exact(value)}
 $("langCount").textContent=d.langUnavailable?"—":String(Object.keys(d.languages||{}).length);
 $("source").textContent=d.demo?"Demo universe":"Live GitHub data";$("source").classList.toggle("live",!d.demo);
 $("sceneTitle").textContent="Orbital map / "+d.name;
 const langList=$("languageList"),people=$("peopleList"),bar=$("languageBar");langList.replaceChildren();people.replaceChildren();bar.replaceChildren();
 const langs=nodes.filter(n=>n.type==="language");
 langs.forEach(n=>{const segment=document.createElement("span");segment.style.flexGrow=String(n.share);segment.style.background=n.color;segment.title=n.name+" "+pct(n.share);bar.append(segment);addItem(langList,n,pct(n.share))});
 if(!langs.length)empty(langList,d.langUnavailable?"Language data unavailable.":"No language bytes reported.");
 const contributors=nodes.filter(n=>n.type==="contributor");
 contributors.forEach(n=>addItem(people,n,num(n.contributions)));
 if(!contributors.length)empty(people,"No contributor data available.");
 selectNode("sun");updateControls();
}
function selectNode(id){
 const n=nodes.find(x=>x.id===id);if(!n)return;selected=id;
 $("selDot").style.background=n.color;$("selDot").style.color=n.color;
 $("selType").textContent=n.type==="repo"?"Repository sun":n.type==="language"?"Language planet":"Contributor star";
 $("selName").textContent=n.name;
 if(n.type==="repo")$("selDetails").textContent=exact(data.stars)+" stars · "+exact(data.forks)+" forks · "+exact(data.issues)+" open issues and pull requests";
 else if(n.type==="language")$("selDetails").textContent=pct(n.share)+" of reported language bytes · "+exact(n.bytes)+" bytes"+(n.name==="Other"?" (remaining languages)":"");
 else $("selDetails").textContent="GitHub reports "+exact(n.contributions)+" contributions for this contributor.";
 const link=n.type==="repo"?data.url:n.type==="contributor"?n.url:null;
 $("selLink").hidden=!link;if(link)$("selLink").href=link;
 document.querySelectorAll("[data-node]").forEach(b=>{const active=b.dataset.node===id;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});
}

function resize(){
 const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;dpr=Math.min(window.devicePixelRatio||1,2);
 canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
}
function rgba(hex,a){const h=hex.slice(1);return "rgba("+parseInt(h.slice(0,2),16)+","+parseInt(h.slice(2,4),16)+","+parseInt(h.slice(4,6),16)+","+a+")"}
function position(n){if(n.type==="repo")return {x:CX,y:CY};const a=n.angle+phase*(n.type==="language"?n.velocity:.015);return {x:CX+Math.cos(a)*n.orbit,y:CY+Math.sin(a)*n.orbit*(n.type==="language"?.68:.72)}}
function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke()}
function circle(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)}
function label(text,x,y,color="#e5edff",size=13){ctx.font="600 "+size+"px system-ui, sans-serif";ctx.textAlign="center";ctx.textBaseline="top";ctx.lineWidth=3;ctx.strokeStyle="#080d1a";ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y)}
function glow(x,y,r,color,strength){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(color,strength));g.addColorStop(1,rgba(color,0));ctx.fillStyle=g;circle(x,y,r);ctx.fill()}
function draw(timestamp){
 const dt=Math.max(0,Math.min(.05,(timestamp-lastTime)/1000||0));lastTime=timestamp;if(!paused)phase+=dt;
 if(width&&height){
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  const bg=ctx.createRadialGradient(width*.5,height*.48,8,width*.5,height*.48,Math.max(width,height)*.67);
  bg.addColorStop(0,"#201d40");bg.addColorStop(.48,"#0d1429");bg.addColorStop(1,"#060a13");ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
  const base=Math.min(width/W,height/H),scale=base*zoom;
  ctx.save();ctx.translate(width/2,height/2);ctx.scale(base,base);ctx.translate(-CX,-CY);
  for(const s of stars){ctx.fillStyle="rgba(193,216,255,"+(s.a*(.83+.17*Math.sin(phase+s.t)))+")";circle(s.x,s.y,s.r);ctx.fill()}
  ctx.restore();
  ctx.save();ctx.translate(width/2,height/2);ctx.scale(scale,scale);ctx.translate(-CX,-CY);
  glow(CX,CY,245,"#9773e9",.12);
  for(const n of nodes.filter(n=>n.type==="language"))ellipse(CX,CY,n.orbit,n.orbit*.68,rgba(n.color,n.id===selected?.65:.20));
  if(nodes.some(n=>n.type==="contributor")){ctx.setLineDash([3,10]);ellipse(CX,CY,365,263,"#9195c344");ctx.setLineDash([])}
  hits=[];
  const ordered=[...nodes.filter(n=>n.type==="contributor"),...nodes.filter(n=>n.type==="language"),...nodes.filter(n=>n.type==="repo")];
  for(const n of ordered){
   const p=position(n),r=n.radius,active=n.id===selected||n.id===hovered;
   if(n.type==="contributor"){
    glow(p.x,p.y,r*3,n.color,.6);ctx.fillStyle=n.color;ctx.beginPath();
    for(let i=0;i<8;i++){const a=-Math.PI/2+i*Math.PI/4,rr=i%2===0?r*1.7:r*.56;const x=p.x+Math.cos(a)*rr,y=p.y+Math.sin(a)*rr;i===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}
    ctx.closePath();ctx.fill();
    if(active){ellipse(p.x,p.y,r+9,r+9,"#e4dcffb0");label(n.name,p.x,p.y+r+10,n.color,12)}
   }else{
    glow(p.x,p.y,r*(n.type==="repo"?3.5:2),n.color,n.type==="repo"?.65:.38);
    const g=ctx.createRadialGradient(p.x-r*.38,p.y-r*.4,r*.06,p.x,p.y,r);
    g.addColorStop(0,"#fff5e2");g.addColorStop(.32,n.color);g.addColorStop(1,n.type==="repo"?"#ad551c":"#171e36");
    ctx.fillStyle=g;circle(p.x,p.y,r);ctx.fill();ctx.strokeStyle=rgba(n.color,.82);ctx.lineWidth=1;ctx.stroke();
    if(n.type==="repo"){ellipse(p.x,p.y,r+8,r+8,"#ffc46d48");label("REPOSITORY",p.x,p.y+r+13,"#ffd99a",11)}
    else if(width>480||active){label(n.name,p.x,p.y+r+8,n.color,12);if(active)label(pct(n.share),p.x,p.y+r+24,"#f5f5ff",11)}
    if(active){ctx.setLineDash([3,4]);ellipse(p.x,p.y,r+5,r+5,n.color);ctx.setLineDash([])}
   }
   hits.push({id:n.id,x:width/2+(p.x-CX)*scale,y:height/2+(p.y-CY)*scale,r:Math.max(12,(r+6)*scale)});
  }
  ctx.restore();
 }
 requestAnimationFrame(draw);
}

function hit(event){const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;return [...hits].reverse().find(h=>Math.hypot(h.x-x,h.y-y)<=h.r)}
function updateControls(){
 $("pause").textContent=paused?"▶ Play":"Ⅱ Pause";$("pause").setAttribute("aria-pressed",String(paused));$("pause").title=paused?"Resume orbital motion":"Pause orbital motion";
 $("zoomOut").disabled=zoom<=.75;$("zoomIn").disabled=zoom>=1.8;
}
canvas.addEventListener("click",e=>{const h=hit(e);if(h)selectNode(h.id)});
canvas.addEventListener("pointermove",e=>{hovered=hit(e)?.id||null;canvas.style.cursor=hovered?"pointer":"default"});
canvas.addEventListener("pointerleave",()=>{hovered=null;canvas.style.cursor="default"});
$("pause").addEventListener("click",()=>{paused=!paused;updateControls()});
$("zoomIn").addEventListener("click",()=>{zoom=Math.min(1.8,zoom+.15);updateControls()});
$("zoomOut").addEventListener("click",()=>{zoom=Math.max(.75,zoom-.15);updateControls()});
$("reset").addEventListener("click",()=>{zoom=1;phase=0;selectNode("sun");updateControls()});
$("repoForm").addEventListener("submit",e=>{e.preventDefault();loadRepo($("repoInput").value)});
document.querySelectorAll("[data-repo]").forEach(b=>b.addEventListener("click",()=>loadRepo(b.dataset.repo)));
$("demo").addEventListener("click",loadDemo);
new ResizeObserver(resize).observe($("scene"));window.addEventListener("resize",resize);resize();loadDemo();requestAnimationFrame(draw);
