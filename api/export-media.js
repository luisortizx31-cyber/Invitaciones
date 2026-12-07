module.exports=async function(req,res){
 if(req.method!=='GET')return res.status(405).end();
 const bucket='invitaciones-virtuales-9f599.firebasestorage.app';
 const path=typeof req.query.path==='string'?req.query.path:'';
 const token=typeof req.query.token==='string'?req.query.token:'';
 if(!/^multimedia\/[a-zA-Z0-9._-]+$/.test(path)||!/^[-a-fA-F0-9]{36}$/.test(token))return res.status(400).json({error:'Archivo no admitido'});
 try{
 const u=new URL('https://firebasestorage.googleapis.com/v0/b/'+bucket+'/o/'+encodeURIComponent(path));u.searchParams.set('alt','media');u.searchParams.set('token',token);
 const offset=req.query.offset===undefined?null:Number(req.query.offset);
 if(offset!==null&&(!Number.isSafeInteger(offset)||offset<0||offset>=64*1024*1024))return res.status(400).json({error:'Rango inválido'});
 const upstream=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(20000),headers:offset===null?{}:{Range:'bytes='+offset+'-'+(offset+2*1024*1024-1)}});
 if(!upstream.ok)return res.status(upstream.status===404?404:403).json({error:'Archivo no disponible'});
 const range=upstream.headers.get('content-range');
 if(offset!==null&&(upstream.status!==206||!range||!range.startsWith('bytes '+offset+'-')))return res.status(502).json({error:'Firebase no entregó el fragmento solicitado'});
 if(range)res.setHeader('Content-Range',range);
 const type=upstream.headers.get('content-type')||'';
 const size=Number(upstream.headers.get('content-length'));
 if(!/^(image\/(png|jpeg|webp|gif|avif)|audio\/[a-zA-Z0-9.+-]+|application\/octet-stream)$/i.test(type))return res.status(415).json({error:'Tipo no admitido'});
 if(size>4*1024*1024)return res.status(413).json({error:'Archivo demasiado grande para el respaldo de exportación'});
 const reader=upstream.body.getReader();let chunks=[],total=0;while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>4*1024*1024){await reader.cancel();return res.status(413).json({error:'Archivo demasiado grande'});}chunks.push(Buffer.from(value));}
 res.setHeader('Content-Type',type);res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','private, no-store');res.status(offset===null?200:206).send(Buffer.concat(chunks));
 }catch(e){res.status(502).json({error:'No se pudo obtener multimedia'});}
}