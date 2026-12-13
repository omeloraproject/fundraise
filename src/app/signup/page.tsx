import { Card, CardContent, Button } from "@omelora/sunrise";
import { Users, ClipboardCheck, CalendarDays, HandHeart } from "lucide-react";
const steps = [
 {icon:Users,title:"Register your club",description:"Find your club and tell us how you would like to fundraise."},
 {icon:ClipboardCheck,title:"Get approved",description:"Our team confirms your registration and club affiliation."},
 {icon:CalendarDays,title:"Meet with our team",description:"Invite fellow leaders and schedule your kickoff meeting."},
 {icon:HandHeart,title:"Start fundraising",description:"Access your fundraising tools, resources and support."},
];
export default async function Signup({searchParams}:{searchParams:Promise<{ref?:string}>}){
 const {ref}=await searchParams;
 const destination="/register"+(typeof ref==="string"&&/^[a-f0-9]{64}$/.test(ref)?"?ref="+ref:"");
 return <main className="flex min-h-screen items-center justify-center bg-sunrise-50 px-4 py-10"><Card variant="elevated" className="w-full max-w-5xl border border-border shadow-lg"><CardContent className="flex flex-col gap-6 p-2 sm:p-4">
 <h1 className="text-center text-2xl font-semibold tracking-tight">Let&apos;s get your club fundraising!</h1>
 <p className="mx-auto max-w-xl text-center text-sm leading-relaxed text-muted-foreground">We&apos;re so excited to have your club fundraise with Omelora! We&apos;ve created Fundraise to make organizing your fundraiser as easy as possible.</p>
 <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2 min-[760px]:grid-cols-4">{steps.map(({icon:Icon,title,description})=><Card key={title} variant="outline" className="border-2 p-3"><CardContent className="space-y-2 p-0"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-500"><Icon className="h-4 w-4 text-white"/></div><h2 className="text-sm font-medium text-foreground">{title}</h2><p className="text-sm leading-relaxed text-muted-foreground">{description}</p></CardContent></Card>)}</div>
 <p className="text-sm leading-relaxed text-muted-foreground">Only one leader from your club needs to register. You can invite your fellow club leaders later. You don&apos;t need to have everything figured out yet. We&apos;ll help you along the way!</p>
 <form action={destination} method="get">{typeof ref==="string"&&/^[a-f0-9]{64}$/.test(ref)?<input type="hidden" name="ref" value={ref}/>:null}<Button type="submit" variant="primary" size="lg" className="w-full">Let&apos;s get started</Button></form>
 <p className="text-center text-xs leading-relaxed text-muted-foreground">Already set up your club? <a href="/signin" className="font-medium text-primary underline">Sign in to Fundraise</a>.</p>
 <p className="text-center text-xs text-muted-foreground">Need help? <a href="mailto:kyra@omelora.org" className="underline">kyra@omelora.org</a></p>
 </CardContent></Card></main>;
}
