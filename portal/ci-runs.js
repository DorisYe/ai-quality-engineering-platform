'use strict';

// Read-only GitHub Actions integration. No credentials are sent to the browser.
const {extractSummary,normalizeSummary}=require('./ci-results');
const OWNER = 'DorisYe';
const REPO = 'ai-quality-engineering-platform';
const WORKFLOW = 'core-qa-ci.yml';
const BASE = 'https://api.github.com';
const GH_ROOT = 'https://github.com/' + OWNER + '/' + REPO;

function configured() { return Boolean(process.env.GITHUB_TOKEN); }

async function github(path, fetchFn = fetch) {
  // Public repositories can be read without a token. Optional authentication raises API rate limits.
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (configured()) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  const response = await fetchFn(BASE + '/repos/' + OWNER + '/' + REPO + path, {
    headers,
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) {
    const err = new Error(
      response.status === 401 || response.status === 403 ? 'GitHub API access denied or rate limited. For public repositories, try again later or configure an optional read-only token.' :
      response.status === 404 ? 'CI workflow not found or token lacks access.' :
      'GitHub API unavailable (HTTP ' + response.status + ').'
    );
    err.code = 'GITHUB_ERROR'; throw err;
  }
  return response.json();
}

function summarizeRun(run) {
  return {
    id: run.id, number: run.run_number, source: 'github-actions',
    branch: run.head_branch || '', sha: (run.head_sha || '').slice(0, 7),
    event: run.event || '', status: run.status || 'unknown',
    conclusion: run.conclusion || null, createdAt: run.created_at || null,
    url: GH_ROOT + '/actions/runs/' + run.id
  };
}

function summarizeTestExecution(steps) {
  const browser = steps.find(s => s.name && s.name.includes('Run Playwright core regression'));
  const demo = steps.find(s => s.name && s.name.includes('Controlled defect artifact validation'));
  const selected = [browser, demo].find(s => s && s.conclusion !== 'skipped');
  if (!selected || selected.conclusion === 'skipped') {
    const failing = steps.find(s => s.conclusion === 'failure');
    return {state:'not_run', summary:'Playwright tests were not executed.', cause: failing ? failing.name : 'Pipeline did not reach the Playwright step.'};
  }
  if (selected.status !== 'completed') return {state:'running',summary:'Playwright tests are in progress or pending.'};
  if (selected.conclusion === 'success') return {state:'passed',summary:'Playwright step passed. Individual case results are not yet available.'};
  if (selected.conclusion === 'failure') return {state:'failed',summary:'Playwright step failed. Open the GitHub report for case details.'};
  return {state:'unknown',summary:'Playwright step status is ' + (selected.conclusion || selected.status || 'unknown') + '.'};
}

async function listRuns(fetchFn) {
  const data = await github('/actions/workflows/' + WORKFLOW + '/runs?per_page=20', fetchFn);
  return (data.workflow_runs || []).map(summarizeRun);
}
async function detail(id, fetchFn) {
  if (!/^[1-9]\d{0,17}$/.test(String(id))) {
    const err = new Error('Invalid CI run ID'); err.code = 'BAD_ID'; throw err;
  }
  const data = await github('/actions/runs/' + id + '/jobs?per_page=100', fetchFn);
  const jobs = data.jobs || [];
  const steps = jobs.flatMap(j => (j.steps || []).map(s => ({
    name:s.name, status:s.status, conclusion:s.conclusion
  })));
  return {id:Number(id), execution:summarizeTestExecution(steps), url:GH_ROOT+'/actions/runs/'+id,
    reportUrl:GH_ROOT+'/actions/runs/'+id+'#artifacts'};
}

async function testResults(id, fetchFn=fetch){
  if(!/^[1-9]\\d{0,17}$/.test(String(id))){
    const err=new Error('Invalid CI run ID');err.code='BAD_ID';throw err;
  }
  const data=await github('/actions/runs/'+id+'/artifacts?per_page=100',fetchFn);
  const artifact=(data.artifacts||[]).find(a=>a.name==='ci-test-case-results'&&!a.expired);
  if(!artifact)return {available:false,reason:'Structured test results are unavailable or have expired (7-day retention).'};
  const url=BASE+'/repos/'+OWNER+'/'+REPO+'/actions/artifacts/'+artifact.id+'/zip';
  const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
  if(configured())headers.Authorization='Bearer '+process.env.GITHUB_TOKEN;
  const response=await fetchFn(url,{headers,signal:AbortSignal.timeout(15000)});
  if(!response.ok){
    return {available:false,reason:'Could not retrieve the CI test results artifact. Open GitHub Run for details.'};
  }
  const advertised=Number(response.headers?.get?.('content-length')||0);
  if(advertised>6*1024*1024)return {available:false,reason:'CI test results artifact is too large.'};
  // Prevent unbounded buffering if an API or redirect response is unexpectedly large.
  const chunks=[];let total=0;
  if(!response.body)return {available:false,reason:'CI artifact content is unavailable.'};
  for await(const chunk of response.body){
    total+=chunk.length;
    if(total>6*1024*1024){
      if(typeof response.body.cancel==='function')await response.body.cancel().catch(()=>{});
      return {available:false,reason:'CI test results artifact exceeds size limit.'};
    }
    chunks.push(Buffer.from(chunk));
  }
  try{return {available:true,...normalizeSummary(extractSummary(Buffer.concat(chunks)))};}
  catch(_error){return {available:false,reason:'CI test result data could not be read.'};}
}

module.exports = {configured, listRuns, detail, testResults, summarizeRun, summarizeTestExecution};
