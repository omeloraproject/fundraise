import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { canEdit, canAccessTeam, assertCaptainCapacity, participationKey, verifiedTotals, validateAllocations, conversion, validateFundraiser, selectProspects, activityTier, verifiedLiaisonMatch, type Contribution, type CaptainTerm } from '../src/lib/phase2/domain.ts';
import { verifySignature, transactionKey } from '../src/lib/phase2/payments.ts';
import { classifyContact, contacted, planImport } from '../src/lib/phase2/backfill.ts';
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

import { planRegistration } from '../src/lib/phase2/registration.ts';
test('registration reuses campaign participation and never grants access',()=>{
 const input={campaignId:'rec12345678901234',teamId:'recabcdefghijklmn',captainId:'recABCDEFGHIJKLMN',captainEmail:'a@example.test',idea:'Bake sale',method:'offline',goalCents:10000,eventDate:'2027-02-01'};
 const first=planRegistration(input,[],[],'2027-01-01');
 assert.equal(first.createParticipation,true);assert.equal(first.captainAccessStatus,'unverified');
 const again=planRegistration(input,[{key:first.participationKey,id:'rec00000000000000',campaignId:input.campaignId,teamId:input.teamId}],[],'2027-01-01');
 assert.equal(again.createParticipation,false);assert.equal(again.participationId,'rec00000000000000');
 assert.throws(()=>planRegistration(input,[{key:first.participationKey,id:'rec00000000000000',campaignId:input.campaignId,teamId:input.teamId},{key:first.participationKey,id:'rec11111111111111',campaignId:input.campaignId,teamId:input.teamId}],[],'2027-01-01'));
});
