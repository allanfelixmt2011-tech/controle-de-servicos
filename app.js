// Preencha os dois valores abaixo conforme o arquivo LEIA-ME.txt.
const SUPABASE_URL = "https://dicaswxjjxigcqbmglptp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_6zWWQ6FoMrQt1iFgHX1H3w_pq-SKLoR";
const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("COLE_A_") && !SUPABASE_ANON_KEY.includes("COLE_A_");
const $ = id => document.getElementById(id);
const brl = n => Number(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
let client, currentUser, services=[];

function setView(logged){$("authView").classList.toggle("hidden",logged);$("appView").classList.toggle("hidden",!logged);$("logoutBtn").classList.toggle("hidden",!logged);}
function monthNow(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;}
function dateNow(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function selected(){return services.filter(s=>s.service_date?.slice(0,7)===$("monthFilter").value);}
function render(){
 const rows=selected(), green=rows.filter(x=>x.category==="green").reduce((a,x)=>a+Number(x.amount),0), red=rows.filter(x=>x.category==="red").reduce((a,x)=>a+Number(x.amount),0);
 $("monthTotal").textContent=brl(green+red);$("greenTotal").textContent=brl(green);$("greenCut").textContent=brl(green*.35);$("greenNet").textContent=brl(green*.65);$("redTotal").textContent=brl(red);$("redCut").textContent=brl(red*.5);$("redNet").textContent=brl(red*.5);$("netTotal").textContent=brl(green*.65+red*.5);
 const q=$("searchPlate").value.trim().toLowerCase(), shown=rows.filter(s=>(s.plate||"").toLowerCase().includes(q)||s.description.toLowerCase().includes(q));
 $("serviceCount").textContent=`${shown.length} serviço(s)`;
 $("serviceList").innerHTML=shown.length?shown.map(s=>`<article class="service"><div><div class="service-title">${escapeHtml(s.description)}</div><div class="service-meta">${escapeHtml(s.plate||"Sem placa")} · ${s.service_date.split("-").reverse().join("/")}</div><div class="service-meta">${s.category==="green"?"Alinhamento e balanceamento":"Mecânica"}</div><button class="delete" data-delete="${s.id}">Excluir</button></div><div class="service-value ${s.category}">${brl(s.amount)}</div></article>`).join(""):'<p class="muted">Nenhum serviço encontrado neste mês.</p>';
}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function loadServices(){const {data,error}=await client.from("services").select("*").order("service_date",{ascending:false}).order("created_at",{ascending:false});if(error)throw error;services=data||[];render();}
async function init(){
 $("monthFilter").value=monthNow();$("serviceDate").value=dateNow();
 if(!configured){$("setupNotice").classList.remove("hidden");$("authMessage").textContent="Configure o Supabase para ativar o acesso.";return;}
 client=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
 const {data:{session}}=await client.auth.getSession();
 if(session){currentUser=session.user;setView(true);try{await loadServices()}catch(e){$("saveMessage").textContent=e.message}}
 client.auth.onAuthStateChange(async(_event,session)=>{if(session){currentUser=session.user;setView(true);try{await loadServices()}catch(e){$("saveMessage").textContent=e.message}}else{currentUser=null;services=[];setView(false)}});
}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();if(!configured)return;const {error}=await client.auth.signInWithPassword({email:$("email").value,password:$("password").value});$("authMessage").textContent=error?error.message:"Acesso autorizado.";});
$("logoutBtn").addEventListener("click",async()=>{await client.auth.signOut();});
$("serviceForm").addEventListener("submit",async e=>{e.preventDefault();const amount=Number($("amount").value);if(!Number.isFinite(amount)||amount<=0)return;$("saveMessage").textContent="Salvando...";const payload={user_id:currentUser.id,category:$("category").value,description:$("description").value.trim(),plate:$("plate").value.trim().toUpperCase()||null,amount,service_date:$("serviceDate").value};const {error}=await client.from("services").insert(payload);if(error){$("saveMessage").textContent="Não foi possível salvar: "+error.message;return;}$("saveMessage").textContent="Serviço salvo com sucesso."; $("description").value="";$("plate").value="";$("amount").value="";$("monthFilter").value=payload.service_date.slice(0,7);await loadServices();});
$("monthFilter").addEventListener("change",render);$("searchPlate").addEventListener("input",render);
$("serviceList").addEventListener("click",async e=>{const id=e.target.dataset.delete;if(!id)return;if(!confirm("Excluir este lançamento?"))return;const {error}=await client.from("services").delete().eq("id",id);if(error){alert(error.message);return;}await loadServices();});
init();