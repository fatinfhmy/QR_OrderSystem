/**
 * QR Restaurant Ordering System - Google Apps Script backend
 * Configure Script Properties:
 * SPREADSHEET_ID, ADMIN_PIN
 * Optional: WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TO
 */
const MENU_HEADERS = ['id','name','description','price','active'];
const ORDER_HEADERS = ['id','createdAt','tableNumber','customerName','notes','itemsJson','total','status'];

function doGet(e) { return handle_(e, 'GET'); }
function doPost(e) { return handle_(e, (e.parameter && e.parameter._method) || 'POST'); }
function doPatch(e) { return handle_(e, 'PATCH'); }

function handle_(e, method) {
  try {
    const path = (e.parameter && e.parameter.path) || '';
    const body = e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};
    if (method === 'GET' && path === '/api/menu') return output_({ok:true, items:getMenu_()});
    if (method === 'POST' && path === '/api/orders') return output_(createOrder_(body));
    if (method === 'GET' && path === '/api/orders') return output_(getOrder_(e.parameter.id));
    if (method === 'GET' && path === '/api/admin/orders') {
      requireAdmin_(e.parameter.pin);
      return output_({ok:true, orders:getOrders_()});
    }
    if (method === 'PATCH' && path === '/api/admin/orders') {
      requireAdmin_(body.pin);
      return output_(updateOrder_(body.orderId, body.status));
    }
    return output_({ok:false,error:'Unsupported endpoint or method'},404);
  } catch (err) {
    return output_({ok:false,error:err.message || 'Unexpected error'},400);
  }
}

function setupSheets() {
  const ss = spreadsheet_();
  let menu = ss.getSheetByName('Menu');
  if (!menu) menu = ss.insertSheet('Menu');
  if (menu.getLastRow() === 0) {
    menu.appendRow(MENU_HEADERS);
    menu.getRange(2,1,4,5).setValues([
      ['M001','Nasi Lemak','Coconut rice, sambal, egg and anchovies',8.50,true],
      ['M002','Chicken Chop','Grilled chicken with black pepper sauce',16.90,true],
      ['M003','Iced Latte','Fresh espresso with chilled milk',9.00,true],
      ['M004','French Fries','Crispy golden fries',6.50,true]
    ]);
  }
  let orders = ss.getSheetByName('Orders');
  if (!orders) orders = ss.insertSheet('Orders');
  if (orders.getLastRow() === 0) orders.appendRow(ORDER_HEADERS);
  return 'Sheets are ready.';
}

function getMenu_() {
  const sheet = spreadsheet_().getSheetByName('Menu');
  if (!sheet || sheet.getLastRow() < 2) return [];
  const rows = sheet.getRange(2,1,sheet.getLastRow()-1,MENU_HEADERS.length).getValues();
  return rows.filter(r => r[0] && String(r[4]).toLowerCase() !== 'false')
    .map(r => ({id:String(r[0]),name:String(r[1]),description:String(r[2] || ''),price:Number(r[3]),active:true}));
}

function createOrder_(body) {
  if (!body || !Array.isArray(body.items) || body.items.length === 0) throw new Error('Your cart is empty.');
  const menu = getMenu_();
  const normalized = body.items.map(item => {
    const found = menu.find(m => m.id === String(item.menuItemId));
    const qty = Math.floor(Number(item.quantity));
    if (!found || !Number.isFinite(qty) || qty < 1 || qty > 50) throw new Error('Invalid menu item or quantity.');
    return {menuItemId:found.id,name:found.name,price:found.price,quantity:qty};
  });
  const total = normalized.reduce((sum,i)=>sum+i.price*i.quantity,0);
  const id = 'ORD-' + Utilities.getUuid().slice(0,8).toUpperCase();
  const order = {
    id, createdAt:new Date().toISOString(), tableNumber:String(body.tableNumber || '1').slice(0,12),
    customerName:String(body.customerName || '').slice(0,80), notes:String(body.notes || '').slice(0,300),
    items:normalized,total:Number(total.toFixed(2)),status:'Received'
  };
  const sheet = spreadsheet_().getSheetByName('Orders');
  sheet.appendRow([order.id,order.createdAt,order.tableNumber,order.customerName,order.notes,JSON.stringify(order.items),order.total,order.status]);
  sendWhatsApp_(order);
  return {ok:true,order};
}

function getOrder_(id) {
  if (!id) throw new Error('Order ID is required.');
  const order = getOrders_().find(o => o.id === id);
  if (!order) throw new Error('Order not found.');
  return {ok:true,order:{id:order.id,createdAt:order.createdAt,tableNumber:order.tableNumber,total:order.total,status:order.status}};
}

function getOrders_() {
  const sheet = spreadsheet_().getSheetByName('Orders');
  if (!sheet || sheet.getLastRow() < 2) return [];
  const rows = sheet.getRange(2,1,sheet.getLastRow()-1,ORDER_HEADERS.length).getValues();
  return rows.reverse().map(r=>({
    id:String(r[0]),createdAt:r[1] instanceof Date?r[1].toISOString():String(r[1]),
    tableNumber:String(r[2]),customerName:String(r[3]||''),notes:String(r[4]||''),
    items:JSON.parse(r[5]||'[]'),total:Number(r[6]),status:String(r[7]||'Received')
  }));
}

function updateOrder_(id,status) {
  const allowed = ['Received','Preparing','Ready','Completed','Cancelled'];
  if (!id || allowed.indexOf(status) === -1) throw new Error('Invalid order ID or status.');
  const sheet = spreadsheet_().getSheetByName('Orders');
  if (!sheet || sheet.getLastRow() < 2) throw new Error('Order not found.');
  const values = sheet.getRange(2,1,sheet.getLastRow()-1,ORDER_HEADERS.length).getValues();
  for (let i=0;i<values.length;i++) {
    if (String(values[i][0]) === String(id)) {
      sheet.getRange(i+2,8).setValue(status);
      return {ok:true,message:'Order updated.',orderId:id,status};
    }
  }
  throw new Error('Order not found.');
}

function requireAdmin_(pin) {
  const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_PIN');
  if (!expected || String(pin) !== expected) throw new Error('Invalid admin PIN.');
}
function spreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Missing SPREADSHEET_ID script property.');
  return SpreadsheetApp.openById(id);
}
function output_(data, status) {
  // Apps Script ContentService does not reliably support custom HTTP status codes.
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function sendWhatsApp_(order) {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('WHATSAPP_TOKEN');
  const phoneId = props.getProperty('WHATSAPP_PHONE_NUMBER_ID');
  const to = props.getProperty('WHATSAPP_TO');
  if (!token || !phoneId || !to) return; // Optional until configured.
  const text = 'New order ' + order.id + ' | Table ' + order.tableNumber +
    ' | Total RM ' + order.total.toFixed(2) + ' | ' +
    order.items.map(i=>i.quantity+'x '+i.name).join(', ');
  const url = 'https://graph.facebook.com/v21.0/' + phoneId + '/messages';
  UrlFetchApp.fetch(url, {
    method:'post',
    contentType:'application/json',
    headers:{Authorization:'Bearer '+token},
    payload:JSON.stringify({messaging_product:'whatsapp',to,type:'text',text:{body:text}}),
    muteHttpExceptions:true
  });
}
