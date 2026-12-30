'use client';
import {agentActions,agentFrame} from '@mentalok.io/app-sdk/agent';
/** @module workimage/main — offline image document and host file lifecycle. */
import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {ImageEditor} from './image-editor.js';
import {files,type FileHandle} from '@mentalok.io/app-sdk/files';
import {system} from '@mentalok.io/app-sdk/system';
import {onLifecycle} from '@mentalok.io/app-sdk/web';
import '@mentalok.io/app-sdk/theme.css';
import './style.css';
import {decode,MAX_BYTES,readLimited} from './image.js';
import {editor,listen,type Editor} from './live.js';

import {labels,locale,t} from './labels.js';
import {saveAs} from './save.js';
import type {Format} from './edits.js';
import {ExportControls} from './export-controls.js';
const hosted='mentalokWeb' in window;
function App(){
  const current=useRef<Editor>(),input=useRef<HTMLInputElement>(null),locked=useRef(false);
  const [doc,setDoc]=useState<Editor>(),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[message,show]=useState('');
  const [version,setVersion]=useState(0);
  const [format,setFormat]=useState<Format>('png');
  const [lang,setLang]=useState(locale);
  const l=labels[lang];
  const visible=useRef(true);
  const [shown,setShown]=useState(!document.hidden);
  function changed(value:boolean){
    setDirty(value);
    if(hosted)void system.setUnsaved(value).catch(()=>show(t().error));
  }
  async function guard(fn:()=>Promise<void>){
    if(locked.current)throw Error('請等候目前操作完成。');
    locked.current=true;setBusy(true);show('');
    try{await fn();}catch(e){show(e instanceof Error && e.message==='cancelled'?'':e instanceof Error && e.message==='conflict'?t().conflict:t().error);throw e;}
    finally{locked.current=false;setBusy(false);}
  }
  async function load(file:FileHandle|File){
    const before=current.current?.info();
    if(file instanceof File && file.size>MAX_BYTES) throw Error('檔案超過 12 MiB。');
    const image=await decode(file instanceof File?new Uint8Array(await file.arrayBuffer()):await readLimited(files.readStream(file)),file.name);
    const question=t().discard;
    if(before?.dirty && !(hosted?await system.confirm(question):confirm(question))) throw Error('cancelled');
    if(current.current?.info().revision!==before?.revision)throw Error('conflict');
    const next=editor(image,changed);
    current.current=next;
    flushSync(()=>{setDoc(next);setVersion(v=>v+1);changed(false);});
    next.info();
  }
  function open(){
    if(!hosted)return input.current?.click();
    void guard(async()=>{
      const handle=await files.pickOpen();
      if(handle)try{await load(handle);}finally{await files.close(handle);}
    }).catch(()=>{});
  }
  async function save(){
    if(!doc)return;
    const {status}=await saveAs(doc,format,doc.info().revision,()=>current.current===doc,hosted);
    if(status==='download')show(t().download);
    else if(status==='extension')show(`${t().format}: .${format}`);
    else if(status==='conflict')show(t().conflict);
  }
  useEffect(()=>{
    const refresh=()=>setLang(locale());
    const observer=new MutationObserver(refresh);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    window.addEventListener('languagechange',refresh);
    return ()=>{observer.disconnect();window.removeEventListener('languagechange',refresh);};
  },[]);
  useEffect(()=>{
    function warn(e:BeforeUnloadEvent){if(current.current?.dirty){e.preventDefault();e.returnValue='';}}
    window.addEventListener('beforeunload',warn);
    const off=files.onOpen(file=>guard(()=>load(file)));
    const refresh=()=>setShown(visible.current&&!document.hidden);
    document.addEventListener('visibilitychange',refresh);
    const stopLife=hosted?onLifecycle(state=>{visible.current=state==='visible';refresh();}):undefined;
    return ()=>{off();stopLife?.();document.removeEventListener('visibilitychange',refresh);window.removeEventListener('beforeunload',warn);};
  },[]);
  useEffect(()=>{
    if(hosted && doc && shown && !busy)
      return listen(doc,()=>visible.current&&!document.hidden&&!locked.current&&current.current===doc);
  },[doc,shown,busy]);
  return <main lang={lang}>
    <header><strong>WorkImage</strong><span>{doc && `${dirty?'● ':''}${doc.image.name} · ${doc.image.naturalWidth} × ${doc.image.naturalHeight}`}</span>
      {hosted&&doc&&<button className="action" disabled={busy} onClick={()=>{
        try{
          const {revision,...info}=doc.info();
          agentActions({context:[agentFrame(doc.frame(revision),doc.image.name),{type:'selection',title:'WorkImage',text:JSON.stringify(info)}],
            actions:['Describe this image','Extract visible text','Translate visible text','Write a caption','Generate alt text','Suggest a crop','Review the design and layout','Write an Instagram and Facebook post']});
        }catch{show(t().error);}
      }}>AI</button>}
      {doc && <><button className="action" disabled={busy} onClick={open}>{l.open}</button><ExportControls labels={l} format={format} setFormat={setFormat} busy={busy} save={()=>void guard(save).catch(()=>{})}/></>}
    </header>
    <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void guard(()=>load(file)).catch(()=>{});}}/>
    {message && <aside role="status">{message}</aside>}
    {doc?<ImageEditor key={version} doc={doc} l={l}/>:
      <article><h1>{l.title}</h1><p>PNG / JPEG / WebP · ≤ 12 MiB · 開啟後 ≤ 8 MP · ≤ 4096 px</p>
      <button className="action primary" disabled={busy} onClick={open}>{l.open}</button></article>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
