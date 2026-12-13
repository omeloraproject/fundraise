"use client";
import { useState, useRef } from "react";
import { Card, CardContent, Button, Input } from "@omelora/sunrise";
import ClubPicker from "./club-picker";
const steps = ["Your club", "About you", "Your fundraiser", "Review"];
export default function GuidedRegistration({clubs,email,submit}:{clubs:{id:string;name:string;location:string}[];email:string;submit:(form:FormData)=>Promise<void>}) {
 const [step,setStep]=useState(0);
 const [summary,setSummary]=useState<string[]>([]);
 const form=useRef<HTMLFormElement>(null);
 const panels=useRef<(HTMLDivElement|null)[]>([]);
 function next(){
  const fields=panels.current[step]?.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>("input,select,textarea");
  for(const field of Array.from(fields||[])){if(field.getClientRects().length && !field.reportValidity())return;}
  if(!form.current)return;
  const data=new FormData(form.current);
  if(step===0 && !data.get("teamId")){alert("Please select your club or choose the option to add it.");return;}
  setSummary([clubs.find(c=>c.id===data.get("teamId"))?.name||String(data.get("clubName")||""),String(data.get("name")||""),String(data.get("idea")||""),String(data.get("method")||""),String(data.get("goal")||"0"),String(data.get("eventDate")||"Not decided")]);
  setStep(step+1);
 }
 return <main className="min-h-screen bg-sunrise-50 px-4 py-10"><div className="mx-auto max-w-2xl space-y-6">
 <nav aria-label="Registration progress" className="grid grid-cols-4 gap-2 text-center">{steps.map((label,i)=><div key={label} aria-current={step===i?"step":undefined} className="flex flex-col items-center gap-2"><span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${i<=step?"bg-primary text-primary-foreground":"bg-muted text-muted-foreground"}`}>{i+1}</span><span className="text-xs text-muted-foreground">{label}</span></div>)}</nav>
 <Card variant="outline" className="border-2"><CardContent className="space-y-5 p-2 sm:p-4"><form ref={form} action={submit} onSubmit={e=>{if(step!==3){e.preventDefault();next();}}}>
 <div ref={el=>{panels.current[0]=el;}} hidden={step!==0} className="space-y-4"><h1 className="text-2xl font-semibold">Which club are you part of?</h1><p className="text-sm leading-relaxed text-muted-foreground">We have already added many clubs to Fundraise, so you may find yours below.</p><ClubPicker clubs={clubs}/></div>
 <div ref={el=>{panels.current[1]=el;}} hidden={step!==1} className="space-y-4"><h1 className="text-2xl font-semibold">Tell us about yourself</h1><p className="text-sm leading-relaxed text-muted-foreground">Only one club leader needs to register. You can invite your fellow leaders later.</p><Input label="Your full name" name="name" required maxLength={120}/><Input label="Verified email address" value={email} readOnly/></div>
 <div ref={el=>{panels.current[2]=el;}} hidden={step!==2} className="space-y-4"><h1 className="text-2xl font-semibold">How would your club like to fundraise?</h1><p className="text-sm leading-relaxed text-muted-foreground">You do not need to have everything figured out yet. We will help you along the way!</p><label className="block text-sm font-medium">Fundraiser idea<textarea name="idea" required maxLength={2000} className="mt-2 w-full rounded-lg border border-border bg-background p-3"/></label><label className="block text-sm font-medium">Fundraiser method<select name="method" className="mt-2 w-full rounded-lg border border-border bg-background p-3"><option value="donation">Direct donations</option><option value="ticketed-event">Ticketed event</option><option value="product-sale">Product sale</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option></select></label><Input label="Goal (USD)" name="goal" type="number" min="0" step="0.01"/><Input label="Event date (optional)" name="eventDate" type="date" min="2027-01-01" max="2027-02-28"/></div>
 <div hidden={step!==3} className="space-y-4"><h1 className="text-2xl font-semibold">Review your registration</h1><p className="text-sm text-muted-foreground">Our team will review your information before granting club access.</p><dl className="space-y-3">{["Club","Your name","Fundraiser idea","Method","Goal (USD)","Event date"].map((label,i)=><div key={label}><dt className="text-xs font-medium text-muted-foreground">{label}</dt><dd className="text-sm">{summary[i]}</dd></div>)}</dl></div>
 <div className="mt-6 flex justify-between gap-3"><Button type="button" variant="outline" onClick={()=>setStep(step-1)} disabled={step===0}>Back</Button>{step===3?<Button type="submit" variant="primary">Submit registration</Button>:<Button type="button" variant="primary" onClick={next}>Next</Button>}</div>
 </form></CardContent></Card><p className="text-center text-xs text-muted-foreground">Need help? <a href="mailto:kyra@omelora.org" className="underline">kyra@omelora.org</a></p></div></main>;
}
