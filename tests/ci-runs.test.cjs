'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {summarizeRun,summarizeTestExecution}=require('../portal/ci-runs');

test('CI workflow run fields are whitelisted and normalized',()=>{
  assert.deepEqual(summarizeRun({id:42,run_number:11,head_branch:'main',head_sha:'abcdef123',event:'push',status:'completed',conclusion:'success',created_at:'2026-12-01T00:00:00Z'}),{
    id:42,number:11,source:'github-actions',branch:'main',sha:'abcdef1',event:'push',status:'completed',conclusion:'success',
    createdAt:'2026-12-01T00:00:00Z',url:'https://github.com/DorisYe/ai-quality-engineering-platform/actions/runs/42'
  });
});
test('setup failure means Playwright tests not run',()=>{
  const result=summarizeTestExecution([{name:'Install Node.js dependencies',conclusion:'failure',status:'completed'},
    {name:'Run Playwright core regression (TC-001 to TC-005)',conclusion:'skipped',status:'completed'}]);
  assert.equal(result.state,'not_run');assert.equal(result.cause,'Install Node.js dependencies');
});
test('static gate failure means Playwright tests not run',()=>{
  const result=summarizeTestExecution([{name:'Static syntax checks (Backend + QA Portal)',conclusion:'failure'},
    {name:'Run Playwright core regression (TC-001 to TC-005)',conclusion:'skipped'}]);
  assert.equal(result.state,'not_run');
});
test('Playwright gate distinguishes pass from test failure',()=>{
  assert.equal(summarizeTestExecution([{name:'Run Playwright core regression (TC-001 to TC-005)',conclusion:'success',status:'completed'}]).state,'passed');
  assert.equal(summarizeTestExecution([{name:'Run Playwright core regression (TC-001 to TC-005)',conclusion:'failure',status:'completed'}]).state,'failed');
});
test('controlled defect step is tracked when core is skipped',()=>{
  const result=summarizeTestExecution([
    {name:'Run Playwright core regression (TC-001 to TC-005)',conclusion:'skipped'},
    {name:'Controlled defect artifact validation (TC-006, expected FAIL)',conclusion:'failure',status:'completed'}]);
  assert.equal(result.state,'failed');
});
