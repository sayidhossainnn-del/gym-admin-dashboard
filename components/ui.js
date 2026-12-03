'use client';
import * as Dialog from '@radix-ui/react-dialog';
import {Toaster,toast} from 'sonner';
import {createContext,useContext,useState,useCallback,useEffect} from 'react';
import {ST,SL} from '@/lib/util';
const Ctx=createContext(()=>{});
export const useToast=()=>useContext(Ctx);
export function ToastProvider({children}){
 return <Ctx.Provider value={toast}>{children}<Toaster position="top-center" richColors closeButton duration={2600}/></Ctx.Provider>;
}
export const Status=({s})=><span className="st"><i style={{background:ST[s]}}/>{SL[s]}</span>;
export function Modal({title,onClose,children,wide}){
 return <Dialog.Root open onOpenChange={open=>!open&&onClose()}><Dialog.Portal><Dialog.Overlay className="sheet-overlay"/><Dialog.Content className={'sheet-content'+(wide?' wide':'')} aria-describedby={undefined}><div className="sheet-grabber"/><header className="sheet-header"><Dialog.Title>{title}</Dialog.Title><Dialog.Close className="sheet-close" aria-label="Close">×</Dialog.Close></header><div className="sheet-body">{children}</div></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
export const Table=({head,children,empty})=><div className="card"><table><thead><tr>{head.map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table>{!children||(Array.isArray(children)&&!children.length)?<p className="mu" style={{padding:12}}>{empty||'Nothing here yet.'}</p>:null}</div>;
export const Page=({title,sub,right,children})=><div className="pgc"><div className="gr"><div><h1>{title}</h1>{sub&&<div className="sb">{sub}</div>}</div>{right&&<div className="row" style={{margin:0}}>{right}</div>}</div>{children}</div>;
export const Button=({variant='default',className='',...props})=><button className={`btn ${variant==='outline'?'g':''} ${variant==='destructive'?'d':''} ${className}`} {...props}/>;
export const Badge=({variant='default',className='',...props})=><span className={`status-badge ${variant} ${className}`} {...props}/>;
export const Input=props=><input className="input" {...props}/>;
export const Avatar=({children,className='',...props})=><span className={`avatar ${className}`} {...props}>{children}</span>;
export const Skeleton=({className=''})=><span className={`skeleton ${className}`} aria-hidden="true"/>;
export function useLoad(fn,deps=[]){
 const [d,setD]=useState(null),[l,setL]=useState(true);
 const run=useCallback(async()=>{setL(true);try{setD(await fn())}catch(e){console.error(e);setD(null)}setL(false)},deps);// eslint-disable-line
 useEffect(()=>{run()},[run]);
 return [d,run,l];
}
