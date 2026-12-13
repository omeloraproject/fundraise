'use client';
import { Button, Input } from '@omelora/sunrise';
import { useState } from 'react';
export function PrintPoster({team,idea,date,donationUrl}:{team:string;idea:string;date:string;donationUrl:string}){
 const [title,setTitle]=useState(idea||'Support our fundraiser');
 const [details,setDetails]=useState('Help us support the Omelora Computer Lab project.');
 function download(){
 const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const lines=(s:string)=>s.match(/.{1,42}(?:\s|$)|.{1,42}/g)||[];
 const block=(s:string,y:number,size:number)=>lines(s).slice(0,8).map((line,i)=>`<text x="400" y="${y+i*(size+12)}" text-anchor="middle" font-size="${size}">${esc(line.trim())}</text>`).join('');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1100" viewBox="0 0 800 1100"><rect width="800" height="1100" fill="#fff8ed"/><g fill="#333" font-family="Arial">${block(team,90,24)}${block(title,260,36)}${block(details,690,24)}${block(date,940,24)}${block(donationUrl,990,16)}</g></svg>`;
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})); const a=document.createElement('a');a.href=url;a.download='fundraiser-poster.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <div className="mt-4 flex flex-col gap-3"><label>Poster title<Input value={title} maxLength={120} onChange={e=>setTitle(e.target.value)}/></label><label>Details<textarea className="block w-full rounded-md border p-3" value={details} maxLength={240} onChange={e=>setDetails(e.target.value)}/></label><div className="rounded-lg border bg-white p-8 text-center"><p>{team}</p><h2 className="my-6 text-2xl font-semibold">{title}</h2><p>{details}</p><p className="mt-4">{date}</p><p className="break-all text-sm">{donationUrl}</p></div><Button onClick={download}>Download poster</Button></div>;
}
