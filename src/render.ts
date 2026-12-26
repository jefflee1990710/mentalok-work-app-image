/** @module workimage/render — Konva scene shared by the live preview and native-resolution encoder. */
import Konva from 'konva';
import {dimensions,type Design,type Mark} from './model.js';
import {checkSize} from './image.js';

function shape(m:Mark){
  const {x,y,color,size,opacity,points=[0,0,0,0]}=m;
  const [,,dx,dy]=points;
  const stroke={stroke:color,strokeWidth:size,opacity,fill:m.fill?color:undefined};
  const center={x:x+dx/2,y:y+dy/2};
  switch(m.tool){
    case 'textTool':return new Konva.Text({x,y,text:m.text,fontFamily:m.font||'Arial',fontSize:size,fill:color,opacity});
    case 'rectangleTool':return new Konva.Rect({...stroke,x,y,width:dx,height:dy});
    case 'ellipseTool':return new Konva.Ellipse({...stroke,...center,radiusX:Math.abs(dx/2),radiusY:Math.abs(dy/2)});
    case 'polygonTool':return new Konva.RegularPolygon({...stroke,...center,sides:m.sides||5,radius:Math.hypot(dx,dy)/2});
    case 'arrowTool':return new Konva.Arrow({...stroke,x,y,points,fill:color,pointerWidth:3*size,pointerLength:4*size});
    default:return new Konva.Line({...stroke,x,y,points,lineJoin:'round',lineCap:'round'});
  }
}
export const presets:Record<string,string>={Mono:'grayscale(1)',Sepia:'sepia(1)',Invert:'invert(1)',Vintage:'sepia(.4) contrast(1.2)',Cool:'hue-rotate(190deg)',Vivid:'saturate(1.8)',Fade:'contrast(.75) brightness(1.2)',Noir:'grayscale(1) contrast(1.5)'};
export function draw(canvas:HTMLCanvasElement,image:HTMLImageElement,d:Design){
  const {width,height}=dimensions(d),c=d.crop;
  checkSize(width,height);
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d')!;
  const natural=dimensions({...d,resize:undefined});
  ctx.save();ctx.translate(width/2,height/2);ctx.scale(width/natural.width,height/natural.height);
  ctx.rotate(d.rotation*Math.PI/180);ctx.translate(-c.width/2-c.x,-c.height/2-c.y);
  ctx.beginPath();
  if(d.ellipse)ctx.ellipse(c.x+c.width/2,c.y+c.height/2,c.width/2,c.height/2,0,0,2*Math.PI);
  else ctx.rect(c.x,c.y,c.width,c.height);
  ctx.clip();ctx.save();
  ctx.translate(d.flipX?image.naturalWidth:0,d.flipY?image.naturalHeight:0);ctx.scale(d.flipX?-1:1,d.flipY?-1:1);
  const {brightness=0,contrast=0,blurTool=0,warmthTool=0,hue=0,saturation=0,value=0}=d.adjust;
  ctx.filter=`contrast(${1+contrast/100}) blur(${blurTool}px) sepia(${Math.abs(warmthTool)/100}) hue-rotate(${hue+(warmthTool<0?190:0)}deg) saturate(${1+saturation/100}) brightness(${1+value/100}) ${presets[d.filter]||''}`;
  ctx.drawImage(image,0,0);ctx.restore();
  // Additive brightness also lifts zero-valued channels, unlike CSS brightness.
  if(brightness){ctx.save();ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=Math.abs(brightness);ctx.fillStyle=brightness>0?'white':'black';ctx.fillRect(c.x,c.y,c.width,c.height);ctx.restore();}
  if(d.marks.length){
    const layer=new Konva.Group();
    try{
      for(const mark of d.marks){
        const node=shape(mark);
        node.rotation(mark.angle||0);node.scale({x:mark.scale||1,y:mark.scale||1});
        layer.add(node);
      }
      const overlay=layer.toCanvas({x:c.x,y:c.y,width:c.width,height:c.height,pixelRatio:1});
      ctx.drawImage(overlay,c.x,c.y);
      overlay.width=0;
    }finally{layer.destroy();}
  }
  ctx.restore();
}
