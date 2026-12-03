const express = require('express');
const path = require('node:path');
const cases = require('./test-cases');
const runner = require('./test-runner');
const bugReview = require('./bug-review');
const ciRuns = require('./ci-runs');
const ciDispatch = require('./ci-dispatch');
const ciSchedule = require('./ci-schedule');
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.use((req, res, next) => {
  if (!['POST','PUT'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (origin && origin !== 'http://127.0.0.1:' + (process.env.QA_PORT || 3200)) return res.status(403).json({ error: 'Cross-origin requests are not allowed' });
  next();
});
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'qa-portal' }));
app.get('/api/test-cases', (_req, res) => res.json(cases));
app.get('/api/test-cases/:id', (req, res) => {
  const item = cases.find(testCase => testCase.id === req.params.id);
  return item ? res.json(item) : res.status(404).json({ error: 'Test case not found' });
});
app.get('/api/ci/schedule',async (_req,res)=>{
  try{return res.json(await ciSchedule.getSchedule());}
  catch(error){return res.status(error.code==='NO_SCHEDULE_TOKEN'?503:502).json({error:error.message});}
});
app.put('/api/ci/schedule',async (req,res)=>{
  if(req.get('origin')!=='http://127.0.0.1:'+(process.env.QA_PORT||3200))
    return res.status(403).json({error:'A local Portal origin is required.'});
  if(!req.is('application/json'))return res.status(415).json({error:'JSON request required.'});
  try{return res.json(await ciSchedule.saveSchedule(req.body));}
  catch(error){
    const status=error.code==='NO_SCHEDULE_TOKEN'?503:error.code==='SCHEDULE_API_ERROR'?502:400;
    return res.status(status).json({error:error.message});
  }
});
app.post('/api/ci/dispatch', async (req,res) => {
  // Only a fixed, approved core workflow on main may be invoked from QA Portal.
  // No arbitrary branch, workflow or input is accepted from the browser.
  if (!req.is('application/json') || !req.body || Object.keys(req.body).length > 0)
    return res.status(400).json({error:'Dispatch request must be an empty JSON object.'});
  if (req.get('origin') !== 'http://127.0.0.1:'+(process.env.QA_PORT||3200))
    return res.status(403).json({error:'A local Portal origin is required.'});
  try { return res.status(202).json(await ciDispatch.dispatchCore()); }
  catch(error){
    const status=error.code==='NO_DISPATCH_TOKEN'?503:error.code==='TOO_SOON'?429:502;
    return res.status(status).json({error:error.message});
  }
});
app.get('/api/ci/runs', async (_req, res) => {
  try { res.json({runs: await ciRuns.listRuns()}); }
  catch (error) { res.status(error.code === 'NOT_CONFIGURED' ? 503 : 502).json({error:error.message}); }
});
app.get('/api/ci/runs/:id/test-results', async (req, res) => {
  try { res.json(await ciRuns.testResults(req.params.id)); }
  catch (error) { res.status(error.code === 'BAD_ID' ? 400 : 502).json({error:error.message}); }
});
app.get('/api/ci/runs/:id', async (req, res) => {
  try { res.json(await ciRuns.detail(req.params.id)); }
  catch (error) { res.status(error.code === 'BAD_ID' ? 400 : error.code === 'NOT_CONFIGURED' ? 503 : 502).json({error:error.message}); }
});
app.get('/api/runs', (_req, res) => res.json({ runs: runner.list() }));

app.get('/api/runs/:id/evidence', (req, res) => res.json({evidence: runner.evidence(req.params.id)}));
app.get(/^\/api\/runs\/([0-9a-f-]+)\/(report|evidence)\/(.+)$/i, (req, res) => {
  const file = runner.artifactPath(req.params[0], req.params[1], req.params[2].split('/'));
  if (!file) return res.status(404).end();
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline' data: blob:; connect-src 'self'; object-src 'none'");
  res.sendFile(file);
});
app.get('/api/runs/current', (_req, res) => res.json({ run: runner.snapshot() }));
app.get('/api/runs/:id', (req, res) => { const run = runner.read(req.params.id); return run ? res.json({run}) : res.status(404).json({error:'Run not found'}); });
// Human reviews are separate from generated run.json drafts.
app.get('/api/runs/:id/drafts/:index/review', (req, res) => {
  const run = runner.read(req.params.id);
  if (!bugReview.draftFor(run, req.params.index)) return res.status(404).json({ error:'Bug Draft not found' });
  return res.json({ review:bugReview.getReview(run, req.params.index) });
});
app.put('/api/runs/:id/drafts/:index/review', (req, res) => {
  const run = runner.read(req.params.id);
  const outcome = bugReview.saveReview(run, req.params.index, req.body);
  return outcome.error ? res.status(outcome.code).json({ error:outcome.error }) : res.json(outcome);
});
app.post('/api/runs', (req, res) => {
  const selection = req.body && req.body.selection;
  const result = runner.launch(selection);
  return result.error ? res.status(result.code).json({ error: result.error }) : res.status(202).json(result);
});
app.use(express.static(path.join(__dirname, 'public')));
const port = Number(process.env.QA_PORT || 3200);
app.listen(port, '127.0.0.1', () => console.log('QA Portal running at http://127.0.0.1:' + port));
