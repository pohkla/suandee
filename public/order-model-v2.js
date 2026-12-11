window.OrderModel = {
  dateBounds(period, today, start = '', end = '') {
    const [year, month] = today.split('-').map(Number);
    const iso = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
    if (period === 'today') return [today,today];
    if (period === 'week') {
      const first = new Date(year,month-1,Number(today.slice(-2)),12);
      first.setDate(first.getDate()-(first.getDay()+6)%7);
      const last = new Date(first);
      last.setDate(last.getDate()+6);
      return [iso(first),iso(last)];
    }
    if (period === 'month') return [iso(new Date(year,month-1,1,12)),iso(new Date(year,month,0,12))];
    if (period === 'previousMonth') return [iso(new Date(year,month-2,1,12)),iso(new Date(year,month-1,0,12))];
    if (period === 'year') return [year+'-01-01',year+'-12-31'];
    return period === 'custom' ? [start,end] : ['',''];
  },
  filter(orders, filters, normalizeName = name => name) {
    const search = filters.search.trim().normalize('NFC').toLocaleLowerCase('th');
    return orders.filter(order => (!filters.start || order.date >= filters.start) &&
      (!filters.end || order.date <= filters.end) && (!filters.garden || order.gardenId === filters.garden) &&
      (!filters.customer || normalizeName(order.name) === filters.customer) &&
      (!search || order.name.normalize('NFC').toLocaleLowerCase('th').includes(search)))
      .sort((a,b) => b.date.localeCompare(a.date) || String(b.created||'').localeCompare(String(a.created||'')) || a.id.localeCompare(b.id));
  },
  paginate(rows, page, size) {
    const pages = Math.max(1,Math.ceil(rows.length/size));
    const current = Math.max(1,Math.min(page,pages));
    return {page:current,pages,total:rows.length,rows:rows.slice((current-1)*size,current*size)};
  },
  validItems(items) {
    return Array.isArray(items) && items.length > 0 && items.every(item => item && typeof item === 'object') &&
      items.every(item => item && ['เบอร์ช่อ', 'เบอร์รอง', 'คัดพิเศษ', 'เกรดปกติ'].includes(item.group) &&
        (item.productName === undefined || (typeof item.productName === 'string' && item.productName.length <= 120)) &&
        Number.isFinite(item.weight) && item.weight > 0 &&
        Number.isFinite(item.pricePerKg) && item.pricePerKg >= 0);
  },
  totals(items) {
    const weight = items.reduce((sum, item) => sum + item.weight, 0);
    const gross = items.reduce((sum, item) => sum + item.weight * item.pricePerKg, 0);
    return { weight, gross, pricePerKg: weight ? gross / weight : null };
  },
  validExtras(order) {
    if (order.contactChannel !== undefined && !['', 'facebook', 'phone', 'walkin'].includes(order.contactChannel)) return false;
    for (const [key, limit] of [['contactDetail', 200], ['shippingMethod', 200], ['notes', 2000]]) {
      if (order[key] !== undefined && (typeof order[key] !== 'string' || order[key].length > limit)) return false;
    }
    if (order.orderItems === undefined) return true;
    if (!this.validItems(order.orderItems)) return false;
    const totals = this.totals(order.orderItems);
    return Math.abs(order.weight - totals.weight) < 0.000001 &&
      typeof order.pricePerKg === 'number' && Math.abs(order.pricePerKg - totals.pricePerKg) < 0.000001;
  }
};
