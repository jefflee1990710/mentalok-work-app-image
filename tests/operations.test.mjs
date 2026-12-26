import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {labels,localeOf} from '../src/labels.ts';
const json=file=>JSON.parse(readFileSync(file,'utf8'));
test('all operations require revisions; reject invalid geometry and untrusted parameters',()=>{
  const run=runInNewContext(readFileSync('public/automation.js','utf8')+';run');
  const {state}=run({operation:'register',input:{token:'abc'}});
  const call=(operation,args)=>run({operation,state,input:JSON.stringify({token:'abc',...args}),runId:'1'});
  const names=json('mentalok.json').tools.map(t=>t.name);
  for(const [op,args] of Object.entries({flip_y:{},crop:{x:0,y:0,width:10,height:20},rotate:{degrees:90},resize:{width:64,height:64},annotate:{x:0,y:2,text:'hello'},adjust:{brightness:0.1},export_image:{format:'jpeg'}})){
    assert.ok(names.includes(op)&&json('public/automation.json').operations.includes(op));
    assert.equal(call(op,args).output.status,'invalid');
    assert.equal(call(op,{revision:'r',...args}).output.awaitEditor,'1');
    assert.equal(call(op,{revision:'r',...args,path:'/bad'}).output.status,'invalid');
  }
  for(const [op,args] of Object.entries({resize:{width:4096,height:4096},crop:{x:-1,y:0,width:50,height:50},rotate:{degrees:44},adjust:{brightness:2},annotate:{x:0,y:0,text:'a'.repeat(501)},export_image:{format:'svg'}}))assert.equal(call(op,{revision:'r',...args}).output.status,'invalid');
});
test('12 locale dictionaries have complete matching labels',()=>{
  assert.equal(Object.keys(labels).length,12);
  for(const [lang,dict] of Object.entries(labels)){
    assert.equal(localeOf(lang),lang);
    assert.deepEqual(Object.keys(dict),Object.keys(labels.en));
    assert.ok(Object.values(dict).every(Boolean));
  }
  assert.equal(localeOf('zh-HK'),'zh-Hant');assert.equal(localeOf('zh-CN'),'zh-Hans');assert.equal(localeOf('de-DE'),'de');
});
