/** @module workimage/model — one document shared by controls, canvas and agent operations. */
export type Point={x:number;y:number};
export type Size={width:number;height:number};
export type Box=Point&Size;
export const tools=['textTool','penTool','lineTool','arrowTool','rectangleTool','ellipseTool','polygonTool'] as const;
export type Tool=typeof tools[number];
export type Mark=Point&{id:string;tool:Tool;color:string;size:number;text?:string;points?:number[];opacity:number;fill?:boolean;sides?:number;font?:string;angle?:number;scale?:number};
export type Design={crop:Box;rotation:number;flipX:boolean;flipY:boolean;resize?:Size;
  adjust:Record<string,number>;filter:string;marks:Mark[];ellipse:boolean};
export function dimensions(d:Design){
  if(d.resize)return d.resize;
  const {width,height}=d.crop,rad=d.rotation*Math.PI/180;
  const extent=(a:number,b:number)=>Math.round(Math.abs(a*Math.cos(rad))+Math.abs(b*Math.sin(rad)));
  return {width:extent(width,height),height:extent(height,width)};
}
export function pointInSource(d:Design,u:number,v:number){
  const {width,height}=dimensions({...d,resize:undefined}),r=-d.rotation*Math.PI/180;
  const x=(u-.5)*width,y=(v-.5)*height;
  return {x:Math.round(d.crop.x+d.crop.width/2+x*Math.cos(r)-y*Math.sin(r)),y:Math.round(d.crop.y+d.crop.height/2+x*Math.sin(r)+y*Math.cos(r))};
}
export function documentModel(width:number,height:number,changed:(dirty:boolean)=>void){
  const original:Design={crop:{x:0,y:0,width,height},rotation:0,flipX:false,flipY:false,adjust:{},filter:'',marks:[],ellipse:false};
  let design=original,saved=original,revision=crypto.randomUUID();
  const past:Design[]=[],future:Design[]=[],listeners=new Set<()=>void>();
  const snapshot=()=>({design,dirty:design!==saved,revision,undo:past.length>0,redo:future.length>0});
  function publish(next:Design){
    design=next;revision=crypto.randomUUID();changed(design!==saved);listeners.forEach(fn=>fn());
  }
  function commit(expected:string,next:Design){
    if(expected!==revision)return 'conflict';
    const c=next.crop,size=dimensions(next);
    if(![c.x,c.y,c.width,c.height,size.width,size.height].every(Number.isInteger)||c.x<0||c.y<0||c.width<1||c.height<1||c.x+c.width>width||c.y+c.height>height||
      size.width<1||size.height<1||size.width>4096||size.height>4096||size.width*size.height>8_000_000||next.marks.length>500)return 'invalid';
    if(JSON.stringify(next)===JSON.stringify(design))return 'unchanged';
    past.push(design);if(past.length>80)past.shift();future.length=0;publish(next);return 'applied';
  }
  return {snapshot,original,commit,subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn);};},
    undo(expected:string){if(expected===revision&&past.length){future.push(design);publish(past.pop()!);}},
    redo(expected:string){if(expected===revision&&future.length){past.push(design);publish(future.pop()!);}},
    markSaved(expected:string){if(expected===revision){saved=design;changed(false);listeners.forEach(fn=>fn());}}};
}
