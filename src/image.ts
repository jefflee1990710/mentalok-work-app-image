/** @module workimage/image — bound both compressed bytes and the decoded canvas. */
import {imageSize} from 'image-size';

export const MAX_BYTES = 12 * 1024 ** 2;
const MAX_SIDE=4096, MAX_PIXELS=8_000_000;
export function checkSize(w:number, h:number) {
  if (![w,h].every(n=>Number.isInteger(n) && n>0 && n<=MAX_SIDE) || w*h>MAX_PIXELS) throw Error('影像上限為 800 萬像素，單邊最多 4096 px。');
}
export function fitSize(w:number, h:number) {
  if (![w,h].every(n=>Number.isInteger(n) && n>0)) throw Error('影像尺寸無效。');
  if (w<=MAX_SIDE && h<=MAX_SIDE && w*h<=MAX_PIXELS) return {width:w,height:h};
  const scale=Math.min(MAX_SIDE/w, MAX_SIDE/h, Math.sqrt(MAX_PIXELS/(w*h)));
  let width=Math.max(1,Math.floor(w*scale)), height=Math.max(1,Math.floor(h*scale));
  while (width>MAX_SIDE || height>MAX_SIDE || width*height>MAX_PIXELS) {
    if (width>=height) width--; else height--;
  }
  return {width,height};
}
export async function readLimited(source:AsyncIterable<Uint8Array>|Iterable<Uint8Array>) {
  let size=0;
  const chunks=[];
  for await (const chunk of source) {
    size+=chunk.length;
    if (size>MAX_BYTES) throw Error('檔案超過 12 MiB。');
    chunks.push(chunk);
  }
  const bytes=new Uint8Array(size);
  let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  return bytes;
}
export function inspect(bytes:Uint8Array) {
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const png=view.getUint32(0)===0x89504e47 && view.getUint32(4)===0x0d0a1a0a;
  const jpeg=view.getUint16(0)===0xffd8 && bytes[2]===255;
  const webp=view.getUint32(0)===0x52494646 && view.getUint32(8)===0x57454250;
  if (!png&&!jpeg&&!webp) throw Error('請選擇 PNG、JPEG 或 WebP。');
  if(webp && view.getUint32(12)===0x56503858 && (bytes[20]&2)) throw Error('不支援動畫。');
  if(png) for(let i=8;i+8<=bytes.length;i+=12+view.getUint32(i)) {
    if(view.getUint32(i+4)===0x6163544c) throw Error('不支援動畫。');
    if(view.getUint32(i+4)===0x49444154) break;
  }
  const {width,height}=imageSize(bytes);
  fitSize(width,height);
  return jpeg?'image/jpeg':png?'image/png':'image/webp';
}
export async function decode(bytes:Uint8Array<ArrayBuffer>, name:string) {
  const mime=inspect(bytes);
  const image=new Image();
  image.name=name;
  const reader=new FileReader();
  image.src=await new Promise<string>((resolve,reject)=>{
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(new Blob([bytes],{type:mime}));
  });
  await image.decode();
  const fitted=fitSize(image.naturalWidth,image.naturalHeight);
  if (fitted.width===image.naturalWidth && fitted.height===image.naturalHeight) return image;
  const canvas=document.createElement('canvas');
  canvas.width=fitted.width; canvas.height=fitted.height;
  canvas.getContext('2d')!.drawImage(image,0,0,fitted.width,fitted.height);
  const scaled=new Image();
  scaled.name=name;
  scaled.src=canvas.toDataURL(mime);
  await scaled.decode();
  checkSize(scaled.naturalWidth,scaled.naturalHeight);
  return scaled;
}
