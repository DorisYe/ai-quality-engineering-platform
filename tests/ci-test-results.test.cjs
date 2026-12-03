'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const zlib=require('node:zlib');
const {summarizePlaywright}=require('../scripts/ci-test-summary');
const {extractSummary,normalizeSummary}=require('../portal/ci-results');

const fixture={suites:[{suites:[{specs:[
  {title:'TC-001: Create event',tests:[{status:'expected',results:[{duration:120,errors:[]}]}]},
  {title:'TC-002: Reset filters',tests:[{status:'unexpected',results:[{duration:90,errors:[{message:'Expected 1 received 2'}]}]}]},
  {title:'TC-003: Skipped',tests:[{status:'skipped',results:[]}]},
  {title:'DIAG-001: separate diagnostic',tests:[{status:'unexpected',results:[]}]}
]}]}]};
test('summary includes only TC cases with accurate results',()=>{
  const s=summarizePlaywright(fixture);
  assert.deepEqual(s.summary,{total:3,passed:1,failed:1,skipped:1,flaky:0,unknown:0});
  assert.equal(s.tests[1].error,'Expected 1 received 2');
  assert.equal(s.tests[0].durationMs,120);
  assert.deepEqual(s.tests.map(t=>t.id),['TC-001','TC-002','TC-003']);
});
test('invalid Playwright report fails safely',()=>assert.throws(()=>summarizePlaywright({}),/Invalid/));
test('normalized artifact ignores supplied summary counts and validates case identifiers',()=>{
  const s=summarizePlaywright(fixture);
  s.summary.total=99;
  assert.equal(normalizeSummary(s).summary.total,3);
  assert.throws(()=>normalizeSummary({schemaVersion:1,tests:[{id:'../bad',status:'passed'}]}),/Invalid/);
});

function tinyZip(name,data){
  const raw=Buffer.from(data),compressed=zlib.deflateRawSync(raw),n=Buffer.from(name);
  const local=Buffer.alloc(30),central=Buffer.alloc(46),tail=Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);
  local.writeUInt16LE(8,8);local.writeUInt32LE(compressed.length,18);
  local.writeUInt32LE(raw.length,22);local.writeUInt16LE(n.length,26);
  central.writeUInt32LE(0x02014b50,0);central.writeUInt16LE(20,4);
  central.writeUInt16LE(20,6);central.writeUInt16LE(8,10);
  central.writeUInt32LE(compressed.length,20);central.writeUInt32LE(raw.length,24);
  central.writeUInt16LE(n.length,28);
  tail.writeUInt32LE(0x06054b50,0);tail.writeUInt16LE(1,8);tail.writeUInt16LE(1,10);
  tail.writeUInt32LE(46+n.length,12);tail.writeUInt32LE(local.length+n.length+compressed.length,16);
  return Buffer.concat([local,n,compressed,central,n,tail]);
}
test('GitHub ZIP artifact yields compact JSON summary',()=>{
  const payload=summarizePlaywright(fixture);
  const zip=tinyZip('summary.json',JSON.stringify(payload));
  assert.deepEqual(normalizeSummary(extractSummary(zip)).summary,{total:3,passed:1,failed:1,skipped:1,flaky:0,unknown:0});
});
test('malformed or missing ZIP artifact is rejected',()=>{
  assert.throws(()=>extractSummary(Buffer.from('not a zip')),/Invalid/);
  assert.throws(()=>extractSummary(tinyZip('wrong-name.json','{}')),/No test result/);
});
