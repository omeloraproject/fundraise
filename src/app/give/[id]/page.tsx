import { notFound } from 'next/navigation';
import { clubFundraiser } from '@/lib/phase2/givebutter-clubs';
import { money } from '@/lib/phase2/project-data';
export default async function Give({params}:{params:Promise<{id:string}>}) {
 const f=await clubFundraiser((await params).id);
 if(!f||!f.checkout)notFound();
 return <main className="mx-auto max-w-xl space-y-4 p-8"><h1 className="text-2xl font-semibold">{f.name}</h1><p>{f.idea}</p><p>Fundraising goal: {money(f.goal)}</p><a className="inline-block rounded-lg bg-primary px-5 py-3 text-primary-foreground" href={f.checkout.url}>{f.method === "ticketed-event" ? "Get tickets on Givebutter" : f.method === "product-sale" ? "Shop on Givebutter" : "Donate on Givebutter"}</a><p className="text-sm text-muted-foreground">Payments are processed securely by Givebutter.</p></main>;
}
