'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {getGitHubToken}=require('../portal/github-credential');

test('GITHUB_TOKEN environment variable takes precedence on Windows',()=>{
  let called=false;
  assert.equal(getGitHubToken({env:{GITHUB_TOKEN:'test-env-token'},platform:'win32',loader:()=>{called=true;return 'stored';}}),'test-env-token');
  assert.equal(called,false);
});
test('Windows Credential Manager token is used without an environment override',()=>{
  assert.equal(getGitHubToken({env:{},platform:'win32',loader:()=> 'test-saved-token'}),'test-saved-token');
});
test('non-Windows runners do not try to read Windows credentials',()=>{
  let called=false;
  assert.equal(getGitHubToken({env:{},platform:'linux',loader:()=>{called=true;return 'unexpected';}}),null);
  assert.equal(called,false);
});
