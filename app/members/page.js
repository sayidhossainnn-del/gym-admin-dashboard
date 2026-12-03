'use client';
import {Suspense,useCallback,useEffect,useState} from 'react';
import Image from 'next/image';
import {useSearchParams,useRouter} from 'next/navigation';
import imageCompression from 'browser-image-compression';
import {sb} from '@/lib/supabase';
import {fd,inr,today} from '@/lib/util';
import {sendWA} from '@/lib/wa';
import {Avatar,Badge,Button,Input,Modal,Page,useToast,Skeleton} from '@/components/ui';
import WAResult from '@/components/WAResult';

const PAGE_SIZE=20;
const stateOf=m=>m.days_left!=null&&m.days_left>=0&&m.days_left<=7?'exp':m.days_left!=null&&m.days_left>7?'active':'ended';
const initials=n=>(n||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
function Photo({url,name,size=48}){return <Avatar className="member-avatar" style={{width:size,height:size}}>{url?<Image src={url} alt={`${name} photo`} fill sizes={`${size}px`} unoptimized/>:<span>{initials(name)}</span>}</Avatar>}

function MemberForm({member,plans,onClose,onDone,initial={}}){
 const toast=useToast(),[busy,setBusy]=useState(false),[file,setFile]=useState(null),[preview,setPreview]=useState(member?.photo_url||''),[f,setF]=useState({name:member?.name||initial.name||'',phone:member?.phone||initial.phone||'',email:member?.email||'',plan:member?.plan_id||plans[0]?.id||'',start:today(),wa:member?.whatsapp_opt_in!==false});
 useEffect(()=>{if(!member&&!f.plan&&plans[0]?.id)setF(current=>({...current,plan:plans[0].id}))},[member,plans,f.plan]);
 const change=k=>e=>setF({...f,[k]:e.target.type==='checkbox'?e.target.checked:e.target.value});
 const pick=async e=>{const selected=e.target.files?.[0];if(!selected)return;try{const compressed=await imageCompression(selected,{maxSizeMB:.35,maxWidthOrHeight:800,useWebWorker:true,fileType:'image/jpeg',initialQuality:.72});setFile(compressed);setPreview(URL.createObjectURL(compressed))}catch(err){toast.error('Could not process this photo.');}};
 const save=async e=>{e.preventDefault();setBusy(true);let id=member?.id,partialError=null;
  if(!member){const {data,error}=await sb().rpc('admin_add_member',{p_name:f.name,p_phone:f.phone,p_email:f.email,p_plan:f.plan||null,p_start:f.start,p_wa:f.wa});if(error){setBusy(false);return toast.error(error.message)}const created=Array.isArray(data)?data[0]:data;id=typeof created==='string'?created:created?.id;if(!id){setBusy(false);toast.error('The member was created, but Supabase did not return its member ID. Refresh the member list before trying again.');onDone();return}}
  const updates={name:f.name,phone:f.phone,email:f.email||null,whatsapp_opt_in:f.wa};
  if(member){const {error}=await sb().from('profiles').update(updates).eq('id',id);if(error){setBusy(false);return toast.error(error.message)}if(f.plan&&f.plan!==member.plan_id){const {error:planError}=await sb().rpc('admin_renew_member',{p_member:id,p_plan:f.plan,p_start:today()});if(planError){setBusy(false);return toast.error(`Details saved; plan update failed: ${planError.message}`)}}}
  if(!member&&initial.trialId){const {data:converted,error}=await sb().from('trial_bookings').update({status:'converted',converted_at:new Date().toISOString()}).eq('id',initial.trialId).select('id').maybeSingle();if(error||!converted)partialError=`Member added, but the trial could not be marked converted${error?`: ${error.message}`:'. Check trial permissions and refresh the Trials page.'}`}
  if(file){const path=`${id}/${Date.now()}.jpg`,{error:uploadError}=await sb().storage.from('member-photos').upload(path,file,{upsert:true,contentType:'image/jpeg'});if(uploadError)partialError=`${partialError?`${partialError} `:''}Photo upload failed: ${uploadError.message}`;else{const {data}=sb().storage.from('member-photos').getPublicUrl(path);const {error}=await sb().from('profiles').update({photo_url:data.publicUrl}).eq('id',id);if(error)partialError=`${partialError?`${partialError} `:''}Photo URL could not be saved: ${error.message}`}}
  setBusy(false);if(partialError)toast.error(partialError);else toast.success(member?'Member updated':initial.trialId?'Member added and trial converted':'Member added');onDone();
 };
 return <Modal title={member?'Edit member':'Add member'} onClose={onClose} wide><form onSubmit={save} className="fg member-form">
  {initial.trial&&<aside className="f1 trial-conversion-context"><strong>Trial details</strong><span>{initial.trial.source||'Website'} · {fd(initial.trial.preferred_date)} · {initial.trial.slot||'Flexible'}</span>{(initial.trial.notes||initial.trial.goal)&&<p>{initial.trial.notes||initial.trial.goal}</p>}</aside>}
  <div className="photo-field f1"><Photo url={preview} name={f.name} size={76}/><label className="btn g photo-picker">Choose photo<input type="file" accept="image/*" onChange={pick}/></label><small>JPEG image, compressed to about 800px.</small></div>
  <label>Name<input type="text" value={f.name} onChange={change('name')} required autoComplete="name"/></label><label>Phone<input type="tel" value={f.phone} onChange={change('phone')} required autoComplete="tel"/></label>
  <label>Email (optional)<input type="email" value={f.email} onChange={change('email')} autoComplete="email"/></label><label>Plan<select value={f.plan} onChange={change('plan')}><option value="">No plan yet</option>{plans.map(p=><option key={p.id} value={p.id}>{p.name} · {inr(p.price)} · {p.duration_days} days</option>)}</select></label>
  {!member&&<label>Start date<input type="date" value={f.start} onChange={change('start')}/></label>}
  <label className="check-field f1"><input type="checkbox" className="cb" checked={f.wa} onChange={change('wa')}/> WhatsApp opt-in</label>
  <div className="acts f1"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button disabled={busy}>{busy?'Saving…':member?'Save changes':'Add member'}</Button></div>
 </form></Modal>;
}

function Detail({member,plans,onClose,onEdit,onDone}){
 const toast=useToast(),[history,setHistory]=useState(null),[template,setTemplate]=useState(null),[result,setResult]=useState(null),[busy,setBusy]=useState(false),[plan,setPlan]=useState(member.plan_id||plans[0]?.id||''),[start,setStart]=useState(today());
 useEffect(()=>{let live=true;(async()=>{const {data,error}=await sb().from('memberships').select('id,start_date,end_date,status,plans(name)').eq('member_id',member.id).order('end_date',{ascending:false}).limit(10);if(live){if(error)toast.error(error.message);setHistory(data||[])}const t=await sb().from('message_templates').select('key,title,body');if(live)setTemplate(t.data||[])})();return()=>{live=false}},[member.id,toast]);
 const renew=async()=>{setBusy(true);const {error}=await sb().rpc('admin_renew_member',{p_member:member.id,p_plan:plan,p_start:start});setBusy(false);if(error)return toast.error(error.message);toast.success('Membership renewed');onDone()};
 const markPaid=async()=>{if(stateOf(member)==='active')return;if(!plan)return toast.error('Choose a plan before marking paid.');await renew()};
 const remove=async()=>{if(!confirm(`Delete ${member.name} and all their data?`))return;const {error}=await sb().rpc('admin_delete_member',{p_member:member.id});if(error)return toast.error(error.message);toast.success('Member deleted');onDone()};
 const whatsapp=async()=>{if(!member.phone)return toast.error('This member has no phone number.');const t=(template||[]).find(x=>x.key==='renewal')||(template||[])[0];if(!t)return toast.error('No WhatsApp message template is configured.');try{setResult(await sendWA([{member_id:member.id,phone:member.phone,name:member.name,template:t.key,body:t.body.replace(/\{name\}/g,member.name.split(' ')[0])}]))}catch(e){toast.error(e.message)}};
 return <Modal title="Member details" onClose={onClose} wide><div className="detail-head"><Photo url={member.photo_url} name={member.name} size={60}/><div><strong>{member.name}</strong><div className="mu">{member.phone||'No phone'} · {member.plan_name||'No plan'}</div></div><Badge variant={stateOf(member)==='active'?'paid':stateOf(member)==='exp'?'expiring':'unpaid'}>{stateOf(member)==='active'?'Paid':stateOf(member)==='exp'?'Expiring':'Unpaid'}</Badge></div>
  <div className="member-actions"><Button onClick={markPaid} disabled={busy||stateOf(member)==='active'}>Mark as Paid</Button><a className="btn g" href={member.phone?`tel:${member.phone}`:undefined} aria-disabled={!member.phone}>Call</a><Button variant="outline" onClick={whatsapp} disabled={!member.phone}>WhatsApp</Button><Button variant="outline" onClick={onEdit}>Edit</Button></div>
  <div className="member-dates"><span>Plan <b>{member.plan_name||'—'}</b></span><span>Expiry <b>{fd(member.end_date)}</b></span><span>Days left <b>{member.days_left==null?'—':Math.max(member.days_left,0)}</b></span></div>
  <h3>Renew membership</h3><div className="renew-row"><select aria-label="Plan" value={plan} onChange={e=>setPlan(e.target.value)}>{plans.map(p=><option key={p.id} value={p.id}>{p.name} · {inr(p.price)}</option>)}</select><input aria-label="Start date" type="date" value={start} onChange={e=>setStart(e.target.value)}/><button className="btn" onClick={renew} disabled={busy}>{busy?'Saving…':'Renew'}</button></div>
  <h3>Membership history</h3>{history===null?<Skeleton/>:history.length?history.map(x=><div className="history-row" key={x.id}><span>{x.plans?.name||'Plan'}</span><span>{fd(x.start_date)} – {fd(x.end_date)}</span></div>):<p className="empty-state">No membership history yet.</p>}
  <div className="acts"><Button variant="destructive" onClick={remove}>Delete member</Button></div>{result&&<WAResult res={result} onClose={()=>setResult(null)}/>}</Modal>;
}

function Inner(){
 const sp=useSearchParams(),router=useRouter(),toast=useToast(),[search,setSearch]=useState(sp.get('q')||''),[filter,setFilter]=useState(sp.get('filter')||'all'),[add,setAdd]=useState(sp.get('add')==='1'),[trialContext,setTrialContext]=useState(null),[selected,setSelected]=useState(null),[rows,setRows]=useState([]),[offset,setOffset]=useState(0),[hasMore,setHasMore]=useState(true),[loading,setLoading]=useState(true),[plans,setPlans]=useState([]);
 const fetchRows=useCallback(async(reset=false)=>{setLoading(true);const from=reset?0:offset;let q=sb().from('member_overview').select('id,name,phone,email,photo_url,plan_id,plan_name,plan_price,start_date,end_date,days_left,state,whatsapp_opt_in,created_at').order('name').range(from,from+PAGE_SIZE-1);if(search.trim())q=q.or(`name.ilike.%${search.trim()}%,phone.ilike.%${search.trim()}%`);if(filter==='paid')q=q.gt('days_left',7);if(filter==='expiring')q=q.gte('days_left',0).lte('days_left',7);if(filter==='unpaid')q=q.or('days_left.is.null,days_left.lt.0');const {data,error}=await q;if(error){toast.error(error.message);setLoading(false);return}const next=data||[];setRows(reset?next:old=>[...old,...next]);setOffset(from+next.length);setHasMore(next.length===PAGE_SIZE);setLoading(false)},[offset,search,filter,toast]);
 useEffect(()=>{setOffset(0);setRows([]);fetchRows(true);sb().from('plans').select('id,name,price,duration_days').eq('is_active',true).order('price').then(({data})=>setPlans(data||[]));},[search,filter]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{setSearch(sp.get('q')||'');setFilter(sp.get('filter')||'all');if(sp.get('add')==='1'){setAdd(true);let saved=null;try{saved=JSON.parse(sessionStorage.getItem('smfitness:trial-conversion')||'null')}catch{}setTrialContext(saved?.id===sp.get('trialId')?saved:null)}else setTrialContext(null)},[sp]);
 const clearTrialContext=()=>{try{sessionStorage.removeItem('smfitness:trial-conversion')}catch{}setTrialContext(null)};
 const done=()=>{setAdd(false);setSelected(null);clearTrialContext();router.replace('/members');setOffset(0);fetchRows(true)};
 const updatePaid=async m=>{if(stateOf(m)==='active')return;if(!m.plan_id)return toast.error('Assign a plan before marking paid.');const prev=rows;setRows(old=>old.map(x=>x.id===m.id?{...x,state:'active',days_left:30}:x));const {error}=await sb().rpc('admin_renew_member',{p_member:m.id,p_plan:m.plan_id,p_start:today()});if(error){setRows(prev);toast.error(error.message)}else{toast.success(`${m.name} marked paid`);fetchRows(true)}};
 const filters=[['all','All'],['paid','Paid'],['unpaid','Unpaid'],['expiring','Expiring']];
 return <Page title="Members" sub="Find, update and renew memberships" right={<button className="btn desktop-add" onClick={()=>setAdd(true)}>+ Add member</button>}>
  <div className="member-toolbar"><label className="searchbox"><span aria-hidden="true">⌕</span><Input type="search" placeholder="Search name or phone" value={search} onChange={e=>setSearch(e.target.value)}/></label><div className="filter-chips" role="group" aria-label="Filter members">{filters.map(([key,label])=><button key={key} className={`filter-chip ${filter===key?'active':''}`} onClick={()=>setFilter(key)}>{label}</button>)}</div></div>
  <section className="member-list" aria-label="Members">{rows.map(m=><article className="member-card" key={m.id}>
   <button className="member-main" onClick={()=>setSelected(m)} aria-label={`View ${m.name}`}><Photo url={m.photo_url} name={m.name}/><span className="member-info"><strong>{m.name}</strong><small>{m.phone||'No phone'} · {m.plan_name||'No plan'}</small><small>Expires {fd(m.end_date)}</small></span><span className={`status-badge ${stateOf(m)==='active'?'paid':stateOf(m)==='exp'?'expiring':'unpaid'}`}>{stateOf(m)==='active'?'Paid':stateOf(m)==='exp'?'Expiring':'Unpaid'}</span></button>
   <div className="member-row-actions"><button className="mini-action primary" onClick={()=>updatePaid(m)} disabled={stateOf(m)==='active'}>Mark as Paid</button><a className="mini-action" href={m.phone?`tel:${m.phone}`:undefined} aria-disabled={!m.phone}>Call</a><a className="mini-action" href={m.phone?`https://wa.me/${m.phone.replace(/\D/g,'')}`:undefined} target="_blank" rel="noreferrer" aria-disabled={!m.phone}>WhatsApp</a><button className="mini-action" onClick={()=>setSelected({...m,__edit:true})}>Edit</button></div>
  </article>)}
  {loading&&Array.from({length:3},(_,i)=><div className="member-skeleton" key={`s${i}`}><Skeleton/><Skeleton/><Skeleton/></div>)}
  {!loading&&!rows.length&&<div className="empty-state card"><strong>No members found</strong><span>Try another search or add the first member.</span><button className="btn" onClick={()=>setAdd(true)}>+ Add member</button></div>}
  {!loading&&hasMore&&rows.length>0&&<button className="load-more" onClick={()=>fetchRows()} disabled={loading}>Load 20 more members</button>}
  </section>
  {add&&<MemberForm key={`${sp.get('trialId')||'manual'}:${sp.get('name')||''}:${sp.get('phone')||''}`} plans={plans} initial={{name:sp.get('name')||'',phone:sp.get('phone')||'',trialId:sp.get('trialId')||'',trial:trialContext}} onClose={()=>{setAdd(false);clearTrialContext();router.replace('/members')}} onDone={done}/>}
  {selected&&!selected.__edit&&<Detail member={selected} plans={plans} onClose={()=>setSelected(null)} onEdit={()=>setSelected({...selected,__edit:true})} onDone={done}/>}
  {selected?.__edit&&<MemberForm member={selected} plans={plans} onClose={()=>setSelected({...selected,__edit:false})} onDone={done}/>}
 </Page>;
}
export default function Members(){return <Suspense fallback={<div className="pgc"><Skeleton/><Skeleton/></div>}><Inner/></Suspense>}
