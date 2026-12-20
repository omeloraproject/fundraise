import { longDate } from "@/lib/format";
import { ProjectCard, Breadcrumbs } from "@omelora/sunrise";

export type RegistrationProjectInfo = {
  id: string;
  name: string;
  dates: string;
  summary?: string;
  story?: string;
  end?: string;
  href: string;
};

export function RegistrationBreadcrumbs({
  project
}: {
  project: RegistrationProjectInfo;
}) {
  return (
    <Breadcrumbs items={[
      { label: "Projects", href: "https://www.omelora.org/projects" },
      { label: project.name, href: project.href },
      { label: "Club registration" },
    ]} />
  );
}

export function RegistrationProject({
  project,
  sidebar = false,
}: {
  project: RegistrationProjectInfo;
  sidebar?: boolean;
}) {
  return (
    <div className={sidebar ? "" : "mt-6"}>
      {!sidebar && (
        <p className="mb-2 text-sm text-muted-foreground">
          Registering your club for
        </p>
      )}
      <ProjectCard
        compact={!sidebar}
        title={project.name}
        metadata={project.end ? `Ends ${longDate(project.end)}` : undefined}
        summary={project.summary || project.story || undefined}
        newTab
        href={project.href}
        imageUrl={`/api/project-photo/${project.id}`}
        teams={[]}
      />
    </div>
  );
}
