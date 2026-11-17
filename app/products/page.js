'use client';
import {useState} from 'react';
import {sb} from '@/lib/supabase';
import {inr} from '@/lib/util';
import {Modal,Page,useLoad,useToast} from '@/components/ui';
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function Form({p,onClose,onDone}){
 const toast=useToast(),[f,setF]=useState(p),set=k=>e=>setF({...f,[k]:e.target.value});
 const go=async e=>{e.preventDefault();const row={name:f.name,slug:f.slug||slug(f.name),price:+f.price,stock:+f.stock,category:f.category||null,image:f.image||null,description:f.description||null};
  const q=p.id?sb().from('products').update(row).eq('id',p.id):sb().from('products').insert(row);const {error}=await q;toast(error?error.message:'Saved');if(!error)onDone()};
 return <Modal title={p.id?'Edit supplement':'Add supplement'} onClose={onClose}><form className="fg" onSubmit={go}>
 <label className="f1">Name<input type="text" value={f.name} onChange={set('name')} required/></label><label>Price (₹)<input type="number" min="0" value={f.price} onChange={set('price')} required/></label><label>Stock<input type="number" min="0" value={f.stock} onChange={set('stock')} required/></label>
 <label>Category<input type="text" value={f.category||''} onChange={set('category')}/></label><label>Image URL<input type="text" value={f.image||''} onChange={set('image')}/></label><label className="f1">Description<textarea value={f.description||''} onChange={set('description')}/></label>
 <div className="acts f1"><button type="button" className="btn g" onClick={onClose}>Cancel</button><button className="btn">Save</button></div></form></Modal>;
}
export default function Products(){
 const toast=useToast(),[e,setE]=useState(null);
 const [L,run]=useLoad(async()=>(await sb().from('products').select('*').order('name')).data||[]);
 if(!L)return <p className="mu" style={{padding:30}}>Loading…</p>;
 const del=async p=>{if(!confirm('Delete '+p.name+'?'))return;const {error}=await sb().from('products').delete().eq('id',p.id);toast(error?'Cannot delete (used in orders). Set stock to 0 instead.':'Deleted');run()};
 const stk=async(p,n)=>{await sb().from('products').update({stock:Math.max(0,p.stock+n)}).eq('id',p.id);run()};
 return <Page title="Supplements" sub={`${L.length} products`} right={<button className="btn" onClick={()=>setE({name:'',price:'',stock:0})}>+ Add supplement</button>}>
 <div className="card"><table><thead><tr>{['Product','Category','Price','Stock','',''].map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{L.map(p=><tr key={p.id}><td>{p.name}</td><td>{p.category||'–'}</td><td>{inr(p.price)}</td><td style={{color:p.stock<=5?'#e5484d':undefined}}><button className="btn g s" onClick={()=>stk(p,-1)} aria-label="Decrease">−</button> {p.stock} <button className="btn g s" onClick={()=>stk(p,1)} aria-label="Increase">+</button></td><td><button className="btn g s" onClick={()=>setE(p)}>Edit</button></td><td><button className="btn d s" onClick={()=>del(p)}>Delete</button></td></tr>)}</tbody></table></div>
 {e&&<Form p={e} onClose={()=>setE(null)} onDone={()=>{setE(null);run()}}/>}</Page>;
}
