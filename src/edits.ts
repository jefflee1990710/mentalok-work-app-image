/** @module workimage/edits — translate validated worker requests into immutable document edits. */
import type {Design} from './model.js';
export type Format='png'|'jpeg'|'webp';
export type Job={operation:string;id:string;revision:string;expires:number;token:string;args:{
  x:number;y:number;width:number;height:number;text:string;fontSize?:number;color?:string;
  degrees:number;brightness?:number;contrast?:number;format:Format;
}};
export function patch(job:Job,d:Design):Design|null{
  const {x,y,width,height,text,fontSize=24,color='#ffffff',degrees,brightness,contrast}=job.args;
  switch(job.operation){
    case 'flip_x':return {...d,flipX:!d.flipX};
    case 'flip_y':return {...d,flipY:!d.flipY};
    case 'rotate':return {...d,rotation:degrees};
    case 'resize':return {...d,resize:{width,height}};
    case 'crop':return {...d,crop:{x,y,width,height},ellipse:false};
    case 'annotate':{
      const c=d.crop;
      if(x<c.x||y<c.y||x>=c.x+c.width||y>=c.y+c.height)return null;
      return {...d,marks:[...d.marks,{id:crypto.randomUUID(),tool:'textTool',text,x,y,color,size:fontSize,opacity:1}]};
    }
    case 'adjust':{
      const adjust={...d.adjust};
      if(brightness!==undefined)adjust.brightness=brightness;
      if(contrast!==undefined)adjust.contrast=contrast;
      return {...d,adjust};
    }
    default:return null;
  }
}
