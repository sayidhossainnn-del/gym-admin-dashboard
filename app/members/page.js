'use client';
import {Suspense,useEffect,useState} from 'react';
import {useSearchParams,useRouter} from 'next/navigation';
import {sb} from '@/lib/supabase';
import {fd,ft,inr,today,fill} from '@/lib/util';
import {sendWA} from '@/lib/wa';
import {Modal,Page,Status,Table,useLoad,useToast} from '@/components/ui';
import WAResult from '@/components/WAResult';

function Add({plans,onClose,onDone}){
 const toast=useToast(),[f,setF]=useState({name:'',phone:'',email:'',plan:plans[0]?.id||'',start:today(),wa:true}),[b,setB]=useState(false);
 const set=k=>e=>setF({...f,[k]:e.target.type=='checkbox'?e.target.checked:e.target.value});
 const go=async e=>{e.preventDefault();setB(true);const {error}=await sb().rpc('admin_add_member',{p_name:f.name,p_phone:f.phone,p_email:f.email,p_plan:f.plan||null,p_start:f.start,p_wa:f.wa});setB(false);if(error)return toast(error.message);toast('Member added');onDone()};
 return <Modal title="Add new member" onClose={onClose}><form onSubmit={go} className="fg">
 <label>Name<input type="text" value={f.name} onChange={set('name')} required/></label><label>Phone (WhatsApp)<input type="text" value={f.phone} onChange={set('phone')} placeholder="+91 9xxxxxxxxx" required/></label>
 <label className="f1">Email (optional)<input type="email" value={f.email} onChange={set('email')}/></label>
 <label>Plan<select value={f.plan} onChange={set('plan')}><option value="">No plan yet</option>{plans.map(p=><option key={p.id} value={p.id}>{p.name} · {inr(p.price)} · {p.duration_days}d</option>)}</select></label><label>Start date<input type="date" value={f.start} onChange={set('start')}/></label>
 <label className="f1" style={{display:'flex',gap:8,alignItems:'center'}}><input type="checkbox" className="cb" checked={f.wa} onChange={set('wa')} style={{margin:0,display:'inline-block'}}/>Allow WhatsApp messages</label>
 <div className="acts f1"><button type="button" className="btn g" onClick={onClose}>Cancel</button><button className="btn" disabled={b}>Add member</button></div></form></Modal>;
}

function Detail({m,plans,tpl,onClose,onDone}){
 const toast=useToast(),[f,setF]=useState({name:m.name,phone:m.phone||'',wa:m.whatsapp_opt_in,dev:m.device_user_id||''}),[plan,setPlan]=useState(m.plan_id||plans[0]?.id),[start,setStart]=useState(today()),[res,setRes]=useState(null);
 const [h]=useLoad(async()=>{const s=sb();const [a,b,c]=await Promise.all([s.from('memberships').select('*,plans(name)').eq('member_id',m.id).order('end_date',{ascending:false}),s.from('orders').select('*').eq('member_id',m.id).order('created_at',{ascending:false}).limit(10),s.from('attendance').select('checked_in_at').eq('member_id',m.id).gte('checked_in_at',new Date(Date.now()-30*864e5).toISOString()).order('checked_in_at',{ascending:false})]);return{ms:a.data||[],os:b.data||[],at:c.data||[]}},[m.id]);
 const save=async()=>{const {error}=await sb().from('profiles').update({name:f.name,phone:f.phone,whatsapp_opt_in:f.wa,device_user_id:f.dev||null}).eq('id',m.id);toast(error?error.message:'Saved');if(!error)onDone()};
 const renew=async()=>{const {error}=await sb().rpc('admin_renew_member',{p_member:m.id,p_plan:plan,p_start:start});toast(error?error.message:'Renewed');if(!error)onDone()};
 const del=async()=>{if(!confirm('Delete '+m.name+' and all their data?'))return;const {error}=await sb().rpc('admin_delete_member',{p_member:m.id});toast(error?error.message:'Deleted');if(!error)onDone()};
 const wa=async()=>{const t=tpl.find(x=>x.key==(m.state=='ended'?'renewal':m.state=='exp'?'expiring':'offer'))||tpl[0];try{setRes(await sendWA([{member_id:m.id,phone:m.phone,name:m.name,template:t.key,body:fill(t.body,m)}]))}catch(e){toast(e.message)}};
 return <Modal title={m.name} onClose={onClose} wide>
 <div className="row"><Status s={m.state}/><span className="mu">{m.plan_name||'No plan'} · {fd(m.start_date)} → {fd(m.end_date)}{m.end_date&&` · ${m.days_left<0?-m.days_left+' days overdue':m.days_left+' days left'}`}</span></div>
 <div className="fg"><label>Name<input type="text" value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></label><label>Phone<input type="text" value={f.phone} onChange={e=>setF({...f,phone:e.target.value})}/></label>
 <label>Fingerprint device ID<input type="text" value={f.dev} onChange={e=>setF({...f,dev:e.target.value})} placeholder="ID on the machine"/></label><label style={{display:'flex',gap:8,alignItems:'center',marginTop:18}}><input type="checkbox" className="cb" checked={f.wa} onChange={e=>setF({...f,wa:e.target.checked})} style={{margin:0,display:'inline-block'}}/>WhatsApp opt-in</label></div>
 <div className="acts"><button className="btn s" onClick={save}>Save details</button><button className="btn g s" onClick={wa} disabled={!m.phone}>WhatsApp reminder</button></div>
 <h3 style={{margin:'18px 0 8px'}}>Renew / change plan</h3><div className="row"><select value={plan} onChange={e=>setPlan(e.target.value)}>{plans.map(p=><option key={p.id} value={p.id}>{p.name} · {inr(p.price)}</option>)}</select><input type="date" value={start} onChange={e=>setStart(e.target.value)}/><button className="btn s" onClick={renew}>Renew</button></div>
 {h&&<><h3 style={{margin:'18px 0 8px'}}>Membership history</h3>{h.ms.map(x=><div key={x.id} className="mu">{x.plans?.name} · {fd(x.start_date)} → {fd(x.end_date)}</div>)}
 <h3 style={{margin:'18px 0 8px'}}>Orders</h3>{h.os.map(o=><div key={o.id} className="mu">{fd(o.created_at)} · {o.type} · {inr(o.amount)} · {o.status}</div>)}
 <h3 style={{margin:'18px 0 8px'}}>Attendance (30 days): {h.at.length} visits</h3><div className="mu">{h.at.slice(0,8).map(a=>ft(a.checked_in_at)).join(' · ')||'No check-ins'}</div></>}
 <div className="acts"><button className="btn d s" onClick={del}>Delete member</button></div>
 {res&&<WAResult res={res} onClose={()=>setRes(null)}/>}</Modal>;
}

function Inner(){
 const sp=useSearchParams(),r=useRouter(),[q,setQ]=useState(sp.get('q')||''),[sf,setSf]=useState('all'),[add,setAdd]=useState(sp.get('add')=='1'),[sel,setSel]=useState(null);
 const [d,run]=useLoad(async()=>{const s=sb();const [m,p,t]=await Promise.all([s.from('member_overview').select('*').order('name'),s.from('plans').select('*').eq('is_active',true).order('price'),s.from('message_templates').select('*')]);return{m:m.data||[],p:p.data||[],t:t.data||[]}});
 useEffect(()=>{setQ(sp.get('q')||'');if(sp.get('add')=='1')setAdd(true)},[sp]);
 if(!d)return <p className="mu" style={{padding:30}}>Loading…</p>;
 const s=q.toLowerCase(),L=d.m.filter(m=>(sf=='all'||m.state==sf)&&((m.name||'').toLowerCase().includes(s)||(m.phone||'').includes(s)));
 const done=()=>{setAdd(false);setSel(null);r.replace('/members');run()};
 return <Page title="Members" sub={`${d.m.length} members`} right={<button className="btn" onClick={()=>setAdd(true)}>+ Add member</button>}>
 <div className="card"><div className="row"><input type="search" placeholder="Search name or phone" value={q} onChange={e=>setQ(e.target.value)}/><select value={sf} onChange={e=>setSf(e.target.value)} aria-label="Status"><option value="all">All statuses</option><option value="active">Active</option><option value="exp">Expiring</option><option value="ended">Expired</option><option value="none">No plan</option></select></div>
 <table><thead><tr>{['Member','Phone','Plan','Start','End','Days left','Status'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{L.map(m=><tr key={m.id} className="cl" onClick={()=>setSel(m)}><td>{m.name}</td><td>{m.phone}</td><td>{m.plan_name||'–'}</td><td>{fd(m.start_date)}</td><td>{fd(m.end_date)}</td><td>{m.days_left==null||m.days_left<0?'–':m.days_left}</td><td><Status s={m.state}/></td></tr>)}</tbody></table>
 {!L.length&&<p className="mu" style={{padding:12}}>No members match. Clear the search or change the status.</p>}</div>
 {add&&<Add plans={d.p} onClose={()=>{setAdd(false);r.replace('/members')}} onDone={done}/>}
 {sel&&<Detail m={sel} plans={d.p} tpl={d.t} onClose={()=>setSel(null)} onDone={done}/>}</Page>;
}
export default function Members(){return <Suspense fallback={null}><Inner/></Suspense>}
