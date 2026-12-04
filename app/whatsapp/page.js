'use client';
import {useState} from 'react';
import {sb} from '@/lib/supabase';
import {fill,ft} from '@/lib/util';
import {sendWA} from '@/lib/wa';
import {gymReminderFooter} from '@/lib/gym-settings';
import {Page,useLoad,useToast} from '@/components/ui';
import WAResult from '@/components/WAResult';
const SEG=[['active','Active members'],['exp','Expiring in 7 days'],['ended','Expired members'],['all','All opted-in members']];
export default function WhatsApp(){
 const toast=useToast(),[tk,setTk]=useState('renewal'),[seg,setSeg]=useState('exp'),[res,setRes]=useState(null),[ed,setEd]=useState({}),[b,setB]=useState(false);
 const [d,run]=useLoad(async()=>{const s=sb();const [t,m,l]=await Promise.all([s.from('message_templates').select('*').order('key'),s.from('member_overview').select('*'),s.from('message_log').select('*,profiles(name)').order('created_at',{ascending:false}).limit(40)]);const visibleKeys=['renewal','expiring'];return{t:(t.data||[]).filter(x=>visibleKeys.includes(x.key)),m:m.data||[],l:(l.data||[]).filter(x=>visibleKeys.includes(x.template))}});
 if(!d)return <p className="mu" style={{padding:30}}>Loading…</p>;
 const tpl=d.t.find(t=>t.key==tk),L=d.m.filter(m=>m.phone&&m.whatsapp_opt_in&&(seg=='all'||m.state==seg));
 const send=async()=>{if(!confirm(`Send "${tpl.title}" to ${L.length} members?`))return;setB(true);try{const footer=await gymReminderFooter();setRes(await sendWA(L.map(m=>({member_id:m.id,phone:m.phone,name:m.name,template:tk,body:fill(tpl.body,m)+footer}))));run()}catch(e){toast(e.message)}setB(false)};
 const save=async t=>{const {error}=await sb().from('message_templates').update({body:ed[t.key]}).eq('key',t.key);toast(error?error.message:'Template saved');run()};
 return <Page title="WhatsApp Automation" sub="Renewal reminders, offers and member updates">
 <div className="card"><b>Send campaign</b><div className="row" style={{marginTop:10}}><select value={tk} onChange={e=>setTk(e.target.value)} aria-label="Template">{d.t.map(t=><option key={t.key} value={t.key}>{t.title}</option>)}</select><select value={seg} onChange={e=>setSeg(e.target.value)} aria-label="Audience">{SEG.map(s=><option key={s[0]} value={s[0]}>{s[1]}</option>)}</select><button className="btn" disabled={!L.length||b} onClick={send}>Send to {L.length}</button></div><pre>{L[0]?fill(tpl.body,L[0]):tpl.body}</pre></div>
 <div className="card"><b>Templates</b><p className="mu">Use {'{name}'}, {'{plan}'}, {'{end_date}'}.</p>{d.t.map(t=><div key={t.key} style={{marginBottom:12}}><label className="lab">{t.title}<textarea value={ed[t.key]??t.body} onChange={e=>setEd({...ed,[t.key]:e.target.value})}/></label>{ed[t.key]!=null&&ed[t.key]!=t.body&&<button className="btn s" style={{marginTop:6}} onClick={()=>save(t)}>Save</button>}</div>)}</div>
 <div className="card"><b>Message log</b><table><thead><tr>{['When','Member','Template','Status'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{d.l.map(x=><tr key={x.id}><td>{ft(x.created_at)}</td><td>{x.profiles?.name||x.phone}</td><td>{x.template}</td><td>{x.status}{x.error?' – '+x.error:''}</td></tr>)}</tbody></table></div>
 {res&&<WAResult res={res} onClose={()=>setRes(null)}/>}</Page>;
}
