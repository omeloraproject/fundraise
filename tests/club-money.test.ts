import test from 'node:test';
import assert from 'node:assert/strict';
import { orderLines, toCents } from '../src/lib/club-money.ts';

test('reads dollars and cents, and refuses a payment that does not match',()=>{
 assert.equal(toCents(15,15)!.gross,1500); assert.equal(toCents(15,15)!.of(0.74),74);
 assert.equal(toCents(15,1500)!.gross,1500); assert.equal(toCents(15,'1500')!.of(74),74);
 assert.equal(toCents(19.99,1999)!.gross,1999); assert.equal(toCents(1,1)!.of(0.33),33);
 assert.equal(toCents(15,150),null); assert.equal(toCents(15,undefined),null);
});
test('order lines match our items and skip extra gifts',()=>{
 const items=[{id:'a',name:'Student ticket',givebutterItemId:'77'},{id:'b',name:'VIP',givebutterItemId:null}], cents=(v:unknown)=>Math.round(Number(v??0)*100);
 assert.deepEqual(orderLines([{description:' student  Ticket ',quantity:2,price:15,total:30},{description:'Donation',quantity:1,total:5},{item_id:77,quantity:1,price:15}],items,cents),
  [{itemId:'a',name:'Student ticket',quantity:2,totalCents:3000},{itemId:'a',name:'Student ticket',quantity:1,totalCents:1500}]);
 assert.deepEqual(orderLines(undefined,items,cents),[]);
});
