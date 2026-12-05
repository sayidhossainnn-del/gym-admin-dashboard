'use client';
import {useState} from 'react';
import {sb} from '@/lib/supabase';
import {ft} from '@/lib/util';
import {sendWA} from '@/lib/wa';
import {gymReminderFooter} from '@/lib/gym-settings';
import {Page,useLoad,useToast} from '@/components/ui';
import WAResult from '@/components/WAResult';

export default function WhatsApp(){
 const toast=useToast(),[result,setResult]=useState(null),[busy,setBusy]=useState(false);
 const [data,reload]=useLoad(async()=>{const period=new Date(),month=new Date(period.getFullYear(),period.getMonth(),1);const monthText=month.getFullYear()+'-'+String(month.getMonth()+1).padStart(2,'0')+'-01';const [roster,templates,log]=await Promise.all([
  sb().rpc('admin_monthly_members',{p_period_month:monthText,p_search:'',p_filter:'unpaid',p_limit:100,p_offset:0}),
  sb().from('message_templates').select('key,title,body'),
  sb().from('message_log').select('id,phone,status,created_at,profiles(name)').order('created_at',{ascending:false}).limit(40)
 ]);if(roster.error||templates.error||log.error)throw roster.error||templates.error||log.error;return{members:(roster.data?.rows||[]).filter(x=>x.phone&&x.whatsapp_opt_in!==false),template:(templates.data||[]).find(x=>x.key==='renewal')||(templates.data||[])[0],log:log.data||[]}});
 if(!data)return <p className="mu" style={{padding:30}}>Loading…</p>;
 const send=async()=>{if(!data.template)return toast.error('No WhatsApp template is configured.');if(!window.confirm('Send a monthly payment reminder to '+data.members.length+' members?'))return;setBusy(true);try{const footer=await gymReminderFooter();setResult(await sendWA(data.members.map(m=>({member_id:m.id,phone:m.phone,name:m.name,template:data.template.key,body:data.template.body.replace(/\{name\}/g,m.name.split(' ')[0])+footer}))));reload()}catch(e){toast.error(e.message)}setBusy(false)};
 return <Page title="WhatsApp" sub="Contact members who have not paid this month">
  <section className="card"><h2>Not Paid this month</h2><p className="sb">Only active members who opted in are included.</p><div className="row"><strong>{data.members.length} members</strong><button className="btn" disabled={!data.members.length||busy} onClick={send}>{busy?'Sending…':'Send WhatsApp reminder'}</button></div></section>
  <section className="card"><h2>Recent messages</h2><table><thead><tr>{['When','Member','Phone','Status'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{data.log.map(x=><tr key={x.id}><td>{ft(x.created_at)}</td><td>{x.profiles?.name||'Member'}</td><td>{x.phone}</td><td>{x.status}{x.error?' · '+x.error:''}</td></tr>)}</tbody></table>{!data.log.length&&<p className="empty-state">No messages sent yet.</p>}</section>
  {result&&<WAResult res={result} onClose={()=>setResult(null)}/>}
 </Page>;
}
