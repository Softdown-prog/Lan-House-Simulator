import pg from 'pg';
import {MAX_SAVE_BYTES,fault} from './domain.mjs';

export async function openSaveStore(env=process.env){
 const provider=env.LHS_SAVE_STORE||'gcs';
 if(provider==='gcs'){
  const {Storage}=await import('@google-cloud/storage');
  const bucket=new Storage({projectId:env.GOOGLE_CLOUD_PROJECT}).bucket(env.SAVES_BUCKET);
  return {
   async read(key){const [data]=await bucket.file(key).download({validation:'crc32c'});return data;},
   async create(key,data){await bucket.file(key).save(data,{resumable:false,contentType:'application/json',preconditionOpts:{ifGenerationMatch:0}});},
   async remove(key){await bucket.file(key).delete({ignoreNotFound:true});}
  };
 }
 if(provider!=='postgres'||env.LHS_DATA_STORE!=='postgres'||!env.LHS_DATABASE_URL)
  throw Error('Modo de armazenamento de saves inválido.');
 const pool=new pg.Pool({connectionString:env.LHS_DATABASE_URL,max:4,connectionTimeoutMillis:5000,statement_timeout:10000});
 pool.on('error',()=>console.error(JSON.stringify({event:'lhs_save_store_idle_client_error'})));
 try{await pool.query('SELECT object_key,payload FROM lhs_save_objects LIMIT 0');}
 catch(error){await pool.end();throw error;}
 return {
  async read(key){
   const {rows:[row]}=await pool.query('SELECT payload FROM lhs_save_objects WHERE object_key=$1',[key]);
   if(!row)throw fault(404,'Save indisponível.');
   return row.payload;
  },
  async create(key,data){
   const payload=Buffer.isBuffer(data)?data:Buffer.from(data,'utf8');
   if(payload.length>MAX_SAVE_BYTES)throw fault(413,'Save muito grande.');
   await pool.query('INSERT INTO lhs_save_objects (object_key,payload) VALUES ($1,$2)',[key,payload]);
  },
  async remove(key){await pool.query('DELETE FROM lhs_save_objects WHERE object_key=$1',[key]);},
  async close(){await pool.end();}
 };
}
