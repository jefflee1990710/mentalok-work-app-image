'use client';
/** @module workimage/size-controls — exact crop or output dimensions. */
import React,{useState} from 'react';
import {dimensions,type Design} from './model.js';
export function SizeControls({crop,d,apply,l,original}:{crop:boolean;d:Design;apply:(next:Design)=>void;l:Record<string,string>;original:Design}){
  const [box,setBox]=useState(crop?d.crop:{...d.crop,...dimensions(d)});
  const [ratio,setRatio]=useState(0);
  const fields=['x','y','width','height'] as const;
  return <form onSubmit={e=>{e.preventDefault();apply(crop?{...d,crop:box}:{...d,resize:{width:box.width,height:box.height}});}}>
    {fields.map(k=>(crop||k==='width'||k==='height')&&<label key={k}>{l[k]||k.toUpperCase()}<input type="number" required min={k==='x'||k==='y'?0:1} max={4096} value={box[k]} onChange={e=>{
      const n=Number(e.target.value),next={...box,[k]:n};
      if(ratio&&k==='width')next.height=Math.round(n/ratio);
      if(ratio&&k==='height')next.width=Math.round(n*ratio);
      setBox(next);
    }}/></label>)}
    <select aria-label={l.custom} value={ratio} onChange={e=>{const n=Number(e.target.value);setRatio(n);if(n)setBox({...box,height:Math.round(box.width/n)});}}>
      <option value={0}>{l.custom}</option><option value={d.crop.width/d.crop.height}>{l.original}</option>
      {[1,4/3,3/4,16/9,9/16].map((r,i)=><option key={i} value={r}>{['1:1','4:3','3:4','16:9','9:16'][i]}</option>)}
    </select>
    <button type="submit">{l.apply}</button>
    <button type="button" onClick={()=>apply(crop?{...d,crop:original.crop,ellipse:false}:{...d,resize:undefined})}>{l.original}</button>
    {crop&&<button type="button" aria-pressed={d.ellipse} onClick={()=>apply({...d,ellipse:!d.ellipse})}>{l.ellipseTool}</button>}
  </form>;
}
