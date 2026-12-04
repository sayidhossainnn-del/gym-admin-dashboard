'use client';
import {useState} from 'react';
import {sb} from '@/lib/supabase';
import {fd,fill,inr} from '@/lib/util';
import {sendWA} from '@/lib/wa';
import {gymReminderFooter} from '@/lib/gym-settings';
import {Page,useLoad,useToast} from '@/components/ui';
import WAResult from '@/components/WAResult';
export default function Defaulters(){
 const toast=useToast(),[sel,setSel]=useState(new Set()),[tk,setTk]=useState('renewal'),[res,setRes]=useState(null),[b,setB]=useState(false);
 const [d]=useLoad(async()=>{const s=sb();const [m,t]=await Promise.all([s.from('member_overview').select('*').lt('days_left',-4).order('days_left'),s.from('message_templates').select('*')]);return{m:m.data||[],t:t.data||[]}});
 if(!d)return <p className="mu" style={{padding:30}}>Loading…</p>;
 const tg=id=>{const n=new Set(sel);n.has(id)?n.delete(id):n.add(id);setSel(n)},all=sel.size==d.m.length&&d.m.length>0;
 const send=async()=>{const t=d.t.find(x=>x.key==tk);const L=d.m.filter(m=>sel.has(m.id)&&m.whatsapp_opt_in!==false);if(!L.length)return toast('No opted-in members selected');setB(true);try{const footer=await gymReminderFooter();setRes(await sendWA(L.map(m=>({member_id:m.id,phone:m.phone,name:m.name,template:tk,body:fill(t.body,m)+footer}))));setSel(new Set())}catch(e){toast(e.message)}setB(false)};
 return <Page title="Defaulters" sub="Expired 5 or more days ago">
 <div className="card"><div className="row"><select value={tk} onChange={e=>setTk(e.target.value)} aria-label="Template">{d.t.map(t=><option key={t.key} value={t.key}>{t.title}</option>)}</select><button className="btn" disabled={!sel.size||b} onClick={send}>Send WhatsApp reminder ({sel.size})</button><span className="mu">{d.m.length} defaulters · {inr(d.m.reduce((a,m)=>a+(m.plan_price||0),0))} due</span></div>
 <table><thead><tr><th><input type="checkbox" className="cb" checked={all} onChange={()=>setSel(all?new Set():new Set(d.m.map(m=>m.id)))} aria-label="Select all"/></th>{['Member','Phone','Plan','Expired on','Overdue','Due'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{d.m.map(m=><tr key={m.id}><td><input type="checkbox" className="cb" checked={sel.has(m.id)} onChange={()=>tg(m.id)} aria-label={'Select '+m.name}/></td><td>{m.name}</td><td>{m.phone}</td><td>{m.plan_name}</td><td>{fd(m.end_date)}</td><td style={{color:'#e5484d',fontWeight:600}}>{-m.days_left} days</td><td>{inr(m.plan_price)}</td></tr>)}</tbody></table>
 {!d.m.length&&<p className="mu" style={{padding:12}}>No defaulters. 🎉</p>}</div>
 {res&&<WAResult res={res} onClose={()=>setRes(null)}/>}</Page>;
}
