import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { canEdit, canAccessTeam, assertCaptainCapacity, participationKey, verifiedTotals, validateAllocations, conversion, validateFundraiser, selectProspects, activityTier, verifiedLiaisonMatch, type Contribution, type CaptainTerm } from '../src/lib/fundraise/domain.ts';
import { verifySignature, transactionKey } from '../src/lib/fundraise/payments.ts';
import { classifyContact, contacted, planImport } from '../src/lib/fundraise/backfill.ts';
import { packSignUp, openSignUp } from '../src/lib/fundraise/sign-up-token.ts';
import { searchClubs } from '../src/lib/fundraise/club-search.ts';
import { NO_IDEA, realIdea } from '../src/lib/fundraise/idea.ts';
const payment: Contribution={key:'p1',campaignId:'c',teamId:'t',currency:'USD',mode:'live',status:'verified',grossCents:10000,refundCents:1000,feeCents:300,offlineReportKey:'cash1'};
test('cash remittance and duplicate delivery count once, test/pending excluded',()=>{
 assert.deepEqual(verifiedTotals([payment,payment,{...payment,key:'p2',mode:'test'},{...payment,key:'p3',status:'pending'}],'c'),{receivedCents:9000,feeCents:300,netCents:8700});
});
test('conflicting snapshots and invalid money fail closed',()=>{
 assert.throws(()=>verifiedTotals([payment,{...payment,refundCents:2000}],'c'));
 for(const n of [-1,1.5,NaN,Infinity])assert.throws(()=>verifiedTotals([{...payment,grossCents:n}],'c'));
 assert.throws(()=>verifiedTotals([{...payment,refundCents:10001}],'c'));
});
test('allocations cannot exceed net, duplicate projects or sandbox receipts',()=>{
 assert.equal(validateAllocations(payment,[{contributionKey:'p1',projectId:'a',amountCents:8700}]),8700);
 assert.throws(()=>validateAllocations(payment,[{contributionKey:'p1',projectId:'a',amountCents:8701}]));
 assert.throws(()=>validateAllocations({...payment,mode:'test'},[]));
 assert.throws(()=>validateAllocations(payment,[{contributionKey:'p1',projectId:'a',amountCents:1},{contributionKey:'p1',projectId:'a',amountCents:1}]));
});
const terms:CaptainTerm[]=Array.from({length:5},(_,i)=>({captainId:String(i),email:`captain${i}@example.test`,teamId:'t',start:'2027-01-01',end:null,access:'approved'}));
test('five captain limit counts unique active identities and permits retries',()=>{
 assert.throws(()=>assertCaptainCapacity(terms,'t','six','2027-01-10'));
 assertCaptainCapacity(terms,'t','0','2027-01-10');
 assertCaptainCapacity(terms,'other','six','2027-01-10');
});
test('historical records and email entry do not authorize access',()=>{
 assert.equal(canEdit(null,'t',terms,'2027-01-10'),false);
 assert.equal(canEdit('CAPTAIN0@example.test','t',terms,'2027-01-10'),true);
 assert.equal(canEdit('captain0@example.test','other',terms,'2027-01-10'),false);
 assert.equal(canEdit('captain0@example.test','t',[{...terms[0],start:null}],'2027-01-10'),false);
 assert.equal(canEdit('captain0@example.test','t',[{...terms[0],end:'2027-01-09'}],'2027-01-10'),false);
});
test('participation keys cannot collide at delimiters',()=>assert.notEqual(participationKey('a:b','c'),participationKey('a','b:c')));
test('unknown denominators remain unknown',()=>{assert.equal(conversion(0,null),null);assert.equal(conversion(0,0),null);assert.equal(conversion(10,100),.1);assert.throws(()=>conversion(5,4));});
test('fundraiser dates and methods validated',()=>{
 assert.throws(()=>validateFundraiser({idea:'Sale',method:'offline',goalCents:200,eventDate:'2027-03-01'}));
 assert.throws(()=>validateFundraiser({idea:'Sale',method:'offline',goalCents:200,eventDate:'2027-02-30'}));
 assert.equal(validateFundraiser({idea:' Sale ',method:'hybrid',goalCents:200,eventDate:'2027-02-28'}).idea,'Sale');
});
test('unknown activity is not inactive; partners prioritized',()=>{
 const rows=[{id:'a',name:'A',previousPartner:false,organization:'Key Club',excluded:false,evidence:[]},{id:'b',name:'B',previousPartner:true,organization:'Other',excluded:false,evidence:[]}];
 assert.equal(activityTier([],'2026-12-12'),'unknown');assert.equal(selectProspects(rows,1,'2026-12-12')[0].id,'b');
 assert.equal(activityTier([{url:'https://example.test',observedOn:'2026-12-12',occurredOn:'2027-01-01',claim:'Future event'}],'2026-12-12'),'unknown');
});
test('liaison mapping requires known term and recent evidence',()=>assert.equal(verifiedLiaisonMatch({organization:'Key Club',district:'NY',division:'8',termStart:null,termEnd:null,evidence:[]},'2026-12-12'),false));
test('signature verifies raw bytes, freshness and secret rotation',()=>{
 const raw='{"id":"test"}',time=1000,secret='test-secret',sig=createHmac('sha256',secret).update(`${time}.${raw}`).digest('hex');
 assert.equal(verifySignature(raw,`t=${time},v1=${'0'.repeat(64)},v1=${sig}`,secret,time),true);
 assert.equal(verifySignature(raw+' ',`t=${time},v1=${sig}`,secret,time),false);
 assert.equal(verifySignature(raw,`t=${time},v1=${sig}`,secret,time+301),false);
 assert.equal(verifySignature(raw,`t=${time},v1=x`,secret,time),false);
 assert.notEqual(transactionKey('fundraiseup','test','1'),transactionKey('fundraiseup','live','1'));
});
test('advisors stay distinct; compound names require review',()=>{
 assert.equal(classifyContact({id:'1',name:'Example Advisor',role:'Advisor',teamIds:[]}).kind,'advisor');
 assert.equal(classifyContact({id:'2',name:'A & B',role:'Advisor',teamIds:[]}).kind,'review');
 assert.equal(contacted('researched','2026-12-01'),false);assert.equal(contacted('DM sent',null),false);
});
test('imports are idempotent and preserve conflicting edits',()=>{
 const rows=[{key:'1',value:'a'}];assert.deepEqual(planImport(rows,rows),{create:[],conflicts:[]});
 assert.deepEqual(planImport(rows,[{key:'1',value:'b'}]),{create:[],conflicts:['1']});assert.throws(()=>planImport([...rows,...rows],[]));
});

test('approved advisor access requires verified identity and current term',()=>{
 const advisor={advisorId:'a',teamId:'t',email:'advisor@example.test',start:'2027-01-01',end:null,access:'approved' as const};
 assert.equal(canAccessTeam('advisor@example.test','t',[],[advisor],'2027-01-10'),true);
 assert.equal(canAccessTeam('advisor@example.test','t',[],[{...advisor,access:'unverified'}],'2027-01-10'),false);
 assert.equal(canAccessTeam('advisor@example.test','other',[],[advisor],'2027-01-10'),false);
});

import { planRegistration } from '../src/lib/fundraise/registration.ts';
test('registration reuses campaign participation and never grants access',()=>{
 const input={campaignId:'rec12345678901234',teamId:'recabcdefghijklmn',captainId:'recABCDEFGHIJKLMN',captainEmail:'a@example.test',idea:'Bake sale',method:'offline',goalCents:10000,eventDate:'2027-02-01'};
 const first=planRegistration(input,[],[],'2027-01-01');
 assert.equal(first.createParticipation,true);assert.equal(first.captainAccessStatus,'unverified');
 const again=planRegistration(input,[{key:first.participationKey,id:'rec00000000000000',campaignId:input.campaignId,teamId:input.teamId}],[],'2027-01-01');
 assert.equal(again.createParticipation,false);assert.equal(again.participationId,'rec00000000000000');
 assert.throws(()=>planRegistration(input,[{key:first.participationKey,id:'rec00000000000000',campaignId:input.campaignId,teamId:input.teamId},{key:first.participationKey,id:'rec11111111111111',campaignId:input.campaignId,teamId:input.teamId}],[],'2027-01-01'));
});

import { checklist, nextStep, type ClubProgress } from '../src/lib/fundraise/next-step.ts';
test('a club always sees the right next step',()=>{
 const start:ClubProgress={kickoffBooked:false,kickoffDone:false,eventDate:'',hasIdea:false,hasPage:true,raised:0,resultsSent:false,toSend:0,fundsSubmitted:false,cancelled:false,today:'2027-01-10',projectEnd:'2027-02-28'};
 assert.equal(nextStep(start),'book-kickoff');
 const booked={...start,kickoffBooked:true};
 assert.equal(nextStep(booked),'pick-date');
 
 const planned={...booked,eventDate:'2027-02-05'};
 assert.equal(nextStep(planned),'share');
 assert.equal(nextStep({...planned,hasPage:false}),'make-page');
 assert.equal(nextStep({...planned,today:'2027-02-05'}),'share','the event day itself is still for sharing');
 const after={...planned,today:'2027-02-06'};
 assert.equal(nextStep(after),'results');
 assert.equal(nextStep({...after,resultsSent:true,toSend:210}),'send-funds');
 assert.equal(nextStep({...after,resultsSent:true,toSend:0}),'all-set','nothing left to send');
 assert.equal(nextStep({...start,today:'2027-03-01'}),'results','the project is over even if they never picked a date');
 assert.equal(nextStep({...start,fundsSubmitted:true}),'done');
 assert.equal(nextStep({...after,cancelled:true}),'cancelled','a cancelled club is never asked how it went');
 assert.equal(checklist({...booked,kickoffDone:true}).filter(s=>s.done).length,3);
});

import { requestsFor } from '../src/lib/fundraise/requests.ts';
test('requests stay open until an admin answers them',()=>{
 const asked={'Help Request':'Call our principal','Help Asked':'2027-01-10','Cancel Reason':'Exams','Cancel Asked':'2027-01-11'};
 assert.equal(requestsFor(asked).help?.note,'Call our principal');
 assert.equal(requestsFor(asked).cancel?.note,'Exams');
 assert.equal(requestsFor(asked).cancelled,'','asking to cancel closes nothing');
 const answered=requestsFor({...asked,'Help Handled':'2027-01-12',Cancelled:'2027-01-12'});
 assert.equal(answered.help,null);assert.equal(answered.cancel,null);assert.equal(answered.cancelReason,'Exams');
 assert.equal(requestsFor({}).help,null);
});

import { eventDates } from '../src/app/portal/change/dates.ts';
test('an event can only move to a day that is still ahead',()=>{
 assert.deepEqual(eventDates('2027-01-01','2027-02-28','2026-12-15'),{min:'2027-01-01',max:'2027-02-28'});
 assert.deepEqual(eventDates('2027-01-01','2027-02-28','2027-02-06'),{min:'2027-02-06',max:'2027-02-28'});
});
test('a sign-up link opens for a day and only if nobody changed it',()=>{
 const before=process.env.AUTH_SECRET;process.env.AUTH_SECRET='test';
 const signUp={projectId:'p',email:'a@example.test',name:'Ana',teamId:'t'},now=Date.UTC(2027,0,1),link=packSignUp(signUp,now);
 assert.deepEqual(openSignUp(link,now+1000),signUp);
 assert.equal(openSignUp(link,now+25*60*60*1000),null);
 const [body,signature]=link.split('.');
 const changed=Buffer.from(JSON.stringify({...signUp,email:'eve@example.test',expires:now*2})).toString('base64url');
 for(const bad of ['',null,body,`${changed}.${signature}`,`${link}.x`])assert.equal(openSignUp(bad,now),null);
 process.env.AUTH_SECRET='other';assert.equal(openSignUp(link,now),null);
 if(before===undefined)delete process.env.AUTH_SECRET;else process.env.AUTH_SECRET=before;
});
test('club search finds a school with a typo, and exact names come first',()=>{
 const clubs=['Townsend Harris Key Club','Townsend Harris UNICEF','LaGuardia Key Club','Stuyvesant HS Key Club','Columbia UNICEF'].map(name=>({name,location:'New York, NY'}));
 const top=(q:string)=>searchClubs(clubs,q)[0]?.name;
 assert.equal(top('townsned haris key'),'Townsend Harris Key Club');
 assert.equal(top('stuyvesent high school'),'Stuyvesant HS Key Club');
 assert.equal(top('la guardia'),'LaGuardia Key Club');
 assert.equal(top('laguardai'),'LaGuardia Key Club');
 assert.equal(searchClubs(clubs,'unicef').length,2);
 assert.deepEqual(searchClubs(clubs,'zzzqq'),[]);
});
test('a club without an idea shows no idea',()=>{
 assert.equal(realIdea(NO_IDEA),'');
 assert.equal(realIdea(' Movie night '),'Movie night');
});

import { remittanceState } from '../src/lib/fundraise/remittance-state.ts';
test('legacy fundraiser payment requires positive proceeds and an available club link',()=>{
 const pending={net:150,submitted:false,cancelled:false,paymentUrl:'https://fundraise.omelora.org/give/example'};
 assert.equal(remittanceState(pending),'ready');
 assert.equal(remittanceState({...pending,paymentUrl:''}),'unavailable');
 assert.equal(remittanceState({...pending,net:0}),'nothing');
 assert.equal(remittanceState({...pending,net:-10}),'nothing');
 assert.equal(remittanceState({...pending,net:NaN}),'nothing');
 assert.equal(remittanceState({...pending,submitted:true}),'submitted');
 assert.equal(remittanceState({...pending,cancelled:true}),'cancelled');
});
