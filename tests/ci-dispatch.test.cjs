'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {dispatchCore}=require('../portal/ci-dispatch');
const {getGitHubDispatchToken}=require('../portal/github-credential');

test('missing dedicated write token cannot dispatch',async()=>{
  await assert.rejects(dispatchCore({token:null,now:1000000,fetchFn:()=>{throw Error('must not call');}}),{code:'NO_DISPATCH_TOKEN'});
});
test('dispatch sends fixed main/core inputs and does not expose any token in response',async()=>{
  let requested;
  const answer=await dispatchCore({token:'unit-test-write-only',now:1000000,fetchFn:async(url,opts)=>{
    requested={url,opts};return {status:204};
  }});
  assert.match(requested.url,/\/actions\/workflows\/core-qa-ci.yml\/dispatches$/);
  assert.equal(requested.opts.method,'POST');
  assert.deepEqual(JSON.parse(requested.opts.body),{ref:'main',inputs:{test_mode:'core'}});
  assert.equal(requested.opts.headers.Authorization,'Bearer unit-test-write-only');
  assert.equal(answer.accepted,true);assert.equal(JSON.stringify(answer).includes('unit-test-write-only'),false);
});
test('rapid repeated requests are blocked after GitHub accepts a dispatch',async()=>{
  await assert.rejects(dispatchCore({token:'test',now:1000001,fetchFn:()=>{throw Error('must not call');}}),{code:'TOO_SOON'});
});
test('bad dispatch token returns sanitized error',async()=>{
  await assert.rejects(dispatchCore({token:'secret-to-hide',now:1100000,fetchFn:async()=>({status:403})}),e=>{
    assert.equal(e.code,'DISPATCH_FAILED');assert.equal(e.message.includes('secret-to-hide'),false);return true;
  });
});
test('dispatch credential is separate from read-only token',()=>{
  assert.equal(getGitHubDispatchToken({env:{GITHUB_TOKEN:'read-only'},platform:'linux'}),null);
  assert.equal(getGitHubDispatchToken({env:{GITHUB_DISPATCH_TOKEN:'write'},platform:'linux'}),'write');
  assert.equal(getGitHubDispatchToken({env:{},platform:'win32',loader:scope=>scope==='Dispatch'?'stored-write':null}),'stored-write');
});
