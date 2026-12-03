'use strict';

// Persist one recurring QA schedule as a GitHub repository variable.
// Requires a separate fine-grained PAT with Repository Variables: Read and Write.
const {getGitHubScheduleToken}=require('./github-credential');
const {validateSchedule}=require('./recurring-schedule');
const ROOT='https://api.github.com/repos/DorisYe/ai-quality-engineering-platform/actions/variables';
const NAME='QA_RECURRING_SCHEDULE';
const DEFAULT={enabled:false,frequency:'daily',hour:10,weekday:null,timezone:'America/Toronto'};
async function api(method,path,token,body,fetchFn=fetch){
  const response=await fetchFn(ROOT+path,{
    method,headers:{
      Accept:'application/vnd.github+json',
      'X-GitHub-Api-Version':'2022-11-28',
      Authorization:'Bearer '+token,
      ...(body?{'Content-Type':'application/json'}:{})
    },
    ...(body?{body:JSON.stringify(body)}:{}),
    signal:AbortSignal.timeout(12000),
    redirect:'error'
  });
  return response;
}
function requiredToken(options){
  const token=options.token===undefined?getGitHubScheduleToken():options.token;
  if(!token){const error=new Error('Schedule configuration requires a separate GitHub Variables Read and Write token.');error.code='NO_SCHEDULE_TOKEN';throw error;}
  return token;
}
function githubError(response){
  let message=response.status===401?'GitHub schedule token is invalid or expired.':
    response.status===403?'GitHub denied access. Check repository Variables: Read and Write permission.':
    response.status===429?'GitHub API rate limit exceeded.':
    'GitHub schedule API unavailable (HTTP '+response.status+').';
  const error=new Error(message);error.code='SCHEDULE_API_ERROR';return error;
}
async function getSchedule(options={}){
  const token=requiredToken(options);
  const response=await api('GET','/'+NAME,token,null,options.fetchFn);
  if(response.status===404)return {configured:false,schedule:DEFAULT};
  if(!response.ok)throw githubError(response);
  const data=await response.json();
  try{return {configured:true,schedule:validateSchedule(JSON.parse(data.value))};}
  catch(_error){const error=new Error('Saved schedule contains invalid settings.');error.code='INVALID_STORED_SCHEDULE';throw error;}
}
async function saveSchedule(input,options={}){
  const schedule=validateSchedule(input);
  const token=requiredToken(options);
  const fetchFn=options.fetchFn;
  // Update first: 404 means the variable has not been created yet.
  const updated=await api('PATCH','/'+NAME,token,{name:NAME,value:JSON.stringify(schedule)},fetchFn);
  if(updated.status===404){
    const created=await api('POST','',token,{name:NAME,value:JSON.stringify(schedule)},fetchFn);
    if(created.status!==201)throw githubError(created);
  }else if(updated.status!==204)throw githubError(updated);
  return {configured:true,schedule};
}
module.exports={getSchedule,saveSchedule,DEFAULT,NAME};
