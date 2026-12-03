const firebaseConfig={apiKey:'AIzaSyCSouP73rp_r9rMEkxttOtUdD6uR7IvcNw',authDomain:'malefica-burger-master.firebaseapp.com',databaseURL:'https://malefica-burger-master-default-rtdb.firebaseio.com',projectId:'malefica-burger-master',storageBucket:'malefica-burger-master.firebasestorage.app',messagingSenderId:'168473357079',appId:'1:168473357079:web:0b2935095daa9312b7a552'};
firebase.initializeApp(firebaseConfig);
const masterAuth=firebase.auth(),masterDb=firebase.database(),MASTER_ADMIN_EMAIL='jonagularte98@gmail.com';let cloudReady=false,applyingCloud=false,cloudStarted=false;
const DEFAULT_PRODUCTS = [
  {name:'Clásica Smash',price:330,cat:'Hamburguesas',desc:'Pan tortuga · medallón smash · cheddar · cebolla picada · tomate · salsa Maléfica',img:'clasica-smash.jpg'},
  {name:'Doble Impacto',price:530,cat:'Hamburguesas',desc:'Tortuga de queso · doble medallón · extra cheddar · panceta · cebolla caramelizada · lechuga · tomate · salsas a elección',img:'doble-impacto.jpg'},
  {name:'Smash Picante',price:390,cat:'Hamburguesas',desc:'Tortuga de papa · doble smash · extra cheddar · panceta · cebolla caramelizada · tomate · mayonesa · ketchup · Tabasco · salsa Maléfica',img:'smash-picante.jpg'},
  {name:'Smash Barbacoa',price:390,cat:'Hamburguesas',desc:'Tortuga de papa · doble smash · extra cheddar · panceta · lechuga · tomate · salsa Maléfica · barbacoa',img:'smash-barbacoa.jpg'},
  {name:'Smash Crocante',price:390,cat:'Hamburguesas',desc:'Tortuga de papa · doble smash · extra cheddar · panceta · lechuga · tomate · mayonesa · ketchup · Tabasco · salsa Maléfica',img:'smash-crocante.jpg'},
  {name:'Smash Intensa',price:390,cat:'Hamburguesas',desc:'Tortuga de papa · doble smash · extra cheddar · panceta · cebolla caramelizada · lechuga · tomate · barbacoa · Tabasco · mayonesa',img:'smash-intensa.jpg'},
  {name:'Hechizo de Queso',price:430,cat:'Hamburguesas',desc:'Tortuga de queso · medallón de carne · extra cheddar · panceta · cebolla caramelizada · salsa Maléfica · provolone',img:'hechizo-de-queso.jpg'},
  {name:'Mini Smash',price:270,cat:'Hamburguesas',desc:'Pan tortuga · medallón smash · extra cheddar · mayonesa · ketchup',img:'mini-smash.jpg'},
  {name:'Combo Apertura',price:290,cat:'Combos',desc:'Pan tortuga · medallón smash · cheddar · salsa Maléfica · papas fritas',img:'combo-apertura.jpg'},
  {name:'Combo Junior',price:350,cat:'Combos',desc:'Mini Smash · papas fritas · jugo',img:'combo-junior.jpg'},
  {name:'Papas rústicas caseras para compartir',price:360,cat:'Papas',desc:'Papas rústicas en gajos · cheddar · panceta',img:'papas-rusticas-caseras-para-compartir.jpg'},
  {name:'Porción de papas fritas',price:65,cat:'Papas',desc:'Papas fritas',img:'porcion-de-papas-fritas.jpg'},
  {name:'Porción XXL',price:95,cat:'Papas',desc:'Papas fritas XXL',img:'porcion-xxl.jpg'},
  {name:'Aros de cebolla',price:95,cat:'Entradas',desc:'Entrada de aros de cebolla',img:'aros-de-cebolla.jpg'},
  {name:'Agua 500 ml',price:0,cat:'Bebidas',desc:'',emoji:'💧'}, {name:'Agua 2 L',price:0,cat:'Bebidas',desc:'',emoji:'💧'},
  {name:'Coca-Cola 600 cc',price:0,cat:'Bebidas',desc:'',emoji:'🥤'}, {name:'Coca-Cola 1.5 L',price:0,cat:'Bebidas',desc:'',emoji:'🥤'},
  {name:'Cerveza Stella',price:0,cat:'Bebidas',desc:'',emoji:'🍺'}, {name:'Cerveza Zilertal',price:0,cat:'Bebidas',desc:'',emoji:'🍺'},
  {name:'Cerveza Mahou',price:0,cat:'Bebidas',desc:'',emoji:'🍺'}, {name:'Cerveza Budweiser',price:0,cat:'Bebidas',desc:'',emoji:'🍺'}
];
const EXPENSE_CATEGORIES=['Bebida','Cerveza','Refresco','Agua','Harina','Carne','Queso','Cheddar','Panceta','Alquiler','Luz','Agua/Lavado','POS','Otros'];
const DEFAULT_EXTRAS=[{name:'Extra carne',price:120},{name:'Extra queso',price:60},{name:'Extra cheddar',price:70},{name:'Extra panceta',price:90}];
const STORE={products:'master_products_v2',stock:'master_stock',sales:'master_sales',pending:'master_pending',expenses:'master_expenses',expenseCategories:'master_expense_categories',extras:'master_burger_extras',next:'master_next_order'};
const load=(k,f)=>{try{const v=localStorage.getItem(k);return v===null?f:JSON.parse(v)}catch{return f}};
let products=load(STORE.products,DEFAULT_PRODUCTS), stock=load(STORE.stock,[]), sales=load(STORE.sales,[]), pending=load(STORE.pending,[]), expenses=load(STORE.expenses,[]), expenseCategories=load(STORE.expenseCategories,EXPENSE_CATEGORIES), extras=load(STORE.extras,DEFAULT_EXTRAS), nextOrder=Number(localStorage.getItem(STORE.next)||1), cart=[],cartDiscountPercent=0;
let activeCategory='Todos',stockFilter='all',openSaleId=null,reorderProductsMode=false,dragProductIndex=null,productPointerId=null,productPointerStart=null,productPointerMoved=false,productPointerTarget=null,salesQuickFilter='today';let hiddenStock=load('master_hidden_stock',[]);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const money=n=>'$'+Number(n||0).toLocaleString('es-UY');
const dayKey=value=>{const d=new Date(value);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const today=()=>dayKey(new Date());
const escapeHTML=s=>String(s??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const MENU_CATEGORY_ORDER=['Hamburguesas','Combos','Papas','Entradas','Bebidas'];
function categoryRank(category){const index=MENU_CATEGORY_ORDER.findIndex(item=>item.toLowerCase()===String(category||'').toLowerCase());return index<0?MENU_CATEGORY_ORDER.length:index}
function orderedMenuCategories(){return [...new Set(products.map(product=>product.cat).filter(Boolean))].sort((a,b)=>categoryRank(a)-categoryRank(b)||String(a).localeCompare(String(b),'es'))}
function orderProductsByCategory(){
  const lineProducts=cart.map(line=>products.find(product=>product.name===line.name)||products[line.productIndex]);
  products=products.map((product,index)=>({product,index})).sort((a,b)=>categoryRank(a.product.cat)-categoryRank(b.product.cat)||a.index-b.index).map(entry=>entry.product);
  cart.forEach((line,index)=>{const product=lineProducts[index],newIndex=products.indexOf(product);if(newIndex>=0)line.productIndex=newIndex});
}
function normalizeStock(){
  const drinks=products.filter(p=>String(p.cat).toLowerCase()==='bebidas');
  const drinkNames=new Set(drinks.map(p=>p.name));
  const before=stock.length;
  stock=stock.filter(item=>drinkNames.has(item.name));
  const map=new Map(stock.map(x=>[x.name,x]));
  drinks.forEach(p=>{if(!hiddenStock.includes(p.name)&&!map.has(p.name)){stock.push({name:p.name,qty:20,min:5,cost:0})}});
  if(stock.length!==before||drinks.some(p=>!hiddenStock.includes(p.name)&&!map.has(p.name)))save();
}
function cloudState(){return{products,stock,hiddenStock,sales,pending,expenses,expenseCategories,extras,nextOrder,updatedAt:Date.now()}}
function pushCloudState(){if(cloudReady&&!applyingCloud)masterDb.ref('master/state').set(cloudState()).catch(e=>console.error('Firebase:',e))}
function applyCloudState(data){if(!data)return false;applyingCloud=true;products=Array.isArray(data.products)?data.products:products;orderProductsByCategory();stock=Array.isArray(data.stock)?data.stock:stock;hiddenStock=Array.isArray(data.hiddenStock)?data.hiddenStock:hiddenStock;localStorage.setItem('master_hidden_stock',JSON.stringify(hiddenStock));sales=Array.isArray(data.sales)?data.sales:[];pending=Array.isArray(data.pending)?data.pending:[];expenses=Array.isArray(data.expenses)?data.expenses:[];expenseCategories=Array.isArray(data.expenseCategories)?data.expenseCategories:expenseCategories;extras=Array.isArray(data.extras)?data.extras:extras;nextOrder=Number(data.nextOrder||nextOrder);applyingCloud=false;return true}
function refreshCloudUI(){
orderProductsByCategory();normalizeStock();renderCategories();renderProducts();renderCart();updateHeader();renderOrders();if($('#view-stock').classList.contains('active'))renderStock();if($('#view-sales').classList.contains('active'))renderSales();if($('#view-expenses').classList.contains('active'))renderExpenses();if($('#view-settings').classList.contains('active'))renderSettings()}
function startCloud(){if(cloudStarted)return;cloudStarted=true;const ref=masterDb.ref('master/state');ref.once('value').then(s=>{cloudReady=true;if(s.exists())applyCloudState(s.val());else pushCloudState();refreshCloudUI();ref.on('value',snap=>{if(!snap.exists())return;applyCloudState(snap.val());refreshCloudUI()})}).catch(e=>{$('#authError').textContent='No se pudo conectar con Firebase.';console.error(e)})}
function finishAuthCheck(){document.body.classList.remove('auth-pending');$('#authLoading').hidden=true}
masterAuth.onAuthStateChanged(user=>{
  if(user&&user.email===MASTER_ADMIN_EMAIL){$('#authGate').hidden=true;finishAuthCheck();startCloud()}
  else{if(user){masterAuth.signOut();$('#authError').textContent='Este correo no tiene acceso al Máster.'}finishAuthCheck()}
});
setTimeout(finishAuthCheck,8000);$('#authForm').addEventListener('submit',async e=>{e.preventDefault();const error=$('#authError');error.textContent='Ingresando…';try{await masterAuth.signInWithEmailAndPassword($('#authEmail').value.trim(),$('#authPassword').value);error.textContent=''}catch{error.textContent='Correo o contraseña incorrectos.'}});
function save(){localStorage.setItem(STORE.products,JSON.stringify(products));localStorage.setItem(STORE.stock,JSON.stringify(stock));localStorage.setItem('master_hidden_stock',JSON.stringify(hiddenStock));localStorage.setItem(STORE.sales,JSON.stringify(sales));localStorage.setItem(STORE.pending,JSON.stringify(pending));localStorage.setItem(STORE.expenses,JSON.stringify(expenses));localStorage.setItem(STORE.expenseCategories,JSON.stringify(expenseCategories));localStorage.setItem(STORE.extras,JSON.stringify(extras));localStorage.setItem(STORE.next,String(nextOrder));pushCloudState()}
function showToast(message){const t=$('#toast');t.textContent=message;t.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>t.classList.remove('show'),2300)}
function showView(name){$$('.view').forEach(v=>v.classList.toggle('active',v.id===`view-${name}`));$$('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===name));if(name==='orders')renderOrders();if(name==='stock')renderStock();if(name==='sales')renderSales();if(name==='expenses')renderExpenses();if(name==='settings')renderSettings();window.scrollTo(0,0)}
function renderCategories(){const cats=['Todos',...orderedMenuCategories()];$('#categoryTabs').innerHTML=cats.map(c=>`<button class="${c===activeCategory?'active':''}" data-cat="${escapeHTML(c)}">${escapeHTML(c)}</button>`).join('')}
function renderProducts(){const q=$('#productSearch').value.trim().toLowerCase();const list=products.filter(p=>(activeCategory==='Todos'||p.cat===activeCategory)&&(!q||`${p.name} ${p.desc}`.toLowerCase().includes(q)));const ordering=reorderProductsMode;$('#productGrid').classList.toggle('ordering-products',ordering);$('#productGrid').innerHTML=list.length?list.map((p)=>{const idx=products.indexOf(p),s=stock.find(x=>x.name===p.name),low=s&&s.qty<=s.min,imgSrc=p.imageData||p.img&&(window.PRODUCT_IMAGES?.[p.img]||`./assets/${p.img}`),qty=cart.filter(x=>x.productIndex===idx).reduce((n,x)=>n+x.qty,0),allowsExtras=['hamburguesas','combos'].includes(String(p.cat).toLowerCase());return `<article class="product-card ${qty?'selected':''} ${ordering?'is-sortable':''}" data-product="${idx}" data-sort-index="${idx}" draggable="${ordering}" title="${ordering?'Arrastrá para cambiar el orden':escapeHTML(p.desc)}" role="button" tabindex="0" aria-label="${ordering?'Ordenar ': 'Agregar '}${escapeHTML(p.name)}">${ordering?'<span class="product-drag-handle" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>':''}${qty&&allowsExtras?`<button type="button" class="card-extra-btn" data-product-extra="${idx}"><span class="card-extra-label">+ Extras</span><span class="card-extra-symbol" aria-hidden="true">+</span></button>`:''}${imgSrc?`<img class="product-image" src="${imgSrc}" alt="${escapeHTML(p.name)}">`:`<span class="product-placeholder">${p.emoji||'🍔'}</span>`}<span class="product-info"><h3>${escapeHTML(p.name)}</h3><span class="product-bottom"><span><span class="product-price">${p.manualPrice||p.price<=0?'Definir precio':money(p.price)}</span>${s?`<span class="product-stock ${low?'low':''}"> · ${s.qty} disponibles</span>`:''}</span>${qty?`<span class="card-stepper"><button type="button" data-product-action="minus" data-index="${idx}" aria-label="Restar ${escapeHTML(p.name)}">−</button><strong>${qty}</strong><button type="button" data-product-action="plus" data-index="${idx}" aria-label="Sumar ${escapeHTML(p.name)}">+</button></span>`:`<span class="add-mark">+</span>`}</span></span></article>`}).join(''):`<div class="empty-state"><div><div class="empty-icon">⌕</div><p>No encontramos productos</p><small>Probá con otra búsqueda.</small></div></div>`}
function addProduct(index,skipStockCheck=false){
  const p=products[index];if(!p)return;
  const stockItem=stock.find(item=>item.name===p.name);
  if(!skipStockCheck&&stockItem&&Number(stockItem.qty)<=0){
    openConfirm({title:`Sin stock de ${p.name}`,message:'El stock figura en 0. Podés agregarlo igual si el stock no está actualizado.',confirmText:'Agregar igual',cancelText:'Cancelar',onConfirm:()=>addProduct(index,true)});
    return;
  }
  if(p.manualPrice||p.price<=0)return askVariablePrice(index);
  addCartLine(index,p.price,[]);
}
function addCartLine(index,basePrice,selectedExtras=[],extraTargetCount=1){const p=products[index],targetCount=Math.max(1,Number(extraTargetCount)||1),extraTotal=selectedExtras.reduce((sum,x)=>sum+Number(x.price),0),price=Number(basePrice)+extraTotal,key=selectedExtras.map(x=>x.name).sort().join('|')+'|t'+targetCount,line=cart.find(x=>x.productIndex===index&&x.price===price&&(x.extrasKey||'')===key);line?line.qty++:cart.push({productIndex:index,name:p.name,price,basePrice:Number(basePrice),extras:selectedExtras,extraTargetCount:targetCount,extrasKey:key,qty:1});renderCart()}
function openBurgerExtras(index){
  const p=products[index],manual=p.manualPrice||p.price<=0,isCombo=String(p.cat).toLowerCase()==='combos';
  const panel=burger=>`<div class="combo-burger-extra-panel">${isCombo?`<h3>Hamburguesa ${burger}</h3>`:''}${extras.map((x,i)=>`<div class="extra-quantity-row"><span><b>${escapeHTML(x.name)}</b><small>+${money(x.price)} c/u</small></span><div class="extra-quantity-controls"><button type="button" data-extra-qty-action="minus" data-extra-qty-index="${i}" data-extra-burger="${burger}">−</button><input class="extra-qty-input" data-extra-qty="${i}" data-extra-burger="${burger}" type="number" min="0" inputmode="numeric" value="0" aria-label="Cantidad de ${escapeHTML(x.name)}"><button type="button" data-extra-qty-action="plus" data-extra-qty-index="${i}" data-extra-burger="${burger}">+</button></div></div>`).join('')}</div>`;
  openModal(`<h2>${escapeHTML(p.name)}</h2><form id="burgerExtrasForm" class="modal-form">${manual?'<label>Precio base<input id="burgerBasePrice" type="number" min="1" step="1" required autofocus></label>':''}<div class="extras-picker"><span>${isCombo?'Configurá cada hamburguesa por separado':'Agregar extras'}</span>${extras.length?(isCombo?panel(1)+panel(2):panel(0)):'<p class="muted">No hay extras configurados.</p>'}</div><button class="primary-action" type="submit">Agregar al ticket</button></form>`);
  const form=$('#burgerExtrasForm');
  form.addEventListener('click',event=>{
    const button=event.target.closest('[data-extra-qty-action]');if(!button)return;
    const selector='[data-extra-qty="'+button.dataset.extraQtyIndex+'"][data-extra-burger="'+button.dataset.extraBurger+'"]';
    const input=form.querySelector(selector);if(!input)return;
    input.value=Math.max(0,Number(input.value||0)+(button.dataset.extraQtyAction==='plus'?1:-1));
  });
  form.onsubmit=e=>{
    e.preventDefault();
    const basePrice=manual?Number($('#burgerBasePrice').value):Number(p.price);if(basePrice<=0)return;
    const selected=Array.from(form.querySelectorAll('[data-extra-qty]')).flatMap(input=>{
      const quantity=Math.max(0,Math.floor(Number(input.value)||0)),extra=extras[Number(input.dataset.extraQty)],burger=Number(input.dataset.extraBurger);
      return extra?Array.from({length:quantity},()=>burger?({...extra,burger}):({...extra})):[];
    });
    if(!selected.length){showToast('Elegí al menos un extra');return}
    const plainLine=cart.find(x=>x.productIndex===index&&!(x.extras?.length));
    if(plainLine){plainLine.qty--;if(plainLine.qty<=0)cart.splice(cart.indexOf(plainLine),1)}
    addCartLine(index,basePrice,selected,1);closeModal();
  };
}
function editCartExtras(lineIndex){
  const line=cart[lineIndex];if(!line||!line.extras?.length)return;
  const p=products[line.productIndex],isCombo=String(p?.cat).toLowerCase()==='combos';
  const counts=new Map();
  line.extras.forEach(extra=>{const burger=isCombo?Number(extra.burger||1):0,key=burger+'|'+extra.name;counts.set(key,(counts.get(key)||0)+1)});
  const panel=burger=>`<div class="combo-burger-extra-panel">${isCombo?`<h3>Hamburguesa ${burger}</h3>`:''}${extras.map((extra,i)=>{const key=burger+'|'+extra.name;return `<div class="extra-quantity-row"><span><b>${escapeHTML(extra.name)}</b><small>+${money(extra.price)} c/u</small></span><div class="extra-quantity-controls"><button type="button" data-extra-qty-action="minus" data-extra-qty-index="${i}" data-extra-burger="${burger}">−</button><input class="extra-qty-input" data-extra-qty="${i}" data-extra-burger="${burger}" type="number" min="0" value="${counts.get(key)||0}"><button type="button" data-extra-qty-action="plus" data-extra-qty-index="${i}" data-extra-burger="${burger}">+</button></div></div>`}).join('')}</div>`;
  openModal(`<h2>Editar extras</h2><form id="editCartExtrasForm" class="modal-form"><div class="extras-picker"><span>${isCombo?'Configurá cada hamburguesa por separado':escapeHTML(line.name)}</span>${isCombo?panel(1)+panel(2):panel(0)}</div><button class="primary-action" type="submit">Guardar cambios</button></form>`);
  const form=$('#editCartExtrasForm');
  form.addEventListener('click',event=>{const button=event.target.closest('[data-extra-qty-action]');if(!button)return;const input=form.querySelector('[data-extra-qty="'+button.dataset.extraQtyIndex+'"][data-extra-burger="'+button.dataset.extraBurger+'"]');if(!input)return;input.value=Math.max(0,Number(input.value||0)+(button.dataset.extraQtyAction==='plus'?1:-1))});
  form.onsubmit=e=>{e.preventDefault();const selected=Array.from(form.querySelectorAll('[data-extra-qty]')).flatMap(input=>{const quantity=Math.max(0,Math.floor(Number(input.value)||0)),extra=extras[Number(input.dataset.extraQty)],burger=Number(input.dataset.extraBurger);return extra?Array.from({length:quantity},()=>burger?({...extra,burger}):({...extra})):[]});line.extras=selected;line.extraTargetCount=1;line.extrasKey=selected.map(x=>(x.burger||0)+'|'+x.name).sort().join('|')+'|t1';line.price=Number(line.basePrice)+selected.reduce((sum,x)=>sum+Number(x.price),0);closeModal();renderCart()};
}
function changeProductQty(index,delta){if(delta>0)return addProduct(index);const lineIndex=cart.findIndex(x=>x.productIndex===index);if(lineIndex<0)return;cart[lineIndex].qty--;if(cart[lineIndex].qty<=0)cart.splice(lineIndex,1);renderCart()}
function askVariablePrice(index){const p=products[index];openModal(`<h2>Precio de ${escapeHTML(p.name)}</h2><form id="priceModalForm" class="modal-form"><label>Precio para este pedido<input id="variablePrice" type="number" min="1" step="1" placeholder="$ 0" autofocus required></label><button class="primary-action" type="submit">Agregar al ticket</button></form>`);$('#priceModalForm').onsubmit=e=>{e.preventDefault();const price=Number($('#variablePrice').value);if(price<=0)return;addCartLine(index,price,[]);closeModal()}}
function cartSubtotal(){return cart.reduce((sum,x)=>sum+x.price*x.qty,0)}
function cartDiscountAmount(){return Math.round(cartSubtotal()*cartDiscountPercent/100)}
function cartTotal(){return Math.max(0,cartSubtotal()-cartDiscountAmount())}
function openDiscountPicker(current=0,onApply=()=>{}){
  const options=[0,10,15,20];
  openModal(`<div class="discount-picker"><p class="eyebrow">DESCUENTO</p><h2>Aplicar descuento</h2><p>Elegí el porcentaje para este pedido.</p><div class="discount-options">${options.map(percent=>`<button type="button" class="${percent===current?'active':''}" data-discount-percent="${percent}">${percent?percent+'%':'Sin descuento'}</button>`).join('')}</div></div>`);
  $('#modalBody').onclick=event=>{const button=event.target.closest('[data-discount-percent]');if(!button)return;onApply(Number(button.dataset.discountPercent));closeModal()};
}
function summarizeExtras(items){
  const groups=new Map();
  (items||[]).forEach(extra=>{
    const burger=extra.burger?Number(extra.burger):0;
    const key=burger+'|'+extra.name;
    const group=groups.get(key)||{burger,name:extra.name,quantity:0};
    group.quantity++;
    groups.set(key,group);
  });
  const byBurger=new Map();
  groups.forEach(group=>{
    const key=group.burger||0;
    if(!byBurger.has(key))byBurger.set(key,[]);
    byBurger.get(key).push(group.name+(group.quantity>1?' x'+group.quantity:''));
  });
  return Array.from(byBurger.entries()).map(([burger,names])=>(burger?'Hamburguesa '+burger+': ':'')+names.join(', ')).join(' · ');
}
function renderCart(){
  const root=$('#cart');
  root.innerHTML=cart.length?cart.map((x,i)=>`<div class="cart-item${x.cupon?' cart-item-cupon':''}">${x.cupon?'<div class="qty-controls cupon-tag">🎁</div>':`<div class="qty-controls"><button data-cart-action="plus" data-index="${i}" aria-label="Sumar">+</button><strong>${x.qty}</strong><button data-cart-action="minus" data-index="${i}" aria-label="Restar">−</button></div>`}<div><span class="cart-name">${escapeHTML(x.name)}</span>${x.extras?.length?`<span class="cart-extras">${escapeHTML(summarizeExtras(x.extras))}</span><button type="button" class="cart-extras-edit" data-cart-action="extras" data-index="${i}">Editar extras</button>`:''}</div><div class="cart-line"><strong>${money(x.price*x.qty)}</strong><button data-cart-action="remove" data-index="${i}" aria-label="Quitar ${escapeHTML(x.name)}" title="Quitar">×</button></div></div>`).join(''):`<div class="empty-state"><div><div class="empty-icon">⌁</div><p>El ticket está vacío</p><small>Tocá un producto para agregarlo.</small></div></div>`;
  const total=money(cartTotal());
  $('#cartTotal').textContent=total;$('#actionTotal').textContent=total;$('#saveOrder').disabled=!cart.length;$('#clearCart').disabled=!cart.length;
  const discountButton=$('#chooseDiscount');discountButton.textContent=cartDiscountPercent?`-${cartDiscountPercent}%`:'Descuento';discountButton.classList.toggle('active',!!cartDiscountPercent);
  renderProducts();
}
function clearOrderForm(){cart=[];cartDiscountPercent=0;$('#customer').value='';$('#notes').value='';$('#paymentConfirmed').checked=false;renderCart()}
function registerOrder(){if(!cart.length)return;const subtotal=cartSubtotal(),discountAmount=cartDiscountAmount(),order={id:Date.now(),no:nextOrder++,customer:$('#customer').value.trim(),type:$('#orderType').value,source:$('#source').value,paymentMethod:$('#paymentMethod').value,paymentStatus:$('#paymentConfirmed').checked?'Pagado':'Pendiente',items:cart.map(({name,price,qty,extras})=>({name,price,qty,extras:extras||[]})),subtotal,discountPercent:cartDiscountPercent,discountAmount,total:cartTotal(),obs:$('#notes').value.trim(),date:new Date().toISOString()};sales.push(order);pending.unshift(order);order.items.forEach(item=>{const s=stock.find(x=>x.name===item.name);if(s)s.qty=Math.max(0,s.qty-item.qty)});save();clearOrderForm();updateHeader();$('#orderNumber').textContent='#'+nextOrder;renderProducts();printOrder(order);showToast(`Pedido #${order.no} registrado`);window.Fidelidad&&Fidelidad.afterOrder(order,'registrar')}
function renderOrders(){
  const root=$('#pendingOrders');
  root.innerHTML=pending.length?pending.map((o,i)=>{
    const subtotal=Number(o.subtotal??o.items.reduce((sum,item)=>sum+item.price*item.qty,0)),discountPercent=Number(o.discountPercent||0),discountAmount=Number(o.discountAmount??Math.round(subtotal*discountPercent/100));
    return `<article class="order-card"><div class="order-card-top"><div><h3>Pedido #${o.no}</h3><p>${escapeHTML(o.customer||'Sin nombre')} · ${new Date(o.date).toLocaleTimeString('es-UY',{hour:'2-digit',minute:'2-digit'})}</p></div><span class="status-pill ${o.paymentStatus==='Pagado'?'paid':'pending'}">${o.paymentStatus}</span></div><div class="order-items">${o.items.map(x=>`<div class="order-item-line"><span>${x.qty} × ${escapeHTML(x.name)}${x.extras?.length?`<small>${escapeHTML(summarizeExtras(x.extras))}</small>`:''}</span><b>${money(x.qty*x.price)}</b></div>`).join('')}</div>${o.obs?`<p>Nota: ${escapeHTML(o.obs)}</p>`:''}${discountPercent?`<div class="order-discount"><span>Descuento ${discountPercent}%</span><b>−${money(discountAmount)}</b></div>`:''}<div class="total-row"><span>Total</span><strong>${money(o.total)}</strong></div><div class="order-actions">${o.paymentStatus!=='Pagado'?`<button data-order="pay" data-index="${i}">Confirmar pago</button>`:''}<button class="cancel-order" data-order="cancel" data-index="${i}">Cancelar pedido</button><button data-order="discount" data-index="${i}">${discountPercent?`Descuento ${discountPercent}%`:'Descuento'}</button><button data-order="print" data-index="${i}">Imprimir</button><button class="finish" data-order="finish" data-index="${i}">Marcar como entregado</button></div></article>`;
  }).join(''):`<div class="empty-state"><div><div class="empty-icon">✓</div><p>No hay pedidos abiertos</p><small>Los nuevos pedidos aparecerán acá.</small></div></div>`;
  updateHeader();
}
function orderAction(action,index){
  const o=pending[index];if(!o)return;
  const applyDiscount=percent=>{
    const subtotal=Number(o.subtotal??o.items.reduce((sum,item)=>sum+item.price*item.qty,0)),discountAmount=Math.round(subtotal*percent/100);
    Object.assign(o,{subtotal,discountPercent:percent,discountAmount,total:subtotal-discountAmount});
    const sale=sales.find(s=>s.id===o.id);if(sale&&sale!==o)Object.assign(sale,{subtotal,discountPercent:percent,discountAmount,total:o.total});
    save();renderOrders();if($('#view-sales').classList.contains('active'))renderSales();showToast(percent?`Descuento de ${percent}% aplicado`:'Descuento quitado');
  };
  const finish=()=>{const current=pending.findIndex(x=>x.id===o.id);if(current>=0)pending.splice(current,1);save();renderOrders();showToast(`Pedido #${o.no} entregado`);window.Fidelidad&&Fidelidad.afterOrder(o,'entregar')};
  if(action==='discount'){openDiscountPicker(Number(o.discountPercent||0),applyDiscount);return}
  if(action==='cancel'){openConfirm({title:`Cancelar pedido #${o.no}`,message:'El pedido se eliminará, las unidades volverán al stock y se quitará de ventas.',confirmText:'Sí, cancelar',onConfirm:()=>{o.items.forEach(item=>{const s=stock.find(x=>x.name===item.name);if(s)s.qty+=item.qty});const current=pending.findIndex(x=>x.id===o.id);if(current>=0)pending.splice(current,1);sales=sales.filter(s=>s.id!==o.id);save();renderOrders();renderProducts();updateHeader();showToast(`Pedido #${o.no} cancelado`);window.Fidelidad&&Fidelidad.onCancel(o)}});return}
  if(action==='pay'){o.paymentStatus='Pagado';const sale=sales.find(s=>s.id===o.id);if(sale)sale.paymentStatus='Pagado';save();renderOrders();return}
  if(action==='finish'&&o.paymentStatus!=='Pagado'){openModal(`<div class="confirm-dialog"><p class="eyebrow">PAGO PENDIENTE</p><h2>¿Entregar pedido #${o.no}?</h2><div class="modal-actions"><button id="modalSkip" class="secondary-action" type="button">Saltar pago</button><button id="modalConfirm" class="primary-action" type="button">Confirmar pago</button></div></div>`);$('#modalSkip').onclick=()=>{closeModal();finish()};$('#modalConfirm').onclick=()=>{o.paymentStatus='Pagado';const sale=sales.find(s=>s.id===o.id);if(sale)sale.paymentStatus='Pagado';closeModal();finish()};return}
  if(action==='finish')finish();if(action==='print')printOrder(o)
}
const MALEFICA_SIGNER='http://127.0.0.1:8183';
if(window.qz){
 qz.security.setCertificatePromise(function(resolve,reject){
  fetch(MALEFICA_SIGNER+'/certificate',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Certificado no disponible');return r.text()}).then(resolve).catch(reject);
 });
 qz.security.setSignatureAlgorithm('SHA512');
 qz.security.setSignaturePromise(function(toSign){
  return function(resolve,reject){
   fetch(MALEFICA_SIGNER+'/sign',{method:'POST',headers:{'Content-Type':'text/plain'},body:toSign,cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Firmador no disponible');return r.text()}).then(resolve).catch(reject);
  };
 });
}
let qzPrintBusy=false;
async function printOrder(o){
 if(qzPrintBusy){showToast('Ya se está enviando un ticket');return}
 if(!window.qz){showToast('QZ Tray no está disponible. Actualizá la página.');return}
 qzPrintBusy=true;
 try{
  if(!qz.websocket.isActive())await qz.websocket.connect();
  const printer=await qz.printers.find('TP95W Malefica');
  const cfg=qz.configs.create(printer,{encoding:'CP858'});
  const clean=v=>String(v??'').replace(/[\r\n]+/g,' ').trim();
  const lines=['\x1B\x40','\x1B\x61\x01','MALEFICA BURGER\n','Pedido #'+o.no+'\n',new Date(o.date).toLocaleString('es-UY')+'\n','\x1B\x61\x00','--------------------------------\n',clean(o.customer)+'\n',clean(o.type)+' - '+clean(o.source)+'\n','--------------------------------\n'];
  o.items.forEach(x=>{lines.push(clean(x.qty+' x '+x.name)+'\n');(x.extras||[]).forEach(e=>lines.push(' + '+clean(e.name)+'\n'));lines.push('  $'+Number(x.qty*x.price).toFixed(0)+'\n')});
  lines.push('--------------------------------\n','TOTAL $'+Number(o.total).toFixed(0)+'\n',clean(o.paymentStatus)+' - '+clean(o.paymentMethod)+'\n');
  if(o.obs)lines.push('Obs: '+clean(o.obs)+'\n');
  lines.push('\n\n\n','\x1D\x56\x00');
  await qz.print(cfg,[{type:'raw',format:'command',data:lines.join('')}]);
  showToast('Ticket enviado a la impresora');
 }catch(err){console.error('QZ Tray:',err);showToast('No se pudo imprimir con QZ Tray. Revisá la conexión y permisos.')}
 finally{qzPrintBusy=false}
}
function renderStock(){const q=$('#stockSearch').value.trim().toLowerCase();const extraNames=new Set(extras.map(e=>e.name.trim().toLocaleLowerCase('es')));const list=stock.filter(s=>!extraNames.has(s.name.trim().toLocaleLowerCase('es'))&&s.name.toLowerCase().includes(q)&&(stockFilter==='all'||s.qty<=s.min));$('#stockList').innerHTML=list.length?list.map(s=>{const i=stock.indexOf(s),low=s.qty<=s.min;return `<div class="table-row"><span class="stock-name"><strong>${escapeHTML(s.name)}</strong><small>${products.some(p=>p.name===s.name)?'Producto del menú':'Insumo'}</small></span><input data-stock="qty" data-index="${i}" type="number" min="0" value="${s.qty}"><input data-stock="min" data-index="${i}" type="number" min="0" value="${s.min}"><span class="status-pill ${low?'low':'ok'}">${low?'REPONER':'OK'}</span><button type="button" class="icon-danger" data-stock-remove="${i}" aria-label="Quitar ${escapeHTML(s.name)} del stock" title="Quitar del stock">×</button></div>`}).join(''):`<div class="empty-state"><div><p>No hay resultados</p></div></div>`}
function weekStart(date){const d=new Date(date+'T12:00:00'),day=d.getDay();d.setDate(d.getDate()+(day===0?-6:1-day));return d.toISOString().slice(0,10)}
const shiftDate=(date,days)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+days);return d.toISOString().slice(0,10)};
const MONTHS=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
function populatePeriodSelects(){const current=new Date().getFullYear(),years=[...new Set([...Array.from({length:6},(_,i)=>current+i),current-1,current-2,...expenses.map(e=>Number(String(e.date).slice(0,4)))])].filter(Boolean).sort((a,b)=>b-a),monthOptions=MONTHS.map((name,i)=>`<option value="${i+1}">${name}</option>`).join(''),yearOptions=years.map(year=>`<option value="${year}">${year}</option>`).join('');$('#expenseMonth').innerHTML=monthOptions;$('#expenseYear').innerHTML=yearOptions}
function periodRange(prefix){let from=$('#'+prefix+'From')?.value,to=$('#'+prefix+'To')?.value;if(from&&to){if(from>to)[from,to]=[to,from];return{from,to}}const yearField=$('#'+prefix+'Year'),monthField=$('#'+prefix+'Month');if(!yearField||!monthField)return{from:today(),to:today()};const year=Number(yearField.value),month=Number(monthField.value),last=String(new Date(year,month,0).getDate()).padStart(2,'0');return{from:`${year}-${String(month).padStart(2,'0')}-01`,to:`${year}-${String(month).padStart(2,'0')}-${last}`}}
function renderSales(){const {from,to}=periodRange('sales');$('#salesToday').classList.toggle('active',salesQuickFilter==='today');$('#salesWeek').classList.toggle('active',salesQuickFilter==='week');$('#salesMonthQuick').classList.toggle('active',salesQuickFilter==='month');const inRange=(sale,start,end)=>{const date=dayKey(sale.date);return date>=start&&date<=end};const list=sales.filter(s=>inRange(s,from,to)),revenue=list.reduce((a,s)=>a+s.total,0),units=list.reduce((a,s)=>a+s.items.reduce((n,x)=>n+x.qty,0),0),mode=$('#salesCompare')?.value||'none';let previous=[],comparison='';if(mode!=='none'){let prevFrom,prevTo;if(mode==='previous'){const days=Math.round((new Date(to+'T12:00:00')-new Date(from+'T12:00:00'))/86400000)+1;prevTo=shiftDate(from,-1);prevFrom=shiftDate(prevTo,-days+1)}else{const days=mode==='week'?7:30;prevFrom=shiftDate(from,-days);prevTo=shiftDate(to,-days)}previous=sales.filter(s=>inRange(s,prevFrom,prevTo));const previousRevenue=previous.reduce((a,s)=>a+s.total,0),change=previousRevenue?Math.round((revenue-previousRevenue)/previousRevenue*100):null;comparison=`${money(previousRevenue)}${change===null?'':' · '+(change>=0?'+':'')+change+'%'}`}$('#salesStats').innerHTML=stat('Facturación',money(revenue))+stat('Pedidos',list.length)+stat('Productos vendidos',units)+(mode!=='none'?stat('Período comparado',comparison):'');const counts={};list.forEach(s=>(Array.isArray(s.items)?s.items:[]).forEach(x=>counts[x.name]=(counts[x.name]||0)+x.qty));const rank=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,8),max=rank[0]?.[1]||1;$('#topProducts').innerHTML=rank.length?rank.map(([n,c],i)=>`<div class="rank-line"><span class="rank-number">${i+1}</span><div class="rank-bar"><b>${escapeHTML(n)}</b><span style="width:${c/max*100}%"></span></div><strong>${c}</strong></div>`).join(''):'<p class="muted">No hay ventas para este período.</p>';$('#salesHistory').innerHTML=list.length?list.slice().reverse().map(s=>`<article class="history-sale ${openSaleId===s.id?'open':''}"><button class="history-sale-main" data-sale-toggle="${s.id}" aria-expanded="${openSaleId===s.id}"><span><b>Pedido #${s.no}</b><small>${new Date(s.date).toLocaleString('es-UY',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})} · ${escapeHTML(s.customer||s.source)}</small></span><strong>${money(s.total)}</strong><i>⌄</i></button><button class="history-sale-remove" data-sale-remove="${s.id}" aria-label="Eliminar pedido #${s.no}" title="Eliminar venta">×</button>${openSaleId===s.id?`<div class="history-sale-detail">${(Array.isArray(s.items)?s.items:[]).map(item=>`<div><span>${item.qty} × ${escapeHTML(item.name)}${item.extras?.length?` <small>(${escapeHTML(summarizeExtras(item.extras))})</small>`:''}</span><b>${money(item.qty*item.price)}</b></div>`).join('')}<p>${escapeHTML(s.customer||'Sin nombre')} · ${escapeHTML(s.type||'')} · ${escapeHTML(s.paymentStatus||'')}</p>${s.obs?`<p>Nota: ${escapeHTML(s.obs)}</p>`:''}</div>`:''}</article>`).join(''):'<p class="muted">No hay movimientos para este período.</p>';const monthTotals=[];const monthCursor=new Date();monthCursor.setDate(1);for(let offset=1;offset<=3;offset++){const month=new Date(monthCursor.getFullYear(),monthCursor.getMonth()-offset,1),year=month.getFullYear(),monthIndex=month.getMonth();const total=sales.filter(s=>{const date=new Date(s.date);return date.getFullYear()===year&&date.getMonth()===monthIndex}).reduce((sum,s)=>sum+Number(s.total||0),0);monthTotals.push({label:MONTHS[monthIndex],total})}$('#salesLastMonths').innerHTML=monthTotals.map(month=>'<div class="monthly-sales-line"><span>'+month.label+'</span><strong>'+money(month.total)+'</strong></div>').join('')}
function removeSale(id){const sale=sales.find(s=>s.id===id);if(!sale)return;openConfirm({title:`Eliminar pedido #${sale.no}`,message:'Se eliminará esta venta del historial y se restaurará su stock.',confirmText:'Sí, eliminar',onConfirm:()=>{sale.items.forEach(item=>{const stockItem=stock.find(s=>s.name===item.name);if(stockItem)stockItem.qty+=item.qty});sales=sales.filter(s=>s.id!==id);pending=pending.filter(s=>s.id!==id);if(openSaleId===id)openSaleId=null;save();updateHeader();renderProducts();renderSales();showToast(`Pedido #${sale.no} eliminado`)}})}
const stat=(label,value)=>`<div class="stat-card"><small>${label}</small><strong>${value}</strong></div>`;
function renderExpenses(){const {from,to}=periodRange('expense'),inRange=(entry,start,end)=>entry.date>=start&&entry.date<=end,list=expenses.filter(e=>inRange(e,from,to)),periodSales=sales.filter(s=>{const date=dayKey(s.date);return date>=from&&date<=to}),total=list.reduce((a,e)=>a+Number(e.amount),0),revenue=periodSales.reduce((a,s)=>a+s.total,0);$('#expenseStats').innerHTML=stat('Gastos del período',money(total))+stat('Movimientos',list.length)+stat('Ventas del período',money(revenue))+stat('Neto del período',money(revenue-total));$('#expenseList').innerHTML=list.length?list.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).map(e=>`<div class="expense-line"><span><b>${escapeHTML(e.category)}</b><small>${e.date}${e.detail?' · '+escapeHTML(e.detail):''}</small></span><span><b>${money(e.amount)}</b><button data-expense-remove="${e.id}" aria-label="Eliminar">×</button></span></div>`).join(''):'<p class="muted">No hay gastos para este período.</p>'}
function renderSettings(){$('#priceList').innerHTML=products.map((p,i)=>`<div class="product-setting-row"><span class="product-setting-name"><b>${escapeHTML(p.name)}</b><small>${escapeHTML(p.cat)} · ${p.manualPrice||p.price<=0?'Precio manual':money(p.price)}</small></span><button class="secondary-action product-edit-btn" data-product-edit="${i}" type="button">Editar</button><button class="icon-danger" data-product-remove="${i}" aria-label="Eliminar ${escapeHTML(p.name)}">×</button></div>`).join('');$('#extraList').innerHTML=extras.map((x,i)=>`<div class="extra-setting-row"><span>${escapeHTML(x.name)}</span><input data-extra-price="${i}" type="number" min="0" value="${x.price}" aria-label="Precio de ${escapeHTML(x.name)}"><button class="icon-danger" data-extra-remove="${i}" aria-label="Eliminar ${escapeHTML(x.name)}">×</button></div>`).join('');$('#expenseCategoryList').innerHTML=expenseCategories.map((c,i)=>`<div class="category-setting-row"><span>${escapeHTML(c)}</span><button class="icon-danger" data-expense-category-remove="${i}" aria-label="Eliminar ${escapeHTML(c)}">×</button></div>`).join('');renderExpenseCategoryOptions();renderProductOrdering();setupSettingsCollapsibles()}
let orderCategorySelection='';
function renderProductOrdering(){
 const select=$('#orderCategory'),list=$('#orderProductList');if(!select||!list)return;
 const cats=orderedMenuCategories();
 if(!cats.includes(orderCategorySelection))orderCategorySelection=cats[0]||'';
 select.innerHTML=cats.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('');
 select.value=orderCategorySelection;
 const entries=products.map((p,i)=>({p,i})).filter(x=>x.p.cat===orderCategorySelection);
 list.innerHTML=entries.map(({p,i},position)=>`<div class="product-order-row"><span class="product-order-name">${position+1}. ${escapeHTML(p.name)}</span><button type="button" class="secondary-action" data-order-index="${i}" data-order-direction="-1" ${position===0?'disabled':''} aria-label="Subir ${escapeHTML(p.name)}">↑</button><button type="button" class="secondary-action" data-order-index="${i}" data-order-direction="1" ${position===entries.length-1?'disabled':''} aria-label="Bajar ${escapeHTML(p.name)}">↓</button></div>`).join('');
}
document.addEventListener('change',e=>{if(e.target?.id!=='orderCategory')return;orderCategorySelection=e.target.value;renderProductOrdering()});
document.addEventListener('click',e=>{if(!e.target.closest('#orderProductList'))return;
 const button=e.target.closest('[data-order-index]');if(!button)return;
 const index=Number(button.dataset.orderIndex),direction=Number(button.dataset.orderDirection);
 const category=products[index]?.cat;if(!category)return;
 const indices=products.map((p,i)=>p.cat===category?i:-1).filter(i=>i>=0);
 const position=indices.indexOf(index),target=indices[position+direction];if(target===undefined)return;
 [products[index],products[target]]=[products[target],products[index]];
 save();renderProductOrdering();renderProducts();renderSettings();showToast('Orden actualizado');
});
function renderExpenseCategoryOptions(){const select=$('#expenseCategory'),current=select.value;select.innerHTML=expenseCategories.map(x=>`<option>${escapeHTML(x)}</option>`).join('');if(expenseCategories.includes(current))select.value=current}
const CATEGORY_ICON_OPTIONS={
  hamburguesas:[['🍔','Hamburguesa']],
  combos:[['🍔🍟','Hamburguesa y papas']],
  bebidas:[['💧','Agua'],['🥤','Cola'],['🧃','Jugo'],['🍺','Cerveza']],
  papas:[['🍟','Papas fritas']],
  entradas:[['🧅','Aros de cebolla'],['🧀','Bastones de queso'],['🍗','Nuggets'],['🌭','Panchos'],['🥟','Empanadas']]
};
function productIconOptions(category){
  const key=String(category||'').trim().toLowerCase();
  return CATEGORY_ICON_OPTIONS[key]||[['🍔','Hamburguesa']];
}
function compressProductImage(file){
  if(!file)return Promise.resolve('');
  if(!file.type.startsWith('image/'))return Promise.reject(new Error('Elegí un archivo de imagen válido.'));
  if(file.size>8*1024*1024)return Promise.reject(new Error('La imagen debe pesar menos de 8 MB.'));
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('No se pudo leer la imagen.'));
    reader.onload=()=>{
      const image=new Image();
      image.onerror=()=>reject(new Error('No se pudo procesar la imagen.'));
      image.onload=()=>{
        const maxSize=360,scale=Math.min(1,maxSize/Math.max(image.width,image.height));
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(image.width*scale));
        canvas.height=Math.max(1,Math.round(image.height*scale));
        const context=canvas.getContext('2d');
        context.fillStyle='#171217';context.fillRect(0,0,canvas.width,canvas.height);
        context.drawImage(image,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL('image/jpeg',.78));
      };
      image.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}
function openNewProductModal(){
  const savedCategories=[...new Set(products.map(p=>p.cat).filter(Boolean))];
  const defaultCategories=MENU_CATEGORY_ORDER;
  const cats=[...new Set([...defaultCategories,...savedCategories])];
  openModal(`<h2>Agregar producto</h2><form id="newProductForm" class="modal-form product-create-form"><label>Nombre<input id="newProductName" required autocomplete="off"></label><label>Categoría<select id="newProductCategory" required>${cats.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('')}</select></label><div id="newProductIconWrap" class="new-product-icon-wrap" aria-label="Ícono del producto"></div><label class="product-image-upload"><span>Imagen del producto <em>Opcional</em></span><input id="newProductImage" type="file" accept="image/*"><small>Subí una foto o dejalo vacío para usar el ícono.</small></label><div id="newProductImagePreview" class="new-product-image-preview" hidden></div><label class="manual-price-check modal-check"><input id="newProductManual" type="checkbox"><span>Definir el precio al agregarlo al ticket</span></label><label id="newProductPriceWrap">Precio fijo<input id="newProductPrice" type="number" min="1" step="1" required></label><button class="primary-action" type="submit">Guardar producto</button></form>`);
  const manual=$('#newProductManual'),price=$('#newProductPrice'),wrap=$('#newProductPriceWrap'),category=$('#newProductCategory'),iconWrap=$('#newProductIconWrap');
  let selectedProductIcon='';
  const renderIconOptions=()=>{
    const options=productIconOptions(category.value);
    if(!options.some(([value])=>value===selectedProductIcon))selectedProductIcon=options[0][0];
    if(options.length===1){
      iconWrap.innerHTML=`<div class="product-icon-fixed" title="${escapeHTML(options[0][1])}"><span>${options[0][0]}</span></div>`;
      return;
    }
    iconWrap.innerHTML=`<div class="product-icon-choices" role="radiogroup" aria-label="Elegí el ícono">${options.map(([value,label])=>`<button type="button" class="product-icon-choice ${value===selectedProductIcon?'active':''}" data-product-icon="${escapeHTML(value)}" title="${escapeHTML(label)}" aria-label="${escapeHTML(label)}" aria-pressed="${value===selectedProductIcon}">${value}</button>`).join('')}</div>`;
  };
  category.addEventListener('change',renderIconOptions);
  iconWrap.addEventListener('click',e=>{const button=e.target.closest('[data-product-icon]');if(!button)return;selectedProductIcon=button.dataset.productIcon;renderIconOptions()});
  const imageInput=$('#newProductImage'),imagePreview=$('#newProductImagePreview');
  imageInput.addEventListener('change',()=>{
    const file=imageInput.files?.[0];
    if(!file){imagePreview.hidden=true;imagePreview.innerHTML='';return}
    const localUrl=URL.createObjectURL(file);
    imagePreview.hidden=false;imagePreview.innerHTML=`<img src="${localUrl}" alt="Vista previa de la imagen"><span>Se comprimirá al guardar</span>`;
    imagePreview.querySelector('img').onload=()=>URL.revokeObjectURL(localUrl);
  });
  renderIconOptions();
  manual.onchange=()=>{price.disabled=manual.checked;price.required=!manual.checked;wrap.classList.toggle('disabled-field',manual.checked)};
  $('#newProductForm').onsubmit=async e=>{
    e.preventDefault();
    const name=$('#newProductName').value.trim(),cat=category.value,manualPrice=manual.checked,priceValue=manualPrice?0:Number(price.value);
    if(!name||!cat||(!manualPrice&&priceValue<=0))return;
    if(products.some(p=>p.name.toLowerCase()===name.toLowerCase()))return showToast('Ya existe un producto con ese nombre');
    const submit=e.currentTarget.querySelector('button[type="submit"]');
    submit.disabled=true;submit.textContent='Guardando imagen…';
    try{
      const imageData=await compressProductImage(imageInput.files?.[0]);
      products.push({name,cat,price:priceValue,manualPrice,desc:'',emoji:selectedProductIcon||productIconOptions(cat)[0][0],...(imageData?{imageData}:{})});orderProductsByCategory();
      if(String(cat).toLowerCase()==='bebidas')stock.push({name,qty:20,min:5,cost:0});save();closeModal();renderSettings();renderCategories();renderProducts();showToast('Producto agregado');
    }catch(error){
      showToast(error.message||'No se pudo guardar la imagen.');submit.disabled=false;submit.textContent='Guardar producto';
    }
  };
}
function openEditProductModal(index){
  const p=products[index];if(!p)return;
  const savedCategories=[...new Set(products.map(item=>item.cat).filter(Boolean))];
  const defaultCategories=MENU_CATEGORY_ORDER;
  const cats=[...new Set([...defaultCategories,...savedCategories])];
  const imageSrc=p.imageData||p.img&&(window.PRODUCT_IMAGES?.[p.img]||`./assets/${p.img}`);
  openModal(`<h2>Editar producto</h2><form id="editProductForm" class="modal-form product-create-form"><label>Nombre<input id="editProductName" required autocomplete="off" value="${escapeHTML(p.name)}"></label><label>Categoría<select id="editProductCategory" required>${cats.map(cat=>`<option value="${escapeHTML(cat)}" ${cat===p.cat?'selected':''}>${escapeHTML(cat)}</option>`).join('')}</select></label><div class="edit-product-current-image">${imageSrc?`<img src="${imageSrc}" alt="Imagen actual">`:`<span>${p.emoji||'🍔'}</span>`}<small>Imagen actual</small></div><label class="product-image-upload"><span>Cambiar imagen <em>Opcional</em></span><input id="editProductImage" type="file" accept="image/*"><small>Dejá vacío para conservar la imagen actual.</small></label><label class="manual-price-check modal-check"><input id="editProductManual" type="checkbox" ${p.manualPrice||p.price<=0?'checked':''}><span>Precio manual al agregarlo al ticket</span></label><label>Precio fijo<input id="editProductPrice" type="number" min="1" step="1" value="${p.price||''}" ${p.manualPrice||p.price<=0?'disabled':''}></label><button class="primary-action" type="submit">Guardar cambios</button></form>`);
  const manual=$('#editProductManual'),price=$('#editProductPrice');
  manual.addEventListener('change',()=>{price.disabled=manual.checked;if(!manual.checked&&!Number(price.value))price.value=1});
  $('#editProductForm').onsubmit=async event=>{event.preventDefault();const name=$('#editProductName').value.trim(),category=$('#editProductCategory').value,priceValue=Math.max(1,Number(price.value)||0),manualPrice=manual.checked,oldName=p.name,oldCategory=p.cat;if(!name)return;if(!manualPrice&&priceValue<=0)return showToast('Ingresá un precio válido');if(products.some((item,i)=>i!==index&&item.name.toLowerCase()===name.toLowerCase()))return showToast('Ya existe un producto con ese nombre');const submit=event.currentTarget.querySelector('button[type="submit"]');submit.disabled=true;submit.textContent='Guardando…';try{const imageInput=$('#editProductImage'),imageData=await compressProductImage(imageInput.files?.[0]);p.name=name;p.cat=category;p.price=manualPrice?0:priceValue;p.manualPrice=manualPrice;if(imageData)p.imageData=imageData;if(!p.imageData&&!p.img)p.emoji=productIconOptions(category)[0][0];stock.forEach(item=>{if(item.name===oldName)item.name=name});if(category.toLowerCase()==='bebidas'&&!stock.some(item=>item.name===name))stock.push({name,qty:20,min:5,cost:0});if(oldCategory.toLowerCase()==='bebidas'&&category.toLowerCase()!=='bebidas')stock=stock.filter(item=>item.name!==name);orderProductsByCategory();cart.forEach(line=>{if(line.productIndex===index)line.name=name});pending.forEach(order=>order.items?.forEach(item=>{if(item.name===oldName)item.name=name}));save();closeModal();renderSettings();renderCategories();renderProducts();renderCart();renderOrders();showToast('Producto actualizado')}catch(error){showToast(error.message||'No se pudo actualizar el producto');submit.disabled=false;submit.textContent='Guardar cambios'}};
}
function removeProductSetting(index){const p=products[index];if(!p)return;openConfirm({title:`Eliminar ${p.name}`,message:'Se quitará del menú y del stock. Las ventas anteriores se conservarán.',confirmText:'Sí, eliminar',onConfirm:()=>{products.splice(index,1);stock=stock.filter(s=>s.name!==p.name);cart=cart.filter(x=>x.productIndex!==index).map(x=>({...x,productIndex:x.productIndex>index?x.productIndex-1:x.productIndex}));if(activeCategory!=='Todos'&&!products.some(x=>x.cat===activeCategory))activeCategory='Todos';save();renderSettings();renderCategories();renderProducts();renderCart();showToast('Producto eliminado')}})}
function openExpenseCategoryModal(){openModal(`<h2>Agregar categoría de gasto</h2><form id="newExpenseCategoryForm" class="modal-form"><label>Nombre<input id="newExpenseCategoryName" required autocomplete="off"></label><button class="primary-action" type="submit">Guardar categoría</button></form>`);$('#newExpenseCategoryForm').onsubmit=e=>{e.preventDefault();const name=$('#newExpenseCategoryName').value.trim();if(!name)return;if(expenseCategories.some(c=>c.toLowerCase()===name.toLowerCase()))return showToast('La categoría ya existe');expenseCategories.push(name);save();closeModal();renderSettings();showToast('Categoría agregada')}}
function removeExpenseCategory(index){const name=expenseCategories[index];if(!name)return;if(expenseCategories.length===1)return showToast('Debe quedar al menos una categoría');openConfirm({title:`Eliminar ${name}`,message:'Dejará de aparecer en nuevos gastos. Los gastos anteriores se conservarán.',confirmText:'Sí, eliminar',onConfirm:()=>{expenseCategories.splice(index,1);save();renderSettings();showToast('Categoría eliminada')}})}
function openExtraModal(){openModal(`<h2>Agregar extra</h2><form id="newExtraForm" class="modal-form"><label>Nombre<input id="newExtraName" required autocomplete="off"></label><label>Precio<input id="newExtraPrice" type="number" min="0" step="1" required></label><button class="primary-action" type="submit">Guardar extra</button></form>`);$('#newExtraForm').onsubmit=e=>{e.preventDefault();const name=$('#newExtraName').value.trim(),price=Number($('#newExtraPrice').value);if(!name||price<0)return;if(extras.some(x=>x.name.toLowerCase()===name.toLowerCase()))return showToast('Ese extra ya existe');extras.push({name,price});save();closeModal();renderSettings();showToast('Extra agregado')}}
function removeExtra(index){const extra=extras[index];if(!extra)return;openConfirm({title:`Eliminar ${extra.name}`,message:'Ya no estará disponible para nuevas hamburguesas.',confirmText:'Sí, eliminar',onConfirm:()=>{extras.splice(index,1);save();renderSettings();showToast('Extra eliminado')}})}
function updateHeader(){$('#pendingBadge').textContent=pending.length;$('#pendingBadge').dataset.zero=String(!pending.length)}
function openModal(html){$('#modalBody').innerHTML=html;$('#modal').classList.add('open');$('#modal').setAttribute('aria-hidden','false');setTimeout(()=>$('#modal input, #modalConfirm')?.focus(),30)}function closeModal(){$('#modal').classList.remove('open');$('#modal').setAttribute('aria-hidden','true')}
function openConfirm({title,message,confirmText='Confirmar',cancelText='Volver',onConfirm}){openModal(`<div class="confirm-dialog"><p class="eyebrow">CONFIRMACIÓN</p><h2>${escapeHTML(title)}</h2><p class="confirm-copy">${escapeHTML(message)}</p><div class="modal-actions"><button id="modalCancel" class="secondary-action" type="button">${escapeHTML(cancelText)}</button><button id="modalConfirm" class="primary-action danger-action" type="button">${escapeHTML(confirmText)}</button></div></div>`);$('#modalCancel').onclick=closeModal;$('#modalConfirm').onclick=()=>{closeModal();onConfirm()}}
$$('[data-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));$('#categoryTabs').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;activeCategory=b.dataset.cat;renderCategories();renderProducts()});$('#toggleProductOrder').onclick=()=>{
  if(!reorderProductsMode&&$('#productSearch').value.trim()){showToast('Limpiá la búsqueda para ordenar todos los productos');return}
  reorderProductsMode=!reorderProductsMode;
  const button=$('#toggleProductOrder');button.classList.toggle('active',reorderProductsMode);button.setAttribute('aria-pressed',String(reorderProductsMode));button.title=reorderProductsMode?'Finalizar orden':'Ordenar productos';
  renderProducts();showToast(reorderProductsMode?'Arrastrá los productos para ordenarlos':'Orden actualizado');
};
$('#productGrid').addEventListener('click',e=>{if(reorderProductsMode)return;const action=e.target.closest('[data-product-action]');if(action){e.stopPropagation();changeProductQty(Number(action.dataset.index),action.dataset.productAction==='plus'?1:-1);return}const card=e.target.closest('[data-product]');if(card)addProduct(Number(card.dataset.product))});
$('#productGrid').addEventListener('dragstart',e=>{const card=e.target.closest('[data-sort-index]');if(!reorderProductsMode||!card)return;dragProductIndex=Number(card.dataset.sortIndex);card.classList.add('dragging');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(dragProductIndex))});
$('#productGrid').addEventListener('dragover',e=>{const card=e.target.closest('[data-sort-index]');if(!reorderProductsMode||!card||dragProductIndex===null)return;e.preventDefault();$('#productGrid .product-card').forEach(x=>x.classList.remove('drop-target'));if(Number(card.dataset.sortIndex)!==dragProductIndex)card.classList.add('drop-target')});
$('#productGrid').addEventListener('drop',e=>{const card=e.target.closest('[data-sort-index]');if(!reorderProductsMode||!card||dragProductIndex===null)return;e.preventDefault();const targetIndex=Number(card.dataset.sortIndex),sourceIndex=dragProductIndex;dragProductIndex=null;if(sourceIndex===targetIndex)return;const [moved]=products.splice(sourceIndex,1);products.splice(sourceIndex<targetIndex?targetIndex-1:targetIndex,0,moved);save();renderProducts();renderSettings();showToast('Orden actualizado')});
$('#productGrid').addEventListener('dragend',()=>{$('.product-card').forEach(x=>x.classList.remove('dragging','drop-target'));dragProductIndex=null});
/* Ordenamiento táctil para iPhone/iPad: HTML5 drag no funciona de forma confiable en iOS. */
const clearProductPointerDrag=()=>{
  $('#productGrid .product-card').forEach(card=>card.classList.remove('dragging','drop-target'));
  productPointerId=null;productPointerStart=null;productPointerMoved=false;productPointerTarget=null;dragProductIndex=null;
};
const commitProductPointerDrag=()=>{
  const sourceIndex=dragProductIndex,targetIndex=productPointerTarget;
  if(sourceIndex===null||targetIndex===null||sourceIndex===targetIndex){clearProductPointerDrag();return}
  const [moved]=products.splice(sourceIndex,1);
  products.splice(sourceIndex<targetIndex?targetIndex-1:targetIndex,0,moved);
  save();renderProducts();renderSettings();showToast('Orden actualizado');clearProductPointerDrag();
};
$('#productGrid').addEventListener('pointerdown',event=>{
  if(!reorderProductsMode||event.pointerType==='mouse')return;
  const card=event.target.closest('[data-sort-index]');if(!card)return;
  productPointerId=event.pointerId;productPointerStart={x:event.clientX,y:event.clientY};productPointerMoved=false;dragProductIndex=Number(card.dataset.sortIndex);productPointerTarget=dragProductIndex;
  card.classList.add('dragging');card.setPointerCapture?.(event.pointerId);event.preventDefault();
});
$('#productGrid').addEventListener('pointermove',event=>{
  if(productPointerId!==event.pointerId||!reorderProductsMode)return;
  if(!productPointerMoved&&productPointerStart&&Math.hypot(event.clientX-productPointerStart.x,event.clientY-productPointerStart.y)<8)return;
  productPointerMoved=true;event.preventDefault();
  const under=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-sort-index]');
  if(!under)return;
  productPointerTarget=Number(under.dataset.sortIndex);
  $('#productGrid .product-card').forEach(card=>card.classList.toggle('drop-target',card===under&&productPointerTarget!==dragProductIndex));
});
$('#productGrid').addEventListener('pointerup',event=>{if(productPointerId!==event.pointerId)return;event.preventDefault();if(productPointerMoved)commitProductPointerDrag();else clearProductPointerDrag()});
$('#productGrid').addEventListener('pointercancel',event=>{if(productPointerId===event.pointerId)clearProductPointerDrag()});
$('#productGrid').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.target.closest('[data-product-action]')){e.preventDefault();const card=e.target.closest('[data-product]');if(card)addProduct(Number(card.dataset.product))}});$('#productSearch').addEventListener('input',renderProducts);$('#cart').addEventListener('click',e=>{const b=e.target.closest('[data-cart-action]');if(!b)return;const i=Number(b.dataset.index),a=b.dataset.cartAction;if(cart[i]?.cupon&&a!=='remove')return;if(a==='extras'){editCartExtras(i);return}if(a==='plus')cart[i].qty++;if(a==='minus'){cart[i].qty--;if(cart[i].qty<=0)cart.splice(i,1)}if(a==='remove')cart.splice(i,1);renderCart()});$('#clearCart').onclick=clearOrderForm;$('#chooseDiscount').onclick=()=>openDiscountPicker(cartDiscountPercent,percent=>{cartDiscountPercent=percent;renderCart()});$('#saveOrder').onclick=registerOrder;$$('[data-note]').forEach(b=>b.onclick=()=>{$('#notes').value+=($('#notes').value?', ':'')+b.dataset.note});$('#pendingOrders').addEventListener('click',e=>{const b=e.target.closest('[data-order]');if(b)orderAction(b.dataset.order,Number(b.dataset.index))});$('#stockSearch').addEventListener('input',renderStock);$('#stockStatusFilters').addEventListener('click',e=>{const b=e.target.closest('[data-status]');if(!b)return;stockFilter=b.dataset.status;$$('#stockStatusFilters button').forEach(x=>x.classList.toggle('active',x===b));renderStock()});$('#stockList').addEventListener('click',e=>{const button=e.target.closest('[data-stock-remove]');if(!button)return;const index=Number(button.dataset.stockRemove),item=stock[index];if(!item)return;openConfirm({title:'Quitar del stock',message:'¿Querés quitar '+item.name+' de la lista de stock? No se borrarán los productos del menú ni los movimientos.',confirmText:'Quitar',onConfirm:()=>{hiddenStock=[...new Set([...hiddenStock,item.name])];stock.splice(index,1);save();renderStock();renderProducts();showToast('Elemento quitado del stock')}})});$('#stockList').addEventListener('change',e=>{const i=Number(e.target.dataset.index),field=e.target.dataset.stock;if(field){stock[i][field]=Math.max(0,Number(e.target.value));save();renderStock();renderProducts()}});$('#modalBody').addEventListener('submit',e=>{if(e.target.id!=='stockModalForm')return;e.preventDefault();const name=$('#newStockName').value.trim();if(!name)return;stock.push({name,qty:Number($('#newStockQty').value),min:Number($('#newStockMin').value),cost:0});save();closeModal();renderStock();showToast('Insumo agregado')});$$('[data-close-modal]').forEach(x=>x.onclick=closeModal);document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});$('#salesDate').addEventListener('change',()=>{salesQuickFilter='';renderSales()});$('#expenseForm').onsubmit=e=>{e.preventDefault();const amount=Number($('#expenseAmount').value);if(amount<=0)return;expenses.push({id:Date.now(),date:$('#expenseDate').value||today(),category:$('#expenseCategory').value,amount,detail:$('#expenseDetail').value.trim()});save();e.target.reset();$('#expenseDate').value=today();renderExpenses();showToast('Gasto guardado')};$('#expenseList').addEventListener('click',e=>{const b=e.target.closest('[data-expense-remove]');if(!b)return;expenses=expenses.filter(x=>x.id!==Number(b.dataset.expenseRemove));save();renderExpenses()});$('#priceList').addEventListener('change',e=>{const i=Number(e.target.dataset.priceIndex);if(Number.isNaN(i))return;products[i].price=Math.max(0,Number(e.target.value));save();renderProducts();showToast('Precio actualizado')});$('#exportData').onclick=()=>{const blob=new Blob([JSON.stringify({version:2,exportedAt:new Date().toISOString(),products,stock,sales,pending,expenses,nextOrder},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`malefica-backup-${today()}.json`;a.click();URL.revokeObjectURL(a.href)};$('#importData').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());products=d.products||products;stock=d.stock||stock;sales=d.sales||sales;pending=d.pending||pending;expenses=d.expenses||expenses;nextOrder=Number(d.nextOrder||nextOrder);save();location.reload()}catch{showToast('No se pudo importar el archivo')}};$('#resetData').onclick=()=>openModal(`<h2>¿Borrar los movimientos?</h2><p class="muted">Se eliminarán ventas, pedidos y gastos. El menú y el stock se mantendrán.</p><button id="confirmReset" class="primary-action">Sí, borrar movimientos</button>`);$('#modalBody').addEventListener('click',e=>{if(e.target.id==='confirmReset'){sales=[];pending=[];expenses=[];nextOrder=1;save();closeModal();updateHeader();showToast('Movimientos eliminados')}});
$('#priceList').addEventListener('change',e=>{if(!e.target.matches('[data-manual-index]'))return;const i=Number(e.target.dataset.manualIndex);products[i].manualPrice=e.target.checked;if(!e.target.checked&&products[i].price<=0)products[i].price=1;save();renderSettings();renderProducts();showToast(e.target.checked?'Precio manual activado':'Precio fijo activado')});$('#priceList').addEventListener('click',e=>{const edit=e.target.closest('[data-product-edit]');if(edit){openEditProductModal(Number(edit.dataset.productEdit));return}const b=e.target.closest('[data-product-remove]');if(b)removeProductSetting(Number(b.dataset.productRemove))});$('#addProductSetting').onclick=openNewProductModal;$('#addExpenseCategory').onclick=openExpenseCategoryModal;$('#expenseCategoryList').addEventListener('click',e=>{const b=e.target.closest('[data-expense-category-remove]');if(b)removeExpenseCategory(Number(b.dataset.expenseCategoryRemove))});
$('#productGrid').addEventListener('click',e=>{const b=e.target.closest('[data-product-extra]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();openBurgerExtras(Number(b.dataset.productExtra))},true);
$('#addExtraSetting').onclick=openExtraModal;$('#extraList').addEventListener('change',e=>{if(!e.target.matches('[data-extra-price]'))return;const i=Number(e.target.dataset.extraPrice);extras[i].price=Math.max(0,Number(e.target.value));save();showToast('Precio del extra actualizado')});$('#extraList').addEventListener('click',e=>{const b=e.target.closest('[data-extra-remove]');if(b)removeExtra(Number(b.dataset.extraRemove))});
$('#exportData').onclick=()=>{const blob=new Blob([JSON.stringify({version:4,exportedAt:new Date().toISOString(),products,stock,sales,pending,expenses,expenseCategories,extras,nextOrder},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`malefica-backup-${today()}.json`;a.click();URL.revokeObjectURL(a.href)};$('#importData').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());products=d.products||products;stock=d.stock||stock;sales=d.sales||sales;pending=d.pending||pending;expenses=d.expenses||expenses;expenseCategories=d.expenseCategories||expenseCategories;extras=d.extras||extras;nextOrder=Number(d.nextOrder||nextOrder);save();location.reload()}catch{showToast('No se pudo importar el archivo')}};
const applyTicketTheme=light=>{$('.ticket-panel').classList.toggle('ticket-light',light);$('#ticketThemeToggle').checked=light;localStorage.setItem('master_ticket_theme',light?'light':'dark')};
$('#salesHistory').addEventListener('click',e=>{const remove=e.target.closest('[data-sale-remove]');if(remove)return removeSale(Number(remove.dataset.saleRemove));const toggle=e.target.closest('[data-sale-toggle]');if(toggle){const id=Number(toggle.dataset.saleToggle);openSaleId=openSaleId===id?null:id;renderSales()}});
normalizeStock();renderCategories();renderProducts();renderCart();updateHeader();$('#orderNumber').textContent='#'+nextOrder;populatePeriodSelects();const periodNow=new Date();$('#expenseMonth').value=String(periodNow.getMonth()+1);$('#expenseYear').value=String(periodNow.getFullYear());$('#salesDate').value=today();$('#salesFrom').value=today();$('#salesTo').value=today();$('#expenseDate').value=today();renderExpenseCategoryOptions();Array.from(document.querySelectorAll('#salesFrom,#salesTo')).forEach(el=>el.addEventListener('change',()=>{salesQuickFilter='';renderSales()}));$('#salesCompare').addEventListener('change',renderSales);const setSalesQuickRange=(filter,from,to)=>{salesQuickFilter=filter;$('#salesFrom').value=from;$('#salesTo').value=to;renderSales()};$('#salesToday').addEventListener('click',()=>setSalesQuickRange('today',today(),today()));$('#salesWeek').addEventListener('click',()=>setSalesQuickRange('week',weekStart(today()),today()));$('#salesMonthQuick').addEventListener('click',()=>setSalesQuickRange('month',today().slice(0,7)+'-01',today()));$$('#expenseFrom,#expenseTo').forEach(el=>el.addEventListener('change',renderExpenses));$$('#expenseMonth,#expenseYear').forEach(el=>el.addEventListener('change',()=>{$('#expenseFrom').value='';$('#expenseTo').value='';renderExpenses()}));applyTicketTheme(localStorage.getItem('master_ticket_theme')==='light');$('#ticketThemeToggle').addEventListener('change',e=>applyTicketTheme(e.target.checked));

// Structured actions for browsers and assistants that support WebMCP.
if(document.modelContext?.registerTool){
  const webTools=new AbortController();
  const register=tool=>Promise.resolve(document.modelContext.registerTool(tool,{signal:webTools.signal})).catch(()=>{});
  register({name:'list_menu_products',title:'List menu products',description:'List the products currently available in the Maléfica Burger menu, with price and stock.',inputSchema:{type:'object',properties:{category:{type:'string'}},additionalProperties:false},annotations:{readOnlyHint:true,untrustedContentHint:false},execute:({category}={})=>products.filter(p=>!category||p.cat===category).map(p=>({name:p.name,category:p.cat,price:p.price,stock:stock.find(s=>s.name===p.name)?.qty??null}))});
  register({name:'add_item_to_ticket',title:'Add item to ticket',description:'Add a menu product with a fixed price to the current visible ticket.',inputSchema:{type:'object',properties:{name:{type:'string'},quantity:{type:'integer',minimum:1,maximum:50}},required:['name'],additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:false},execute:({name,quantity=1})=>{const index=products.findIndex(p=>p.name.toLowerCase()===String(name).toLowerCase());if(index<0)throw new Error('Product not found');if(products[index].price<=0)throw new Error('This product needs a price before it can be added');for(let i=0;i<quantity;i++)addProduct(index);return {added:products[index].name,quantity,ticketTotal:cartTotal()}}});
  register({name:'complete_current_order',title:'Complete current order',description:'Register the current visible ticket as a new order after customer and payment fields have been set in the interface.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:false},execute:()=>{if(!cart.length)throw new Error('The ticket is empty');const orderNo=nextOrder;registerOrder();return {orderNumber:orderNo,status:'registered'}}});
}
/* Collapsible settings panels */
function setupSettingsCollapsibles(){
  const cards=Array.from(document.querySelectorAll('#view-settings .settings-grid > .content-card'));
  cards.forEach(card=>{
    if(card.dataset.collapsibleReady)return;
    const heading=card.querySelector('h3');
    if(!heading)return;
    card.dataset.collapsibleReady='true';
    card.classList.add('settings-collapsible','is-collapsed');
    const toggle=document.createElement('button');
    toggle.type='button';
    toggle.className='settings-collapse-toggle';
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-label','Expandir sección');
    toggle.innerHTML='<span>Mostrar</span><i aria-hidden="true"></i>';
    const head=heading.closest('.settings-card-head');
    (head||heading).appendChild(toggle);
    const setCollapsed=collapsed=>{
      card.classList.toggle('is-collapsed',collapsed);
      toggle.setAttribute('aria-expanded',String(!collapsed));
      toggle.setAttribute('aria-label',collapsed?'Expandir sección':'Comprimir sección');
      toggle.querySelector('span').textContent=collapsed?'Mostrar':'Ocultar';
    };
    toggle.addEventListener('click',event=>{event.stopPropagation();setCollapsed(!card.classList.contains('is-collapsed'))});
    if(head)head.addEventListener('click',event=>{
      if(event.target.closest('button,input,select,label'))return;
      setCollapsed(!card.classList.contains('is-collapsed'));
    });
    else heading.addEventListener('click',()=>setCollapsed(!card.classList.contains('is-collapsed')));
  });
}
setupSettingsCollapsibles();
