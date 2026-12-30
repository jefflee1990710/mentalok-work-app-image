/** @module workimage/smoke — Chrome with a local SDK transport, no Desktop installation required. */
import {chromium} from 'playwright-core';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {preview} from 'vite';
import assert from 'node:assert/strict';
const server=await preview({preview:{host:'127.0.0.1',port:0}});
const browser=await chromium.launch({channel:'chrome'});
try{
  const p=await browser.newPage({locale:'zh-TW'});
  p.setDefaultTimeout(6000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  p.on('console',m=>{if(m.type()==='error') console.error(m.text().slice(0,300));});
  const url=`http://127.0.0.1:${server.httpServer.address().port}`;
  await p.goto(url);
  const data=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=320;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,120,160);return c.toDataURL().split(',')[1];});
  await p.locator('input[type=file]').first().setInputFiles({name:'sample.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')});
  await p.waitForSelector('canvas');
  await p.waitForSelector('header button:enabled');
  await p.evaluate(()=>document.documentElement.lang='de');
  await p.getByText('Speichern als PNG').waitFor();
  await p.evaluate(()=>document.documentElement.lang='zh-Hant');
  await p.getByRole('button',{name:'垂直翻轉'}).click();
  await p.getByRole('button',{name:'復原'}).click();
  await p.getByRole('button',{name:'重做'}).click();
  await p.getByRole('button',{name:'標註'}).click();
  await p.getByRole('button',{name:'矩形'}).click();
  const rect=await p.locator('canvas').boundingBox();
  await p.mouse.move(rect.x+30,rect.y+30);await p.mouse.down();await p.mouse.move(rect.x+100,rect.y+95);await p.mouse.up();
  await p.locator('select[aria-label="標註"]').selectOption({index:1});
  await p.getByRole('button',{name:'刪除'}).click();
  await p.getByRole('button',{name:'重設'}).click();
  const download=p.waitForEvent('download');
  await p.getByText('另存 PNG').click();
  assert.equal((await download).suggestedFilename(),'sample-edited.png');
  const run=runInNewContext(readFileSync('public/automation.js','utf8')+';run');
  let state,dirty,written;
  function call(operation,input,runId=crypto.randomUUID()){const r=run({operation,input,state,runId});if(r.state)state=r.state;return r.output;}
  let readonly=true,attempts=0;
  await p.exposeFunction('invoke',(method,args)=>{
    if(method==='files.readChunk')return {data,done:true};
    if(method==='files.pickSave')return {handle:'save',name:args.name};
    if(method==='files.writeChunk') written=args.data;
    if(method==='workflow.state')return state;
    if(method==='workflow.run'){
      if(args.operation==='register')attempts++;
      return readonly?{readonly:true}:call(args.operation,args.input);
    }
    if(method==='system.setUnsaved')dirty=args.unsaved;
    if(method==='system.confirm')return false;
  });
  await p.addInitScript(()=>{window.mentalokWeb={invoke:(...args)=>window.invoke(...args),onOpen(fn){window.load=()=>fn({handle:'src',name:'test.png'});return ()=>{};},onLifecycle(fn){window.life=fn;return ()=>{};}};});
  await p.reload();
  await p.waitForFunction(()=>window.load!==undefined);
  await p.evaluate(()=>window.load());
  async function until(check){for(let i=0;i<50;i++){if(check())return;await new Promise(r=>setTimeout(r,60));}throw Error('timeout '+JSON.stringify(state));}
  await until(()=>attempts>0);
  assert.equal(state,undefined);
  readonly=false;
  await until(()=>state?.views.length===1);
  const {token}=call('image_info','');
  async function tool(op,args){
    await until(()=>state?.views[0]?.token===token);
    const id=crypto.randomUUID();
    assert.equal(call(op,JSON.stringify({token,...args}),id).awaitEditor,id);
    await until(()=>state.response?.id===id);
    assert.equal(state.response.output.token,token);
    return state.response.output;
  }
  const before=await tool('image_info',{});
  console.log(before);
  assert.equal(before.width,320);assert.equal(before.height,160);assert.equal(before.dirty,false);
  const after=await tool('flip_x',{revision:before.revision});
  console.log(after);
  assert.equal(after.status,'applied');assert.equal(after.dirty,true);
  assert.equal(dirty,true);
  await assert.rejects(p.evaluate(()=>window.load()));
  assert.equal((await tool('flip_x',{revision:before.revision})).status,'conflict');
  await p.getByText('另存 PNG').click();
  await p.waitForSelector('header button:enabled');
  assert.ok(written);
  const red=await p.evaluate(async bytes=>{const img=new Image();img.src='data:image/png;base64,'+bytes;await img.decode();const c=document.createElement('canvas');c.width=320;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return ctx.getImageData(300,50,1,1).data[0];},written);
  assert.equal(red,255);assert.equal((await tool('image_info',{})).dirty,false);
  let rev=after.revision;
  async function edit(op,args){const reply=await tool(op,{revision:rev,...args});assert.equal(reply.status,'applied',JSON.stringify(reply));rev=reply.revision;return reply;}
  assert.equal((await edit('flip_y',{})).flipY,true);
  assert.equal((await edit('adjust',{brightness:0.2,contrast:5})).adjust.brightness,0.2);
  assert.equal((await edit('annotate',{text:'Sample',x:25,y:20})).annotations,1);
  assert.equal((await tool('crop',{x:310,y:0,width:120,height:80,revision:rev})).status,'invalid');
  assert.equal((await edit('crop',{x:10,y:10,width:200,height:100})).width,200);
  assert.equal((await edit('rotate',{degrees:90})).width,100);
  const resized=await edit('resize',{width:80,height:160});
  assert.equal(resized.height,160);assert.equal(resized.annotations,1);assert.equal(resized.flipX,true);
  for(const format of ['jpeg','webp','png']){
    const out=await tool('export_image',{revision:rev,format});
    assert.equal(out.status,'exported',JSON.stringify(out));
    const bytes=Buffer.from(written,'base64');
    assert.equal(bytes.subarray(0,2).toString('hex'),{png:'8950',jpeg:'ffd8',webp:'5249'}[format]);
    if(format==='png'){
      const {PNG}=await import('pngjs');
      const {data:rgba}=PNG.sync.read(bytes);
      let textPixels=0,adjustedPixels=0;
      for(let i=0;i<rgba.length;i+=4){
        if(rgba[i+3]>150&&rgba[i+1]>200)textPixels++;
        if(rgba[i+3]>150&&rgba[i]>200&&rgba[i+1]>10&&rgba[i+1]<150)adjustedPixels++;
      }
      console.log({textPixels,adjustedPixels});
      assert.ok(textPixels>10,'annotation rendered');
      assert.ok(adjustedPixels>10,'brightness rendered');
    }
    assert.deepEqual(await p.evaluate(async ({format,written})=>{const img=new Image();img.src=`data:image/${format};base64,${written}`;await img.decode();return [img.width,img.height];},{format,written}),[80,160]);
  }
  await p.evaluate(()=>window.life('hidden'));
  await until(()=>!state.views.length);
  await p.evaluate(()=>window.life('visible'));
  await until(()=>state.views[0]?.token===token);
  await p.evaluate(()=>window.load());
  await until(()=>state.views.length===1 && state.views[0].token!==token);
  assert.equal(call('flip_x',JSON.stringify({token,revision:after.revision})).status,'conflict');
  const wide=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=4110;c.height=40;c.getContext('2d').fillRect(0,0,4110,40);return c.toDataURL().split(',')[1];});
  await p.locator('input[type=file]').first().setInputFiles({name:'wide.png',mimeType:'image/png',buffer:Buffer.from(wide,'base64')});
  await p.getByText('wide.png · 4096 × 39').waitFor();
  await p.waitForSelector('canvas');
  assert.deepEqual(errors,[]);
}finally{await browser.close();await server.close();}
