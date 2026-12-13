import { notFound } from "next/navigation";
import { requireFundraiseAdmin } from "@/lib/phase2/admin";
import { getRecord } from "@/lib/airtable";
import { projectId, links, str, money } from "@/lib/phase2/project-data";
import { ReviewPage, PageHeader, SectionCard } from "@omelora/sunrise";
export default async function TeamDetail({params}:{params:Promise<{id:string}>}) {
 await requireFundraiseAdmin();
 const {id}=await params;
 const p=await getRecord<Record<string,unknown>>("Teams History",id);
 if(!p||!links(p.fields.Project).includes(projectId())) notFound();
 const teamId=links(p.fields.Team)[0];
 const team=teamId?await getRecord<Record<string,unknown>>("Teams",teamId):null;
 return <ReviewPage><PageHeader title={str(team?.fields["Team Name"])||"Team"}/><SectionCard><dl className="grid gap-4 text-sm sm:grid-cols-2">{[["Stage",str(p.fields.Stage)],["Review",str(p.fields["Review Status"])],["Goal",money(Number(p.fields["Goal Cents"]||0)/100)],["Kickoff",p.fields["Meeting Completed"]?"Completed":p.fields["Meeting Scheduled"]?"Scheduled":"Not scheduled"],["Proposal",str(p.fields["Fundraiser Idea"])]].map(([label,value])=><div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="mt-1 whitespace-pre-wrap">{value||"Not provided"}</dd></div>)}</dl></SectionCard></ReviewPage>;
}
