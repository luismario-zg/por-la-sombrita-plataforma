/* Interacciones de la plataforma. Toda autorización se verifica también en el servidor. */
let sessionPromise=null;
let selectionData=null;
const getSession=()=>sessionPromise??=(fetch('/api/session',{credentials:'same-origin',cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('No se pudo preparar la sesión. Recarga la página.');return r.json();}).catch(e=>{sessionPromise=null;throw e;}));
const notify=message=>{const el=document.getElementById('notificacion');el.textContent=message;};
function value(form){
 const data={};
 for(const el of form.elements){
  if(!el.name||el.disabled||(el.type==='radio'&&!el.checked)||['submit','button'].includes(el.type))continue;
  let v=el.type==='checkbox'?el.checked:el.hasAttribute('data-number')?(el.value?Number(el.value):null):el.value;
  if(el.name.startsWith('review.')){data.review??={};data.review[el.name.slice(7)]=v;}else data[el.name]=v;
 }
 return data;
}
function receipt(title,message){
 const box=document.createElement('div');box.className='submission-receipt';box.tabIndex=-1;box.setAttribute('role','status');
 const heading=document.createElement('strong');heading.textContent=title;box.append(heading);
 const body=document.createElement('p');body.textContent=message;box.append(body);
 return box;
}
function receiptLink(box,text,url){
 const link=document.createElement('a');link.href=url;link.textContent=text;box.append(link);
}
function guestReceipt(form,data){
 const task=form.dataset.api==='/api/community/task-proposals';
 const topic=data.title||form.dataset.topic;
 const title=task?'Tu tarea está en revisión':'Tu opinión está en revisión';
 const destination=topic?' «'+topic+'»':'';
 const box=receipt(title,'Todavía no es pública. Si se aprueba, aparecerá'+(data.title?' como':' en')+(destination||' esta página')+' con el nombre '+data.display_name+'. No necesitas enviarla otra vez.');
 form.reset();
 if(form.closest('dialog')){
  discussionDrafts.delete(JSON.stringify([data.section,data.quote]));
  form.closest('dialog').close();
  const section=[...document.querySelectorAll('.doc-section')].find(el=>el.dataset.section===data.section);
  section.querySelector('.section-heading').after(box);
 }else{
  form.replaceWith(box);
 }
 box.focus();
}
function moderationReceipt(form,result){
 const card=form.closest('.moderation-card');
 const box=receipt(result.url?'Aportación publicada':'Aportación descartada',card.querySelector('h2').textContent);
 card.replaceWith(box);
 if(result.url)receiptLink(box,'Ver publicación',result.url);
 const remaining=[...document.querySelectorAll('.moderation-card')];
 document.querySelectorAll('.submission-receipt button').forEach(button=>button.remove());
 const next=remaining.find(item=>box.compareDocumentPosition(item)&Node.DOCUMENT_POSITION_FOLLOWING)||remaining[0];
 if(next){
  const button=document.createElement('button');button.type='button';button.className='small-button';button.textContent='Siguiente pendiente ('+remaining.length+')';
  button.addEventListener('click',()=>{
   const target=next.isConnected?next:document.querySelector('.moderation-card');
   if(target){target.tabIndex=-1;target.focus();target.scrollIntoView({block:'start'});}
  });
  box.append(button);
 }else{
  box.append(' No quedan pendientes en esta página.');
 }
 box.focus();
}
const sheet=document.querySelector('.hilo #ficha');
function showSheet(){
 if(sheet&&location.hash==='#ficha')sheet.open=true;
}
showSheet();
window.addEventListener('hashchange',showSheet);
const linkedRevision=sheet?.querySelector('[data-linked-revision]');
if(linkedRevision){
 const outcome=sheet.querySelector('[name=outcome]');
 const version=linkedRevision.querySelector('select');
 function updateRevision(){
  linkedRevision.hidden=version.disabled=outcome.value!=='edited';
  version.required=!version.disabled;
 }
 outcome.addEventListener('change',updateRevision);updateRevision();
}
/* El recibo solo vive durante el salto al mensaje recién publicado. */
function published(path,anchor){
 try{sessionStorage.setItem('pls-published',path+anchor);}catch{}
 if(location.pathname===path){history.replaceState(null,'',path+anchor);location.reload();}
 else location.assign(path+anchor);
}
if(document.querySelector('.hilo')){
 try{
  const key=sessionStorage.getItem('pls-published');
  sessionStorage.removeItem('pls-published');
  if(key===location.pathname+location.hash){
   const message=document.getElementById(location.hash.slice(1)).closest('.comentario');
   const box=receipt('Tu opinión se publicó', 'Ya es visible con el nombre '+message.querySelector('strong').textContent+'.');
   message.prepend(box);box.focus();
  }
 }catch{}
}
document.querySelectorAll('form[data-api]').forEach(form=>{
 form.addEventListener('input',()=>form.dataset.dirty='true');
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(form.dataset.sending)return;form.dataset.sending='true';
  const error=form.querySelector('.form-error');error.textContent='';
  const button=event.submitter;const data=value(form);if(button?.name)data[button.name]=button.value;
  const buttons=[...(form.closest('.moderation-card')||form).querySelectorAll('button:enabled')];buttons.forEach(b=>b.disabled=true);
  try{
   const sess=await getSession();
   const response=await fetch(form.dataset.api,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':sess.csrf},body:JSON.stringify(data)});
   const result=await response.json();if(!response.ok)throw new Error(result.error||'No se pudo completar la acción.');
   form.dataset.dirty='false';sessionPromise=null;
   if(!form.dispatchEvent(new CustomEvent('api-success',{detail:result,bubbles:true,cancelable:true})))return;
   if(form.dataset.success==='return'){location.assign(result.redirect||'/');return;}
   if(form.dataset.success==='improvement'){location.assign('/mejoras/'+result.id);return;}
   if(form.dataset.success==='thread'){published('/discusiones/'+result.id,'#primer-mensaje');return;}
   if(form.dataset.success==='comment'){form.reset();published(location.pathname,'#mensaje-'+result.id);return;}
   if(form.dataset.success==='guest-submission'){guestReceipt(form,data);return;}
   if(form.dataset.success==='moderation'){moderationReceipt(form,result);return;}
   if(form.dataset.success==='secret'){const out=form.querySelector('[data-secret]');out.hidden=false;out.textContent='Contraseña provisional (entrega privada): '+result.password;notify('Contraseña restablecida. Entrega este acceso de forma individual.');return;}
   if(form.dataset.success==='revision'){
    const out=form.querySelector('[data-result]');out.textContent='Guardada la versión '+result.version+'. ';
    if(data.source_thread)receiptLink(out,'Actualizar la ficha de la conversación','/discusiones/'+data.source_thread+'#ficha');
    form.querySelector('[name=version]').value=result.version;notify('Nueva versión guardada.');return;
   }
   if(form.closest('#ficha'))history.replaceState(null,'',data.action==='archive'?location.pathname:'#ficha');
   location.reload();
  }catch(e){
   sessionPromise=null;
   error.textContent=e instanceof TypeError||e instanceof SyntaxError
    ?'No pudimos confirmar el envío. Revisa tu conexión y comprueba si el cambio aparece antes de volver a enviarlo.'
    :e.message;
   error.tabIndex=-1;error.focus();
  }
  finally{delete form.dataset.sending;buttons.forEach(b=>b.disabled=false);}
 });
});
document.querySelectorAll('[data-print]').forEach(b=>b.addEventListener('click',()=>window.print()));
const dialog=document.getElementById('new-thread');
const selectionButton=document.getElementById('discuss-selection');
const discussionDrafts=new Map();
function openDiscussion(section,selection){
 if(!dialog)return;
 const form=dialog.querySelector('form');
 dialog.querySelector('#discussion-title').textContent=section.querySelector('.anotaciones')?'Abrir otro tema':'Iniciar conversación';
 const login=dialog.querySelector('[data-section-login]');
 if(login)login.href='/cuenta?next='+encodeURIComponent(location.pathname+location.search+'#'+section.dataset.section);
 if(form){
  if(form.dataset.sending)return;
  const previous=JSON.stringify([form.elements.section.value,form.elements.quote.value]);
  if(form.elements.section.value)discussionDrafts.set(previous,{title:form.elements.title.value,body:form.elements.body.value});
  const draft=discussionDrafts.get(JSON.stringify([section.dataset.section,selection?.quote??'']));
  form.elements.title.value=draft?.title??'';form.elements.body.value=draft?.body??'';
  form.querySelector('.form-error').textContent='';
  form.elements.section.value=section.dataset.section;form.elements.quote.value=selection?.quote??'';form.elements.prefix.value=selection?.prefix??'';form.elements.suffix.value=selection?.suffix??'';
  dialog.querySelector('#thread-context').textContent='Sección: '+section.dataset.title;
  const quote=dialog.querySelector('#selected-quote');quote.hidden=!selection;quote.textContent=selection?.quote??'';
 }
 dialog.showModal();selectionButton.hidden=true;
}
document.querySelectorAll('[data-discuss-section]').forEach(button=>button.addEventListener('click',()=>openDiscussion(button.closest('.doc-section'),null)));
document.querySelectorAll('[data-close-dialog]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
if(selectionButton){
 document.addEventListener('selectionchange',()=>{
  const selection=window.getSelection();
  if(!selection||selection.isCollapsed||!selection.rangeCount){selectionButton.hidden=true;return;}
  const range=selection.getRangeAt(0);const start=(range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement)?.closest('.section-body');
  const end=(range.endContainer.nodeType===1?range.endContainer:range.endContainer.parentElement)?.closest('.section-body');
  if(!start||start!==end){selectionButton.hidden=true;return;}
  const quote=range.toString();if(!quote.trim()||quote.length>6000){selectionButton.hidden=true;return;}
  const before=range.cloneRange();before.selectNodeContents(start);before.setEnd(range.startContainer,range.startOffset);
  const after=range.cloneRange();after.selectNodeContents(start);after.setStart(range.endContainer,range.endOffset);
  selectionData={section:start.closest('.doc-section'),quote,prefix:before.toString().slice(-150),suffix:after.toString().slice(0,150)};
  selectionButton.hidden=false;
 });
 selectionButton.addEventListener('pointerdown',e=>e.preventDefault());
 selectionButton.addEventListener('click',()=>{if(selectionData)openDiscussion(selectionData.section,selectionData);});
}
if(document.querySelector('[data-job-pending]'))setTimeout(()=>{if(!document.querySelector('form[data-dirty=true]'))location.reload();else notify('Hay una generación en curso. Guarda tu borrador antes de actualizar la página.');},15000);
/* Las anclas conservan la cita y contexto; no dependen solo del desplazamiento. */
const annotationNode=document.getElementById('document-annotations');
if(annotationNode&&window.CSS?.highlights&&window.Highlight){
 const annotations=JSON.parse(annotationNode.textContent);const wanted=new URLSearchParams(location.search).get('hilo');const ranges=[];let chosen=null;
 for(const a of annotations){
  if(!a.quote)continue;
  const section=[...document.querySelectorAll('.doc-section')].find(s=>s.dataset.section===a.section);const body=section?.querySelector('.section-body');if(!body)continue;
  const full=body.textContent;let index=full.indexOf(a.quote);if(index<0)continue;
  if(full.indexOf(a.quote,index+1)!==-1){
   let found=-1;for(let at=index;at>=0;at=full.indexOf(a.quote,at+1))if((!a.prefix||full.slice(Math.max(0,at-150),at).trim()===a.prefix)&&(!a.suffix||full.slice(at+a.quote.length,at+a.quote.length+150).trim()===a.suffix)){found=at;break;}
   if(found<0)continue;index=found;
  }
  const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);let n,offset=0,start=null,end=null;
  while(n=walker.nextNode()){
   const next=offset+n.length;if(!start&&index>=offset&&index<next)start=[n,index-offset];
   const finish=index+a.quote.length;if(finish>offset&&finish<=next){end=[n,finish-offset];break;}offset=next;
  }
  if(start&&end){const range=document.createRange();range.setStart(...start);range.setEnd(...end);ranges.push(range);if(String(a.id)===wanted)chosen=range;}
 }
 CSS.highlights.set('debates',new Highlight(...ranges));
 if(chosen){CSS.highlights.set('debate-elegido',new Highlight(chosen));chosen.startContainer.parentElement.scrollIntoView({block:'center'});}
}

/* Los borradores de distintas secciones conservan su contexto al volver a abrirlos. */
const developmentDialog=document.getElementById('section-development');
const sectionDrafts=new Map();
document.querySelectorAll('[data-develop-section]').forEach(button=>button.addEventListener('click',()=>{
 const section=button.closest('.doc-section');const form=developmentDialog.querySelector('form');
 const previous=form.elements.section.value;
 if(previous)sectionDrafts.set(previous,{title:form.elements.title.value,body:form.elements.body.value});
 const draft=sectionDrafts.get(section.dataset.section);
 form.elements.section.value=section.dataset.section;
 form.elements.title.value=draft?.title??'';form.elements.body.value=draft?.body??'';
 form.querySelector('.form-error').textContent='';
 form.querySelector('[data-development-context]').textContent='Sección: '+section.dataset.title;
 developmentDialog.showModal();
}));

/* Conservar también el ancla, que el navegador no envía al servidor. */
function updateLoginLinks(){
 if(location.pathname==='/cuenta')return;
 document.querySelectorAll('a[href^="/cuenta"]:not([data-section-login])').forEach(link=>{
  const target=new URL(link.href,location.href);
  const anchor=link.closest('#responder')?'#responder':location.hash;
  target.searchParams.set('next',location.pathname+location.search+anchor);
  link.href=target.pathname+target.search;
 });
}
updateLoginLinks();
window.addEventListener('hashchange',updateLoginLinks);
