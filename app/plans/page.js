'use client';
import {useState} from 'react';
import {sb} from '@/lib/supabase';
import {inr} from '@/lib/util';
import {Modal,Page,useLoad,useToast} from '@/components/ui';
function Form({p,onClose,onDone}){
 const toast=useToast(),[f,setF]=useState({...p,feat:Array.isArray(p.features)?p.features.join('\n'):''}),set=k=>e=>setF({...f,[k]:e.target.type=='checkbox'?e.target.checked:e.target.value});
 const go=async e=>{e.preventDefault();const row={name:f.name,price:+f.price,duration_days:+f.duration_days,is_active:f.is_active,features:f.feat.split('\n').map(x=>x.trim()).filter(Boolean)};
  const {error}=await(p.id?sb().from('plans').update(row).eq('id',p.id):sb().from('plans').insert(row));toast(error?error.message:'Saved');if(!error)onDone()};
 return <Modal title={p.id?'Edit plan':'Add plan'} onClose={onClose}><form className="fg" onSubmit={go}>
 <label className="f1">Name<input type="text" value={f.name} onChange={set('name')} required/></label><label>Price (₹)<input type="number" min="0" value={f.price} onChange={set('price')} required/></label><label>Duration (days)<input type="number" min="1" value={f.duration_days} onChange={set('duration_days')} required/></label>
 <label className="f1">Features (one per line)<textarea value={f.feat} onChange={set('feat')}/></label><label className="f1" style={{display:'flex',gap:8,alignItems:'center'}}><input type="checkbox" className="cb" checked={f.is_active} onChange={set('is_active')} style={{margin:0,display:'inline-block'}}/>Active (visible on website)</label>
 <div className="acts f1"><button type="button" className="btn g" onClick={onClose}>Cancel</button><button className="btn">Save</button></div></form></Modal>;
}
export default function Plans(){
 const toast=useToast(),[e,setE]=useState(null);
 const [L,run]=useLoad(async()=>(await sb().from('plans').select('*').order('price')).data||[]);
 if(!L)return <p className="mu" style={{padding:30}}>Loading…</p>;
 const del=async p=>{if(!confirm('Delete '+p.name+'?'))return;const {error}=await sb().from('plans').delete().eq('id',p.id);toast(error?'Plan is in use. Deactivate it instead.':'Deleted');run()};
 return <Page title="Plans" sub="Shown on the website" right={<button className="btn" onClick={()=>setE({name:'',price:'',duration_days:30,is_active:true})}>+ Add plan</button>}>
 <div className="card"><table><thead><tr>{['Plan','Price','Duration','Features','Active','',''].map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{L.map(p=><tr key={p.id}><td>{p.name}</td><td>{inr(p.price)}</td><td>{p.duration_days} days</td><td className="mu">{Array.isArray(p.features)?p.features.length+' items':'–'}</td><td>{p.is_active?'Yes':'No'}</td><td><button className="btn g s" onClick={()=>setE(p)}>Edit</button></td><td><button className="btn d s" onClick={()=>del(p)}>Delete</button></td></tr>)}</tbody></table></div>
 {e&&<Form p={e} onClose={()=>setE(null)} onDone={()=>{setE(null);run()}}/>}</Page>;
}
