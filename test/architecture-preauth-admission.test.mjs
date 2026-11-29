import test from 'node:test';
import assert from 'node:assert/strict';
import {request} from 'node:http';
import {once} from 'node:events';
import {runM2Loopback} from '../src/m2-loopback.mjs';

function send(port) {
  return new Promise((resolve,reject)=>{
    const req=request({hostname:'127.0.0.1',port,path:'/mcp',method:'POST',headers:{
      Host:'127.0.0.1', 'Content-Type':'application/json',
      Accept:'application/json, text/event-stream', Authorization:'Bearer local-fixture'}},res=>{
      res.resume();res.on('end',()=>resolve(res.statusCode));
    });
    req.on('error',reject);req.end('');
  });
}
test('D6: a pending token verification reserves a request slot before await', {timeout:12000}, async()=>{
  let entered;const firstEntered=new Promise(resolve=>entered=resolve);
  let release;const held=new Promise(resolve=>release=resolve);
  let concurrent=0,peak=0;
  const gateway=runM2Loopback({host:'127.0.0.1',port:0,maxInFlight:1,
    verifyAccessToken:async()=>{
      concurrent++;peak=Math.max(peak,concurrent);entered();
      try{await held;}finally{concurrent--;}
      throw Error('intentionally rejected token');
    }});
  try{
    if(!gateway.server.listening)await once(gateway.server,'listening');
    const port=gateway.server.address().port;
    const first=send(port);await firstEntered;
    const second=send(port);
    assert.equal(await Promise.race([second,new Promise((_,reject)=>setTimeout(()=>reject(Error('CAPACITY_TIMEOUT')),1500))]),429);
    release();
    assert.equal(await first,401);
    assert.equal(peak,1);
    assert.equal(await send(port),401);
  }finally{
    release();
    await new Promise(resolve=>gateway.server.close(resolve));
  }
});
