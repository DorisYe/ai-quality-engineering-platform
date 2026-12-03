'use strict';

// Reads only the single small JSON entry in a GitHub Actions ZIP artifact.
// Central-directory parsing handles ZIPs with data descriptors.
const zlib=require('node:zlib');

function extractSummary(zip){
  if(!Buffer.isBuffer(zip)||zip.length<22||zip.length>6*1024*1024)throw Error('Invalid or oversized CI artifact');
  let eocd=-1;
  for(let i=zip.length-22;i>=Math.max(0,zip.length-65557);i--){
    if(zip.readUInt32LE(i)===0x06054b50){eocd=i;break;}
  }
  if(eocd<0)throw Error('CI artifact ZIP directory missing');
  const count=zip.readUInt16LE(eocd+10), dirSize=zip.readUInt32LE(eocd+12);
  const dirOffset=zip.readUInt32LE(eocd+16);
  if(count>20||dirOffset+dirSize>eocd)throw Error('Invalid CI artifact ZIP directory');
  let pos=dirOffset;
  for(let j=0;j<count;j++){
    if(pos+46>zip.length||zip.readUInt32LE(pos)!==0x02014b50)throw Error('Invalid ZIP entry');
    const flags=zip.readUInt16LE(pos+8),method=zip.readUInt16LE(pos+10);
    const compressed=zip.readUInt32LE(pos+20),uncompressed=zip.readUInt32LE(pos+24);
    const nameLen=zip.readUInt16LE(pos+28),extraLen=zip.readUInt16LE(pos+30),commentLen=zip.readUInt16LE(pos+32);
    const offset=zip.readUInt32LE(pos+42);
    if(pos+46+nameLen+extraLen+commentLen>zip.length)throw Error('Invalid ZIP directory entry');
    const name=zip.subarray(pos+46,pos+46+nameLen).toString('utf8');
    pos+=46+nameLen+extraLen+commentLen;
    if(name!=='summary.json'&&name!=='ci-results/summary.json')continue;
    if(flags&1||uncompressed>1024*1024||compressed>3*1024*1024||(method!==0&&method!==8))throw Error('Unsupported CI result ZIP entry');
    if(offset+30>zip.length||zip.readUInt32LE(offset)!==0x04034b50)throw Error('Invalid ZIP data header');
    const nameSize=zip.readUInt16LE(offset+26),extraSize=zip.readUInt16LE(offset+28);
    const start=offset+30+nameSize+extraSize;
    if(start+compressed>zip.length)throw Error('ZIP entry is truncated');
    const bytes=zip.subarray(start,start+compressed);
    const data=method===8?zlib.inflateRawSync(bytes,{maxOutputLength:1024*1024}):bytes;
    if(data.length!==uncompressed)throw Error('ZIP entry size mismatch');
    return JSON.parse(data.toString('utf8'));
  }
  throw Error('No test result summary in CI artifact');
}
function normalizeSummary(payload){
  if(!payload||payload.schemaVersion!==1||!Array.isArray(payload.tests)||payload.tests.length>500)throw Error('Invalid CI test result data');
  const tests=payload.tests.map(t=>{
    if(!/^TC-\d{3}$/.test(t.id)||!['passed','failed','skipped','flaky','unknown'].includes(t.status))throw Error('Invalid CI test case');
    return {id:t.id,title:String(t.title||'').slice(0,200),status:t.status,
      durationMs:Math.max(0,Number(t.durationMs)||0),
      error:t.error?String(t.error).slice(0,350):null};
  });
  return {summary:{
    total:tests.length,
    passed:tests.filter(t=>t.status==='passed').length,
    failed:tests.filter(t=>t.status==='failed').length,
    skipped:tests.filter(t=>t.status==='skipped').length,
    flaky:tests.filter(t=>t.status==='flaky').length,
    unknown:tests.filter(t=>t.status==='unknown').length
  },tests};
}
module.exports={extractSummary,normalizeSummary};
