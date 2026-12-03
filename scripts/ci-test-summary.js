'use strict';

// Converts Playwright's JSON reporter output to QA-facing, compact test results.
// The same parser is used for local CI report generation and unit acceptance tests.
const path=require('node:path');

function summarizePlaywright(report) {
  if (!report || !Array.isArray(report.suites)) throw new Error('Invalid Playwright JSON report');
  const entries=[];
  function walk(suite) {
    for(const spec of suite.specs||[]){
      if (!/^TC-\d{3}:/.test(spec.title||'')) continue;
      for(const test of spec.tests||[]){
        const status=test.status==='expected'?'passed':
          test.status==='unexpected'?'failed':
          test.status==='flaky'?'flaky':
          test.status==='skipped'?'skipped':'unknown';
        const attempts=Array.isArray(test.results)?test.results:[];
        const latest=attempts[attempts.length-1]||{};
        const messages=attempts.flatMap(a => a.errors||[]).map(e=>e.message||'').filter(Boolean);
        entries.push({
          id:spec.title.match(/^TC-\d{3}/)[0],
          title:String(spec.title).slice(0,200),
          status,
          durationMs:attempts.reduce((sum,a)=>sum+(Number(a.duration)||0),0),
          error:status==='failed'?String(messages[0]||latest.error?.message||'Test failed').replace(/\u001b\[[0-9;]*m/g,'').slice(0,350):null
        });
      }
    }
    for(const child of suite.suites||[])walk(child);
  }
  for(const suite of report.suites)walk(suite);
  const summary={
    total:entries.length,
    passed:entries.filter(x=>x.status==='passed').length,
    failed:entries.filter(x=>x.status==='failed').length,
    skipped:entries.filter(x=>x.status==='skipped').length,
    flaky:entries.filter(x=>x.status==='flaky').length,
    unknown:entries.filter(x=>x.status==='unknown').length
  };
  return {schemaVersion:1,summary,tests:entries};
}
module.exports={summarizePlaywright};

if(require.main===module){
  const fs=require('node:fs');
  const src=process.argv[2],dst=process.argv[3];
  if(!src||!dst){console.error('Usage: node scripts/ci-test-summary.js input.json output.json');process.exitCode=2;}
  else{
    try{
      const report=JSON.parse(fs.readFileSync(src,'utf8'));
      const output=summarizePlaywright(report);
      fs.mkdirSync(path.dirname(dst),{recursive:true});
      fs.writeFileSync(dst,JSON.stringify(output,null,2)+'\n');
      console.log('Wrote structured CI result summary for '+output.summary.total+' Playwright cases.');
    }catch(error){console.error('Unable to generate CI summary:',error.message);process.exitCode=1;}
  }
}
