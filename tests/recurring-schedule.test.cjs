'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {validateSchedule,scheduleDue}=require('../portal/recurring-schedule');
const {evaluate}=require('../scripts/recurring-scheduler');
const {getSchedule,saveSchedule}=require('../portal/ci-schedule');
const base={enabled:true,frequency:'daily',hour:10,weekday:null,timezone:'America/Toronto'};

test('validate recurring configuration and reject arbitrary keys',()=>{
  assert.deepEqual(validateSchedule(base),base);
  assert.throws(()=>validateSchedule({...base,extra:'ignored'}),/Unexpected/);
  assert.throws(()=>validateSchedule({...base,hour:24}),/hour/);
  assert.throws(()=>validateSchedule({...base,timezone:'Europe/London'}),/Toronto/);
  assert.throws(()=>validateSchedule({...base,frequency:'weekly',weekday:null}),/weekday/);
});
test('daily schedule handles Toronto daylight saving offset',()=>{
  assert.equal(scheduleDue(base,new Date('2026-12-07T15:13:00Z')).due,true);
  assert.equal(scheduleDue(base,new Date('2026-06-07T14:13:00Z')).due,true);
  assert.equal(scheduleDue(base,new Date('2026-12-07T14:13:00Z')).due,false);
});
test('weekdays exclude Saturday and Sunday in Toronto timezone',()=>{
  const config={...base,frequency:'weekdays'};
  assert.equal(scheduleDue(config,new Date('2026-12-07T15:13:00Z')).due,true);
  assert.equal(scheduleDue(config,new Date('2026-12-06T15:13:00Z')).due,false);
});
test('weekly schedule targets one local weekday',()=>{
  const config={...base,frequency:'weekly',weekday:1};
  assert.equal(scheduleDue(config,new Date('2026-12-07T15:13:00Z')).due,true);
  assert.equal(scheduleDue(config,new Date('2026-12-08T15:13:00Z')).due,false);
});
test('disabled or malformed scheduler config never starts tests',()=>{
  assert.equal(evaluate(null).due,false);
  assert.equal(evaluate('{invalid').due,false);
  assert.equal(evaluate(JSON.stringify({...base,enabled:false}),new Date('2026-12-07T15:13:00Z')).due,false);
});
test('schedule API saves only validated config through repository variable',async()=>{
  const calls=[];
  const fetchFn=async(url,opt)=>{
    calls.push({url,opt});
    return {status:204,ok:true};
  };
  const output=await saveSchedule(base,{token:'unit-test',fetchFn});
  assert.deepEqual(output.schedule,base);
  assert.equal(calls.length,1);
  assert.equal(calls[0].opt.method,'PATCH');
  assert.equal(JSON.parse(calls[0].opt.body).name,'QA_RECURRING_SCHEDULE');
  assert.equal(calls[0].opt.headers.Authorization,'Bearer unit-test');
});
test('first-time schedule creation uses POST only after a missing variable',async()=>{
  const methods=[];
  const fetchFn=async(_url,opt)=>{methods.push(opt.method);return {status:opt.method==='PATCH'?404:201,ok:opt.method==='POST'};};
  await saveSchedule(base,{token:'test',fetchFn});
  assert.deepEqual(methods,['PATCH','POST']);
});
test('schedule load returns disabled defaults for missing variable',async()=>{
  const data=await getSchedule({token:'test',fetchFn:async()=>({status:404,ok:false})});
  assert.equal(data.configured,false);assert.equal(data.schedule.enabled,false);
});
test('invalid schedule cannot write GitHub variable',async()=>{
  await assert.rejects(saveSchedule({...base,hour:90},{token:'test',fetchFn:()=>{throw Error('should not call');}}),/hour/);
});
