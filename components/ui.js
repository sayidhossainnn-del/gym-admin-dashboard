'use client';
import {createContext,useContext,useState,useCallback,useEffect} from 'react';
import {ST,SL} from '@/lib/util';
const Ctx=createContext(()=>{});
export const useToast=()=>useContext(Ctx);
export function ToastProvider({children}){
 const [t,setT]=useState('');
 const show=useCallback(m=>{setT(m);clearTimeout(show.h);show.h=setTimeout(()=>setT(''),2600)},[]);
 return <Ctx.Provider value={show}>{children}<div id="toast" className={t?'on':''} role="status">{t}</div></Ctx.Provider>;
}
export const Status=({s})=><span className="st"><i style={{background:ST[s]}}/>{SL[s]}</span>;
export function Modal({title,onClose,children,wide}){
 useEffect(()=>{const k=e=>e.key=='Escape'&&onClose();addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[onClose]);
 return <div className="ov" onMouseDown={e=>e.target==e.currentTarget&&onClose()}><div className={'md'+(wide?' w':'')} role="dialog" aria-modal="true"><h2>{title}<button onClick={onClose} aria-label="Close">×</button></h2>{children}</div></div>;
}
export const Table=({head,children,empty})=><div className="card"><table><thead><tr>{head.map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table>{!children||(Array.isArray(children)&&!children.length)?<p className="mu" style={{padding:12}}>{empty||'Nothing here yet.'}</p>:null}</div>;
export const Page=({title,sub,right,children})=><div className="pgc"><div className="gr"><div><h1>{title}</h1>{sub&&<div className="sb">{sub}</div>}</div>{right&&<div className="row" style={{margin:0}}>{right}</div>}</div>{children}</div>;
export function useLoad(fn,deps=[]){
 const [d,setD]=useState(null),[l,setL]=useState(true);
 const run=useCallback(async()=>{setL(true);try{setD(await fn())}catch(e){console.error(e);setD(null)}setL(false)},deps);// eslint-disable-line
 useEffect(()=>{run()},[run]);
 return [d,run,l];
}
