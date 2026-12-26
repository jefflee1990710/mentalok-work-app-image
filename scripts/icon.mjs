/** @module workimage/icon — original mountain and rising sun mark. */
import {PNG} from 'pngjs';
import {writeFileSync} from 'node:fs';
const icon=new PNG({width:256,height:256});
for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const i=(y*256+x)*4;
  if(Math.hypot(Math.max(0,Math.abs(x-127.5)-74),Math.max(0,Math.abs(y-127.5)-74))>53)continue;
  let rgb=[47+y/6,64+x/3,185+y/5];
  if(Math.hypot(x-168,y-79)<26)rgb=[255,209,93];
  if(y<195 && y>125+Math.abs(x-176)*1.2 && x<219)rgb=[88,228,211];
  if(y<195 && y>95+Math.abs(x-100)*1.32 && x>36)rgb=[247,252,255];
  icon.data.set([...rgb,255],i);
}
writeFileSync('icon.png',PNG.sync.write(icon));
