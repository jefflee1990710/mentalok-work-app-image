'use client';
/** @module workimage/preview — pointer gestures only produce patches against the revision at pointer down. */
import React,{useLayoutEffect,useRef,useState} from 'react';
import {dimensions,pointInSource,type Design,type Mark} from './model.js';
import {draw} from './render.js';
import type {Editor} from './live.js';

type Gesture={revision:string;start:ReturnType<typeof pointInSource>;mark:Mark;pointer:number};
export function Preview({doc,d,revision,tool,mark,zoom,apply,original}:{doc:Editor;d:Design;revision:string;tool:string;mark:Mark;zoom:number;apply:(next:Design)=>void;original:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null),gesture=useRef<Gesture>();
  const [draft,setDraft]=useState<Gesture>();
  const cropping=tool==='cropTool';
  const view=original?doc.model.original:cropping?{...d,crop:doc.model.original.crop,rotation:0,resize:undefined,ellipse:false}:d;
  const size=dimensions(view);
  useLayoutEffect(()=>{
    const target=canvas.current!;
    const pending=draft?.revision===revision?draft.mark:undefined;
    draw(target,doc.image,!cropping&&pending?{...view,marks:[...view.marks,pending]}:view);
    if(!cropping||original)return;
    const box=pending?{x:pending.x,y:pending.y,width:pending.points![2],height:pending.points![3]}:d.crop;
    const ctx=target.getContext('2d')!;
    ctx.beginPath();ctx.rect(0,0,target.width,target.height);ctx.rect(box.x,box.y,box.width,box.height);
    ctx.fillStyle='#0e162a88';ctx.fill('evenodd');ctx.strokeStyle='white';ctx.lineWidth=Math.max(1,target.width/500);
    ctx.strokeRect(box.x,box.y,box.width,box.height);
  },[doc,revision,draft,cropping,original]);
  function position(e:React.PointerEvent<HTMLCanvasElement>){
    const rect=e.currentTarget.getBoundingClientRect();
    const p=pointInSource(view,(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
    return {x:Math.max(view.crop.x,Math.min(view.crop.x+view.crop.width,p.x)),y:Math.max(view.crop.y,Math.min(view.crop.y+view.crop.height,p.y))};
  }
  function move(e:React.PointerEvent<HTMLCanvasElement>){
    const g=gesture.current;
    if(!g||g.pointer!==e.pointerId||revision!==g.revision)return;
    const p=position(e),delta=[p.x-g.start.x,p.y-g.start.y];
    const points=g.mark.tool==='penTool'?[...g.mark.points!.slice(0,8190),...delta]:[0,0,...delta];
    gesture.current={...g,mark:{...g.mark,points}};
    setDraft(gesture.current);
  }
  function clear(){gesture.current=undefined;setDraft(undefined);}
  return <div className="surface"><canvas ref={canvas} style={{width:zoom?size.width*zoom:undefined,maxWidth:zoom?'none':'100%',maxHeight:zoom?'none':'100%',cursor:tool?'crosshair':'default'}}
    onPointerDown={e=>{
      if(!tool||original||e.button!==0||gesture.current)return;
      const start=position(e);
      e.currentTarget.setPointerCapture(e.pointerId);
      gesture.current={revision,start,pointer:e.pointerId,mark:{...mark,...start,id:crypto.randomUUID(),points:[0,0,0,0]}};
    }} onPointerMove={move} onPointerCancel={clear} onLostPointerCapture={clear}
    onPointerUp={e=>{
      move(e);const g=gesture.current;clear();
      if(!g||revision!==g.revision||g.pointer!==e.pointerId||original)return;
      const {x,y,points}=g.mark,dx=points![2],dy=points![3];
      if(cropping){if(dx&&dy)apply({...d,crop:{x:Math.min(x,x+dx),y:Math.min(y,y+dy),width:Math.abs(dx),height:Math.abs(dy)}});return;}
      if(g.mark.tool==='textTool'&&!g.mark.text?.trim())return;
      apply({...d,marks:[...d.marks,g.mark]});
    }}/></div>;
}
