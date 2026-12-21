import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { Readable } from 'node:stream';
import hook from '../api/hosting-webhook.js';

test('modern Paystack delivery verifies exact bytes, rotation and freshness without downgrade',async t=>{
 const secret='whsec_fixture';
 t.mock.method(Date,'now',()=>1800000000000);
 const old=process.env.PAYSTACK_WEBHOOK_SECRET;
 t.after(()=>{if(old===undefined) delete process.env.PAYSTACK_WEBHOOK_SECRET;else process.env.PAYSTACK_WEBHOOK_SECRET=old});
 process.env.PAYSTACK_WEBHOOK_SECRET=secret;
 const body='{ "event":"charge.success","data":{"domain":"test"} }';
 const mac=s=>createHmac('sha512',secret).update(s).digest('hex');
 const header=n=>'t='+n+',v1=whk_old:'+mac('old')+',v1=whk_key:'+mac(n+'.'+body);
 async function send(h,raw=body){
  const req=Readable.from([Buffer.from(raw)]);
  req.method='POST';
  req.headers={'paystack-signature':h,'x-paystack-signature':mac(raw)};
  return hook(req,{setHeader(){},status(code){return {end:()=>code}}});
 }
 const h=header(1800000000);
 assert.equal(await send(h),200);
 for(const bad of [undefined,header(1799999699),header(1800000301),h+',t=1800000000']) assert.equal(await send(bad),401);
 assert.equal(await send(h,body+' '),401);
});

import {reminders,renewalCalendar} from '../src/renewals.js';
test('renewal calendar uses Kenyan dates, valid expiries and only upcoming reminders',()=>{
 const now=new Date('2026-12-21T22:00:00Z');
 assert.deepEqual(reminders('demo.co.ke','2027-01-05',now).map(r=>r.days),[14,7,1]);
 assert.equal(renewalCalendar('demo.co.ke','2027-02-29',now),'');
 assert.equal(renewalCalendar('bad\nname.ke','2027-02-28',now),'');
 assert.equal(renewalCalendar('demo.co.ke','2026-12-22',now),'');
 const file=renewalCalendar('demo.co.ke','2027-02-28',now);
 assert.equal(file.match(/BEGIN:VEVENT/g).length,4);
 assert.match(file,/DTSTART;VALUE=DATE:20270129/);
});
