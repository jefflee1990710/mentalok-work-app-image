import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {checkSize, fitSize, inspect, readLimited, MAX_BYTES} from '../src/image.ts';

test('bounds streams and rejects invalid dimensions, disguised SVG and huge headers',async()=>{
  assert.throws(()=>checkSize(0,10));
  assert.throws(()=>checkSize(4096,4096));
  assert.throws(()=>inspect(new TextEncoder().encode('<svg/>')));
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAA','base64');
  assert.equal(inspect(png),'image/png');
  png.writeUInt32BE(65535,16);
  assert.equal(inspect(png),'image/png');
  await assert.rejects(readLimited([new Uint8Array(MAX_BYTES),new Uint8Array(1)]));
});

test('oversized images shrink to the editor limits instead of refusing to open',()=>{
  assert.deepEqual(fitSize(100,50),{width:100,height:50});
  const wide=fitSize(4110,480);
  assert.ok(wide.width<=4096 && wide.height<=4096 && wide.width*wide.height<=8_000_000);
  assert.equal(wide.width,4096);
  const page=fitSize(2475,3500);
  assert.ok(page.width<=4096 && page.height<=4096 && page.width*page.height<=8_000_000);
  assert.ok(page.width<2475 && page.height<3500);
});

test('active-view rejects other views, expired requests and stale replies',()=>{
  let now=100, state;
  const run=runInNewContext(readFileSync('public/automation.js','utf8')+';run',{Date:{now:()=>now}});
  function call(operation,input,runId='run1'){const r=run({operation,input,state,runId}); if(r.state)state=r.state;return r.output;}
  const a={token:'a'},b={token:'b'};
  assert.equal(call('image_info','').status,'unavailable');
  assert.equal(call('register',a).token,'a');
  assert.equal(call('register',b).status,'busy');
  assert.equal(call('image_info','').token,'a');
  assert.equal(call('image_info','plainID').status,'invalid');
  assert.equal(call('image_info',JSON.stringify(b)).status,'conflict');
  assert.equal(call('flip_x','').token,'a');
  assert.equal(call('flip_x',JSON.stringify(a)).status,'invalid');
  assert.equal(call('image_info',JSON.stringify(a)).awaitEditor,'run1');
  assert.equal(call('image_info',JSON.stringify(a),'run2').status,'busy');
  assert.equal(call('register',b).job,undefined);
  assert.equal(call('register',a).job.id,'run1');
  assert.equal(call('register',a).job,undefined);
  const reply={id:'run1',result:{status:'ok'}};
  assert.equal(call('finish',{...b,...reply}),false);
  assert.equal(call('finish',{...a,...reply}),true);
  assert.equal(state.response.output.token,'a');
  assert.equal(state.response.id,'run1');
  assert.equal(call('leave',b),false);
  assert.equal(call('leave',a),true);
  assert.equal(call('register',b).token,'b');
  assert.equal(call('flip_x',JSON.stringify({...a,revision:'r1'})).status,'conflict');
  call('image_info',JSON.stringify(b),'run3');
  now+=20000;
  assert.equal(call('image_info','').status,'unavailable');
  assert.equal(call('register',a).job,undefined);
  assert.equal(call('finish',{...b,id:'run3',result:{}}),false);
});
