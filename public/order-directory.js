window.createOrderDirectory = function(deps) {
 const {getOrders,getGardens,formatDate,formatNumber,money,total,paymentLabel,canWrite,openEdit,removeOrder,escape:esc}=deps;
 const $=id=>document.getElementById(id);
 let page=1,filtered=[],focusSource;
 const dialog=$('orderDetailsDialog');
 const filters=$('orderFilters');
 const mobile=matchMedia('(max-width:767px)');
 function syncFilters(){filters.open=!mobile.matches;}
 syncFilters();
 mobile.addEventListener('change',syncFilters);
 const sourceNames=order=>OrderModel.gardenIds(order).map(id=>getGardens().find(g=>g.id===id)?.name||'').join(' / ');
 const lineSource=item=>[getGardens().find(g=>g.id===item.gardenId)?.name,item.plot||'ไม่ระบุแปลง'].filter(Boolean).join(' · ');
 const icons={view:'eye',edit:'edit',delete:'trash'};
 const names={view:'ดูรายละเอียด',edit:'แก้ไข',delete:'ลบออร์เดอร์'};
 function actionButtons(order) {
  return '<div class="order-row-actions">'+Object.entries(names).map(([action,label])=>'<button type="button" data-order-action="'+action+'" data-id="'+esc(order.id)+'" title="'+label+'" aria-label="'+label+'" '+(action!=='view'&&!canWrite()?'disabled':'')+'><svg class="shell-icon" aria-hidden="true"><use href="#shell-'+icons[action]+'"></use></svg></button>').join('')+'</div>';
 }
 function prices(order){
  return order.orderItems?OrderModel.lines(order).map(item=>[lineSource(item),item.productName,item.group].filter(Boolean).join(' · ')+' '+money(item.pricePerKg)).join(' / '):order.pricePerKg===null||order.pricePerKg===undefined?'—':money(order.pricePerKg);
 }
 function render(rows,resetPage=false){
  filtered=rows;
  if(resetPage)page=1;
  const size=Number($('orderPageSize').value);
  const result=OrderModel.paginate(rows,page,size);
  page=result.page;
  const gardens=new Map(getGardens().map(garden=>[garden.id,garden.name]));
  $('orderCount').textContent=formatNumber(rows.length)+' รายการ';
  $('orderTableRows').innerHTML=result.rows.map(order=>'<tr><td>'+esc(formatDate(order.date))+'</td><td><strong>'+esc(order.name)+'</strong></td><td>'+esc(sourceNames(order))+'</td><td class="numeric">'+formatNumber(order.weight)+'</td><td class="numeric">'+esc(prices(order))+'</td><td class="numeric">'+(total(order)===null?'—':money(total(order)))+'</td><td>'+actionButtons(order)+'</td></tr>').join('');
  $('orderMobileRows').innerHTML=result.rows.map(order=>'<article class="order-directory-card"><div class="topline"><h3>'+esc(order.name)+'</h3><span>'+esc(formatDate(order.date))+'</span></div><p class="muted">'+esc(sourceNames(order))+'</p><div class="order-card-total"><strong>'+formatNumber(order.weight)+' กก.</strong><strong>'+(total(order)===null?'—':money(total(order)))+'</strong></div><details class="order-card-more"><summary aria-label="ตัวเลือกออร์เดอร์ '+esc(order.name)+'">เพิ่มเติม</summary>'+actionButtons(order)+'</details></article>').join('');
  $('orderEmpty').hidden=rows.length>0;
  $('orderTableWrap').hidden=rows.length===0;
  $('orderPagination').hidden=rows.length===0;
  const hasOrders=getOrders().length>0;
  $('orderEmptyTitle').textContent=hasOrders?'ไม่พบรายการที่ตรงกับการค้นหา':'ยังไม่มีรายการออร์เดอร์';
  $('orderEmptyText').hidden=hasOrders;
  $('orderEmptyAdd').hidden=hasOrders;
  $('orderEmptyReset').hidden=!hasOrders;
  $('orderPageRange').textContent='แสดง '+(rows.length?(page-1)*size+1:0)+'–'+Math.min(page*size,rows.length)+' จาก '+rows.length+' รายการ';
  $('orderPrevPage').disabled=page===1;
  $('orderNextPage').disabled=page===result.pages;
  $('orderPageLabel').textContent=page+' / '+result.pages;
  for(const button of [$('addDelivery'),$('orderEmptyAdd')])button.disabled=!canWrite();
 }
 function showDetails(order){
  const channel={facebook:'Facebook',phone:'โทรศัพท์',walkin:'Walk in'};
  const fields=[['วันที่',formatDate(order.date)],['ลูกค้า',order.name],['สวน',sourceNames(order)],['ช่องทางที่ติดต่อเข้ามา',channel[order.contactChannel]||'—'],['รายละเอียดลูกค้า',order.contactDetail||'—']];
  fields.push(['รายการสินค้า',order.orderItems?OrderModel.lines(order).map(item=>[lineSource(item),item.productName,item.group].filter(Boolean).join(' · ')+' '+formatNumber(item.weight)+' กก. × '+money(item.pricePerKg)).join('\n'):formatNumber(order.weight)+' กก. (ไม่แยกเบอร์)']);
  fields.push(['ราคาต่อกิโลกรัม',prices(order)],['ยอดขายสุทธิ',total(order)===null?'—':money(total(order))],['ส่วนลด',money(order.discount||0)],['รับชำระแล้ว',money(order.paidAmount||0)],['การชำระเงิน',paymentLabel(order)],['วิธีส่งสินค้า',order.shippingMethod||'—'],['รีวิว / หมายเหตุ',order.notes||'—']);
  $('orderDetailsBody').innerHTML='<dl>'+fields.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
  dialog.showModal();
 }
 $('customers').addEventListener('click',event=>{
  const button=event.target.closest('[data-order-action]');
  if(!button)return;
  const order=getOrders().find(order=>order.id===button.dataset.id);
  if(!order)return;
  focusSource=button;
  if(button.dataset.orderAction==='view')showDetails(order);
  else if(canWrite()){
   if(button.dataset.orderAction==='edit')openEdit(order);
   if(button.dataset.orderAction==='delete'&&confirm('ยืนยันลบออร์เดอร์ของ '+order.name+'?'))removeOrder(order.id);
  }
 });
 dialog.addEventListener('close',()=>{if(focusSource?.isConnected)focusSource.focus();});
 $('orderPageSize').onchange=()=>render(filtered,true);
 $('orderPrevPage').onclick=()=>{page--;render(filtered);};
 $('orderNextPage').onclick=()=>{page++;render(filtered);};
 for(const tab of document.querySelectorAll('[data-order-tab]')){
  tab.onclick=()=>{
   for(const button of document.querySelectorAll('[data-order-tab]')){
    const active=button===tab;
    button.setAttribute('aria-selected',String(active));
    button.tabIndex=active?0:-1;
    $(button.getAttribute('aria-controls')).hidden=!active;
   }
  };
  tab.addEventListener('keydown',event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();
   const tabs=[...document.querySelectorAll('[data-order-tab]')];
   const index=tabs.indexOf(tab);
   const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];
   next.click();next.focus();
  });
 }
 $('closeOrderFilters').onclick=()=>{filters.open=false;filters.querySelector('summary').focus();};
 return {render};
};
