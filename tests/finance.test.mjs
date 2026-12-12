import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const ctx={window:{}};
for(const file of ['order-model-v2.js','finance-model.js'])runInNewContext(readFileSync('public/'+file,'utf8'),ctx);
const M=ctx.window.FinanceModel,O=ctx.window.OrderModel;
ctx.OrderModel=O;
const html=readFileSync('public/index.html','utf8');
for(const name of ['deliveryTotal','deliveryDue'])runInNewContext(html.split('\n').find(line=>line.startsWith('function '+name+'(')),ctx);
const total=ctx.deliveryTotal,due=ctx.deliveryDue;
const json=x=>JSON.parse(JSON.stringify(x));
const gardens=[{id:'a',name:'สวน A'},{id:'b',name:'สวน B'}];
const order=(id,fields={})=>({id,date:'2026-12-12',name:'ลูกค้า '+id,gardenId:'a',weight:10,pricePerKg:100,discount:100,paidAmount:300,...fields});
const orders=[order('partial'),order('paid',{paidAmount:900}),order('unpaid',{paidAmount:0}),order('unknown',{pricePerKg:null,discount:0,paidAmount:0}),order('outside',{date:'2026-11-30'})];
const expenses=[{id:'e1',gardenId:'a',date:'2026-12-12',category:'agri',item:'ปุ๋ย',amount:250},{id:'e2',gardenId:'b',date:'2026-12-31',category:'labor',item:'ค่าแรง',amount:150},{id:'old',gardenId:'a',date:'2026-11-30',category:'agri',item:'เก่า',amount:999}];
test('accounting totals reuse existing net sale/debt formulas and never double count activity inputs',()=>{
 const rows=M.rows(orders,expenses,['2026-12-01','2026-12-31'],'',O);
 assert.deepEqual(json(M.summary(rows,total,due)),{revenue:2700,cost:400,profit:2300,paid:1200,due:1500,dueCount:2,unknown:1});
 assert.equal(rows.sales.length,4);assert.equal(rows.expenses.length,2);
 const one=M.summary(M.rows(orders,expenses,['2026-12-01','2026-12-31'],'a',O),total,due);
 assert.equal(one.cost,250);assert.equal(one.revenue,2700);
});
test('calendar ranges handle Monday weeks, leap years, previous months/years and equal custom periods',()=>{
 assert.deepEqual(json(M.bounds('week','2027-01-01')),['2026-12-28','2027-01-03']);
 assert.deepEqual(json(M.bounds('month','2024-02-12')),['2024-02-01','2024-02-29']);
 assert.deepEqual(json(M.move('month',['2027-01-01','2027-01-31'],-1)),['2026-12-01','2026-12-31']);
 assert.deepEqual(json(M.move('year',['2024-01-01','2024-12-31'],-1)),['2023-01-01','2023-12-31']);
 assert.deepEqual(json(M.move('custom',['2026-12-10','2026-12-12'],-1)),['2026-12-07','2026-12-09']);
 for(const range of [['2026-12-20','2026-12-01'],['2026-02-30','2026-03-01'],['','']])assert.equal(M.bounds('custom','',...range),null);
});
test('chart buckets partition every day including month end and preserve totals at every granularity',()=>{
 const ranges=[['month',['2026-12-01','2026-12-31']],['week',['2026-12-07','2026-12-13']],['year',['2026-01-01','2026-12-31']],['custom',['2026-11-01','2026-12-31']],['custom',['2026-01-05','2026-12-15']]];
 for(const [mode,range] of ranges){
  const data=M.rows(orders,expenses,range,'',O),buckets=M.buckets(mode,range,data,total),s=M.summary(data,total,due);
  assert.equal(buckets[0].start,range[0]);assert.equal(buckets.at(-1).end,range[1]);
  for(let i=1;i<buckets.length;i++)assert.equal(M.shift(buckets[i-1].end,1),buckets[i].start);
  assert.equal(buckets.reduce((s,r)=>s+r.revenue,0),s.revenue);assert.equal(buckets.reduce((s,r)=>s+r.cost,0),s.cost);
 }
});
test('local filters separate paid partial unpaid and unpriced orders without changing source data',()=>{
 const before=JSON.stringify(orders),filtered=(payment='',pricing='',search='')=>M.salesFilter(orders,search,payment,pricing,total,due);
 assert.equal(filtered('due').length,3);assert.equal(filtered('partial').length,2);assert.equal(filtered('paid').length,1);
 assert.equal(filtered('','unknown').length,1);assert.equal(filtered('due','unknown').length,0);
 assert.equal(filtered('','priced','partial').length,1);assert.equal(JSON.stringify(orders),before);
 assert.equal(M.expensesFilter(expenses,'ปุ๋ย','agri').length,1);assert.equal(M.expensesFilter(expenses,'ปุ๋ย','labor').length,0);
});
test('mixed-garden accounting sums exactly to all-garden net totals and preserves unknown prices',()=>{
 const mixed=order('mixed',{weight:5,pricePerKg:100,discount:50,paidAmount:200,orderItems:[{gardenId:'a',group:'เบอร์ช่อ',plot:'แปลง 1',weight:2,pricePerKg:100},{gardenId:'b',group:'เบอร์รอง',plot:'แปลง 2',weight:3,pricePerKg:100}]});
 const range=['2026-12-01','2026-12-31'];
 const all=M.summary(M.rows([mixed,...orders],expenses,range,'',O),total,due);
 const split=gardens.map(g=>M.summary(M.rows([mixed,...orders],expenses,range,g.id,O),total,due));
 for(const key of ['revenue','cost','profit','paid','due'])assert.ok(Math.abs(split.reduce((s,r)=>s+r[key],0)-all[key])<0.000001,key);
 assert.equal(all.unknown,1);
});
test('expense donut keeps at most five categories and preserves every expense once',()=>{
 const names={a:'A',b:'B',c:'C',d:'D',e:'E',f:'F'};
 const rows=Object.keys(names).map((category,i)=>({category,amount:i+1}));
 const cats=M.categories(rows,names);assert.equal(cats.length,5);assert.equal(cats.at(-1).name,'อื่น ๆ');assert.equal(cats.reduce((s,r)=>s+r.value,0),21);
 assert.equal(M.categories([],names).length,0);
});
test('empty and previous-zero comparisons return finite values, recent transactions sort across types',()=>{
 assert.deepEqual(json(M.summary({sales:[],expenses:[]},total,due)),{revenue:0,cost:0,profit:0,paid:0,due:0,dueCount:0,unknown:0});
 assert.equal(M.change(500,0),null);assert.equal(M.change(0,0),null);assert.equal(M.change(200,100),100);
 const rows=M.transactions({sales:orders,expenses},total);assert.equal(rows.length,8);assert.equal(rows[0].date,'2026-12-31');assert.equal(rows.find(r=>r.id==='unknown').amount,null);
 assert.equal(O.paginate(rows,99,10).page,1);
});
test('comparison calculations still match the accounting totals with all gardens included',()=>{
 const context={gardens,deliveries:orders,expenses,OrderModel:O,deliveryTotal:total};
 runInNewContext(html.split('\n').find(line=>line.startsWith('function comparisonRows(')),context);
 const compared=context.comparisonRows('2026-12-01','2026-12-31');
 assert.equal(compared.reduce((s,r)=>s+r.revenue,0),2700);assert.equal(compared.reduce((s,r)=>s+r.cost,0),400);
 assert.equal(compared.reduce((s,r)=>s+r.unknown,0),1);
});

function controllerFixture(){
 const elements=new Map(),tabs=[];
 const element=id=>{
  if(!elements.has(id))elements.set(id,{id,value:'',hidden:false,options:[],dataset:{},attributes:{},innerHTML:'',textContent:'',
   classList:{toggle(){}},add(option){this.options.push(option);},addEventListener(name,callback){this[name]=callback;},
   setAttribute(key,value){this.attributes[key]=value;},getAttribute(key){return this.attributes[key];},querySelectorAll(){return [];},focus(){this.focused=true;}});
  return elements.get(id);
 };
 for(const key of ['overview','farm-comparison','expenses','sales-payments']){
  const button=element('finance-tab-'+key);button.dataset.financeTab=key;button.attributes['aria-controls']='finance-'+key;tabs.push(button);
 }
 element('financePeriod').value='month';
 const state={healthy:true,readState:'loading',canWrite:false,csv:null,comparison:null};
 const deps={today:()=> '2026-12-12',getData:()=>({orders,expenses,gardens}),range:()=>['2026-12-01','2026-12-31'],
  categories:{agri:'วัสดุการเกษตร',labor:'ค่าแรง'},syncMonths(){},formatDate:String,formatNumber:String,money:value=>'฿'+value,
  total,due,escape:String,gardenName:id=>id,normalizeCustomer:name=>name,chart(){},paymentLabel:()=>'',
  healthy:()=>state.healthy,readState:()=>state.readState,canWrite:()=>state.canWrite,comparison:(...range)=>state.comparison=range,
  retry(){},goCustomers(){},csv:(filename,rows)=>state.csv={filename,rows}};
 const controllerCtx={window:{FinanceModel:M},OrderModel:O,document:{getElementById:element,querySelectorAll:selector=>selector==='[data-finance-tab]'?tabs:[]},Option:function(label,value){this.label=label;this.value=value;}};
 runInNewContext(readFileSync('public/finance-dashboard.js','utf8'),controllerCtx);
 return {controller:controllerCtx.window.createFinanceDashboard(deps),state,element,tabs};
}
test('dashboard shows one tab, retains global filters, supports keyboard navigation and debt shortcut',()=>{
 const {controller,state,element,tabs}=controllerFixture();element('financeGarden').value='a';
 controller.setTab('overview');assert.equal(element('finance-overview').hidden,false);
 controller.setTab('farm-comparison');assert.equal(element('finance-overview').hidden,true);assert.equal(element('finance-farm-comparison').hidden,false);
 assert.deepEqual([...state.comparison],['2026-12-01','2026-12-31']);assert.equal(element('financeGarden').value,'a');
 tabs[1].onkeydown({key:'ArrowRight',preventDefault(){}});assert.ok(tabs[2].focused);assert.equal(tabs[2].attributes['aria-selected'],'true');
 element('financeDueCard').onclick();assert.equal(element('financePaymentStatus').value,'due');assert.equal(element('finance-sales-payments').hidden,false);
 assert.equal(element('addExpense').disabled,true);
});
test('loading and unreadable data remain distinct from empty data, exports use local tab filters',()=>{
 const {controller,state,element}=controllerFixture();
 state.healthy=false;controller.render();assert.equal(element('financeBody').hidden,true);assert.equal(element('financeSkeleton').hidden,false);assert.equal(element('financeRetry').hidden,true);
 state.readState='error';controller.render();assert.equal(element('financeSkeleton').hidden,true);assert.equal(element('financeRetry').hidden,false);assert.match(element('financeReadMessage').textContent,/ไม่สามารถอ่าน/);
 state.healthy=true;controller.render();assert.equal(element('financeBody').hidden,false);
 element('financeExpenseSearch').value='ปุ๋ย';element('exportExpenseCsv').onclick();assert.equal(state.csv.rows.length,2);assert.equal(state.csv.rows[1][4],'ปุ๋ย');assert.equal(state.csv.rows[1][8],250);
 element('financePaymentStatus').value='due';element('financeSalesCsv').onclick();assert.equal(state.csv.rows.length,3);assert.equal(state.csv.rows.some(row=>row[0]==='unknown'),false);
});
