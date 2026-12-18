import { Notice } from "@omelora/sunrise";

/** Says so when club sign-up links won't work, and why. */
export function LinksNotice({ project }: { project: { current: boolean; registrationOpen: boolean } }) {
  if (!project.current) return <Notice>Sign-up links only work for the current project, so you won&apos;t see any here.</Notice>;
  if (project.registrationOpen) return null;
  return <Notice tone="warning">Sign-ups are closed, so club links won&apos;t work yet. Check Registration Open on this project in Airtable before you send them.</Notice>;
}
