'use client';
import {useEffect,useState} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {sb} from '@/lib/supabase';
import {inr} from '@/lib/util';
import {Page,Skeleton,useToast} from '@/components/ui';
import {sendWA} from '@/lib/wa';
import WAResult from '@/components/WAResult';

const monthKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01';
const monthLabel=value=>new Date(value+'T12:00:00').toLocaleDateString('en-IN',{month:'short'});
const initials=name=>(name||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();

export default function Overview(){
 const toast=useToast(),[data,setData]=useState(null),[result,setResult]=useState(null);
 const month=new Date(),period=monthKey(month),from=new Date(month.getFullYear(),month.getMonth()-6,1),until=new Date(month.getFullYear(),month.getMonth()+1,1),fromPeriod=monthKey(from),untilPeriod=monthKey(until);
 useEffect(()=>{let live=true;(async()=>{const [roster,payments,templates]=await Promise.all([
  sb().rpc('admin_monthly_members',{p_period_month:period,p_search:'',p_filter:'unpaid',p_limit:5,p_offset:0}),
  sb().from('monthly_payments').select('period_month,amount').eq('is_paid',true).gte('period_month',fromPeriod).lt('period_month',untilPeriod).order('period_month'),
  sb().from('message_templates').select('key,title,body')
 ]);if(!live)return;const issue=roster.error||payments.error||templates.error;if(issue){toast.error(issue.message);setData({summary:{},rows:[],payments:[],templates:[]})}else setData({summary:roster.data?.summary||{},rows:roster.data?.rows||[],payments:payments.data||[],templates:templates.data||[]})})();return()=>{live=false}},[period,fromPeriod,untilPeriod,toast]);
 if(!data)return <Page title="SM Fitness" sub="Monthly payments at a glance"><div className="month-summary">{Array.from({length:4},(_,i)=><div className="card" key={i}><Skeleton/><Skeleton/></div>)}</div><div className="card home-skeleton"><Skeleton/><Skeleton/><Skeleton/></div></Page>;
 const months=Array.from({length:7},(_,i)=>new Date(month.getFullYear(),month.getMonth()-(6-i),1)),revenues=months.map(d=>data.payments.filter(p=>p.period_month===monthKey(d)).reduce((a,p)=>a+Number(p.amount||0),0)),max=Math.max(1,...revenues);
 const s=data.summary,whatsApp=async member=>{const template=data.templates.find(x=>x.key==='renewal')||data.templates[0];if(!template)return toast.error('No WhatsApp message template is configured.');try{setResult(await sendWA([{member_id:member.id,phone:member.phone,name:member.name,template:template.key,body:template.body.replace(/\{name\}/g,member.name.split(' ')[0])}]))}catch(e){toast.error(e.message)}};
 return <Page title="SM Fitness" sub="Monthly payments at a glance">
  <div className="month-summary home-month-summary">
   <Link className="card home-month-kpi" href="/members?filter=paid"><span>Collected this month</span><strong>{inr(s.collected||0)}</strong></Link>
   <Link className="card home-month-kpi" href="/members?filter=unpaid"><span>Pending this month</span><strong>{inr(s.pending||0)}</strong></Link>
   <Link className="card home-month-kpi" href="/members?filter=paid"><span>Paid members</span><strong>{s.paid_count||0}</strong></Link>
   <Link className="card home-month-kpi" href="/members?filter=unpaid"><span>Not Paid members</span><strong>{s.unpaid_count||0}</strong></Link>
  </div>
  <div className="home-lower"><section className="card income-card"><h2>Collected by month</h2><p className="sb">Monthly membership payments</p><div className="income-chart" role="img" aria-label="Collected amounts for the last seven months">{revenues.map((value,i)=><div className="income-bar-wrap" key={monthKey(months[i])}><span className="income-value">{value?inr(value):'—'}</span><div className="income-bar" style={{height:Math.max(value/max*100,4)+'%'}}/><small>{monthLabel(monthKey(months[i]))}</small></div>)}</div></section>
   <section className="card renew-card"><div className="kh"><div><h2>Not Paid</h2><p className="sb">Members to follow up this month</p></div><Link className="go" href="/members?filter=unpaid" aria-label="View all Not Paid members">↗</Link></div>
    <div className="home-unpaid-list">{data.rows.map(m=><article className="home-unpaid-row" key={m.id}><span className="home-unpaid-person">{m.photo_url?<span className="home-avatar">{/* Image remains unoptimized for member uploads */}<Image src={m.photo_url} alt="" fill sizes="36px" unoptimized/></span>:<span className="home-avatar initials">{initials(m.name)}</span>}<span><b>{m.name}</b><small>{m.phone||'No phone'} · {m.plan_name}</small></span></span><strong>{inr(m.amount)}</strong><span className="home-unpaid-actions"><a className="mini-action" href={m.phone?'tel:'+m.phone:undefined} aria-disabled={!m.phone}>Call</a><button className="mini-action" onClick={()=>whatsApp(m)} disabled={!m.phone}>WhatsApp</button></span></article>)}
     {!data.rows.length&&<div className="empty-state">No Not Paid members this month.</div>}</div>
   </section></div>
  {result&&<WAResult res={result} onClose={()=>setResult(null)}/>}
 </Page>;
}
