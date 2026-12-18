import Image from "next/image";
import Link from 'next/link';
import { CalendarDays, FileText, Image as ImageIcon, Mail, MessageCircle, Video } from 'lucide-react';
import { DashboardHeader, DashboardPage, LinkCard, SectionCard, SectionLabel } from '@omelora/sunrise';
import { OFFICE_HOURS_URL, SUPPORT_EMAIL } from '@/lib/fundraise/links';
import { portalData } from '@/lib/fundraise/portal-data';
import { httpsUrl, projectId, str } from '@/lib/fundraise/project-data';
import { read } from '@/lib/fundraise/tables';

export default async function Resources() {
  const [, project] = await Promise.all([portalData(), read.currentProject()]);
  const f = project?.fields || {};
  const materials = httpsUrl(f['Resources URL']);
  const groupChat = httpsUrl(f['Group Chat URL']);
  const booking = httpsUrl(f['Booking URL']);
  const icon = "h-5 w-5";

  return (
    <DashboardPage>
      <DashboardHeader title="Resources" description={str(f['Project Name']) || undefined} />
      {str(f.Summary) ? <SectionCard><p className="whitespace-pre-wrap text-base leading-relaxed text-foreground">{str(f.Summary)}</p></SectionCard> : null}
      <section className="flex flex-col gap-3">
        <SectionLabel className="px-1">Materials</SectionLabel>
        <LinkCard link={Link} href="/portal/poster" title="Fundraiser poster" description="Make and download a poster for your event" icon={<ImageIcon className={icon} />} iconClassName="bg-primary text-white" />
        {materials ? <LinkCard external href={materials} title="Project materials" description="Photos and files to share" icon={<FileText className={icon} />} iconClassName="bg-green-500 text-white" />
          : <p className="px-1 text-sm text-muted-foreground">Project materials are coming soon.</p>}
      </section>
      <section className="flex flex-col gap-3">
        <SectionLabel className="px-1">Support</SectionLabel>
        {booking ? <LinkCard external href={booking} title="Book your kickoff" description="Plan your fundraiser with the Omelora team" icon={<CalendarDays className={icon} />} /> : null}
        <LinkCard external href={OFFICE_HOURS_URL} title="Office hours" description="Saturdays, 8 to 9 p.m. Eastern" icon={<Video className={icon} />} />
        {groupChat ? <LinkCard external href={groupChat} title="Instagram group chat" description="Updates from Omelora and other clubs" icon={<MessageCircle className={icon} />} /> : null}
        <LinkCard href={'mailto:' + SUPPORT_EMAIL} title="Email us" description={SUPPORT_EMAIL} icon={<Mail className={icon} />} />
      </section>
      {projectId() === 'recK4yJnH8E1buTX6' && groupChat ? (
        <SectionCard>
          <div className="flex flex-wrap items-center gap-6">
            <Image src="/images/computer-lab-qr.png" alt="QR code for the Computer Lab Instagram group chat" width={160} height={160} className="h-40 w-40 rounded-lg" />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">Scan this with your phone to join the group chat.</p>
          </div>
        </SectionCard>
      ) : null}
    </DashboardPage>
  );
}
