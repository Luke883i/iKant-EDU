/** Observational loader: record only file-to-file imports inside this checkout.
 * Never alters resolution, code, state, authorization or external network.
 */
import {appendFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {relative,sep} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const isTrackedLike=x=>x&&!x.startsWith('..'+sep)&&x!=='..'&&!x.startsWith('/')&&!x.includes('\0');
const pathOf=url=>{
 if(typeof url!=='string'||!url.startsWith('file:'))return null;
 try{const name=relative(root,fileURLToPath(url));return isTrackedLike(name)?name.split(sep).join('/'):null;}
 catch{return null;}
};
export async function resolve(specifier,context,nextResolve){
 const result=await nextResolve(specifier,context);
 const file=process.env.IKANT_ARCH_TRACE_PATH;
 if(file&&typeof specifier==='string'){
  const consumer=pathOf(context.parentURL),provider=pathOf(result.url);
  if(consumer&&provider){
   appendFileSync(file,JSON.stringify({schema:'ikant-architecture-import-edge/1',
    consumer,provider,specifier,observation:'RESOLVER_CALLED_NOT_ALL_POSSIBLE_CALLERS'})+'\n');
  }
 }
 return result;
}