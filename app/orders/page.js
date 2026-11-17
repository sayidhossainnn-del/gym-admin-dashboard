'use client';
import {useState} from 'react';
import {sb} from '@/lib/supabase';
import {fd,inr} from '@/lib/util';
import {Modal,Page,useLoad,useToast} from '@/components/ui';
function Sale({d,onClose,onDone}){
 const toast=useToast(),[f,setF]=useState({m:d.m[0]?.id||'',p:d.p[0]?.id||'',q:1}),pr=d.p.find(x=>x.id==f.p);
 const go=async e=>{e.preventDefault();const s=sb(),amt=pr.price*f.q;
  const {data:o,error}=await s.from('orders').insert({member_id:f.m,type:'supplement',amount:amt,status:'pending'}).select().single();if(error)return toast(error.message);
  const a=await s.from('order_items').insert({order_id:o.id,product_id:pr.id,qty:+f.q,price:pr.price});if(a.error)return toast(a.error.message);
  const c=await s.rpc('admin_complete_order',{p_order:o.id,p_ref:'counter-'+Date.now()});
  if(c.error){await s.from('orders').update({status:'failed'}).eq('id',o.id);return toast(c.error.message)}toast('Sale recorded');onDone()};
 return <Modal title="Record counter sale" onClose={onClose}><form className="fg" onSubmit={go}>
 <label className="f1">Member<select value={f.m} onChange={e=>setF({...f,m:e.target.value})}>{d.m.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
 <label>Supplement<select value={f.p} onChange={e=>setF({...f,p:e.target.value})}>{d.p.map(p=><option key={p.id} value={p.id}>{p.name} · {inr(p.price)} · stock {p.stock}</option>)}</select></label><label>Qty<input type="number" min="1" value={f.q} onChange={e=>setF({...f,q:e.target.value})}/></label>
 <div className="acts f1"><span className="mu" style={{marginRight:'auto'}}>Total {inr((pr?.price||0)*f.q)}</span><button type="button" className="btn g" onClick={onClose}>Cancel</button><button className="btn">Record paid sale</button></div></form></Modal>;
}
export default function Orders(){
 const toast=useToast(),[tf,setTf]=useState('all'),[sf,setSf]=useState('all'),[add,setAdd]=useState(false);
 const [d,run]=useLoad(async()=>{const s=sb();const [o,m,p]=await Promise.all([s.from('orders').select('*,profiles(name),plans(name),order_items(qty,products(name))').order('created_at',{ascending:false}).limit(300),s.from('profiles').select('id,name').eq('role','member').order('name'),s.from('products').select('*').order('name')]);return{o:o.data||[],m:m.data||[],p:p.data||[]}});
 if(!d)return <p className="mu" style={{padding:30}}>Loading…</p>;
 const L=d.o.filter(o=>(tf=='all'||o.type==tf)&&(sf=='all'||o.status==sf));
 const pay=async o=>{const {error}=await sb().rpc('admin_complete_order',{p_order:o.id,p_ref:'manual-'+Date.now()});toast(error?error.message:'Marked paid');run()};
 const cancel=async o=>{const {error}=await sb().from('orders').update({status:'cancelled'}).eq('id',o.id);toast(error?error.message:'Cancelled');run()};
 const item=o=>o.type=='membership'?(o.plans?.name||'Plan')+' Plan':(o.order_items||[]).map(i=>`${i.products?.name} ×${i.qty}`).join(', ')||'Supplement';
 return <Page title="Orders" sub={`${L.length} orders · ${inr(L.filter(o=>o.status=='paid').reduce((a,o)=>a+o.amount,0))} paid`} right={<button className="btn" onClick={()=>setAdd(true)}>+ Counter sale</button>}>
 <div className="card"><div className="row"><select value={tf} onChange={e=>setTf(e.target.value)} aria-label="Type"><option value="all">All types</option><option value="membership">Membership</option><option value="supplement">Supplement</option></select><select value={sf} onChange={e=>setSf(e.target.value)} aria-label="Status"><option value="all">All statuses</option><option>paid</option><option>pending</option><option>failed</option><option>cancelled</option></select></div>
 <table><thead><tr>{['Member','Type','Item','Date','Amount','Status',''].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{L.map(o=><tr key={o.id}><td>{o.profiles?.name}</td><td>{o.type}</td><td>{item(o)}</td><td>{fd(o.created_at)}</td><td>{inr(o.amount)}</td><td>{o.status}</td><td>{o.status=='pending'&&<><button className="btn s" onClick={()=>pay(o)}>Mark paid</button> <button className="btn g s" onClick={()=>cancel(o)}>Cancel</button></>}</td></tr>)}</tbody></table>{!L.length&&<p className="mu" style={{padding:12}}>No orders.</p>}</div>
 {add&&<Sale d={d} onClose={()=>setAdd(false)} onDone={()=>{setAdd(false);run()}}/>}</Page>;
}
