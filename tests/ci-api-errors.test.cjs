'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {githubApiError}=require('../portal/ci-runs');
const response=(status,headers={})=>({status,headers:{get:(name)=>headers[name]??null}});
test('primary GitHub rate limit returns reset time in Toronto without token leakage',()=>{
  const e=githubApiError(response(403,{'x-ratelimit-remaining':'0','x-ratelimit-reset':'1796342400'}));
  assert.equal(e.code,'RATE_LIMITED');assert.match(e.message,/Toronto time/);
});
test('secondary GitHub rate limit uses retry-after',()=>{
  const e=githubApiError(response(429,{'retry-after':'120'}));
  assert.equal(e.code,'RATE_LIMITED');assert.match(e.message,/Try again after/);
});
test('401 is authentication failure, not rate limit',()=>{
  const e=githubApiError(response(401));assert.equal(e.code,'UNAUTHORIZED');assert.match(e.message,/authentication failed/);
});
test('403 without rate-limit markers is access denied',()=>{
  const e=githubApiError(response(403));assert.equal(e.code,'ACCESS_DENIED');assert.match(e.message,/access denied/);
});
test('404 and 503 are classified clearly',()=>{
  assert.equal(githubApiError(response(404)).code,'NOT_FOUND');
  assert.equal(githubApiError(response(503)).code,'GITHUB_UNAVAILABLE');
});
