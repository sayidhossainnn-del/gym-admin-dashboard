'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {sb} from '@/lib/supabase';
export default function Login(){
 const r=useRouter(),[e,setE]=useState(''),[p,setP]=useState(''),[m,setM]=useState(typeof window!='undefined'&&location.search.includes('e=1')?'This account is not an admin.':''),[b,setB]=useState(false);
 const go=async ev=>{ev.preventDefault();setB(true);setM('');const {error}=await sb().auth.signInWithPassword({email:e,password:p});if(error){setM(error.message);setB(false)}else r.replace('/')};
 return <form className="lgn" onSubmit={go}><h1>SM Fitness Admin</h1><div className="mu">Sign in to continue</div>
 <label className="lab">Email<input type="email" value={e} onChange={x=>setE(x.target.value)} required autoComplete="username"/></label>
 <label className="lab">Password<input type="password" value={p} onChange={x=>setP(x.target.value)} required autoComplete="current-password"/></label>
 {m&&<div className="err" role="alert">{m}</div>}<button className="btn" disabled={b}>{b?'Signing in…':'Sign in'}</button></form>;
}
