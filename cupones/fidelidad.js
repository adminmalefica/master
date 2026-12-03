/* Cuponera de fidelidad (versión de prueba).
   Guarda todo en master/fidelidad, aparte de master/state, así la versión
   actual del Máster no lo lee ni lo pisa. */
(function(){
  const META=5, MINIMO=500;
  const REF='master/fidelidad';
  const DEFAULT_CONFIG={activo:true,momento:'registrar'};
  let config={...DEFAULT_CONFIG}, clientes={}, pedidos={}, conectado=false, errorNube='', filtro='';

  const db=()=>masterDb.ref(REF);
  const esc=s=>escapeHTML(s);

  // ---- Teléfonos (Uruguay) ----
  function normalizarTel(valor){
    let d=String(valor||'').replace(/\D/g,'');
    if(d.startsWith('00'))d=d.slice(2);
    if(d.startsWith('598'))return d.length>=11?d:'';
    if(d.startsWith('0'))d=d.slice(1);
    if(d.length===8)return '598'+d;
    return d.length>=10?d:'';
  }
  function mostrarTel(tel){return tel&&tel.startsWith('598')?'0'+tel.slice(3):(tel||'')}

  // ---- Enlaces e imagen ----
  function linkCupon(n){return new URL(`c/${n}.html?v=1`,location.href).href}
  function mensaje(cliente,n,completo){
    const nombre=cliente.nombre?` ${cliente.nombre}`:'';
    if(completo)return `¡Felicitaciones${nombre}! 🎉 Completaste tu cuponera de Maléfica Burger. Tu premio: 2 Clásicas Smash GRATIS 🍔🍔. Pedilo en tu próxima compra.\n${linkCupon(META)}`;
    return `¡Hola${nombre}! 🍔 Sumaste un sello en tu cuponera de Maléfica Burger. Llevás ${n} de ${META}.\n${linkCupon(n)}`;
  }
  function abrirWhatsApp(tel,texto){
    const url=`https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
    const w=window.open(url,'_blank');
    return w?null:url;
  }

  // ---- Nube ----
  function escuchar(){
    db().on('value',snap=>{
      const v=snap.val()||{};
      config={...DEFAULT_CONFIG,...(v.config||{})};
      clientes=v.clientes||{};pedidos=v.pedidos||{};
      conectado=true;errorNube='';renderAjustes();
    },e=>{errorNube='No hay permiso para leer los cupones en Firebase.';console.error('Fidelidad:',e);renderAjustes()});
  }
  masterAuth.onAuthStateChanged(user=>{if(user&&user.email===MASTER_ADMIN_EMAIL)escuchar()});

  function guardarConfig(cambios){
    config={...config,...cambios};renderAjustes();
    db().child('config').set(config).catch(e=>{console.error(e);showToast('No se pudo guardar el ajuste')});
  }
  function cambiarCliente(tel,fn){
    return db().child('clientes/'+tel).transaction(actual=>fn(actual||{tel,nombre:'',sellos:0,premios:0,totalSellos:0}))
      .then(r=>{if(!r.committed)throw new Error('no committed');return r.snapshot.val()});
  }

  // ---- Después de registrar / entregar ----
  function afterOrder(order,momento){
    if(!config.activo||config.momento!==momento)return;
    if(Number(order.total||0)<MINIMO)return;
    if(pedidos[order.id])return;
    setTimeout(()=>abrirModalSello(order),momento==='registrar'?350:150);
  }

  function datalistClientes(){
    return Object.values(clientes).map(c=>`<option value="${esc(mostrarTel(c.tel))}">${esc(c.nombre||'')} · ${c.sellos||0}/${META}</option>`).join('');
  }

  function abrirModalSello(order){
    openModal(`<h2>Cuponera · Pedido #${order.no}</h2>
      <p class="muted fid-sub">Total ${money(order.total)} · suma 1 sello</p>
      <form id="fidForm" class="modal-form" autocomplete="off">
        <label>Teléfono del cliente<input id="fidTel" type="tel" inputmode="tel" list="fidClientesList" placeholder="09X XXX XXX" required></label>
        <datalist id="fidClientesList">${datalistClientes()}</datalist>
        <label>Nombre<input id="fidNombre" value="${esc(order.customer||'')}" placeholder="Opcional"></label>
        <div id="fidEstado" class="fid-estado"></div>
        <div class="modal-actions fid-actions">
          <button id="fidSaltar" class="fid-btn" type="button">Ahora no</button>
          <button class="primary-action" type="submit">Sumar sello y enviar</button>
        </div>
      </form>`);
    const telInput=$('#fidTel'),nombreInput=$('#fidNombre');
    let nombreTocado=!!order.customer;
    nombreInput.addEventListener('input',()=>{nombreTocado=true});
    const actualizar=()=>{
      const tel=normalizarTel(telInput.value),c=tel&&clientes[tel],box=$('#fidEstado');
      if(!tel){box.innerHTML='';return}
      if(c&&!nombreTocado&&c.nombre)nombreInput.value=c.nombre;
      const actuales=c?Number(c.sellos||0):0,nuevo=actuales+1;
      box.innerHTML=(c?`<b>${esc(c.nombre||'Cliente')}</b> tiene ${actuales}/${META}`:'Cliente nuevo')
        +` → queda en <b>${nuevo>=META?`${META}/${META} 🎉 ¡premio!`:`${nuevo}/${META}`}</b>`
        +(c&&c.premios>0?`<div class="fid-premio">Tiene ${c.premios} premio${c.premios>1?'s':''} sin usar <button type="button" id="fidCanjear" class="fid-btn small">Canjear ahora</button></div>`:'');
      const canj=$('#fidCanjear');if(canj)canj.onclick=()=>canjear(tel).then(actualizar);
    };
    telInput.addEventListener('input',actualizar);
    $('#fidSaltar').onclick=closeModal;
    $('#fidForm').onsubmit=e=>{
      e.preventDefault();
      const tel=normalizarTel(telInput.value);
      if(!tel){showToast('Revisá el teléfono');telInput.focus();return}
      const previo=clientes[tel]||{},nombre=nombreInput.value.trim()||previo.nombre||'';
      const nuevo=Number(previo.sellos||0)+1,completo=nuevo>=META;
      // Se abre WhatsApp en el mismo toque (si no, el navegador lo bloquea).
      const bloqueado=abrirWhatsApp(tel,mensaje({nombre},completo?META:nuevo,completo));
      cambiarCliente(tel,c=>{
        const s=Number(c.sellos||0)+1,lleno=s>=META;
        return {...c,tel,nombre,sellos:lleno?0:s,premios:Number(c.premios||0)+(lleno?1:0),totalSellos:Number(c.totalSellos||0)+1,actualizado:Date.now()};
      }).then(()=>db().child('pedidos/'+order.id).set({tel,no:order.no,total:order.total,fecha:new Date().toISOString()}))
        .then(()=>showToast(completo?'¡Cuponera completa! Se reinició':'Sello sumado ('+nuevo+'/'+META+')'))
        .catch(err=>{console.error(err);showToast('No se pudo guardar el sello')});
      if(bloqueado)mostrarLinkManual(bloqueado);else closeModal();
    };
    setTimeout(()=>telInput.focus(),60);
  }

  function mostrarLinkManual(url){
    openModal(`<h2>Enviar cupón</h2><p class="muted">El navegador no dejó abrir WhatsApp solo. Tocá el botón:</p>
      <a class="primary-action fid-link" href="${esc(url)}" target="_blank" rel="noopener" id="fidManual">Abrir WhatsApp</a>`);
    $('#fidManual').onclick=()=>setTimeout(closeModal,300);
  }

  function canjear(tel){
    return cambiarCliente(tel,c=>({...c,premios:Math.max(0,Number(c.premios||0)-1),canjes:Number(c.canjes||0)+1,actualizado:Date.now()}))
      .then(()=>showToast('Premio canjeado: 2 Clásicas Smash'))
      .catch(e=>{console.error(e);showToast('No se pudo canjear')});
  }
  function ajustarSellos(tel,delta){
    return cambiarCliente(tel,c=>({...c,sellos:Math.min(META-1,Math.max(0,Number(c.sellos||0)+delta)),actualizado:Date.now()}))
      .catch(e=>{console.error(e);showToast('No se pudo ajustar')});
  }
  function reenviar(tel){
    const c=clientes[tel];if(!c)return;
    const n=Number(c.sellos||0);
    const texto=n?mensaje(c,n,false):`¡Hola${c.nombre?' '+c.nombre:''}! 🍔 Esta es tu cuponera de Maléfica Burger. Llevás 0 de ${META}${c.premios?` y tenés ${c.premios} premio sin usar`:''}.\n${linkCupon(0)}`;
    const bloqueado=abrirWhatsApp(tel,texto);if(bloqueado)mostrarLinkManual(bloqueado);
  }

  // ---- Ajustes ----
  function renderAjustes(){
    const root=document.getElementById('fidSettings');if(!root)return;
    const lista=Object.values(clientes)
      .filter(c=>!filtro||`${c.nombre||''} ${mostrarTel(c.tel)}`.toLowerCase().includes(filtro))
      .sort((a,b)=>(b.actualizado||0)-(a.actualizado||0));
    root.innerHTML=`${errorNube?`<p class="fid-error">${esc(errorNube)}</p>`:''}
      <label class="fid-switch"><input type="checkbox" id="fidActivo" ${config.activo?'checked':''}><span>Pedir teléfono para la cuponera</span></label>
      <div class="fid-momento" role="radiogroup" aria-label="Cuándo pedir el teléfono">
        <p class="muted">¿Cuándo pedir el teléfono?</p>
        <label><input type="radio" name="fidMomento" value="registrar" ${config.momento==='registrar'?'checked':''}> Después de <b>Registrar pedido</b></label>
        <label><input type="radio" name="fidMomento" value="entregar" ${config.momento==='entregar'?'checked':''}> Después de <b>Marcar como entregado</b></label>
      </div>
      <div class="fid-clientes">
        <div class="fid-clientes-head"><b>Clientes (${Object.keys(clientes).length})</b><input id="fidBuscar" type="search" placeholder="Buscar nombre o teléfono" value="${esc(filtro)}"></div>
        ${lista.length?lista.slice(0,60).map(c=>`<div class="fid-row" data-tel="${esc(c.tel)}">
          <div class="fid-row-info"><b>${esc(c.nombre||'Sin nombre')}</b><small>${esc(mostrarTel(c.tel))}</small></div>
          <div class="fid-dots">${Array.from({length:META},(_,i)=>`<i class="${i<(c.sellos||0)?'on':''}"></i>`).join('')}</div>
          ${c.premios>0?`<button class="fid-btn small premio" data-fid="canjear">🎁 Canjear (${c.premios})</button>`:''}
          <div class="fid-row-actions"><button class="fid-btn small" data-fid="menos" title="Quitar sello">−</button><button class="fid-btn small" data-fid="mas" title="Sumar sello">+</button><button class="fid-btn small" data-fid="enviar">Enviar</button></div>
        </div>`).join(''):`<p class="muted">${conectado?'Todavía no hay clientes con sellos.':'Conectando…'}</p>`}
      </div>`;
    $('#fidActivo').onchange=e=>guardarConfig({activo:e.target.checked});
    root.querySelectorAll('[name="fidMomento"]').forEach(r=>r.onchange=()=>guardarConfig({momento:r.value}));
    const buscar=$('#fidBuscar');
    buscar.oninput=()=>{filtro=buscar.value.trim().toLowerCase();renderAjustes();const b=$('#fidBuscar');b.focus();b.setSelectionRange(b.value.length,b.value.length)};
    root.querySelectorAll('[data-fid]').forEach(btn=>btn.onclick=()=>{
      const tel=btn.closest('[data-tel]').dataset.tel,a=btn.dataset.fid;
      if(a==='canjear')openConfirm({title:'Canjear premio',message:'¿Entregar 2 Clásicas Smash gratis a este cliente?',confirmText:'Sí, canjear',onConfirm:()=>canjear(tel)});
      if(a==='mas')ajustarSellos(tel,1);
      if(a==='menos')ajustarSellos(tel,-1);
      if(a==='enviar')reenviar(tel);
    });
  }

  window.Fidelidad={afterOrder};
  renderAjustes();
})();
