'use client';
import {useState} from 'react';
import Link from 'next/link';
import {sb} from '@/lib/supabase';
import {inr} from '@/lib/util';
import {useLoad} from '@/components/ui';
const IC={wal:"M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H3zM3 7l12-3v3M17 14h2",warn:"M12 3l10 18H2zM12 10v5M12 18v.01",usr:"M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0M4 21a8 8 0 0 1 16 0",bag:"M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0",cr:"M3 6h18v12H3zM3 10h18M7 15h3"};
const Ico=({k})=><svg className="i" viewBox="0 0 24 24"><path d={IC[k]}/></svg>;
const Spark=({v,c,k})=>{const a=Math.min(...v),b=Math.max(...v),P=v.map((y,i)=>[i*100/(v.length-1),46-(y-a)/((b-a)||1)*42]);let d="M"+P[0];for(let i=1;i<P.length;i++){const m=(P[i-1][0]+P[i][0])/2;d+=`C${m},${P[i-1][1]} ${m},${P[i][1]} ${P[i][0]},${P[i][1]}`}
 return <svg className="sp" viewBox="0 0 100 50" preserveAspectRatio="none"><defs><linearGradient id={'s'+k} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".28"/><stop offset="1" stopColor={c} stopOpacity="0"/></linearGradient></defs><path d={d+"L100,50L0,50Z"} fill={`url(#s${k})`}/><path d={d} fill="none" stroke={c} strokeWidth="1.6" vectorEffect="non-scaling-stroke"/></svg>};
const pct=(a,b)=>b?Math.round((a-b)/b*100):null;
const Chip=({p,txt})=>p==null&&!txt?null:<span className={'ch'+(p<0?' d':'')}>{txt||((p>=0?'↑ ':'↓ ')+Math.abs(p)+'%')}</span>;
const Kp=({c,t,i,v,chip,cap,sp,col,k})=><div className={'card kp '+c}><div className="kh"><span className="ic"><Ico k={i}/></span>{t}</div><div className="kv">{v}</div><div className="cp">{chip}{cap}</div><Spark v={sp} c={col} k={k}/></div>;
const SC={paid:['Completed','#1fa463'],pending:['Pending','#f2b01e'],failed:['Failed','#e5484d'],cancelled:['Cancelled','#e5484d']};
const tm=d=>{d=new Date(d);return `${d.getDate()} ${d.toLocaleDateString('en-IN',{month:'short'})},${String(d.getFullYear()).slice(2)} ${d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'})}`};
export default function Overview(){
 const [q,setQ]=useState(''),[ft,setFt]=useState('All');
 const [d]=useLoad(async()=>{
  const s=sb(),n=new Date(),from=new Date(n.getFullYear(),n.getMonth()-6,1).toISOString();
  const [m,ms,o,ro]=await Promise.all([s.from('member_overview').select('id,name,plan_price,state,days_left,created_at'),s.from('memberships').select('member_id,start_date,end_date'),
   s.from('orders').select('type,amount,created_at').eq('status','paid').gte('created_at',from),
   s.from('orders').select('id,type,amount,status,created_at,plans(name),profiles(name),order_items(qty,products(name))').order('created_at',{ascending:false}).limit(40)]);
  return{m:m.data||[],ms:ms.data||[],o:o.data||[],ro:ro.data||[]};
 });
 if(!d)return <p className="mu" style={{padding:30}}>Loading…</p>;
 const now=new Date(),y=now.getFullYear(),mo=now.getMonth();
 const B=Array.from({length:7},(_,k)=>new Date(y,mo-(6-k),1)),MN=B.map(b=>b.toLocaleDateString('en-IN',{month:'short'}));
 const inM=(o,b)=>{const c=new Date(o.created_at);return c.getFullYear()==b.getFullYear()&&c.getMonth()==b.getMonth()};
 const MR=B.map(b=>d.o.filter(o=>o.type=='membership'&&inM(o,b)).reduce((a,o)=>a+o.amount,0)),SR=B.map(b=>d.o.filter(o=>o.type=='supplement'&&inM(o,b)).reduce((a,o)=>a+o.amount,0));
 const rev=MR[6]+SR[6],revP=MR[5]+SR[5];
 const day=i=>{const x=new Date(y,mo,now.getDate()-(13-i));return x};
 const dsum=(t)=>Array.from({length:14},(_,i)=>{const x=day(i);return d.o.filter(o=>(!t||o.type==t)&&new Date(o.created_at).toDateString()==x.toDateString()).reduce((a,o)=>a+o.amount,0)});
 const byM={};d.ms.forEach(r=>(byM[r.member_id]=byM[r.member_id]||[]).push(r));
 const dayS=i=>{const x=day(i),iso=new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);return iso};
 const actS=Array.from({length:14},(_,i)=>{const t=dayS(i);return Object.values(byM).filter(a=>a.some(r=>r.start_date<=t&&r.end_date>=t)).length});
 const odS=Array.from({length:14},(_,i)=>{const x=day(i),lim=new Date(+x-5*864e5),t=new Date(lim-lim.getTimezoneOffset()*6e4).toISOString().slice(0,10),tt=dayS(i);return Object.values(byM).filter(a=>{const e=a.filter(r=>r.start_date<=tt).map(r=>r.end_date).sort().pop();return e&&e<=t}).length});
 const od=d.m.filter(m=>m.days_left!=null&&m.days_left<=-5).sort((a,b)=>a.days_left-b.days_left),act=d.m.filter(m=>m.state=='active'||m.state=='exp').length;
 const dues=d.m.filter(m=>m.state=='ended'||m.state=='exp').reduce((a,m)=>a+(m.plan_price||0),0);
 const newM=d.m.filter(m=>{const c=new Date(m.created_at);return c.getFullYear()==y&&c.getMonth()==mo}).length;
 const mx=Math.max(...MR.map((v,i)=>v+SR[i]),1),step=Math.pow(10,Math.floor(Math.log10(mx)))/2,MAXV=Math.ceil(mx/(step*5))*step*5||1,ticks=[1,.8,.6,.4,.2,0].map(f=>Math.round(MAXV*f/1000));
 const bw=36,x0=54,spc=(520-x0)/7;
 const item=o=>o.type=='membership'?(o.plans?.name||'Plan')+' Plan':(o.order_items||[]).map(i=>i.products?.name).filter(Boolean).join(', ')||'Supplement';
 const L=d.ro.filter(o=>(ft=='All'||o.type==ft.toLowerCase())&&(item(o)+(o.profiles?.name||'')).toLowerCase().includes(q.toLowerCase())).slice(0,12);
 const cyc=()=>setFt({All:'Membership',Membership:'Supplement',Supplement:'All'}[ft]);
 const cl=["#c9825b","#5b7fa6","#4f9a7a","#a66fa6"],AC={membership:'#3b82f6',supplement:'#f59e0b'};
 return <div className="pgc"><h1>Welcome to SM Fitness</h1>
 <div className="g"><Kp c="k1" t="Revenue" i="wal" v={inr(rev)} chip={<Chip p={pct(rev,revP)}/>} cap="This month" sp={dsum()} col="#1fa463" k={1}/>
 <Kp c="k2" t="Overdue Members" i="warn" v={od.length} chip={<Chip p={1} txt={inr(od.reduce((a,m)=>a+(m.plan_price||0),0))+' due'}/>} cap="5+ days" sp={odS} col="#e5484d" k={2}/>
 <div className="card inc"><h3>Total Income</h3><div className="sb">Sum of all successful memberships and supplement sales</div><div className="lr"><span>Memberships and Supplements</span><div><span><i style={{background:'var(--gr)'}}/>Memberships</span><span><i style={{background:'var(--gr2)'}}/>Supplements</span></div></div>
 <svg className="cv" viewBox="0 0 520 262">{ticks.map((v,i)=><text key={i} x="0" y={19+i*44} className="ax">{String(v).padStart(2,'0')}k</text>)}{MR.map((a,i)=>{const x=x0+i*spc+(spc-bw)/2,h=a/MAXV*220,g=SR[i]/MAXV*220;return <g key={i}><rect x={x} y={236-h} width={bw} height={h} rx="18" fill="var(--gr)"/>{g>0&&<rect x={x} y={231-h-g} width={bw} height={g} rx="18" fill="var(--gr2)"/>}<text x={x+bw/2} y="258" textAnchor="middle" className="ax">{MN[i]}</text></g>})}</svg></div>
 <Kp c="k3" t="Active Members" i="usr" v={act} chip={<Chip p={1} txt={'+'+newM}/>} cap="New this month" sp={actS} col="#1fa463" k={3}/>
 <Kp c="k4" t="Supplement Sales" i="bag" v={inr(SR[6])} chip={<Chip p={pct(SR[6],SR[5])}/>} cap="This month" sp={dsum('supplement')} col="#1fa463" k={4}/></div>
 <div className="b"><div className="card ac"><div className="kh"><span className="ic"><Ico k="cr"/></span><div>Pending Renewals<div className="sb" style={{fontWeight:400}}>Expired or ending this week</div></div></div>
 <div className="big">{inr(dues)}<small>.00</small></div>
 <div className="in"><div className="r"><div><b>Members to Remind</b><div className="sb">Expired 5 or more days</div></div><Link className="go" href="/defaulters" aria-label="Open defaulters"><svg className="i" viewBox="0 0 24 24"><path d="M7 17L17 7M8 7h9v9"/></svg></Link></div>
 <div className="avs">{od.slice(0,4).map((m,i)=><i key={m.id} style={{background:cl[i]}}>{m.name.split(' ').map(x=>x[0]).join('').slice(0,2)}</i>)}<i style={{background:'var(--act)',color:'var(--actt)'}}>+{Math.max(od.length-4,0)}</i></div></div></div>
 <div className="card rc"><div className="rh"><h3>Recent Activity</h3><div><label className="sx"><svg className="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" placeholder="Search" value={q} onChange={e=>setQ(e.target.value)}/></label><button className="fb" onClick={cyc}><svg className="i" viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filters{ft=='All'?'':': '+ft}</button></div></div>
 <div className="tb"><table><thead><tr>{['Order ID','Member','Activity','Price','Status','Date'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{L.map(o=><tr key={o.id}><td>INV_{o.id.slice(0,6).toUpperCase()}</td><td>{o.profiles?.name}</td><td><span className="ac2"><i style={{background:AC[o.type]}}/>{item(o)}</span></td><td>{inr(o.amount)}</td><td><span className="st"><i style={{background:SC[o.status]?.[1]}}/>{SC[o.status]?.[0]||o.status}</span></td><td className="mu">{tm(o.created_at)}</td></tr>)}{!L.length&&<tr><td colSpan="6" className="mu">No orders match. Clear the search.</td></tr>}</tbody></table></div></div></div></div>;
}
