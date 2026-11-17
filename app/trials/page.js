'use client';
import {useState} from 'react';
import {sb} from '@/lib/supabase';
import {fd} from '@/lib/util';
import {sendWA} from '@/lib/wa';
import {Page,useLoad,useToast} from '@/components/ui';
import WAResult from '@/components/WAResult';
const S=['new','contacted','visited','converted','cancelled'];
export default function Trials(){
 const toast=useToast(),[res,setRes]=useState(null),[sf,setSf]=useState('all');
 const [L,run]=useLoad(async()=>(await sb().from('trial_bookings').select('*').order('created_at',{ascending:false})).data||[]);
 if(!L)return <p className="mu" style={{padding:30}}>Loading…</p>;
 const set=async(t,status)=>{const {error}=await sb().from('trial_bookings').update({status}).eq('id',t.id);toast(error?error.message:'Updated');run()};
 const wa=async t=>{try{setRes(await sendWA([{phone:t.phone,name:t.name,template:'trial',body:`Hi ${t.name.split(' ')[0]}, thanks for booking a free trial at SM Fitness on ${fd(t.preferred_date)} (${t.slot}). See you there!`}]))}catch(e){toast(e.message)}};
 const del=async t=>{if(!confirm('Delete booking?'))return;await sb().from('trial_bookings').delete().eq('id',t.id);run()};
 const V=L.filter(t=>sf=='all'||t.status==sf);
 return <Page title="Trial Bookings" sub={`${L.filter(t=>t.status=='new').length} new`}>
 <div className="card"><div className="row"><select value={sf} onChange={e=>setSf(e.target.value)} aria-label="Status"><option value="all">All</option>{S.map(s=><option key={s}>{s}</option>)}</select></div>
 <table><thead><tr>{['Name','Phone','Date','Slot','Goal','Status','',''].map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{V.map(t=><tr key={t.id}><td>{t.name}</td><td>{t.phone}</td><td>{fd(t.preferred_date)}</td><td>{t.slot}</td><td>{t.goal||'–'}</td><td><select value={t.status} onChange={e=>set(t,e.target.value)} style={{width:130}} aria-label="Booking status">{[...new Set([...S,t.status])].map(s=><option key={s}>{s}</option>)}</select></td><td><button className="btn g s" onClick={()=>wa(t)}>WhatsApp</button></td><td><button className="btn d s" onClick={()=>del(t)}>Delete</button></td></tr>)}</tbody></table>{!V.length&&<p className="mu" style={{padding:12}}>No bookings.</p>}</div>
 {res&&<WAResult res={res} onClose={()=>setRes(null)}/>}</Page>;
}
