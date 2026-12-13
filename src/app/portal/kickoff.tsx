import { Button } from '@omelora/sunrise';
import { saveKickoff } from './kickoff-actions';
export function Kickoff({id,editable,scheduled,completed}:{id:string;editable:boolean;scheduled:boolean;completed:boolean}) {
 return <div className="mt-4 space-y-3"><h3 className="font-medium">Kickoff meeting</h3><p className="text-sm">{completed?'Kickoff completed':scheduled?'Kickoff scheduled (self-reported)':'Schedule your kickoff meeting'}</p>{!completed&&<><a href="about:blank" target="_blank" rel="noopener noreferrer" className="underline">Book your kickoff meeting</a>{editable&&<form action={saveKickoff} className="flex flex-wrap items-center gap-3"><input type="hidden" name="id" value={id}/><label className="flex items-center gap-2"><input type="checkbox" name="scheduled" defaultChecked={scheduled}/>I&apos;ve booked my kickoff meeting</label><Button type="submit">Save status</Button></form>}</>}</div>;
}
