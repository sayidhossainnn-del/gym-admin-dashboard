'use client';
import {useMemo,useState} from 'react';
import {motion} from 'framer-motion';
import {sb} from '@/lib/supabase';
import {inr} from '@/lib/util';
import {Button,Modal,Page,Skeleton,useLoad,useToast} from '@/components/ui';

const VARIANTS=[['gym_only','Gym Only'],['with_treadmill','With Treadmill']];
function Form({plan,onClose,onDone}){
 const toast=useToast(),[busy,setBusy]=useState(false),[form,setForm]=useState({...plan,featuresText:Array.isArray(plan.features)?plan.features.join('\n'):''});
 const set=key=>e=>setForm(old=>({...old,[key]:e.target.value}));
 const save=async e=>{e.preventDefault();setBusy(true);const row={name:form.name.trim(),price:Number(form.price),admission_fee:Number(form.admission_fee||0)};const {error}=await sb().from('plans').update(row).eq('id',plan.id);setBusy(false);if(error)return toast.error(error.message);toast.success('Plan updated');onDone()};
 return <Modal title="Edit plan" onClose={onClose}><form className="fg plan-form" onSubmit={save}><label className="f1">Plan name<input value={form.name} onChange={set('name')} required/></label><label>Price (₹)<input type="number" min="0" value={form.price} onChange={set('price')} required/></label><label>Admission fee (₹)<input type="number" min="0" value={form.admission_fee||0} onChange={set('admission_fee')} required/></label><div className="acts f1"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button disabled={busy}>{busy?'Saving…':'Save plan'}</Button></div></form></Modal>;
}
export default function Plans(){
 const toast=useToast(),[editing,setEditing]=useState(null),[variant,setVariant]=useState('gym_only'),[showArchived,setShowArchived]=useState(false);
 const [loaded,refresh]=useLoad(async()=>{const [p,m]=await Promise.all([sb().from('plans').select('id,name,price,duration_days,is_active,variant,category,admission_fee,people_count').order('duration_days'),sb().from('memberships').select('plan_id,status,end_date')]);if(p.error||m.error)throw new Error((p.error||m.error).message);return{plans:p.data||[],memberships:m.data||[]}});
 const plans=useMemo(()=>loaded?.plans||[],[loaded]);
 if(!loaded)return <Page title="Plans" sub="Membership options"><div className="plan-grid">{Array.from({length:4},(_,i)=><div className="card plan-skeleton" key={i}><Skeleton/><Skeleton/><Skeleton/></div>)}</div></Page>;
 const standard=plans.filter(p=>p.category==='standard'&&p.variant===variant&&(showArchived||p.is_active));
 const special=plans.filter(p=>['couple','ladies'].includes(p.category)&&(showArchived||p.is_active));
 const current=plan=>loaded.memberships.filter(m=>m.plan_id===plan.id&&m.end_date>=new Date().toISOString().slice(0,10)&&m.status==='active').length;
 const toggle=async p=>{const {error}=await sb().from('plans').update({is_active:!p.is_active}).eq('id',p.id);if(error)return toast.error(error.message);toast.success(p.is_active?'Plan archived':'Plan restored');refresh()};
 const card=p=><motion.article className={`card plan-card ${!p.is_active?'archived':''}`} key={p.id} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} whileHover={{y:-3}}><div className="plan-card-top"><span className={`plan-status ${p.is_active?'live':''}`}>{p.is_active?'Active':'Archived'}</span>{p.category==='standard'&&p.duration_days>=365&&<span className="popular-plan">Best value</span>}</div><h2>{p.name}</h2><div className="plan-price">{inr(p.price)}<small> / {p.duration_days} days</small></div><div className="plan-monthly">{inr(Math.round(Number(p.price)*30/Number(p.duration_days||30)))} <span>per month</span></div><div className="plan-stats"><div><strong>{inr(p.admission_fee||0)}</strong><span>Admission fee</span></div><div><strong>{current(p)}</strong><span>Active members</span></div></div><div className="plan-actions"><Button variant="outline" onClick={()=>setEditing(p)}>Edit</Button><Button variant="outline" onClick={()=>toggle(p)}>{p.is_active?'Archive':'Restore'}</Button></div></motion.article>;
 return <Page title="Plans" sub="Membership options"><div className="plan-toolbar"><div className="plan-variant-toggle" role="group" aria-label="Standard plan variant">{VARIANTS.map(([id,label])=><button key={id} className={variant===id?'active':''} onClick={()=>setVariant(id)}>{label}</button>)}</div><label className="plan-archived-toggle"><input type="checkbox" checked={showArchived} onChange={e=>setShowArchived(e.target.checked)}/> Show archived</label></div><section className="plan-section"><header><div><h2>Standard</h2><p>Choose a membership duration and gym access.</p></div></header>{standard.length?<div className="plan-grid">{standard.map(card)}</div>:<div className="empty-state card">No {showArchived?'':'active '}{variant==='gym_only'?'gym-only':'treadmill'} plans.</div>}</section><section className="plan-section"><header><div><h2>Special</h2><p>Couple and ladies memberships.</p></div></header>{special.length?<div className="plan-grid plan-special-grid">{special.map(card)}</div>:<div className="empty-state card">No active special plans.</div>}</section>{editing&&<Form plan={editing} onClose={()=>setEditing(null)} onDone={()=>{setEditing(null);refresh()}}/>}</Page>;
}
