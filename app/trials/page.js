'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {motion} from 'framer-motion';
import {sb} from '@/lib/supabase';
import {fd,today} from '@/lib/util';
import {Button,Input,Modal,Page,Skeleton,useLoad,useToast} from '@/components/ui';
import {sendWA} from '@/lib/wa';
import WAResult from '@/components/WAResult';

const PIPELINE=[['new','New Trial'],['trial_active','Trial Active'],['follow_up','Follow-up'],['converted','Converted'],['lost','Lost']];
const normal=s=>({contacted:'follow_up',visited:'trial_active',cancelled:'lost','follow-up':'follow_up','trial-active':'trial_active'}[s]||s||'new');
const phoneDigits=p=>(p||'').replace(/\D/g,'');
function TrialForm({onClose,onDone}){
 const toast=useToast(),[busy,setBusy]=useState(false),[f,setF]=useState({name:'',phone:'',start:today(),end:today(),slot:'',source:'Website',notes:''});const change=k=>e=>setF({...f,[k]:e.target.value});
 const save=async e=>{e.preventDefault();setBusy(true);const {error}=await sb().from('trial_bookings').insert({name:f.name,phone:f.phone,preferred_date:f.start,trial_end_date:f.end||null,slot:f.slot||'Flexible',source:f.source,notes:f.notes||null,goal:f.notes||null,status:'new'});setBusy(false);if(error)return toast.error(error.message);toast.success('Trial added');onDone()};
 return <Modal title="Add trial" onClose={onClose}><form className="fg trial-form" onSubmit={save}><label>Name<input value={f.name} onChange={change('name')} required autoComplete="name"/></label><label>Phone<input type="tel" value={f.phone} onChange={change('phone')} required autoComplete="tel"/></label><label>Trial starts<input type="date" value={f.start} onChange={change('start')} required/></label><label>Trial ends<input type="date" value={f.end} onChange={change('end')} min={f.start}/></label><label>Time slot<input value={f.slot} onChange={change('slot')} placeholder="e.g. 6:00 AM"/></label><label>Source<select value={f.source} onChange={change('source')}>{['Website','Walk-in','Referral','Phone','Social media','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label className="f1">Notes<textarea value={f.notes} onChange={change('notes')} rows="3" placeholder="Goals, preferences or follow-up details"/></label><div className="acts f1"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button disabled={busy}>{busy?'Saving…':'Add trial'}</Button></div></form></Modal>;
}

export default function Trials(){
 const toast=useToast(),[filter,setFilter]=useState('all'),[search,setSearch]=useState(''),[adding,setAdding]=useState(false),[waResult,setWaResult]=useState(null);
 const [rows,reload,loading]=useLoad(async()=>{const {data,error}=await sb().from('trial_bookings').select('id,name,phone,preferred_date,trial_end_date,slot,source,notes,goal,status,created_at').order('created_at',{ascending:false});if(error)throw error;return data||[]});
 const visible=useMemo(()=>{const q=search.toLowerCase().trim();return(rows||[]).filter(t=>(filter==='all'||normal(t.status)===filter)&&(!q||`${t.name} ${t.phone} ${t.source||''} ${t.notes||t.goal||''}`.toLowerCase().includes(q)))},[rows,search,filter]);
 const setStatus=async(trial,status)=>{const {error}=await sb().from('trial_bookings').update({status}).eq('id',trial.id);if(error)return toast.error(error.message);toast.success('Trial stage updated');reload()};
 const remove=async trial=>{if(!confirm(`Delete the trial for ${trial.name}?`))return;const {error}=await sb().from('trial_bookings').delete().eq('id',trial.id);if(error)return toast.error(error.message);toast.success('Trial removed');reload()};
 const whatsApp=async trial=>{try{setWaResult(await sendWA([{phone:trial.phone,name:trial.name,template:'trial',body:`Hi ${trial.name.split(' ')[0]}, following up on your SM Fitness trial${trial.preferred_date?` on ${fd(trial.preferred_date)}`:''}. Let us know how we can help.`}]))}catch(e){toast.error(e.message)}};
 const thisWeek=(rows||[]).filter(t=>normal(t.status)==='converted'&&new Date(t.created_at)>=new Date(Date.now()-7*86400000)).length,active=(rows||[]).filter(t=>['new','trial_active','follow_up'].includes(normal(t.status))).length,conversions=(rows||[]).filter(t=>normal(t.status)==='converted').length,rate=rows?.length?Math.round(conversions/rows.length*100):0;
 const card=trial=><motion.article className="trial-card" key={trial.id} layout whileHover={{y:-2}}><div className="trial-card-heading"><span className="trial-avatar">{(trial.name||'?').split(' ').slice(0,2).map(x=>x[0]).join('').toUpperCase()}</span><div><b>{trial.name}</b><small>{trial.phone}</small></div><span className={`trial-stage stage-${normal(trial.status)}`}>{PIPELINE.find(([id])=>id===normal(trial.status))?.[1]||'New Trial'}</span></div><div className="trial-date-row"><span>Start <b>{fd(trial.preferred_date)}</b></span><span>End <b>{fd(trial.trial_end_date||trial.preferred_date)}</b></span><span>Slot <b>{trial.slot||'Flexible'}</b></span></div><div className="trial-note"><span>{trial.source||'Website'}</span><p>{trial.notes||trial.goal||'No notes added.'}</p></div><div className="trial-actions"><a className="mini-action" href={`tel:${trial.phone}`}>Call</a><button className="mini-action" onClick={()=>whatsApp(trial)}>WhatsApp</button><Link className="mini-action convert-action" href={`/members?add=1&name=${encodeURIComponent(trial.name||'')}&phone=${encodeURIComponent(trial.phone||'')}`}>Convert to Member</Link><button className="mini-action" onClick={()=>remove(trial)}>Delete</button></div><label className="trial-stage-select">Move stage<select value={normal(trial.status)} onChange={e=>setStatus(trial,e.target.value)}>{PIPELINE.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></motion.article>;
 return <Page title="Trials" sub={`${(rows||[]).length} trial bookings`} right={<Button onClick={()=>setAdding(true)}>+ Add trial</Button>}>
  <div className="trial-stats"><div><span>Active trials</span><strong>{active}</strong></div><div><span>Converting this week</span><strong>{thisWeek}</strong></div><div><span>Conversion rate</span><strong>{rate}%</strong></div></div>
  <div className="trial-toolbar"><label className="searchbox"><span aria-hidden>⌕</span><Input type="search" placeholder="Search name, phone or notes" value={search} onChange={e=>setSearch(e.target.value)}/></label><Button onClick={()=>setAdding(true)}>+ Add trial</Button></div>
  <div className="trial-pipeline" role="group" aria-label="Trial stages">{[['all','All'],...PIPELINE].map(([id,label])=><button className={`filter-chip ${filter===id?'active':''}`} key={id} onClick={()=>setFilter(id)}>{label}{id!=='all'&&<span> {(rows||[]).filter(t=>normal(t.status)===id).length}</span>}</button>)}</div>
  {loading&&!rows?<div className="trial-list">{Array.from({length:3},(_,i)=><div className="card trial-skeleton" key={i}><Skeleton/><Skeleton/><Skeleton/></div>)}</div>:<>
   <div className="trial-kanban">{PIPELINE.map(([id,label])=>{const stage=(rows||[]).filter(t=>normal(t.status)===id);return <section className="trial-column" key={id}><header><b>{label}</b><span>{stage.length}</span></header>{stage.filter(t=>visible.includes(t)).map(card)}{!stage.length&&<div className="trial-column-empty">Nothing here</div>}</section>})}</div>
   <div className="trial-mobile-list">{visible.map(card)}{!visible.length&&<div className="card empty-state"><strong>No trials found</strong><span>Try a different stage or search.</span><Button onClick={()=>setAdding(true)}>Add trial</Button></div>}</div>
  </>}
  {adding&&<TrialForm onClose={()=>setAdding(false)} onDone={()=>{setAdding(false);reload()}}/>}{waResult&&<WAResult res={waResult} onClose={()=>setWaResult(null)}/>}
 </Page>;
}
