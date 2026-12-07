import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {packageIsolatedPreview} from '../scripts/package_isolated_preview.mjs';

function fixture(run){
 const root=mkdtempSync(join(tmpdir(),'lhs-isolated-pages-'));
 const file=(dir,name)=>join(root,dir,name);
 const write=(name,value)=>writeFileSync(file('site',name),value);
 const live='{"enabled":true,"apiUrl":"https://production.example"}';
 try{
  mkdirSync(file('site','game'),{recursive:true});
  write('site-build.json','{"framework":"angular","productionCheckoutEnabled":true}');
  write('_headers',"/*\n  Content-Security-Policy: default-src 'self'; connect-src 'self' https://production.example; frame-src 'self';");
  write('robots.txt','User-agent: *\nDisallow: /\n');
  write('index.html','<meta name="robots" content="noindex,nofollow">');
  for(const path of ['account-config.json','online-config.json','game/online-config.json'])write(path,live);
  write('checkout-config.json','{"productionCheckoutEnabled":true}');
  return run({root,file,write,live});
 }finally{rmSync(root,{recursive:true,force:true});}
}

test('preview disables all three online configs and checkout without changing canonical bytes',()=>{
 fixture(({root,file,live})=>{
  assert.equal(packageIsolatedPreview(root),file('preview',''));
  for(const path of ['account-config.json','online-config.json','game/online-config.json']){
   const preview=JSON.parse(readFileSync(file('preview',path),'utf8'));
   assert.deepEqual(preview,{enabled:false,apiUrl:'https://disabled.invalid',firebaseApiKey:''});
   assert.equal(readFileSync(file('site',path),'utf8'),live);
  }
  const json=name=>JSON.parse(readFileSync(file('preview',name),'utf8'));
  assert.deepEqual(json('checkout-config.json'),{productionCheckoutEnabled:false});
  assert.deepEqual(json('site-build.json'),{framework:'angular',productionCheckoutEnabled:false,isolatedPreview:true});
  const headers=readFileSync(file('preview','_headers'),'utf8');
  assert.match(headers,/connect-src 'self'; frame-src 'self';/);
  assert.doesNotMatch(headers,/production\.example/);
 });
});

test('unexpected policy or missing noindex never exposes the candidate artifact',()=>{
 fixture(({root,file,write})=>{
  write('_headers',"/*\n  Content-Security-Policy: default-src 'self';");
  assert.throws(()=>packageIsolatedPreview(root),/connect-src/);
  assert.equal(existsSync(file('preview','index.html')),false);
  write('_headers',"/*\n  Content-Security-Policy: connect-src 'self';");
  write('index.html','<h1>Production-like page</h1>');
  assert.throws(()=>packageIsolatedPreview(root),/non-indexable/);
  assert.equal(existsSync(file('preview','index.html')),false);
 });
});
