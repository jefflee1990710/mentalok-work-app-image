/** @module workimage/export-controls — choose the encoder before invoking Save As. */
import React from 'react';
import type {Format} from './edits.js';
export function ExportControls({format,setFormat,busy,save,labels}:{format:Format;setFormat:(f:Format)=>void;busy:boolean;save:()=>void;labels:Record<string,string>}){
  return <><select disabled={busy} aria-label={labels.format} value={format} onChange={e=>setFormat(e.target.value as Format)}>
    <option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WebP</option>
  </select><button className="action primary" disabled={busy} onClick={save}>{labels.saveAs} {format.toUpperCase()}</button></>;
}
