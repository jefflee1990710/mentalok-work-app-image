/** @module workimage/save — no agent-specified paths; render only after destination approval. */
import {files} from '@mentalok.io/app-sdk/files';
import type {Editor} from './live.js';
import type {Format} from './edits.js';

export async function saveAs(doc:Editor,format:Format,revision:string,authorized:()=>boolean,hosted=true){
  const name=doc.image.name.replace(/\.[^.]*$/,'')+'-edited.'+format;
  if(!authorized()||doc.info().revision!==revision)return {status:'conflict'};
  if(!hosted){
    const a=document.createElement('a');a.href=doc.render(revision,format);a.download=name;a.click();
    return {status:'download'};
  }
  const handle=await files.pickSave(name);
  if(!handle)return {status:'cancelled'};
  try{
    if(!handle.name.toLowerCase().endsWith('.'+format)&&!(format==='jpeg'&&/\.jpg$/i.test(handle.name)))return {status:'extension'};
    if(!authorized()||doc.info().revision!==revision)return {status:'conflict'};
    const binary=atob(doc.render(revision,format).split(',')[1]);
    const bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
    // SDK requests the next item before commit. Throwing here aborts a stale transfer.
    function* checked(){
      for(let i=0;i<bytes.length;i+=512*1024){
        if(!authorized())throw Error('conflict');
        yield bytes.subarray(i,i+512*1024);
      }
      if(!authorized()||doc.info().revision!==revision)throw Error('conflict');
    }
    await files.writeStream(handle,checked());
    doc.markSaved(revision);
    return {status:'exported',revision,format,bytes:bytes.length};
  }finally{await files.close(handle);}
}
