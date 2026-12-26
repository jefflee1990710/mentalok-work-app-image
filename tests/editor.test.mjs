import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {documentModel,pointInSource} from '../src/model.ts';

test('release dependencies and tool contract',()=>{
  const pkg=JSON.parse(readFileSync('package.json'));
  assert.ok(pkg.dependencies.konva);
  assert.equal(JSON.parse(readFileSync('mentalok.json')).tools[0].name,'image_info');
  for(const name of Object.keys(pkg.dependencies).filter(n=>!n.startsWith('@mentalok.io/'))){
    const license=readFileSync(`node_modules/${name}/LICENSE`,'utf8');
    assert.match(license,/permission is hereby granted/i);
    assert.doesNotMatch(license,/personal purposes only|licensing subscription/i);
  }
});

test('revision-guarded undo, redo, invalid bounds and source mapping',()=>{
  const doc=documentModel(320,160,()=>{});
  const a=doc.snapshot();
  assert.equal(doc.commit(a.revision,{...a.design,rotation:90}),'applied');
  const b=doc.snapshot();
  assert.deepEqual(pointInSource(b.design,0.25,0.5),{x:160,y:120});
  assert.equal(doc.commit(a.revision,a.design),'conflict');
  assert.equal(doc.commit(b.revision,{...b.design,resize:{width:4096,height:4096}}),'invalid');
  doc.undo(b.revision);assert.equal(doc.snapshot().dirty,false);
  assert.notEqual(doc.snapshot().revision,a.revision);
  doc.redo(doc.snapshot().revision);assert.equal(doc.snapshot().design.rotation,90);
  doc.markSaved(b.revision);assert.equal(doc.snapshot().dirty,true);
  doc.markSaved(doc.snapshot().revision);assert.equal(doc.snapshot().dirty,false);
});
