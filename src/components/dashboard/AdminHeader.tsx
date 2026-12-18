"use client";
import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button, PageHeader, useToast } from "@omelora/sunrise";
import type { ReactNode } from "react";
import { refreshAdmin } from "@/app/admin/actions";

/** Page title with the project picker and the Refresh button. */
export function AdminHeader({ title, projects, projectId, children }: {
  title: string;
  /** Leave out on pages that show every project. */
  projects?: { id: string; name: string; current: boolean }[];
  projectId?: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { push } = useToast();
  const [busy, startTransition] = useTransition();

  return (
    <PageHeader wrap title={title} actions={
      <div className="flex flex-wrap items-center gap-2">
        {projects && projects.length > 1 ? (
          <select
            aria-label="Project"
            value={projectId}
            onChange={e => {
              const picked = projects.find(p => p.id === e.target.value);
              startTransition(() => router.push(pathname + (picked?.current ? "" : "?project=" + e.target.value)));
            }}
            className="h-8 max-w-[180px] truncate sm:max-w-[240px] rounded-md border border-input bg-background px-2 text-sm text-foreground"
          >
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        ) : null}
        {children}
        <Button variant="outline" size="sm" disabled={busy} onClick={() => startTransition(async () => {
          const { ok } = await refreshAdmin().catch(() => ({ ok: false }));
          if (!ok) push("Couldn't reach Airtable. Try again in a minute.", "error");
        })}>
          Refresh <RefreshCw className={"h-4 w-4" + (busy ? " animate-spin" : "")} />
        </Button>
      </div>
    } />
  );
}
