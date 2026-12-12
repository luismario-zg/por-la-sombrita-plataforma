/* Formularios y ayudas del módulo de operación comunitaria. Los permisos se validan en el servidor. */
function openCommunityTarget(){
 const target=document.getElementById(location.hash.slice(1));
 if(!target){
  // La persona pudo cambiar de página al iniciar sesión o al actualizar la tarea.
  if(location.pathname==='/trabajo' && /^#tarea-\d+$/.test(location.hash) && !new URLSearchParams(location.search).has('tarea')){
   location.replace('/trabajo?tarea='+location.hash.slice(7)+location.hash);
  }
  return;
 }
 if(!target.closest('.community-page'))return;
 for(let node=target;node;node=node.parentElement){
  if(node.matches('details'))node.open=true;
 }
 const focus=target.matches('details')?target.querySelector('summary'):target;
 if(!focus.matches('summary'))focus.tabIndex=-1;
 focus.focus({preventScroll:true});
 target.scrollIntoView({block:'start'});
}
window.addEventListener('hashchange',openCommunityTarget);
openCommunityTarget();

// Solo queda una clave de acción y el destino durante la recarga, sin texto del formulario.
const communityMessages={
 take:['Ya tienes la tarea','Puedes retomarla desde Inicio cuando quieras entregar el resultado.'],
 accept:['Aceptaste la tarea','Tu compromiso aparece en Inicio.'],
 reject:['Rechazaste la propuesta','La tarea vuelve a estar disponible.'],
 propose:['Propuesta enviada','La otra persona debe aceptar y elegir su fecha.'],
 deliverable:['Entrega enviada a revisión','La tarea seguirá abierta hasta registrar el resultado.'],
 approve:['Entrega aprobada','Falta registrar el resultado para cerrar la tarea.'],
 changes:['Cambios solicitados','La persona responsable puede corregir su entrega.'],
 comments:['Tu comentario se publicó','Ya se puede leer en esta página.'],
 done:['Trabajo registrado','La tarea quedó cerrada.'],
 close:['Tarea cerrada','El motivo queda en el historial.'],
 saved:['Cambios guardados','Ya puedes consultarlos aquí.']
};
try{
 const key='pls-community-receipt';
 const pending=JSON.parse(sessionStorage.getItem(key));
 const target=document.getElementById(location.hash.slice(1));
 if(pending&&pending.destination===location.pathname+location.hash&&target){
  sessionStorage.removeItem(key);
  const box=receipt(...communityMessages[pending.action]);
  if(target.matches('details'))target.querySelector('summary').after(box);
  else target.prepend(box);
  box.focus({preventScroll:true});
 }else if(target||!/^#tarea-\d+$/.test(location.hash))sessionStorage.removeItem(key);
}catch{}


// La tarea abierta se puede compartir y recuperar al volver de la cuenta.
document.querySelectorAll('.task-card').forEach(card=>{
 card.addEventListener('toggle',()=>{
  if(card.open){
   if(!card.querySelector(':target'))history.replaceState(null,'','#'+card.id);
  }else if(location.hash==='#'+card.id)history.replaceState(null,'',location.pathname+location.search);
 });
});
function preserveTaskLogin(){
 document.querySelectorAll('.task-card a[href^="/cuenta"]').forEach(link=>{
  const url=new URL(link.href);
  url.searchParams.set('next',location.pathname+location.search+'#'+link.closest('.task-card').id);
  link.href=url.pathname+url.search;
 });
}
window.addEventListener('hashchange',preserveTaskLogin);
preserveTaskLogin();

// Los botones están deshabilitados mientras se resuelve la solicitud.
document.addEventListener('submit',event=>{
 if(event.target.closest('.community-page'))event.target.dataset.decision=event.submitter?.value||'';
},true);

// Se conserva el filtro si la tarea sigue en esta página. Si cambió de grupo,
// el enlace directo busca la nueva posición.
document.addEventListener('api-success',event=>{
 const form=event.target;
 if(!form.closest('.community-page')||form.dataset.success==='guest-submission')return;
 const api=form.dataset.api;
 const created={
  '/api/community/tasks':'tarea-',
  '/api/community/activities':'actividad-',
  '/api/community/calls':'convocatoria-'
 }[api];
 const anchor=created?created+event.detail.id:api.endsWith('/comments')?'comentario-'+event.detail.id:
  form.closest('.task-card,.activity-card,.call-card,#avisos')?.id;
 if(!anchor)return;
 const operation=form.dataset.decision||api.split('/').pop();
 const action=Object.hasOwn(communityMessages,operation)?operation:'saved';
 try{
  sessionStorage.setItem('pls-community-receipt',JSON.stringify({destination:location.pathname+'#'+anchor,action}));
 }catch{}
 history.replaceState(null,'','#'+anchor);
});

document.querySelectorAll('select[name=performer_id]').forEach(performer=>{
 const form=performer.form;
 const fields=form.elements;
 const update=()=>{
  const done=fields.already_done?.checked??true;
  if(fields.already_done){
   fields.assignee_id.disabled=done;
   fields.due_date.disabled=done||fields.assignee_id.value!==fields.assignee_id.dataset.self;
   fields.due_date.required=!fields.due_date.disabled;
   fields.due_date.closest('label').hidden=fields.due_date.disabled;
   fields.already_done.closest('details').querySelector('.form-note').hidden=!done;
   form.querySelector('button[type=submit]').textContent=done?'Registrar como realizada':'Crear tarea';
  }
  for(const field of [performer,fields.completed_on,fields.note,fields.performer_name]){
   field.disabled=!done||(field===fields.performer_name&&!!performer.value);
   field.closest('label').hidden=field.disabled;
   field.required=!field.disabled&&field!==performer;
  }
 };
 form.addEventListener('change',update);
 update();
});

document.querySelectorAll('[data-permanent]').forEach(box=>{
 const form=box.closest('form');const until=form?.querySelector('[data-valid-until]');
 const update=()=>{if(!until)return;until.disabled=box.checked;until.required=!box.checked;if(box.checked)until.value='';};
 box.addEventListener('change',update);update();
});

document.querySelectorAll('[data-community-image]').forEach(input=>input.addEventListener('change',async()=>{
 const form=input.closest('form');const status=form.querySelector('.image-status');const hidden=form.querySelector('[name=image_path]');const file=input.files[0];
 if(!file)return;if(!['image/png','image/jpeg'].includes(file.type)||file.size>2*1024*1024){status.textContent='Elige un PNG o JPEG de máximo 2 MB.';input.value='';return;}
 status.textContent='Subiendo imagen…';input.disabled=true;
 const submit=form.querySelector('button');submit.disabled=true;
 try{
  const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
  const session=await fetch('/api/session',{credentials:'same-origin',cache:'no-store'}).then(r=>r.json());
  const response=await fetch('/api/community/media',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':session.csrf},body:JSON.stringify({data})});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'No se pudo subir la imagen.');
  hidden.value=result.path;status.textContent=`Imagen lista (${result.width} × ${result.height} px).`;
 }catch(error){status.textContent=error.message;input.value='';}finally{input.disabled=false;submit.disabled=false;}
}));
