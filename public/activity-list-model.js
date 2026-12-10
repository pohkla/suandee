window.ActivityListModel = {
  bangkokToday(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
    return ['year','month','day'].map(type=>parts.find(part=>part.type===type).value).join('-');
  },
  summary(records, gardenId, today) {
    const scoped=records.filter(record=>!gardenId||record.gardenId===gardenId);
    const harvests=scoped.filter(record=>record.type==='harvest'&&record.date<=today).sort((a,b)=>b.date.localeCompare(a.date));
    return {today:scoped.filter(record=>record.date===today).length,month:scoped.filter(record=>record.date.startsWith(today.slice(0,7))).length,harvest:harvests[0]||null};
  },
  query(records, gardens, filters, describe, types) {
    const names=new Map(gardens.map(garden=>[garden.id,garden.name]));
    const query=filters.search.trim().normalize('NFC').toLocaleLowerCase('th');
    const filtered=records.filter(record=>
      (!filters.garden||record.gardenId===filters.garden)&&
      (!filters.type||record.type===filters.type)&&
      (!filters.start||record.date>=filters.start)&&
      (!filters.end||record.date<=filters.end)&&
      (!query||[names.get(record.gardenId),record.plot,record.notes,types[record.type]?.name,describe(record)].join(' ').normalize('NFC').toLocaleLowerCase('th').includes(query))
    );
    filtered.sort((a,b)=>{
      const order=filters.sort==='garden'?(names.get(a.gardenId)||'').localeCompare(names.get(b.gardenId)||'','th'):b.date.localeCompare(a.date);
      return order||String(b.created||'').localeCompare(String(a.created||''))||a.id.localeCompare(b.id);
    });
    const pages=Math.max(1,Math.ceil(filtered.length/filters.size));
    const page=Math.min(Math.max(1,filters.page),pages);
    return {total:filtered.length,pages,page,rows:filtered.slice((page-1)*filters.size,page*filters.size)};
  }
};
