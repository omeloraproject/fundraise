import { Card, ContentContainer, PageTitle, PageDescription, typography } from "@omelora/sunrise";
import { SiteHeader } from "@/components/SiteHeader";
import type { ReactNode } from "react";
import Image from "next/image";
import { RegistrationProject } from "./RegistrationProject";
import type { RegistrationProjectInfo } from "./RegistrationProject";

export function RegistrationShell({ children, project }: {
  children: ReactNode;
  project?: RegistrationProjectInfo;
}) {
  if (project) {
    return (
      <div className="min-h-screen bg-[var(--sr-cream)]">
        <SiteHeader fundraise registration signIn />

        <ContentContainer className="flex-1">
          <div className="mx-auto grid max-w-5xl items-start gap-6 py-8 min-[861px]:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">

            <main className="min-w-0 min-[861px]:col-start-2 min-[861px]:row-start-1">
              <Card variant="outline">
                <header className="mb-6">
                  <PageTitle>Fundraise with your club</PageTitle>
                  <PageDescription>
                    Set up your club's fundraiser in a few steps.
                  </PageDescription>
                </header>

                {children}
              </Card>
            </main>

            <aside className="min-w-0 space-y-5 min-[861px]:col-start-1 min-[861px]:row-start-1">
              <RegistrationProject project={project} sidebar />

              <section>
                <h2 className={`mb-3 ${typography.sectionTitle}`}>
                  Our community
                </h2>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { src: "club-1", alt: "Students hosting a fundraiser" },
                    { src: "club-2", alt: "Student volunteers at their fundraising table" },
                    { src: "club-3", alt: "Members of a student service club" },
                    { src: "community-2", alt: "Students gathered in their classroom" },
                  ].map(photo => (
                    <Image
                      key={photo.src}
                      src={`/images/clubs/${photo.src}.webp`}
                      alt={photo.alt}
                      width={320}
                      height={210}
                      className="aspect-[3/2] w-full rounded-md object-cover"
                    />
                  ))}
                </div>
              </section>
            </aside>
          </div>
        </ContentContainer>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--sr-cream)]">
      <SiteHeader fundraise />
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <Card variant="outline">
            {children}
          </Card>
        </div>
      </main>
    </div>
  );
}
