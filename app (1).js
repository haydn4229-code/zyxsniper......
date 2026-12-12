const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const term=$("#term");
const LISTS={
brands:"nike adidas puma reebok gucci prada rolex apple google amazon netflix spotify tesla ferrari lamborghini porsche bugatti samsung sony nintendo xbox playstation twitch discord reddit tiktok snapchat youtube twitter instagram paypal stripe shopify uber lyft airbnb adobe oracle intel nvidia amd razer logitech corsair asus lenovo dell canon nikon fender gibson yamaha lego pepsi cocacola fanta sprite redbull monster starbucks mcdonalds subway nandos supreme palace stussy carhartt levis converse vans timberland dior chanel hermes versace fendi balenciaga burberry cartier tiffany omega seiko casio gopro dyson bose beats sonos fitbit garmin".split(" "),
companies:"microsoft meta alphabet ibm cisco salesforce atlassian slack zoom dropbox cloudflare github gitlab docker vercel netlify heroku digitalocean linode vultr hetzner twilio okta datadog snowflake palantir square coinbase binance kraken robinhood revolut monzo wise klarna openai anthropic deepmind mistral cohere huggingface unity unreal valve riot blizzard activision ubisoft bungie epic roblox mojang supercell zynga rovio jagex rockstar bethesda capcom sega konami bandai".split(" "),
words:"ephemeral sonder petrichor limerence eunoia solitude serendipity halcyon mellifluous ineffable nefarious ethereal luminous umbra penumbra quixotic zephyr obsidian vestige liminal aurora elysian cascade phantom wraith specter revenant enigma paradox cipher nexus vortex zenith nadir apex eclipse onyx cobalt crimson indigo vermilion tundra savanna fjord glacier meteor quasar pulsar nebula cosmos astral lunar solar void abyss oblivion requiem ember cinder ashen frost blight rune sigil glyph relic arcane occult mystic oracle sage druid warden sentinel marauder reaver vanguard bastion citadel bulwark".split(" ")};
const AL="abcdefghijklmnopqrstuvwxyz",AD=AL+"0123456789";
let running=false,proxies=[],pi=0,seen=new Set(),stats={c:0,a:0,e:0},t0=0;

function log(t,c=""){const d=document.createElement("div");d.className=c;d.textContent=t;term.appendChild(d);
 while(term.children.length>1500)term.firstChild.remove();term.scrollTop=term.scrollHeight}
function upd(){const s=(Date.now()-t0)/1000||1;$("#stats").textContent=
 `checked: ${stats.c} | available: ${stats.a} | errors: ${stats.e} | ${(stats.c/s).toFixed(1)}/s | proxies: ${proxies.length}`}

// ---- generators (lazy, so 5L doesn't eat memory)
function* randStr(n,al){while(true){let s="";for(let i=0;i<n;i++)s+=al[Math.random()*al.length|0];yield s}}
function* seqStr(n,al){const idx=Array(n).fill(0);while(true){yield idx.map(i=>al[i]).join("");
 let p=n-1;while(p>=0&&++idx[p]===al.length){idx[p]=0;p--}if(p<0)return}}
function* arr(a,shuf){a=[...a];if(shuf)for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}yield*a}
function* build(){
 const sel=$$(".lst:checked").map(x=>x.value),shuf=$("#shuffle").checked,al=$("#digits").checked?AD:AL;
 const gens=[];
 for(const s of sel){
  if(s[0]==="l"){const n=+s[1];gens.push(shuf?randStr(n,al):seqStr(n,al))}
  else if(s==="custom")gens.push(arr($("#customList").value.split("\n").map(x=>x.trim().toLowerCase()).filter(Boolean),shuf));
  else gens.push(arr(LISTS[s],shuf));
 }
 let i=0;while(gens.length){const g=gens[i%gens.length],r=g.next();if(r.done)gens.splice(i%gens.length,1);else{yield r.value;i++}}
}

// ---- networking with proxy rotation
function nextProxy(){if(!proxies.length)return null;pi=(pi+1)%proxies.length;return proxies[pi]}
async function req(url,opt={}){
 const p=nextProxy();
 const target=p?p.replace("{url}",encodeURIComponent(url)):url;
 try{return await fetch(target,opt)}
 catch(e){if(p){proxies=proxies.filter(x=>x!==p);log(`[PROXY DROPPED] ${p.slice(0,50)}`,"err")}throw e}
}
async function checkInvite(name){
 if(!/^[a-z0-9-]{2,32}$/.test(name))return"skip";
 const r=await req(`https://discord.com/api/v9/invites/${name}`);
 if(r.status===429){let w=2000;try{w=((await r.json()).retry_after||2)*1000}catch{}
  log(`[RATE LIMIT] sleeping ${(w/1000).toFixed(1)}s (rotating proxy)`,"err");await sleep(w);return"retry"}
 if(r.status===404)return"available";
 if(r.status===200)return"taken";
 throw new Error("HTTP "+r.status)
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function hook(content){
 const w=$("#webhook").value.trim();if(!w)return false;
 try{await fetch(w,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({content})});return true}
 catch{log("[WEBHOOK FAILED]","err");return true}
}

async function worker(gen,mode){
 while(running){
  const n=gen.next();if(n.done)return;
  const name=n.value;if(seen.has(name))continue;seen.add(name);
  let res;
  try{
   do{res=await checkInvite(name)}while(res==="retry"&&running)
  }catch(e){stats.e++;log(`[ERROR] ${name} (${e.message})`,"err");upd();await sleep(500);continue}
  if(res==="skip")continue;
  stats.c++;
  if(res==="available"){
   stats.a++;const line=`discord.gg/${name}`;
   const sent=await hook(`✅ **AVAILABLE** — ${line}`);
   if(!sent)log(`[AVAILABLE] ${line}`,"ok");else log(`[AVAILABLE] ${line} (sent to webhook)`,"ok");
  }else if($("#verbose")?.checked)log(`[TAKEN] ${name}`,"no");
  else if(stats.c%25===0)log(`[TAKEN] ${name} …`,"no");
  upd();await sleep(+$("#delay").value||0);
 }
}

async function start(){
 if(running)return;
 const mode=document.querySelector("input[name=mode]:checked").value;
 if(!$$(".lst:checked").length){log("[!] select at least one list","err");return}
 if(mode==="username"){
  const max=Math.max(1,+$("#delay").dataset.max||200);window.cands=[];
  running=true;const g=build();
  log("[*] username mode: generating candidates (check them manually in Discord settings)","inf");
  while(running&&window.cands.length<max){
   const n=g.next();if(n.done)break;const u=n.value;
   if(!/^[a-z0-9_.]{2,32}$/.test(u)||u.includes(".."))continue;
   window.cands.push(u);log(`[CANDIDATE] ${u}`,"ok");
  }
  running=false;log(`[*] ${window.cands.length} candidates ready - press "copy candidates"`,"inf");return}
 proxies=$("#proxies").value.split("\n").map(x=>x.trim()).filter(Boolean);
 running=true;seen.clear();stats={c:0,a:0,e:0};t0=Date.now();
 log(`[*] started | mode=${mode} | proxies=${proxies.length||"none (direct)"} | webhook=${$("#webhook").value?"on":"off"}`,"inf");
 const gen=build(),n=Math.max(1,+$("#conc").value||1);
 await Promise.all(Array.from({length:n},()=>worker(gen,mode)));
 if(running)log("[*] list exhausted","inf");running=false;log("[*] stopped","inf");upd();
}
$("#start").onclick=start;
$("#stop").onclick=()=>{running=false};
$("#copyCand").onclick=()=>{navigator.clipboard.writeText((window.cands||[]).join("\n"));log("[*] copied "+(window.cands||[]).length+" candidates","inf")};
$("#clear").onclick=()=>{term.innerHTML=""};
$("#cfg").onclick=()=>{const s=$("#settings");s.style.display=s.style.display==="none"?"block":"none"};
$$(".lst").forEach(x=>x.onchange=()=>{$("#customList").style.display=$(".lst[value=custom]").checked?"block":"none"});
$("#saveCfg").onclick=()=>{try{localStorage.setItem("zyx",JSON.stringify({w:$("#webhook").value,p:$("#proxies").value,d:$("#delay").value,c:$("#conc").value}))}catch{}log("[*] settings saved","inf")};
$("#loadProxies").onclick=async()=>{const u=$("#proxyUrl").value.trim();if(!u)return;
 try{const t=await (await fetch(u)).text();$("#proxies").value=t.trim();log(`[*] loaded ${t.trim().split("\n").length} proxies`,"inf")}catch{log("[!] failed to load proxy list (CORS?)","err")}};
try{const s=JSON.parse(localStorage.getItem("zyx")||"null");if(s){$("#webhook").value=s.w;$("#proxies").value=s.p;$("#delay").value=s.d;$("#conc").value=s.c}}catch{}
log("zyx-gen v1.0 ready. pick lists, hit START.","inf");
log("tip: open this file locally (double-click). If direct requests are blocked by CORS, add a relay under settings.","no");
