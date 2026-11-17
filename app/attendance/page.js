'use client';
import {useState} from 'react';
import {sb} from '@/lib/supabase';
import {today,ft} from '@/lib/util';
import {Page,useLoad,useToast} from '@/components/ui';
export default function Attendance(){
 const toast=useToast(),[day,setDay]=useState(today()),[mid,setMid]=useState('');
 const [d,run]=useLoad(async()=>{const s=sb(),a=new Date(day+'T00:00:00'),b=new Date(+a+864e5),w=new Date(+a-6*864e5);
  const [t,wk,m]=await Promise.all([s.from('attendance').select('id,checked_in_at,source,profiles(name,phone)').gte('checked_in_at',a.toISOString()).lt('checked_in_at',b.toISOString()).order('checked_in_at',{ascending:false}),s.from('attendance').select('checked_in_at,member_id').gte('checked_in_at',w.toISOString()).lt('checked_in_at',b.toISOString()),s.from('profiles').select('id,name').eq('role','member').order('name')]);
  return{t:t.data||[],wk:wk.data||[],m:m.data||[]}},[day]);
 if(!d)return <p className="mu" style={{padding:30}}>Loading…</p>;
 const days=Array.from({length:7},(_,i)=>{const x=new Date(new Date(day+'T00:00:00')-(6-i)*864e5);return{l:x.toLocaleDateString('en-IN',{weekday:'short'}),n:new Set(d.wk.filter(r=>new Date(r.checked_in_at).toDateString()==x.toDateString()).map(r=>r.member_id)).size}}),mxn=Math.max(...days.map(x=>x.n),1);
 const add=async()=>{if(!mid)return;const {error}=await sb().from('attendance').insert({member_id:mid,source:'manual',checked_in_at:new Date(day==today()?Date.now():day+'T12:00:00').toISOString()});toast(error?error.message:'Checked in');run()};
 const del=async id=>{await sb().from('attendance').delete().eq('id',id);run()};
 return <Page title="Attendance" sub="Fingerprint machine + manual check-ins" right={<input type="date" value={day} onChange={e=>setDay(e.target.value)} aria-label="Date"/>}>
 <div className="kpi"><div><small>Check-ins on {day}</small><b>{d.t.length}</b></div><div><small>Unique members</small><b>{new Set(d.t.map(x=>x.profiles?.name)).size}</b></div></div>
 <div className="card"><b>Last 7 days (unique members)</b><div className="bar">{days.map((x,i)=><div key={i} style={{height:x.n/mxn*100+'%'}}><span>{x.n}</span></div>)}</div><div className="bl">{days.map((x,i)=><span key={i}>{x.l}</span>)}</div></div>
 <div className="card"><div className="row"><select value={mid} onChange={e=>setMid(e.target.value)} aria-label="Member"><option value="">Manual check-in: choose member</option>{d.m.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select><button className="btn" onClick={add} disabled={!mid}>Check in</button></div>
 <table><thead><tr>{['Member','Phone','Time','Source',''].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{d.t.map(r=><tr key={r.id}><td>{r.profiles?.name}</td><td>{r.profiles?.phone}</td><td>{ft(r.checked_in_at)}</td><td>{r.source}</td><td><button className="btn d s" onClick={()=>del(r.id)}>Remove</button></td></tr>)}</tbody></table>{!d.t.length&&<p className="mu" style={{padding:12}}>No check-ins this day.</p>}</div></Page>;
}
