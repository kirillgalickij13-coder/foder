const KEY = "driveFund_v1";
const defaults = { goalName:"Chevrolet Cruze", subtitle:"Путь к собственной машине начинается здесь", target:500000, transactions:[], monthlyPlan:10000 };
let data = loadData();
const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("ru-RU",{maximumFractionDigits:0}).format(n) + " ₽";
const dateText = value => new Date(value+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"short",year:"numeric"});
function loadData(){try{return {...defaults,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return {...defaults}}}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render()}
function total(){return data.transactions.reduce((sum,t)=>sum+t.amount,0)}
function render(){
  const saved=total(), remaining=Math.max(0,data.target-saved), pct=Math.min(100,data.target>0?saved/data.target*100:0);
  $("goalName").textContent=data.goalName; $("goalSubtitle").textContent=data.subtitle||"Твоя следующая большая цель";
  $("savedAmount").textContent=money(saved); $("targetAmount").textContent=money(data.target);
  $("progressFill").style.width=pct+"%"; $("progressPercent").textContent=Math.floor(pct)+"% выполнено";
  $("remainingAmount").textContent=remaining?`Осталось ${money(remaining)}`:"Цель достигнута! 🎉";
  const now=new Date(), month=now.getMonth(), year=now.getFullYear();
  const monthly=data.transactions.filter(t=>{const d=new Date(t.date+"T12:00:00");return d.getMonth()===month&&d.getFullYear()===year}).reduce((s,t)=>s+t.amount,0);
  $("monthTotal").textContent="+"+money(monthly);
  const monthsActive=new Set(data.transactions.map(t=>t.date.slice(0,7))).size;
  const avg=monthsActive?Math.round(saved/monthsActive):0; $("averageValue").textContent=money(avg);
  $("etaValue").textContent=saved>=data.target?"Готово":avg>0?`${Math.ceil(remaining/avg)} мес.`:"—";
  $("etaNote").textContent=avg>0?"По среднему темпу пополнений":"Добавь пополнение для прогноза";
  const plan=Math.max(1,Number(data.monthlyPlan)||1); $("monthlyPlan").value=data.monthlyPlan;
  $("planEta").textContent=saved>=data.target?"Уже достигнута":`${Math.ceil(remaining/plan)} мес.`;
  const milestones=[10000,25000,50000,100000,Math.round(data.target*.25),Math.round(data.target*.5),Math.round(data.target*.75),data.target].filter((v,i,a)=>v>saved&&v>0&&a.indexOf(v)===i).sort((a,b)=>a-b);
  const next=milestones[0]||data.target, prev=milestones.length?Math.max(0,...[0,10000,25000,50000,100000,Math.round(data.target*.25),Math.round(data.target*.5),Math.round(data.target*.75)].filter(v=>v<next&&v<saved)):data.target;
  $("nextMilestone").textContent=saved>=data.target?"Машина твоя!":`Рубеж: ${money(next)}`;
  $("milestoneText").textContent=saved>=data.target?"Ты достиг своей цели. Поздравляем!":`Ещё ${money(next-saved)} до следующей отметки.`;
  $("milestoneFill").style.width=Math.min(100,Math.max(0,(saved-prev)/(next-prev||1)*100))+"%";
  const list=$("transactions"); list.innerHTML="";
  const sorted=[...data.transactions].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
  if(!sorted.length){list.innerHTML='<div class="empty-state"><span>＋</span><strong>Пока нет операций</strong><p>Добавь первое пополнение — и здесь появится история твоего пути.</p></div>'}
  sorted.slice(0,30).forEach(t=>{
    const row=document.createElement("div");row.className="transaction";
    const icon=document.createElement("div");icon.className="transaction-icon";icon.textContent="↗";
    const info=document.createElement("div");info.className="transaction-info";
    const title=document.createElement("strong");title.textContent=t.note||"Пополнение копилки";
    const date=document.createElement("small");date.textContent=dateText(t.date);info.append(title,date);
    const amount=document.createElement("span");amount.className="transaction-amount";amount.textContent="+"+money(t.amount);
    const del=document.createElement("button");del.className="delete-tx";del.textContent="×";del.title="Удалить операцию";del.setAttribute("aria-label","Удалить операцию");
    del.addEventListener("click",()=>{if(confirm("Удалить это пополнение?")){data.transactions=data.transactions.filter(x=>x.id!==t.id);save()}});
    row.append(icon,info,amount,del);list.append(row);
  });
}
function open(dialog){dialog.showModal()}
$("addBtn").addEventListener("click",()=>{$("transactionForm").reset();$("transactionDate").value=new Date().toISOString().slice(0,10);open($("transactionDialog"))});
$("transactionForm").addEventListener("submit",e=>{e.preventDefault();const amount=Number($("transactionAmount").value);if(!Number.isFinite(amount)||amount<=0)return;data.transactions.push({id:Date.now(),amount, note:$("transactionNote").value.trim(),date:$("transactionDate").value});$("transactionDialog").close();save()});
$("editGoalBtn").addEventListener("click",()=>{$("newGoalName").value=data.goalName;$("newGoalTarget").value=data.target;$("newGoalSubtitle").value=data.subtitle;open($("goalDialog"))});
$("goalForm").addEventListener("submit",e=>{e.preventDefault();const target=Number($("newGoalTarget").value);if(!target||target<=0)return;data.goalName=$("newGoalName").value.trim()||"Моя машина";data.target=target;data.subtitle=$("newGoalSubtitle").value.trim();$("goalDialog").close();save()});
$("monthlyPlan").addEventListener("change",()=>{data.monthlyPlan=Math.max(1,Number($("monthlyPlan").value)||1);save()});
$("settingsBtn").addEventListener("click",()=>open($("settingsDialog")));
$("exportBtn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="drive-fund-backup.json";a.click();URL.revokeObjectURL(url)});
$("importBtn").addEventListener("click",()=>$("importFile").click());
$("importFile").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const parsed=JSON.parse(await file.text());if(!parsed.goalName||!Array.isArray(parsed.transactions))throw Error();data={...defaults,...parsed};save();$("settingsDialog").close();alert("Резервная копия восстановлена.")}catch{alert("Не удалось прочитать файл копии.")}e.target.value=""});
$("resetBtn").addEventListener("click",()=>{if(confirm("Точно сбросить цель и всю историю? Сначала скачай копию, если хочешь сохранить данные.")){data={...defaults,transactions:[]};save();$("settingsDialog").close()}});
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(()=>{});
render();