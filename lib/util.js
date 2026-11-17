export const inr=n=>"₹"+Math.round(n||0).toLocaleString("en-IN");
export const fd=d=>d?new Date(d.length==10?d+"T00:00:00":d).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"2-digit"}):"–";
export const ft=d=>new Date(d).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
export const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
export const ST={active:"#1fa463",exp:"#f2b01e",ended:"#e5484d",none:"#8a8a92"};
export const SL={active:"Active",exp:"Expiring",ended:"Expired",none:"No plan"};
export const digits=p=>(p||"").replace(/\D/g,"").replace(/^0+/,"").replace(/^(\d{10})$/,"91$1");
export const fill=(t,m)=>t.replace(/\{name\}/g,(m.name||"").split(" ")[0]).replace(/\{plan\}/g,m.plan_name||"").replace(/\{end_date\}/g,fd(m.end_date));
export const csv=(name,rows)=>{if(!rows.length)return;const k=Object.keys(rows[0]),q=v=>`"${String(v??"").replace(/"/g,'""')}"`;const t=[k.join(","),...rows.map(r=>k.map(x=>q(r[x])).join(","))].join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/csv"}));a.download=name+".csv";a.click()};
