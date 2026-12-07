/** Package a throwaway Pages candidate without live account, save or billing access. */
import assert from 'node:assert/strict';
import {cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export function packageIsolatedPreview(outRoot){
 const canonical=resolve(outRoot,'site');
 const preview=resolve(outRoot,'preview');
 const read=(dir,path)=>readFileSync(resolve(dir,path),'utf8');
 const manifest=JSON.parse(read(canonical,'site-build.json'));
 assert.equal(manifest.framework,'angular','Build the canonical Angular site before packaging');
 const staging=mkdtempSync(resolve(outRoot,'.preview-'));
 try{
  cpSync(canonical,staging,{recursive:true});
  const disabled={enabled:false,apiUrl:'https://disabled.invalid',firebaseApiKey:''};
  function json(path,data){
   writeFileSync(resolve(staging,path),JSON.stringify(data,null,2)+'\n');
  }
  json('account-config.json',disabled);
  json('online-config.json',disabled);
  json('game/online-config.json',disabled);
  json('checkout-config.json',{productionCheckoutEnabled:false});
  json('site-build.json',{...manifest,productionCheckoutEnabled:false,isolatedPreview:true});
  const headers=read(staging,'_headers');
  const connect=/connect-src 'self'[^;]*;/g;
  assert.equal([...headers.matchAll(connect)].length,1,'Expected one existing connect-src policy');
  writeFileSync(resolve(staging,'_headers'),headers.replace(connect,"connect-src 'self';"));
  assert.match(read(staging,'robots.txt'),/^Disallow: \/$/m,'Preview must remain non-indexable');
  assert.match(read(staging,'index.html'),/noindex,nofollow/,'Preview HTML must remain non-indexable');
  rmSync(preview,{recursive:true,force:true});
  renameSync(staging,preview);
 }finally{rmSync(staging,{recursive:true,force:true});}
 return preview;
}

const invoked=process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(invoked)console.log('Isolated Angular preview:',
 packageIsolatedPreview(resolve(dirname(fileURLToPath(import.meta.url)),'../out')));
