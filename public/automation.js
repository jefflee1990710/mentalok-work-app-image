/** @module workimage/automation — one visible owner, one outstanding host invocation. */
function run({operation, input, state, runId}) {
  const now = Date.now();
  const valid = value => typeof value === 'string' && /^[\w-]{1,64}$/.test(value);
  const views = (state?.views || []).filter(v => v.until > now);
  const token = views.length === 1 ? views[0].token : null;
  const job = token && state.job?.token === token && state.job.expires > now ? state.job : null;
  const response = token && state.response?.until > now ? state.response : null;
  const invalid = {output:{status:'invalid'}};

  if (operation === 'register') {
    if (!valid(input?.token)) return invalid;
    if (views.length && token !== input.token) return {output:{status:'busy'}};
    const view = {token:input.token, until:now+5000};
    // Claim work atomically with the heartbeat. A readonly host returns no lease.
    const output = {...view};
    if (job && !job.taken) output.job = job;
    return {state:{views:[view], job:job && {...job,taken:true}, response}, output};
  }
  if (operation === 'leave') {
    if (!token || input?.token !== token) return {output:false};
    return {state:{views:[]}, output:true};
  }
  if (operation === 'finish') {
    if (!job?.taken || input?.token !== token || input.id !== job.id) return {output:false};
    const output = {...input.result,token};
    return {state:{views,response:{id:job.id,until:now+5000,output}}, output:true};
  }
  const schema={image_info:[],flip_x:[],flip_y:[],crop:['x','y','width','height'],resize:['width','height'],rotate:['degrees'],annotate:['x','y','text','fontSize','color'],adjust:['brightness','contrast'],export_image:['format']};
  if (!Object.prototype.hasOwnProperty.call(schema,operation) || typeof input !== 'string' || input.length>4096) return invalid;
  if (!token) return {output:{status:'unavailable'}};
  if (input === '') return {output:{token}};
  let args;
  try { args=JSON.parse(input); } catch { return invalid; }
  if (args?.token !== token) return {output:{status:'conflict'}};
  if (operation !== 'image_info' && !valid(args.revision)) return invalid;
  if (!Object.keys(args).every(k=>k==='token'||k==='revision'||schema[operation].includes(k)))return invalid;
  const {x,y,width,height,degrees,text,color,fontSize=24,brightness,contrast,format}=args;
  const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  if (['crop','resize'].includes(operation) && !(int(width,1,4096)&&int(height,1,4096)&&width*height<=8000000))return invalid;
  if (['crop','annotate'].includes(operation) && !(int(x,0,4095)&&int(y,0,4095)))return invalid;
  if (operation==='rotate' && ![0,90,180,-90].includes(degrees))return invalid;
  if (operation==='annotate' && !(typeof text==='string'&&text.trim()&&text.length<=500&&int(fontSize,6,256)&&
    (color===undefined||typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color))))return invalid;
  if (operation==='adjust' && ((brightness===undefined&&contrast===undefined)||
    (brightness!==undefined&&!(Number.isFinite(brightness)&&Math.abs(brightness)<=1))||
    (contrast!==undefined&&!(Number.isFinite(contrast)&&Math.abs(contrast)<=100))))return invalid;
  if (operation==='export_image' && !['png','jpeg','webp'].includes(format))return invalid;
  if (job) return {output:{status:'busy',token}};
  const request = {id:runId,token,operation,revision:args.revision||'',args,expires:now+(operation==='export_image'?25000:15000)};
  return {state:{views,job:request,response}, output:{awaitEditor:runId}};
}
