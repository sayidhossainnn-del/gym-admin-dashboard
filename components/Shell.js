'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {sb} from '@/lib/supabase';
import {ToastProvider} from '@/components/ui';
const NAV=[["/","Dashboard"],["/members","Members"],["/defaulters","Defaulters"],["/orders","Orders"],["/trials","Leads"],["/whatsapp","Campaigns"],["/products","Supplements"],["/plans","Plans"],["/attendance","Attendance"],["/messages","Inbox"],["/reports","Reports"]];
export default function Shell({children}){
 const p=usePathname(),r=useRouter(),[ok,setOk]=useState(false),[dark,setDark]=useState(false),[od,setOd]=useState(0);
 useEffect(()=>{
  if(p=='/login'){setOk(true);return}
  (async()=>{
   const {data:{session}}=await sb().auth.getSession();
   if(!session)return r.replace('/login');
   const {data:pr}=await sb().from('profiles').select('role').eq('id',session.user.id).single();
   if(pr?.role!='admin'){await sb().auth.signOut();return r.replace('/login?e=1')}
   setOk(true);
   const {count}=await sb().from('member_overview').select('id',{count:'exact',head:true}).lt('days_left',-4);setOd(count||0);
  })();
 },[p,r]);
 useEffect(()=>{try{const t=localStorage.getItem('smtheme');if(t)document.documentElement.dataset.theme=t}catch{}setDark(document.documentElement.dataset.theme?document.documentElement.dataset.theme=='dark':matchMedia('(prefers-color-scheme:dark)').matches)},[]);
 const flip=()=>{const n=dark?'light':'dark';document.documentElement.dataset.theme=n;try{localStorage.setItem('smtheme',n)}catch{}setDark(!dark)};
 const out=async()=>{if(!confirm('Sign out?'))return;await sb().auth.signOut();r.replace('/login')};
 if(p=='/login')return <ToastProvider>{children}</ToastProvider>;
 if(!ok)return <p className="mu" style={{padding:40}}>Loading…</p>;
 return <ToastProvider><div className="wrap">
 <div className="top"><div className="lg"><svg width="26" height="22" viewBox="0 0 26 22"><path d="M2 20L9 2h5L7 20z" fill="#1a7a4c"/><path d="M12 20l5-12h5l-5 12z" fill="#6db58c"/></svg><b>SM</b><span>Fitness</span></div>
 <div className="tn"><nav className="pn" aria-label="Main">{NAV.map(n=><Link key={n[0]} href={n[0]} className={(n[0]=='/'?p=='/':p.startsWith(n[0]))?'on':''}>{n[1]}</Link>)}</nav>
 <Link className="set" href="/settings"><svg className="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>Settings</Link>
 <Link className="rb" href="/defaulters" aria-label="Overdue members"><svg className="i" viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/></svg>{od>0&&<i/>}</Link>
 <button className="rb" aria-label="Sign out" title="Sign out" onClick={out}><svg className="i" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></button>
 <button className="tg" role="switch" aria-checked={dark} aria-label="Dark mode" onClick={flip}><span className="kn"><svg className="i s" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg><svg className="i m" viewBox="0 0 24 24"><path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/></svg></span></button></div></div>
 <main>{children}</main></div></ToastProvider>;
}
