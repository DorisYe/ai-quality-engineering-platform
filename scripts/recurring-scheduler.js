'use strict';
// GitHub Actions scheduled runner. Reads validated schedule via env, never logs secrets.
// Due means local hour matches. The cron trigger is hourly at minute 13 UTC and
// may be delayed or skipped by GitHub; execution time is best-effort.
const {scheduleDue}=require('../portal/recurring-schedule');

function evaluate(raw,at=new Date()){
  if(!raw)return {due:false,reason:'Recurring schedule is not configured.'};
  try{
    const result=scheduleDue(JSON.parse(raw),at);
    return {...result,reason:result.due?'Recurring schedule matches this local hour.':'Schedule not due.'};
  }catch(_error){return {due:false,reason:'Invalid recurring schedule configuration.'};}
}
if(require.main===module){
  const fs=require('node:fs');
  const result=evaluate(process.env.QA_RECURRING_SCHEDULE);
  console.log(result.reason+(result.localTime?' '+result.localTime:''));
  if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'due='+String(result.due)+'\n');
}
module.exports={evaluate};
