import Link from 'next/link';
import { Button, Input, Notice, PageHeader, ReviewPage, SectionCard, SectionTitle, textLink } from '@omelora/sunrise';
import { SUPPORT_EMAIL } from '@/lib/fundraise/links';
import { GiveForm } from '@/components/give/GiveForm';
import { clubPageUrl } from '@/lib/fundraise/club-links';
import { CopyLink } from '../invite/copy-link';
import { YourPage } from '../your-page';
import { money } from '@/lib/fundraise/project-data';
import { portalData } from '@/lib/fundraise/portal-data';
import { reportFunds } from './actions';

export default async function Funds() {
  const teams = await portalData();
  return (
    <ReviewPage width="md">
      <PageHeader title="Send Money" />
      {teams.map(t => {
        const p = t.participation.length === 1 ? t.participation[0] : null;
        const submitted = !!p?.fields['Funds Submitted'];
        return (
          <SectionCard key={t.id}>
            <SectionTitle>{t.name}</SectionTitle>
            {!p ? <div className="mt-4"><Notice>Your club isn&apos;t set up for this project yet.</Notice></div> : (
              <div className="mt-4 space-y-6">
                {submitted ? null : (
                  <div>
                    {t.results && t.results.net > 0 ? (
                      <p className="text-base text-foreground">You have <strong>{money(t.results.net)}</strong> to send: {money(t.results.collected)} collected, minus {money(t.results.spent)} spent.</p>
                    ) : null}
                    <h3 className="mt-4 text-base font-semibold text-foreground">Did you collect cash? Here&apos;s how to send it in.</h3>
                    <ol className="mt-4 space-y-4">
                      {[
                        ["Put the cash in your club's account", "Your advisor or treasurer can do this. The cash stays with your club."],
                        [`Pay ${t.results && t.results.net > 0 ? money(t.results.net) : "the total"} below with your club's card`, "You shouldn't have to use your own money or your own card."],
                      ].map(([title, text], i) => (
                        <li key={title} className="flex items-start gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-sm font-semibold text-foreground">{i + 1}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-foreground">{title}</p>
                            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                    {t.page?.code ? (
                      <div className="mt-5 space-y-3">
                        <p className="text-sm leading-relaxed text-muted-foreground"><strong className="text-foreground">Does your advisor have the card?</strong> Send them your club&apos;s page. They can pay the total there.</p>
                        <CopyLink label="Your club's page" url={clubPageUrl(t.page.slug)} />
                      </div>
                    ) : null}
                    <p className="mt-4 text-sm leading-relaxed text-muted-foreground"><strong className="text-foreground">No club card?</strong> You can mail us a check. Email <a className={textLink} href={'mailto:' + SUPPORT_EMAIL + '?subject=Mailing%20a%20check'}>{SUPPORT_EMAIL}</a> and we&apos;ll tell you where to send it.</p>
                  </div>
                )}
                <p className="text-sm text-muted-foreground">Raised on your club&apos;s page so far: <strong className="text-foreground">{money(t.verified)}</strong></p>
                {t.page?.code ? <GiveForm code={t.page.code} /> : <YourPage id={p.id} page={t.page} editable={t.editable} />}
                {t.results ? (
                  <div className="space-y-3 border-t border-border pt-5">
                    {submitted ? <Notice tone="success">We have your money. Thank you! Email us if something changed.</Notice>
                      : <p className="text-sm text-muted-foreground">Is the amount off? <Link className={textLink} href="/portal/results">Change your answers</Link></p>}
                  </div>
                ) : <form action={reportFunds} className="space-y-5 border-t border-border pt-5">
                  <input type="hidden" name="id" value={p.id} />
                  <p className="text-sm leading-relaxed text-muted-foreground">Not ready to send it yet? Tell us how much you&apos;ve collected so we know it&apos;s coming. This isn&apos;t a payment, and it won&apos;t show on your page.</p>
                  <fieldset disabled={!t.editable || submitted} className="flex flex-col gap-5">
                    <Input label="Amount collected so far (USD)" id={'amount-' + p.id} name="amount" type="number" min="0" max="1000000" step="0.01" required defaultValue={Number(p.fields['Reported Cents'] || 0) / 100} />
                    <div><Button type="submit" variant="outline">Save amount</Button></div>
                  </fieldset>
                  {submitted ? <Notice tone="success">We have your money. Thank you! Email us if something changed.</Notice> : null}
                </form>}
                <p className="border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">Stuck? Email <a className={textLink} href={'mailto:' + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>.</p>
              </div>
            )}
          </SectionCard>
        );
      })}
    </ReviewPage>
  );
}
