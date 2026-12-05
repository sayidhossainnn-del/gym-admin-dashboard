'use client';
import {useEffect} from 'react';
export default function AppError({error,reset}){
 useEffect(()=>{console.error(error)},[error]);
 return <main className="pgc"><section className="card"><h1>Something went wrong</h1><p className="sb">This page could not load. Try again.</p><button className="btn" onClick={()=>reset()}>Retry</button></section></main>;
}
