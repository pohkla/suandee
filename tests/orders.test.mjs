import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const context={window:{},Number,Set,Date};
runInNewContext(readFileSync('public/order-model-v2.js','utf8'),context);
const OrderModel=context.window.OrderModel;
const html=readFileSync('public/index.html','utf8');
for(const name of ['validDelivery','deliveryTotal','deliveryDue']){
 const line=html.split('\n').find(line=>line.startsWith('function '+name+'('));
 runInNewContext(line,context);
}
context.OrderModel=OrderModel;
context.gardens=[{id:'garden-1'}];
context.localISO=date=>date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
const legacy={id:'order-1',date:'2026-12-11',gardenId:'garden-1',name:'ลูกค้า',weight:3,pricePerKg:50,discount:0,paidAmount:0};
const items=[{group:'เบอร์ช่อ',weight:2,pricePerKg:100},{group:'เบอร์รอง',weight:3,pricePerKg:60}];
const totals=OrderModel.totals(items);
const order={...legacy,weight:totals.weight,pricePerKg:totals.pricePerKg,orderItems:items};
test('legacy deliveries keep original total and missing-price behavior',()=>{
 assert.ok(context.validDelivery(legacy));
 assert.equal(context.deliveryTotal(legacy),150);
 assert.ok(context.validDelivery({...legacy,pricePerKg:null}));
 assert.equal(context.deliveryTotal({...legacy,pricePerKg:null}),null);
});
test('grade totals preserve revenue and receivables after JSON roundtrip',()=>{
 const restored=JSON.parse(JSON.stringify({...order,discount:20,paidAmount:100}));
 assert.ok(context.validDelivery(restored));
 assert.equal(restored.weight,5);
 assert.equal(context.deliveryTotal(restored),360);
 assert.equal(context.deliveryDue(restored),260);
 assert.equal(restored.weight*restored.pricePerKg,380);
});
test('orders reject invalid grade lines and mismatched aggregated data',()=>{
 for(const data of [[],[null],[{...items[0],weight:-1}],[{...items[0],pricePerKg:Infinity}]])assert.equal(OrderModel.validItems(data),false);
 assert.equal(context.validDelivery({...order,weight:99}),false);
 assert.equal(context.validDelivery({...order,pricePerKg:1}),false);
 assert.equal(context.validDelivery({...order,paidAmount:999}),false);
 assert.equal(context.validDelivery({...order,gardenId:'other-workspace'}),false);
});
test('optional order contacts and notes survive and are validated',()=>{
 const data={...order,contactChannel:'facebook',contactDetail:'เพจลูกค้า',shippingMethod:'รับที่สวน',notes:'รีวิว'};
 assert.ok(context.validDelivery(data));
 assert.ok(context.validDelivery(JSON.parse(JSON.stringify(data))));
 assert.equal(context.validDelivery({...data,contactChannel:'invalid'}),false);
 assert.equal(context.validDelivery({...data,notes:'x'.repeat(2001)}),false);
});

test('order date presets cover month/year boundaries and custom ranges',()=>{
 assert.deepEqual([...OrderModel.dateBounds('previousMonth','2026-01-11')],['2025-12-01','2025-12-31']);
 assert.deepEqual([...OrderModel.dateBounds('month','2024-02-11')],['2024-02-01','2024-02-29']);
 assert.deepEqual([...OrderModel.dateBounds('week','2026-12-11')],['2026-12-07','2026-12-13']);
 assert.deepEqual([...OrderModel.dateBounds('year','2026-12-11')],['2026-01-01','2026-12-31']);
 assert.deepEqual([...OrderModel.dateBounds('all','2026-12-11')],['','']);
 assert.deepEqual([...OrderModel.dateBounds('custom','2026-12-11','2026-01-01','2026-02-01')],['2026-01-01','2026-02-01']);
});
test('directory combines search date garden and customer filters without mutating orders',()=>{
 const rows=[{...legacy,id:'b',date:'2026-12-10',name:'สมชาย'},{...order,id:'a',date:'2026-12-11',name:'สมชาย'},{...legacy,id:'c',gardenId:'other',name:'สมหญิง'}];
 const before=JSON.stringify(rows);
 const filters={search:'สม',start:'2026-12-11',end:'2026-12-31',garden:'garden-1',customer:'สมชาย'};
 const filtered=OrderModel.filter(rows,filters);
 assert.equal(filtered.length,1);
 assert.equal(filtered[0].id,'a');
 assert.equal(JSON.stringify(rows),before);
 const all=OrderModel.filter(rows,{...filters,search:'',start:'',end:'',garden:'',customer:''});
 assert.equal(all.length,3);
 assert.equal(OrderModel.paginate(all,2,1).rows.length,1);
 assert.equal(OrderModel.paginate(filtered,9,10).page,1);
});

test('orders support several products and repeated grades with exact totals',()=>{
 const lines=[
  {id:'a',productName:'สละ',group:'เบอร์ช่อ',weight:2,pricePerKg:100},
  {id:'b',productName:'มะม่วง',group:'คัดพิเศษ',weight:3,pricePerKg:80},
  {id:'c',productName:'ลำไย',group:'เกรดปกติ',weight:1,pricePerKg:50},
  {id:'d',productName:'สละอีกแปลง',group:'เบอร์ช่อ',weight:1,pricePerKg:90}
 ];
 assert.ok(OrderModel.validItems(lines));
 const sum=OrderModel.totals(lines);
 assert.equal(sum.weight,7);
 assert.equal(sum.gross,580);
 const saved={...legacy,weight:sum.weight,pricePerKg:sum.pricePerKg,orderItems:lines};
 assert.ok(context.validDelivery(JSON.parse(JSON.stringify(saved))));
 assert.equal(context.deliveryTotal(saved),580);
 assert.equal(OrderModel.validItems([{...lines[0],group:'ไม่รองรับ'}]),false);
 assert.equal(OrderModel.validItems([{...lines[0],productName:'x'.repeat(121)}]),false);
});
