window.FinanceModel = (() => {
  const iso = date => date.toISOString().slice(0,10);
  const date = value => new Date(value+'T12:00:00Z');
  const shift = (value,days) => {const d=date(value);d.setUTCDate(d.getUTCDate()+days);return iso(d);};
  const days = (start,end) => Math.round((date(end)-date(start))/86400000)+1;
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value||'') && Number.isFinite(date(value).getTime()) && iso(date(value))===value;
  function bounds(mode,anchor,start='',end='') {
    if(mode==='custom')return validDate(start)&&validDate(end)&&start<=end?[start,end]:null;
    if(!validDate(anchor))return null;
    const d=date(anchor),y=d.getUTCFullYear(),m=d.getUTCMonth();
    if(mode==='week'){const first=shift(anchor,-((d.getUTCDay()+6)%7));return [first,shift(first,6)];}
    if(mode==='year')return [y+'-01-01',y+'-12-31'];
    return [iso(new Date(Date.UTC(y,m,1,12))),iso(new Date(Date.UTC(y,m+1,0,12)))];
  }
  function move(mode,range,step) {
    const [start,end]=range,d=date(start);
    if(mode==='week'||mode==='custom'){const offset=step*days(start,end);return [shift(start,offset),shift(end,offset)];}
    if(mode==='year')d.setUTCFullYear(d.getUTCFullYear()+step);
    else d.setUTCMonth(d.getUTCMonth()+step,1);
    return bounds(mode,iso(d));
  }
  function rows(orders,expenses,range,gardenId,orderModel) {
    const [start,end]=range,inRange=r=>r.date>=start&&r.date<=end;
    return {sales:orders.filter(inRange).map(r=>orderModel.forGarden(r,gardenId)).filter(Boolean),
      expenses:expenses.filter(r=>inRange(r)&&(!gardenId||r.gardenId===gardenId))};
  }
  function summary(data,total,due) {
    const priced=data.sales.filter(r=>total(r)!==null);
    const revenue=priced.reduce((s,r)=>s+total(r),0),cost=data.expenses.reduce((s,r)=>s+r.amount,0);
    return {revenue,cost,profit:revenue-cost,paid:priced.reduce((s,r)=>s+(r.paidAmount||0),0),
      due:priced.reduce((s,r)=>s+(due(r)||0),0),dueCount:priced.filter(r=>(due(r)||0)>0.000001).length,
      unknown:data.sales.length-priced.length};
  }
  function status(order,total,due) {
    if(total(order)===null)return 'unknown';
    if(due(order)<=0.000001)return 'paid';
    return (order.paidAmount||0)>0?'partial':'unpaid';
  }
  function expensesFilter(rows,search,category) {
    const q=search.trim().normalize('NFC').toLocaleLowerCase('th');
    return rows.filter(r=>(!category||r.category===category)&&(!q||[r.item,r.notes||''].join(' ').normalize('NFC').toLocaleLowerCase('th').includes(q))).sort(sort);
  }
  function salesFilter(rows,search,payment,pricing,total,due) {
    const q=search.trim().normalize('NFC').toLocaleLowerCase('th');
    return rows.filter(r=>{
      const state=status(r,total,due);
      return (!q||r.name.normalize('NFC').toLocaleLowerCase('th').includes(q))&&
        (!payment||(payment==='due'?state==='partial'||state==='unpaid':state===payment))&&
        (!pricing||(pricing==='unknown'?state==='unknown':state!=='unknown'));
    }).sort(sort);
  }
  function sort(a,b){return b.date.localeCompare(a.date)||String(b.created||'').localeCompare(String(a.created||''))||String(a.id).localeCompare(String(b.id));}
  function categories(expenses,names) {
    const all=Object.entries(names).map(([id,name])=>({id,name,value:expenses.filter(r=>r.category===id).reduce((s,r)=>s+r.amount,0)})).filter(r=>r.value>0).sort((a,b)=>b.value-a.value);
    if(all.length<=5)return all;
    return [...all.slice(0,4),{id:'remaining',name:'อื่น ๆ',value:all.slice(4).reduce((s,r)=>s+r.value,0)}];
  }
  function buckets(mode,range,data,total) {
    const [start,end]=range,length=days(start,end),result=[];
    const unit=mode==='year'||(mode==='custom'&&length>90)?'month':mode==='week'||(mode==='custom'&&length<=14)?'day':'week';
    for(let first=start;first<=end;){
      const d=date(first);
      const last=unit==='month'?iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0,12))):shift(first,unit==='day'?0:6);
      const until=last>end?end:last;
      result.push({start:first,end:until,revenue:data.sales.filter(r=>r.date>=first&&r.date<=until&&total(r)!==null).reduce((s,r)=>s+total(r),0),cost:data.expenses.filter(r=>r.date>=first&&r.date<=until).reduce((s,r)=>s+r.amount,0)});
      first=shift(until,1);
    }
    return result;
  }
  function transactions(data,total) {
    return [...data.sales.map(r=>({...r,kind:'sale',description:r.name,amount:total(r)})),
      ...data.expenses.map(r=>({...r,kind:'expense',description:r.item}))].sort(sort);
  }
  const change=(current,previous)=>previous===0?null:(current-previous)/Math.abs(previous)*100;
  return {bounds,move,rows,summary,status,expensesFilter,salesFilter,categories,buckets,transactions,change,days,shift};
})();
