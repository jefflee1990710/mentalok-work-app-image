'use client';
/** @module workimage/image-editor — local React tools for the shared live image model. */
import React,{useState,useSyncExternalStore} from 'react';
import type {Editor} from './live.js';
import {dimensions,tools,type Design,type Mark,type Tool} from './model.js';
import {presets} from './render.js';
import {SizeControls} from './size-controls.js';
import {Preview} from './preview.js';

const tabs=['adjustTab','finetuneTab','filtersTab','annotateTabLabel','resizeTab'];
const sliders:[string,number,number,number][]=[['brightness',-1,1,.05],['contrast',-100,100,1],['blurTool',0,30,1],['warmthTool',-100,100,1],['hue',-180,180,1],['saturation',-100,100,1],['value',-100,100,1]];
export function ImageEditor({doc,l}:{doc:Editor;l:Record<string,string>}){
  const model=doc.model;
  useSyncExternalStore(model.subscribe,()=>model.snapshot().revision);
  const {design:d,revision,undo,redo}=model.snapshot(),size=dimensions(d);
  const [tab,setTab]=useState('adjustTab'),[crop,setCrop]=useState(false),[zoom,setZoom]=useState(0),[compare,setCompare]=useState(false);
  const [tool,setTool]=useState<Tool>('textTool'),[color,setColor]=useState('#f54d52'),[opacity,setOpacity]=useState(1),[fill,setFill]=useState(false);
  const [text,setText]=useState(''),[font,setFont]=useState('Arial'),[fontSize,setFontSize]=useState(24),[stroke,setStroke]=useState(5),[sides,setSides]=useState(5);
  const [selected,select]=useState(''),[error,setError]=useState('');
  const mark:Mark={id:'',x:0,y:0,tool,text,color,font,opacity,fill,sides,size:tool==='textTool'?fontSize:stroke};
  const change=(next:Design)=>{
    const status=model.commit(revision,next);
    setError(status==='conflict'?l.conflict:status==='invalid'?l.error:'');
    if(status==='applied'){setCrop(false);setCompare(false);}
  };
  const active=d.marks.find(m=>m.id===selected);
  function transform(fields:Partial<Mark>){
    if(active)change({...d,marks:d.marks.map(m=>m===active?{...m,...fields}:m)});
  }
  function choose(id:string){
    const m=d.marks.find(item=>item.id===id);select(id);
    if(!m)return;
    setTool(m.tool);setText(m.text||'');setColor(m.color);setOpacity(m.opacity);setFill(!!m.fill);setFont(m.font||'Arial');setSides(m.sides||5);
    if(m.tool==='textTool')setFontSize(m.size);else setStroke(m.size);
  }
  return <section className="editor">
    <div className="bar">
      <button disabled={!undo} onClick={()=>model.undo(revision)}>{l.undoTitle}</button>
      <button disabled={!redo} onClick={()=>model.redo(revision)}>{l.redoTitle}</button>
      <button onClick={()=>change(model.original)}>{l.resetOperations}</button>
      <button aria-pressed={compare} onClick={()=>setCompare(!compare)}>{l.showImageTitle}</button>
      <span>{size.width} × {size.height}</span>
      <button title={l.zoomOutTitle} onClick={()=>setZoom(Math.max(.1,(zoom||1)/1.25))}>−</button>
      <button onClick={()=>setZoom(0)}>{zoom?`${Math.round(zoom*100)}%`:'⤢'}</button>
      <button title={l.zoomInTitle} onClick={()=>setZoom(Math.min(6,(zoom||1)*1.25))}>+</button>
    </div>
    <div className="bar tabs">{tabs.map(k=><button key={k} aria-pressed={tab===k} onClick={()=>{setTab(k);setCrop(false);setCompare(false);}}>{l[k]}</button>)}</div>
    <div className="bar options">
      {tab==='adjustTab'&&<>
        <button aria-pressed={crop} onClick={()=>setCrop(!crop)}>{l.cropTool}</button>
        <button onClick={()=>change({...d,rotation:d.rotation>90?d.rotation-270:d.rotation+90})}>{l.rotateTool}</button>
        <input type="range" aria-label={l.rotateTool} min={-180} max={180} value={d.rotation} onChange={e=>change({...d,rotation:+e.target.value})}/>{d.rotation}°
        <button aria-pressed={d.flipX} onClick={()=>change({...d,flipX:!d.flipX})}>{l.flipX}</button>
        <button aria-pressed={d.flipY} onClick={()=>change({...d,flipY:!d.flipY})}>{l.flipY}</button>
      </>}
      {(crop||tab==='resizeTab')&&<SizeControls key={revision} crop={crop} d={d} original={model.original} l={l} apply={change}/>}
      {tab==='finetuneTab'&&sliders.map(([k,min,max,step])=><label key={k}>{l[k]||l[k+'Tool']} <input type="range" min={min} max={max} step={step} value={d.adjust[k]||0} onChange={e=>change({...d,adjust:{...d.adjust,[k]:+e.target.value}})}/>{d.adjust[k]||0}</label>)}
      {tab==='filtersTab'&&['',...Object.keys(presets)].map(k=><button key={k} aria-pressed={k===d.filter} onClick={()=>change({...d,filter:k})}>{k||l.original}</button>)}
      {tab==='annotateTabLabel'&&<>
        {tools.map(k=><button key={k} aria-pressed={tool===k} onClick={()=>{setTool(k);select('');}}>{l[k]}</button>)}
        <input type="color" aria-label={l.color} value={color} onChange={e=>setColor(e.target.value)}/>
        <label>{l.opacity}<input type="range" min={.1} max={1} step={.1} value={opacity} onChange={e=>setOpacity(+e.target.value)}/></label>
        {tool==='textTool'?<><input aria-label={l.textTool} placeholder={l.textTool} maxLength={500} value={text} onChange={e=>setText(e.target.value)}/>
          <select aria-label={l.textTool} value={font} onChange={e=>setFont(e.target.value)}>{['Arial','Georgia','Courier New','Verdana','Tahoma'].map(f=><option key={f}>{f}</option>)}</select>
          <input type="number" aria-label="px" min={6} max={256} value={fontSize} onChange={e=>setFontSize(Math.max(6,Math.min(256,+e.target.value)))}/></>:
          <><input type="range" aria-label="px" min={1} max={80} value={stroke} onChange={e=>setStroke(+e.target.value)}/>
          {['rectangleTool','ellipseTool','polygonTool'].includes(tool)&&<label><input type="checkbox" checked={fill} onChange={e=>setFill(e.target.checked)}/>{l.fill}</label>}
          {tool==='polygonTool'&&<input type="number" min={3} max={16} value={sides} onChange={e=>setSides(Math.max(3,Math.min(16,Math.round(+e.target.value))))}/>}</>}
        {!!d.marks.length&&<select aria-label={l.annotateTabLabel} value={active?.id||''} onChange={e=>choose(e.target.value)}><option value="">+</option>{d.marks.map((m,i)=><option key={m.id} value={m.id}>{i+1} · {m.tool==='textTool'?m.text?.slice(0,18):l[m.tool]}</option>)}</select>}
        {active&&<><label>X<input type="number" value={active.x} onChange={e=>transform({x:Math.max(0,Math.min(doc.image.naturalWidth,+e.target.value))})}/></label>
        <label>Y<input type="number" value={active.y} onChange={e=>transform({y:Math.max(0,Math.min(doc.image.naturalHeight,+e.target.value))})}/></label>
        <label>{l.rotateTool}<input type="range" min={-180} max={180} value={active.angle||0} onChange={e=>transform({angle:+e.target.value})}/></label>
        <label>{l.resize}<input type="range" min={.1} max={5} step={.1} value={active.scale||1} onChange={e=>transform({scale:+e.target.value})}/></label>
        <button onClick={()=>transform({...mark,id:active.id,x:active.x,y:active.y})}>{l.apply}</button>
        <button onClick={()=>change({...d,marks:d.marks.filter(m=>m!==active)})}>{l.remove}</button></>}
      </>}
    </div>
    {error&&<aside role="alert">{error}</aside>}
    <Preview doc={doc} revision={revision} d={d} original={compare} zoom={zoom} tool={crop?'cropTool':tab==='annotateTabLabel'?tool:''} mark={mark} apply={change}/>
  </section>;
}
