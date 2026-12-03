'use strict';

const {getGitHubDispatchToken}=require('./github-credential');

const REPO='DorisYe/ai-quality-engineering-platform';
const WORKFLOW='core-qa-ci.yml';
const TARGET_BRANCH='main';
let requestPending=false;
let lastAcceptedAt=0;
const COOLDOWN_MS=20000;

// Must never dispatch with the read-only CI history credential.
async function dispatchCore(options={}){
  const token=options.token===undefined?getGitHubDispatchToken():options.token;
  if(!token){
    const e=new Error('Cloud execution is not configured. Save a separate GitHub Actions Write token to Windows Credential Manager.');e.code='NO_DISPATCH_TOKEN';throw e;
  }
  const now=options.now===undefined?Date.now():options.now;
  if(requestPending||now-lastAcceptedAt<COOLDOWN_MS){
    const e=new Error('A cloud run was recently requested. Check CI Execution History before requesting another.');e.code='TOO_SOON';throw e;
  }
  const fetchFn=options.fetchFn||fetch;
  requestPending=true;
  try{
    const response=await fetchFn('https://api.github.com/repos/'+REPO+'/actions/workflows/'+WORKFLOW+'/dispatches',{
      method:'POST',
      headers:{
        Accept:'application/vnd.github+json',
        'X-GitHub-Api-Version':'2022-11-28',
        Authorization:'Bearer '+token,
        'Content-Type':'application/json'
      },
      body:JSON.stringify({ref:TARGET_BRANCH,inputs:{test_mode:'core'}}),
      signal:AbortSignal.timeout(15000),
      redirect:'error'
    });
    if(response.status!==204){
      let message;
      if(response.status===401)message='GitHub dispatch authentication failed. Check the separate Actions Write token.';
      else if(response.status===403)message='GitHub denied the dispatch. Check Actions: Read and Write permission and repository policy.';
      else if(response.status===404)message='GitHub workflow not found or dispatch token cannot access it.';
      else if(response.status===422)message='GitHub rejected the workflow dispatch request. Check the workflow and target branch.';
      else if(response.status===429)message='GitHub dispatch rate limit exceeded.';
      else message='GitHub did not accept the dispatch request (HTTP '+response.status+').';
      const e=new Error(message);e.code='DISPATCH_FAILED';throw e;
    }
    lastAcceptedAt=now;
    // GitHub's workflow_dispatch returns HTTP 204, not a run ID.
    return {accepted:true,branch:TARGET_BRANCH,mode:'core',message:'GitHub accepted the cloud run request. Refresh CI History to see the new workflow_dispatch run.'};
  }finally{requestPending=false;}
}
module.exports={dispatchCore};
