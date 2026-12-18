import { ExternalLink, MessageCircle } from "lucide-react";
import { EmptyState, ReviewPage, SectionLabel, buttonClasses } from "@omelora/sunrise";
import { AdminHeader } from "@/components/dashboard/AdminHeader";
import { CopyButton } from "@/components/dashboard/CopyButton";
import { requireFundraiseAdmin } from "@/lib/fundraise/admin";
import { getChats } from "@/lib/fundraise/admin-data";

const AIRTABLE = `https://airtable.com/${process.env.AIRTABLE_BASE_ID}/tblAHC42OuG0YxwIe`;

export default async function ChatsPage() {
  await requireFundraiseAdmin();
  const chats = await getChats();
  const years = [...new Set(chats.map(c => c.year))];

  return (
    <ReviewPage>
      <AdminHeader title="Chats">
        <a className={buttonClasses({ variant: "outline", size: "sm" })} href={AIRTABLE} target="_blank" rel="noopener noreferrer">
          Add a chat <ExternalLink className="h-4 w-4" />
        </a>
      </AdminHeader>
      {!chats.length ? <EmptyState>No chats yet. Press Add a chat, put its name and link in Airtable, then press Refresh.</EmptyState> : null}
      {years.map(year => (
        <section key={year || "none"} className="flex flex-col gap-3">
          {years.length > 1 || year ? <SectionLabel className="mt-2 px-1">{year || "No school year"}</SectionLabel> : null}
          {chats.filter(c => c.year === year).map(c => (
            <div key={c.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-background p-5">
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-500 text-white"><MessageCircle className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1 basis-40">
                <h2 className="text-base font-semibold text-foreground">{c.name}</h2>
                {c.region ? <p className="text-sm text-muted-foreground">{c.region}</p> : null}
                {c.notes ? <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{c.notes}</p> : null}
              </div>
              {c.link ? (
                <div className="flex gap-2">
                  <CopyButton text={c.link} label="Copy link" />
                  <a className={buttonClasses({ size: "sm", className: "whitespace-nowrap" })} href={c.link} target="_blank" rel="noopener noreferrer">
                    Open chat <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              ) : <span className="text-sm text-muted-foreground">Add its link in Airtable</span>}
            </div>
          ))}
        </section>
      ))}
    </ReviewPage>
  );
}
