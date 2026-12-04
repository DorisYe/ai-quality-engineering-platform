'use strict';

// Pure validation and clock matching shared by the Portal API and GitHub runner.
// One cloud schedule per repository. The hourly scheduler checks at minute 13 UTC.
const TIMEZONE='America/Toronto';
const FREQUENCIES=['daily','weekdays','weekly'];
const WEEKDAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function validateSchedule(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Schedule must be an object.');
  const allowed=['enabled','frequency','hour','weekday','timezone'];
  if(Object.keys(input).some(key=>!allowed.includes(key)))throw Error('Unexpected schedule setting.');
  if(typeof input.enabled!=='boolean')throw Error('enabled must be a boolean.');
  if(!FREQUENCIES.includes(input.frequency))throw Error('Choose daily, weekdays or weekly.');
  if(!Number.isInteger(input.hour)||input.hour<0||input.hour>23)throw Error('Scheduled hour must be 0–23.');
  if(input.timezone!==TIMEZONE)throw Error('Time zone must be America/Toronto.');
  if(input.frequency==='weekly'&&(!Number.isInteger(input.weekday)||input.weekday<0||input.weekday>6))throw Error('Weekly schedule needs a weekday 0–6.');
  if(input.weekday!==undefined&&input.weekday!==null&&(!Number.isInteger(input.weekday)||input.weekday<0||input.weekday>6))throw Error('Invalid weekday.');
  return {enabled:input.enabled,frequency:input.frequency,hour:input.hour,
    weekday:input.frequency==='weekly'?input.weekday:null,timezone:TIMEZONE};
}

function scheduleDue(input,at=new Date()){
  const rule=validateSchedule(input);
  const formatter=new Intl.DateTimeFormat('en-US',{timeZone:TIMEZONE,
    weekday:'short',hour:'2-digit',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit'});
  const p=Object.fromEntries(formatter.formatToParts(at).map(x=>[x.type,x.value]));
  const hour=Number(p.hour);
  const day=WEEKDAYS.indexOf(p.weekday);
  const due=rule.enabled&&hour===rule.hour&&
    (rule.frequency==='daily'||rule.frequency==='weekdays'&&day>=1&&day<=5||
      rule.frequency==='weekly'&&day===rule.weekday);
  return {due,localTime:`${p.year}-${p.month}-${p.day} ${p.hour}:00 ${TIMEZONE}`,
    slot:`${p.year}-${p.month}-${p.day}-${p.hour}`};
}

module.exports={validateSchedule,scheduleDue,TIMEZONE,FREQUENCIES,WEEKDAYS};
