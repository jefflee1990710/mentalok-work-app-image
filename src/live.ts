/** @module workimage/live — guarded document operations and host view lease. */
import {workflow} from '@mentalok.io/app-sdk/workflow';
import {dimensions,documentModel} from './model.js';
import {patch,type Job,type Format} from './edits.js';
import {saveAs} from './save.js';
import {draw} from './render.js';

type Lease={token:string;until:number;job?:Job;readonly?:boolean};
export function editor(image:HTMLImageElement,changed:(dirty:boolean)=>void){
  const token=crypto.randomUUID();
  const model=documentModel(image.naturalWidth,image.naturalHeight,changed);
  function info(){
    const {revision,dirty,design:d}=model.snapshot();
    return {status:'ok',revision,dirty,...dimensions(d),sourceWidth:image.naturalWidth,sourceHeight:image.naturalHeight,
      rotation:d.rotation,flipX:d.flipX,flipY:d.flipY,annotations:d.marks.length,filter:d.filter||null,
      finetunes:Object.keys(d.adjust),adjust:d.adjust,cropX:d.crop.x,cropY:d.crop.y,cropWidth:d.crop.width,cropHeight:d.crop.height};
  }
  function execute(job:Job,owns:()=>boolean){
    if(job.token!==token||!owns())return {status:'unavailable'};
    if(job.operation==='image_info')return info();
    const before=model.snapshot();
    if(job.revision!==before.revision)return {status:'conflict'};
    const next=patch(job,before.design);
    if(!next)return {status:'invalid'};
    if(!owns()||job.expires<=Date.now())return {status:'unavailable'};
    const status=model.commit(job.revision,next);
    if(status!=='applied')return {...info(),status};
    const after=info();
    return {...after,status:model.snapshot().design===next && after.revision!==job.revision?'applied':'unverified'};
  }
  function frame(expected:string){
    const {revision,design}=model.snapshot();
    if(expected!==revision)throw Error('conflict');
    const canvas=document.createElement('canvas');
    draw(canvas,image,design);
    return canvas;
  }
  function render(expected:string,format:Format){
    const canvas=frame(expected);
    const data=canvas.toDataURL(`image/${format}`,0.92);
    canvas.width=0;
    if(!data.startsWith(`data:image/${format};base64,`))throw Error('export');
    return data;
  }
  return {token,image,model,info,execute,frame,render,get dirty(){return model.snapshot().dirty;},markSaved:model.markSaved};
}
export type Editor=ReturnType<typeof editor>;

export function listen(doc:Editor,active:()=>boolean) {
  const token=doc.token;
  let stopped=false, timer:number|undefined, validUntil=0;
  const leave=()=>workflow.run({operation:'leave',input:{token}}).catch(()=>{});
  async function poll(){
    try {
      if(stopped || !active()) return;
      const lease=await workflow.run({operation:'register',input:{token}}) as Lease|null;
      if(!lease || lease.readonly || lease.token!==token){validUntil=0;return;}
      validUntil=lease.until;
      if(stopped || !active()){await leave();return;}
      const job=lease.job;
      if(!job || job.token!==token) return;
      const owns=()=>!stopped && active() && validUntil>Date.now() && job.expires>Date.now();
      if(!owns())return;
      const finish=async(result:unknown)=>{
        if(owns())await workflow.run({operation:'finish',input:{token,id:job.id,result}});
      };
      // Keep the lease alive during native Save As. Never reissue a timed-out write.
      if(job.operation==='export_image'){
        void saveAs(doc,job.args.format,job.revision,owns).catch(()=>({status:'unverified'})).then(finish).catch(()=>{});
        return;
      }
      let result:unknown={status:'unverified'};
      try{result=doc.execute(job,owns);}catch{/* Do not retry an uncertain mutation. */}
      await finish(result);
    }catch{validUntil=0;}
    finally{if(!stopped)timer=window.setTimeout(poll,800);}
  }
  void poll();
  return ()=>{stopped=true;clearTimeout(timer);void leave();};
}
