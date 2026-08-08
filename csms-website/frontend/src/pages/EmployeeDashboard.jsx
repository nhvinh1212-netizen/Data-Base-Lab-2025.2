import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const api = axios.create({ baseURL: 'http://localhost:3001/api' });
api.interceptors.request.use(cfg => {
  cfg.headers.Authorization = `Bearer ${localStorage.getItem('token')}`;
  return cfg;
});

const TAB = {
  pos:      { label: 'Thanh toán',  icon: '🧾' },
  restock:  { label: 'Châm hàng',   icon: '🔄' },
  import:   { label: 'Nhập kho',    icon: '📥' },
  stock:    { label: 'Tồn kho',     icon: '📦' },
  register: { label: 'Đăng ký KH',  icon: '👤' },
};

function SearchableSelect({ options, value, onChange, placeholder, onAddNew, addNewLabel }) {
  const [search, setSearch] = useState('');
  const [open, setOpen]     = useState(false);
  const ref                 = useRef(null);

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const filtered = options.filter(o => o.label.toLowerCase().includes(search.toLowerCase()));
  const selected = options.find(o => String(o.value) === String(value));

  return (
    <div ref={ref} style={{ position:'relative', width:'100%' }}>
      <div style={{ display:'flex', border:'1.5px solid #e8eaed', borderRadius:8, overflow:'hidden', cursor:'text', background:'#fafbfc' }} onClick={() => setOpen(true)}>
        <input
          style={{ flex:1, padding:'9px 12px', border:'none', outline:'none', fontSize:13, background:'transparent' }}
          placeholder={selected ? selected.label : placeholder}
          value={open ? search : (selected ? selected.label : '')}
          onChange={e => { setSearch(e.target.value); setOpen(true); onChange(''); }}
          onFocus={() => { setOpen(true); setSearch(''); }}
        />
        <span style={{ padding:'9px 12px', color:'#aaa', userSelect:'none' }}>▾</span>
      </div>
      {open && (
        <div style={{ position:'absolute', top:'100%', left:0, right:0, zIndex:200, background:'#fff', border:'1.5px solid #e8eaed', borderRadius:8, boxShadow:'0 8px 24px rgba(0,0,0,0.1)', maxHeight:220, overflowY:'auto', marginTop:4 }}>
          <div style={{ padding:'8px 12px', fontSize:13, color:'#aaa', cursor:'pointer' }} onClick={() => { onChange(''); setOpen(false); setSearch(''); }}>— {placeholder} —</div>
          {filtered.map(o => (
            <div key={o.value}
              style={{ padding:'9px 12px', fontSize:13, cursor:'pointer', background: String(o.value)===String(value) ? '#e6f4ff' : 'transparent', fontWeight: String(o.value)===String(value) ? 600 : 400 }}
              onMouseEnter={e => e.currentTarget.style.background='#f5f7fa'}
              onMouseLeave={e => e.currentTarget.style.background=String(o.value)===String(value)?'#e6f4ff':'transparent'}
              onClick={() => { onChange(String(o.value)); setOpen(false); setSearch(''); }}>
              {o.label}
            </div>
          ))}
          {filtered.length === 0 && search && (
            <div style={{ padding:'9px 12px', fontSize:13, color:'#1677ff', cursor:'pointer', borderTop:'1px solid #f0f0f0' }}
              onClick={() => { onAddNew(search); setOpen(false); setSearch(''); }}>
              ＋ Thêm "{search}" {addNewLabel}
            </div>
          )}
          {onAddNew && (
            <div style={{ padding:'9px 12px', fontSize:13, color:'#52c41a', cursor:'pointer', borderTop:'1px solid #f0f0f0', fontWeight:600 }}
              onClick={() => { onAddNew(search||''); setOpen(false); setSearch(''); }}>
              ＋ {addNewLabel}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function EmployeeDashboard() {
  const [tab, setTab]   = useState('pos');
  const [msg, setMsg]   = useState({ text:'', type:'success' });
  const navigate        = useNavigate();

  const [phone, setPhone]                   = useState('');
  const [customer, setCustomer]             = useState(null);
  const [pointsToRedeem, setPointsToRedeem] = useState(0);
  const [invoiceID, setInvoiceID]           = useState(null);
  const [cart, setCart]                     = useState([]);
  const [batchInput, setBatchInput]         = useState({ batchID:'', qty:1 });
  const [batchInfo, setBatchInfo]           = useState(null);
  const [receipt, setReceipt]               = useState(null);

  const [restockForm, setRestockForm]       = useState({ batchID:'', quantity:'' });
  const [batchesInStock, setBatchesInStock] = useState([]);

  const [stockData, setStockData]           = useState([]);
  const [loadingStock, setLoadingStock]     = useState(false);

  const [products, setProducts]             = useState([]);
  const [suppliers, setSuppliers]           = useState([]);
  const [categories, setCategories]         = useState([]);
  const [importForm, setImportForm]         = useState({ productID:'', supplierID:'', importDate: new Date().toISOString().slice(0,10), expiryDate:'', stockQuantity:'', importPrice:'' });
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [newProductForm, setNewProductForm] = useState({ name:'', categoryID:'', basePrice:'', unit:'' });
  const [newCatModal, setNewCatModal]       = useState({ open:false, name:'' });
  const [newSupModal, setNewSupModal]       = useState({ open:false, name:'', phone:'', address:'' });

  const logout = () => { localStorage.clear(); navigate('/login'); };
  const showMsg = (text, type='success') => { setMsg({ text, type }); setTimeout(() => setMsg({ text:'', type:'success' }), 3000); };
  const fmt = (n) => Number(n||0).toLocaleString('vi-VN') + 'đ';

  useEffect(() => {
    if (tab === 'stock') loadStock();
    if (tab === 'restock') api.get('/employee/batches/in-stock').then(r => setBatchesInStock(r.data)).catch(()=>{});
    if (tab === 'import') {
      api.get('/employee/products').then(r => setProducts(r.data));
      api.get('/employee/suppliers').then(r => setSuppliers(r.data));
      api.get('/employee/categories').then(r => setCategories(r.data));
    }
  }, [tab]);

  const loadStock = async () => {
    setLoadingStock(true);
    try { const r = await api.get('/employee/stock/batches'); setStockData(r.data); } catch { setStockData([]); }
    setLoadingStock(false);
  };

  const lookupCustomer = async () => {
    if (!phone) return;
    try {
      const r = await api.get(`/employee/customer/${phone}`);
      setCustomer(r.data);
      if (!r.data) showMsg('Không tìm thấy khách hàng.', 'error');
    } catch { showMsg('Lỗi tra cứu.', 'error'); }
  };

  const createInvoice = async () => {
    try {
      const r = await api.post('/employee/invoice/create', { customerID: customer?.CustomerID||null, pointsToRedeem: +pointsToRedeem });
      setInvoiceID(r.data.invoiceID); setCart([]);
      showMsg(`✅ Hóa đơn #${r.data.invoiceID} đã được tạo`);
    } catch (err) { showMsg('❌ '+(err.response?.data?.message||'Lỗi'), 'error'); }
  };

  const lookupBatch = async () => {
    if (!batchInput.batchID) return;
    try { const r = await api.get(`/employee/batch/${batchInput.batchID}`); setBatchInfo(r.data); }
    catch { setBatchInfo(null); showMsg('Không tìm thấy lô hàng.', 'error'); }
  };

  const addItem = async () => {
    if (!invoiceID) return showMsg('⚠️ Tạo hóa đơn trước', 'error');
    if (!batchInput.batchID || !batchInput.qty) return;
    try {
      const r = await api.post('/employee/invoice/add-item', { invoiceID, batchID:+batchInput.batchID, quantity:+batchInput.qty });
      setCart(prev => [...prev, { batchID:+batchInput.batchID, productName: batchInfo?.ProductName||`Lô #${batchInput.batchID}`, qty:+batchInput.qty, unitPrice:r.data.unitPrice, lineTotal:r.data.lineTotal }]);
      setBatchInput({ batchID:'', qty:1 }); setBatchInfo(null);
    } catch (err) { showMsg('❌ '+(err.response?.data?.message||'Lỗi'), 'error'); }
  };

  const finalizeInvoice = async () => {
    if (!invoiceID) return;
    try {
      const r = await api.post('/employee/invoice/finalize', { invoiceID });
      setReceipt({ ...r.data, invoiceID });
      setInvoiceID(null); setCart([]); setCustomer(null); setPhone(''); setPointsToRedeem(0);
    } catch (err) { showMsg('❌ '+(err.response?.data?.message||'Lỗi'), 'error'); }
  };

  const doRestock = async (e) => {
    e.preventDefault();
    try {
      await api.post('/employee/restock', { batchID:+restockForm.batchID, quantity:+restockForm.quantity });
      showMsg('✅ Châm hàng thành công');
      setRestockForm({ batchID:'', quantity:'' });
      api.get('/employee/batches/in-stock').then(r => setBatchesInStock(r.data));
    } catch (err) { showMsg('❌ '+(err.response?.data?.message||'Lỗi'), 'error'); }
  };

  // ── Styles ────────────────────────────────────────────────
  const c = { green:'#389e0d', blue:'#1677ff', red:'#ff4d4f', orange:'#fa8c16', gray:'#f5f7fa', border:'#e8eaed', text:'#1a1a2e', muted:'#8c8c8c' };
  const s = {
    page:    { fontFamily:"'Segoe UI', system-ui, sans-serif", minHeight:'100vh', background:c.gray, display:'flex', flexDirection:'column' },
    header:  { background:`linear-gradient(135deg, ${c.green}, #237804)`, color:'#fff', padding:'0 32px', height:60, display:'flex', alignItems:'center', justifyContent:'space-between', boxShadow:'0 2px 12px rgba(56,158,13,0.3)', flexShrink:0 },
    hTitle:  { fontSize:18, fontWeight:800, letterSpacing:1 },
    hBtn:    { padding:'6px 16px', background:'rgba(255,255,255,0.15)', color:'#fff', border:'1px solid rgba(255,255,255,0.3)', borderRadius:20, cursor:'pointer', fontSize:12, fontWeight:600 },
    sidebar: { width:180, background:'#fff', borderRight:`1px solid ${c.border}`, padding:'16px 0', flexShrink:0 },
    navItem: (a) => ({ display:'flex', alignItems:'center', gap:10, padding:'11px 20px', cursor:'pointer', fontSize:13, fontWeight:a?700:500, color:a?c.green:c.text, background:a?'#f6ffed':'transparent', borderRight:`3px solid ${a?c.green:'transparent'}`, transition:'all .15s' }),
    main:    { flex:1, display:'flex', overflow:'hidden' },
    content: { flex:1, padding:28, overflowY:'auto' },
    card:    { background:'#fff', borderRadius:12, padding:24, marginBottom:16, boxShadow:'0 1px 4px rgba(0,0,0,0.06)', border:`1px solid ${c.border}` },
    cardTitle: { fontSize:14, fontWeight:700, color:c.text, marginBottom:16, paddingBottom:12, borderBottom:`1px solid ${c.border}` },
    table:   { width:'100%', borderCollapse:'collapse' },
    th:      { padding:'10px 14px', textAlign:'left', fontSize:12, fontWeight:700, color:c.muted, textTransform:'uppercase', letterSpacing:0.5, borderBottom:`2px solid ${c.border}`, background:'#fafbfc' },
    td:      { padding:'11px 14px', fontSize:13, borderBottom:`1px solid ${c.border}`, color:c.text },
    input:   { width:'100%', padding:'9px 12px', border:`1.5px solid ${c.border}`, borderRadius:8, fontSize:13, outline:'none', boxSizing:'border-box', background:'#fafbfc', color:'#1a1a2e' },
    label:   { fontSize:12, fontWeight:600, color:c.muted, textTransform:'uppercase', letterSpacing:0.5, display:'block', marginBottom:6 },
    btnPrimary: (color=c.blue) => ({ padding:'10px 24px', background:`linear-gradient(135deg, ${color}, ${color}cc)`, color:'#fff', border:'none', borderRadius:8, cursor:'pointer', fontSize:13, fontWeight:700, boxShadow:`0 2px 8px ${color}44` }),
    btnSm:   (color=c.blue, bg='#e6f4ff') => ({ padding:'5px 12px', background:bg, color, border:`1px solid ${color}44`, borderRadius:6, cursor:'pointer', fontSize:12, fontWeight:600 }),
    msgBox:  (t) => ({ padding:'12px 16px', borderRadius:8, marginBottom:20, fontSize:13, fontWeight:500, background:t==='error'?'#fff2f0':'#f6ffed', border:`1px solid ${t==='error'?'#ffccc7':'#b7eb8f'}`, color:t==='error'?'#cf1322':'#389e0d' }),
    row2:    { display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 },
    badge:   (color, bg) => ({ padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:700, color, background:bg, display:'inline-block' }),
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <span style={{ fontSize:24 }}>🏪</span>
          <div><div style={s.hTitle}>CSMS</div><div style={{ fontSize:11, opacity:.75 }}>Nhân viên</div></div>
        </div>
        <button style={s.hBtn} onClick={logout}>Đăng xuất</button>
      </div>

      <div style={s.main}>
        <div style={s.sidebar}>
          <div style={{ padding:'8px 20px 16px', fontSize:10, fontWeight:700, color:c.muted, textTransform:'uppercase', letterSpacing:1 }}>Menu</div>
          {Object.entries(TAB).map(([k,v]) => (
            <div key={k} style={s.navItem(tab===k)} onClick={() => { setTab(k); setMsg({ text:'', type:'success' }); }}>
              <span style={{ fontSize:16, width:20, textAlign:'center' }}>{v.icon}</span>
              <span>{v.label}</span>
            </div>
          ))}
        </div>

        <div style={s.content}>
          {msg.text && <div style={s.msgBox(msg.type)}>{msg.text}</div>}

          {/* ══ POS ══ */}
          {tab === 'pos' && !receipt && (
            <>
              {/* Step 1 */}
              <div style={s.card}>
                <div style={s.cardTitle}>1️⃣ Khách hàng</div>
                <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:12 }}>
                  <input style={{ ...s.input, maxWidth:220 }} placeholder="Số điện thoại" value={phone}
                    onChange={e => setPhone(e.target.value)}
                    onKeyDown={e => e.key==='Enter' && lookupCustomer()} />
                  <button style={s.btnPrimary()} onClick={lookupCustomer}>Tra cứu</button>
                  {customer && <span style={s.badge('#389e0d','#f6ffed')}>✅ {customer.FullName} · {customer.MemberTier}</span>}
                </div>
                {customer && customer.CurrentPoints > 0 && (
                  <div style={{ background:'#fffbe6', border:'1px solid #ffe58f', borderRadius:8, padding:14 }}>
                    <div style={{ fontSize:13, fontWeight:700, marginBottom:10 }}>
                      💰 {customer.CurrentPoints.toLocaleString()} điểm khả dụng
                      <span style={{ fontSize:12, fontWeight:400, color:c.muted, marginLeft:8 }}>≈ {fmt(customer.CurrentPoints*100)}</span>
                    </div>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <label style={{ ...s.label, marginBottom:0, whiteSpace:'nowrap' }}>Dùng điểm:</label>
                      <input style={{ ...s.input, width:110, marginBottom:0 }} type="number" min={0} max={customer.CurrentPoints} placeholder="0"
                        value={pointsToRedeem}
                        onChange={e => { const v=Math.min(+e.target.value, customer.CurrentPoints); setPointsToRedeem(v<0?0:v); }} />
                      {pointsToRedeem > 0 && <span style={{ fontSize:13, color:c.green, fontWeight:700 }}>→ Giảm {fmt(pointsToRedeem*100)}</span>}
                      {pointsToRedeem > 0 && <button style={s.btnSm(c.red,'#fff2f0')} onClick={()=>setPointsToRedeem(0)}>✕</button>}
                    </div>
                    <div style={{ fontSize:11, color:c.muted, marginTop:6 }}>Tối thiểu 10 điểm · 1 điểm = 100đ · Tối đa 50% hóa đơn</div>
                  </div>
                )}
                {customer && customer.CurrentPoints === 0 && <div style={{ fontSize:13, color:c.muted }}>Khách chưa có điểm.</div>}
              </div>

              {/* Step 2 */}
              <div style={s.card}>
                <div style={s.cardTitle}>2️⃣ Tạo hóa đơn</div>
                {invoiceID ? (
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <span style={s.badge('#389e0d','#f6ffed')}>✅ Hóa đơn #{invoiceID} đang mở</span>
                    {pointsToRedeem > 0 && <span style={s.badge(c.blue,'#e6f4ff')}>Dùng {pointsToRedeem} điểm</span>}
                  </div>
                ) : (
                  <button style={s.btnPrimary('#faad14')} onClick={createInvoice}>
                    🧾 Bắt đầu hóa đơn {pointsToRedeem > 0 ? `(${pointsToRedeem} điểm)` : ''}
                  </button>
                )}
              </div>

              {/* Step 3 */}
              {invoiceID && (
                <div style={s.card}>
                  <div style={s.cardTitle}>3️⃣ Thêm sản phẩm</div>
                  <div style={{ display:'flex', gap:8, alignItems:'flex-end', marginBottom:12, flexWrap:'wrap' }}>
                    <div>
                      <label style={s.label}>Batch ID</label>
                      <input style={{ ...s.input, width:120, marginBottom:0 }} type="number" placeholder="1"
                        value={batchInput.batchID}
                        onChange={e => setBatchInput({...batchInput, batchID:e.target.value})} />
                    </div>
                    <button style={s.btnPrimary('#8c8c8c')} onClick={lookupBatch}>🔍 Kiểm tra</button>
                    <div>
                      <label style={s.label}>Số lượng</label>
                      <input style={{ ...s.input, width:80, marginBottom:0 }} type="number" min={1}
                        value={batchInput.qty}
                        onChange={e => setBatchInput({...batchInput, qty:e.target.value})} />
                    </div>
                    <button style={s.btnPrimary(c.green)} onClick={addItem}>➕ Thêm</button>
                  </div>
                  {batchInfo && (
                    <div style={{ padding:'10px 14px', background:'#f6ffed', border:'1px solid #b7eb8f', borderRadius:8, fontSize:13, marginBottom:12 }}>
                      📦 <strong>{batchInfo.ProductName}</strong>
                      <span style={{ color:c.muted, marginLeft:8 }}>Kệ: {batchInfo.ShelfQuantity} · HSD: {batchInfo.ExpiryDate?.slice(0,10)} · Giá: {fmt(batchInfo.SalePrice)}</span>
                    </div>
                  )}
                  {cart.length > 0 && (
                    <>
                      <table style={s.table}>
                        <thead><tr>
                          <th style={s.th}>Sản phẩm</th><th style={s.th}>SL</th><th style={s.th}>Đơn giá</th><th style={s.th}>Thành tiền</th>
                        </tr></thead>
                        <tbody>{cart.map((item, i) => (
                          <tr key={i} style={{ background: i%2===0?'#fff':'#fafbfc' }}>
                            <td style={s.td}>{item.productName}</td>
                            <td style={s.td}>{item.qty}</td>
                            <td style={s.td}>{fmt(item.unitPrice)}</td>
                            <td style={{ ...s.td, fontWeight:700 }}>{fmt(item.lineTotal)}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                      <div style={{ marginTop:16, paddingTop:12, borderTop:`1px solid ${c.border}`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                        <div style={{ fontSize:14, color:c.muted }}>
                          Tổng tạm tính: <strong style={{ color:c.text, fontSize:16 }}>{fmt(cart.reduce((a,b)=>a+b.lineTotal,0))}</strong>
                        </div>
                        <button style={{ ...s.btnPrimary(c.red), fontSize:15, padding:'12px 32px' }} onClick={finalizeInvoice}>
                          ✅ Chốt thanh toán
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {/* ══ RECEIPT ══ */}
          {tab === 'pos' && receipt && (
            <div style={{ maxWidth:440, margin:'0 auto' }}>
              <div style={{ ...s.card, border:`2px solid ${c.green}` }}>
                <div style={{ textAlign:'center', marginBottom:20 }}>
                  <div style={{ fontSize:32, marginBottom:8 }}>🧾</div>
                  <div style={{ fontSize:18, fontWeight:800, color:c.green }}>Thanh toán thành công</div>
                  <div style={{ fontSize:13, color:c.muted }}>Hóa đơn #{receipt.invoiceID}</div>
                </div>
                <table style={{ width:'100%', fontSize:14 }}>
                  <tbody>
                    {[
                      ['Tạm tính', fmt(receipt.SubTotal), c.text],
                      ['Giảm giá KM', `-${fmt(receipt.PromoDiscount)}`, c.red],
                      ['Giảm điểm', `-${fmt(receipt.PointsDiscount)}`, c.red],
                    ].map(([k,v,col]) => (
                      <tr key={k}><td style={{ padding:'8px 0', color:c.muted }}>{k}</td><td style={{ textAlign:'right', color:col, fontWeight:500 }}>{v}</td></tr>
                    ))}
                    <tr style={{ borderTop:`2px solid ${c.border}` }}>
                      <td style={{ padding:'12px 0', fontWeight:800, fontSize:16 }}>Thực thu</td>
                      <td style={{ textAlign:'right', fontWeight:900, fontSize:20, color:c.green }}>{fmt(receipt.FinalAmount)}</td>
                    </tr>
                    <tr>
                      <td style={{ padding:'8px 0', color:c.muted }}>Điểm tích được</td>
                      <td style={{ textAlign:'right', color:c.green, fontWeight:700 }}>+{receipt.PointsEarned} điểm</td>
                    </tr>
                    {receipt.NewPointBalance != null && (
                      <tr><td style={{ color:c.muted }}>Số dư điểm</td><td style={{ textAlign:'right', fontWeight:600 }}>{receipt.NewPointBalance} điểm</td></tr>
                    )}
                  </tbody>
                </table>
                <button style={{ ...s.btnPrimary(c.green), width:'100%', marginTop:20, padding:14, fontSize:15 }}
                  onClick={() => { setReceipt(null); setMsg({ text:'', type:'success' }); }}>
                  🧾 Hóa đơn mới
                </button>
              </div>
            </div>
          )}

          {/* ══ CHÂM HÀNG ══ */}
          {tab === 'restock' && (
            <>
              <div style={{ ...s.card, maxWidth:520, margin:'0 auto 20px' }}>
                <div style={s.cardTitle}>🔄 Châm hàng từ kho ra kệ</div>
                <form onSubmit={doRestock}>
                  <div style={{ marginBottom:12 }}>
                    <label style={s.label}>Batch ID</label>
                    <input style={s.input} type="number" required value={restockForm.batchID}
                      onChange={async e => {
                        const val = e.target.value;
                        setRestockForm({...restockForm, batchID:val, batchInfo:null});
                        if (val) { try { const r = await api.get(`/employee/batch/${val}`); setRestockForm(p=>({...p, batchInfo:r.data})); } catch {} }
                      }} />
                    {restockForm.batchInfo && (
                      <div style={{ padding:'10px 14px', background:'#f6ffed', border:'1px solid #b7eb8f', borderRadius:8, fontSize:13, marginTop:8 }}>
                        📦 <strong>{restockForm.batchInfo.ProductName}</strong>
                        <div style={{ marginTop:4, color:c.muted }}>Kho: <strong>{restockForm.batchInfo.StockQuantity}</strong> · Kệ: <strong>{restockForm.batchInfo.ShelfQuantity}</strong> · HSD: {restockForm.batchInfo.ExpiryDate?.slice(0,10)}</div>
                      </div>
                    )}
                  </div>
                  <div style={{ marginBottom:16 }}>
                    <label style={s.label}>Số lượng châm</label>
                    <input style={s.input} type="number" min={1} max={restockForm.batchInfo?.StockQuantity||undefined} required
                      value={restockForm.quantity}
                      onChange={e => setRestockForm({...restockForm, quantity:e.target.value})} />
                    {restockForm.batchInfo && <div style={{ fontSize:12, color:c.muted, marginTop:4 }}>Tối đa: {restockForm.batchInfo.StockQuantity}</div>}
                  </div>
                  <button style={{ ...s.btnPrimary(c.green), width:'100%', padding:12 }} type="submit" disabled={!restockForm.batchInfo}>
                    🔄 Châm hàng
                  </button>
                </form>
              </div>

              <div style={s.card}>
                <div style={s.cardTitle}>📋 Lô hàng có thể châm lên kệ</div>
                <div style={{ overflowX:'auto' }}>
                  <table style={s.table}>
                    <thead><tr>
                      {['Batch ID','Sản phẩm','Đơn vị','Trong kho','Trên kệ','HSD',''].map(h=><th key={h} style={s.th}>{h}</th>)}
                    </tr></thead>
                    <tbody>{batchesInStock.map((b, i) => {
                      const days = Math.round((new Date(b.ExpiryDate)-new Date())/(86400000));
                      return (
                        <tr key={i} style={{ background: days<=30?'#fffbe6':i%2===0?'#fff':'#fafbfc' }}>
                          <td style={s.td}><strong style={{ color:c.blue }}>#{b.BatchID}</strong></td>
                          <td style={s.td}><strong>{b.ProductName}</strong></td>
                          <td style={s.td}>{b.Unit}</td>
                          <td style={s.td}>{b.StockQuantity}</td>
                          <td style={s.td}>{b.ShelfQuantity}</td>
                          <td style={s.td}>
                            <span style={s.badge(days<=30?c.orange:c.muted, days<=30?'#fff7e6':'#f5f5f5')}>
                              {b.ExpiryDate?.slice(0,10)}
                            </span>
                          </td>
                          <td style={s.td}>
                            <button style={s.btnSm(c.green,'#f6ffed')}
                              onClick={() => { setRestockForm({ batchID:String(b.BatchID), quantity:'', batchInfo:b }); window.scrollTo({top:0,behavior:'smooth'}); }}>
                              Chọn
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {batchesInStock.length===0 && <tr><td colSpan={7} style={{ ...s.td, textAlign:'center', color:c.muted }}>Không có lô hàng nào trong kho</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ══ NHẬP KHO ══ */}
          {tab === 'import' && (
            <div style={s.card}>
              <div style={s.cardTitle}>📥 Nhập lô hàng mới vào kho</div>
              <form onSubmit={async (e) => {
                e.preventDefault();
                if (!importForm.productID) { showMsg('⚠️ Chọn sản phẩm', 'error'); return; }
                try {
                  const r = await api.post('/employee/batches', { productID:+importForm.productID, supplierID:importForm.supplierID?+importForm.supplierID:null, importDate:importForm.importDate, expiryDate:importForm.expiryDate, stockQuantity:+importForm.stockQuantity, importPrice:+importForm.importPrice });
                  showMsg(`✅ ${r.data.message} — Mã lô #${r.data.batchID}`);
                  setImportForm({ productID:'', supplierID:'', importDate:new Date().toISOString().slice(0,10), expiryDate:'', stockQuantity:'', importPrice:'' });
                  setShowNewProduct(false);
                } catch (err) { showMsg('❌ '+(err.response?.data?.message||'Lỗi'), 'error'); }
              }}>
                {/* Sản phẩm */}
                <div style={{ marginBottom:12 }}>
                  <label style={s.label}>Sản phẩm *</label>
                  <div style={{ display:'flex', gap:8 }}>
                    <div style={{ flex:1 }}>
                      <select style={{ ...s.input, marginBottom:0 }}
                        value={importForm.productID}
                        onChange={e => { setImportForm({...importForm, productID:e.target.value}); setShowNewProduct(false); }}
                        required={!showNewProduct}>
                        <option value="">-- Chọn sản phẩm --</option>
                        {products.map(p => <option key={p.ProductID} value={p.ProductID}>{p.Name} ({p.Unit}) — {Number(p.BasePrice).toLocaleString('vi-VN')}đ</option>)}
                      </select>
                    </div>
                    <button type="button"
                      style={{ padding:'9px 14px', background:showNewProduct?'#fff2f0':'#f6ffed', color:showNewProduct?c.red:c.green, border:`1px solid ${showNewProduct?'#ffccc7':'#b7eb8f'}`, borderRadius:8, cursor:'pointer', fontSize:12, fontWeight:700, whiteSpace:'nowrap' }}
                      onClick={() => { setShowNewProduct(!showNewProduct); setImportForm({...importForm, productID:''}); }}>
                      {showNewProduct ? '✕ Hủy' : '+ Mới'}
                    </button>
                  </div>
                </div>

                {showNewProduct && (
                  <div style={{ marginBottom:16, padding:16, background:'#f0f9ff', border:'1px solid #91caff', borderRadius:10 }}>
                    <div style={{ fontSize:13, fontWeight:700, marginBottom:12, color:c.blue }}>🆕 Sản phẩm mới</div>
                    <div style={{ marginBottom:10 }}>
                      <label style={s.label}>Tên sản phẩm *</label>
                      <input style={s.input} placeholder="VD: Nước suối Aquafina 500ml"
                        value={newProductForm.name}
                        onChange={e => setNewProductForm({...newProductForm, name:e.target.value})} />
                    </div>
                    <div style={s.row2}>
                      <div>
                        <label style={s.label}>Danh mục</label>
                        <SearchableSelect options={categories.map(c=>({value:c.CategoryID,label:c.CategoryName}))}
                          value={newProductForm.categoryID} onChange={v=>setNewProductForm({...newProductForm,categoryID:v})}
                          placeholder="Chọn danh mục" addNewLabel="danh mục mới" onAddNew={name=>setNewCatModal({open:true,name})} />
                      </div>
                      <div>
                        <label style={s.label}>Đơn vị *</label>
                        <input style={{ ...s.input, marginBottom:0 }} placeholder="chai / gói / hộp"
                          value={newProductForm.unit} onChange={e=>setNewProductForm({...newProductForm,unit:e.target.value})} />
                      </div>
                    </div>
                    <div style={{ marginTop:10, marginBottom:12 }}>
                      <label style={s.label}>Giá niêm yết (đ) *</label>
                      <input style={s.input} type="number" min={0} placeholder="10000"
                        value={newProductForm.basePrice} onChange={e=>setNewProductForm({...newProductForm,basePrice:e.target.value})} />
                    </div>
                    <button type="button" style={s.btnPrimary()} onClick={async () => {
                      if (!newProductForm.name||!newProductForm.basePrice) { showMsg('⚠️ Nhập tên và giá SP','error'); return; }
                      try {
                        const r = await api.post('/employee/products', newProductForm);
                        const updated = await api.get('/employee/products');
                        setProducts(updated.data);
                        setImportForm({...importForm, productID:String(r.data.productID)});
                        setShowNewProduct(false);
                        setNewProductForm({name:'',categoryID:'',basePrice:'',unit:''});
                        showMsg(`✅ Đã tạo sản phẩm mới`);
                      } catch (err) { showMsg('❌ '+(err.response?.data?.message||'Lỗi'),'error'); }
                    }}>Tạo & chọn sản phẩm</button>
                  </div>
                )}

                {/* Nhà cung cấp */}
                <div style={{ marginBottom:12 }}>
                  <label style={s.label}>Nhà cung cấp</label>
                  <SearchableSelect options={suppliers.map(s=>({value:s.SupplierID,label:s.CompanyName}))}
                    value={importForm.supplierID} onChange={v=>setImportForm({...importForm,supplierID:v})}
                    placeholder="Chọn nhà cung cấp" addNewLabel="nhà cung cấp mới"
                    onAddNew={name=>setNewSupModal({open:true,name,phone:'',address:''})} />
                </div>

                <div style={s.row2}>
                  <div style={{ marginBottom:12 }}>
                    <label style={s.label}>Ngày nhập *</label>
                    <input style={s.input} type="date" required value={importForm.importDate}
                      onChange={e=>setImportForm({...importForm,importDate:e.target.value})} />
                  </div>
                  <div style={{ marginBottom:12 }}>
                    <label style={s.label}>Hạn sử dụng *</label>
                    <input style={s.input} type="date" required value={importForm.expiryDate}
                      onChange={e=>setImportForm({...importForm,expiryDate:e.target.value})} />
                  </div>
                  <div style={{ marginBottom:16 }}>
                    <label style={s.label}>Số lượng nhập *</label>
                    <input style={s.input} type="number" min={1} required placeholder="100"
                      value={importForm.stockQuantity} onChange={e=>setImportForm({...importForm,stockQuantity:e.target.value})} />
                  </div>
                  <div style={{ marginBottom:16 }}>
                    <label style={s.label}>Giá nhập (đ/đv) *</label>
                    <input style={s.input} type="number" min={0} required placeholder="5000"
                      value={importForm.importPrice} onChange={e=>setImportForm({...importForm,importPrice:e.target.value})} />
                  </div>
                </div>
                <button style={{ ...s.btnPrimary(), width:'100%', padding:13, fontSize:15 }} type="submit">📦 Nhập kho</button>
              </form>
            </div>
          )}

          {/* ══ TỒN KHO ══ */}
          {tab === 'stock' && (
            <div style={s.card}>
              <div style={s.cardTitle}>📦 Tồn kho theo từng lô</div>
              {loadingStock ? <div style={{ textAlign:'center', padding:40, color:c.muted }}>⏳ Đang tải...</div> : (
                <div style={{ overflowX:'auto' }}>
                  <table style={s.table}>
                    <thead><tr>
                      {['#','Sản phẩm','ĐV','Danh mục','Kho','Kệ','Tổng','Ngày nhập','HSD','Còn (ngày)'].map(h=><th key={h} style={s.th}>{h}</th>)}
                    </tr></thead>
                    <tbody>{stockData.map((r, i) => (
                      <tr key={i} style={{ background:r.DaysUntilExpiry<=7?'#fff1f0':r.DaysUntilExpiry<=30?'#fffbe6':i%2===0?'#fff':'#fafbfc' }}>
                        <td style={s.td}><strong style={{color:c.blue}}>#{r.BatchID}</strong></td>
                        <td style={s.td}><strong>{r.ProductName}</strong></td>
                        <td style={s.td}>{r.Unit}</td>
                        <td style={s.td}>{r.CategoryName}</td>
                        <td style={s.td}>{r.StockQuantity}</td>
                        <td style={s.td}>{r.ShelfQuantity}</td>
                        <td style={s.td}><strong>{r.TotalRemaining}</strong></td>
                        <td style={s.td}>{r.ImportDate?.slice(0,10)}</td>
                        <td style={{ ...s.td, color:r.DaysUntilExpiry<=30?c.orange:c.text, fontWeight:r.DaysUntilExpiry<=30?700:400 }}>{r.ExpiryDate?.slice(0,10)}</td>
                        <td style={s.td}>
                          <span style={s.badge(r.DaysUntilExpiry<=7?c.red:r.DaysUntilExpiry<=30?c.orange:'#389e0d', r.DaysUntilExpiry<=7?'#fff1f0':r.DaysUntilExpiry<=30?'#fff7e6':'#f6ffed')}>
                            {r.DaysUntilExpiry<=30?`⚠️ ${r.DaysUntilExpiry}`:r.DaysUntilExpiry} ngày
                          </span>
                        </td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ══ ĐĂNG KÝ KH ══ */}
          {tab === 'register' && (
            <div style={{ ...s.card, maxWidth:480 }}>
              <div style={s.cardTitle}>👤 Đăng ký khách hàng thành viên</div>
              <form onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                try {
                  const r = await api.post('/employee/customers', { fullName:fd.get('fullName'), phone:fd.get('phone'), username:fd.get('username'), password:fd.get('password') });
                  showMsg('✅ '+r.data.message+` (ID: ${r.data.customerID})`);
                  e.target.reset();
                } catch (err) { showMsg('❌ '+(err.response?.data?.message||'Lỗi'),'error'); }
              }}>
                {[['fullName','Họ tên','Nguyễn Văn A','text'],['phone','Số điện thoại','09xxxxxxxx','text'],['username','Tên đăng nhập','username','text'],['password','Mật khẩu','••••••','password']].map(([name,label,ph,type])=>(
                  <div key={name} style={{ marginBottom:12 }}>
                    <label style={s.label}>{label}</label>
                    <input style={s.input} name={name} placeholder={ph} type={type} required />
                  </div>
                ))}
                <button style={{ ...s.btnPrimary(c.green), width:'100%', padding:13 }} type="submit">🎉 Đăng ký thành viên</button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* ── Modal danh mục ── */}
      {newCatModal.open && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:300, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#fff', borderRadius:12, padding:28, width:380, boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ fontSize:16, fontWeight:800, marginBottom:16 }}>📁 Thêm danh mục mới</div>
            <label style={s.label}>Tên danh mục *</label>
            <input style={s.input} value={newCatModal.name} onChange={e=>setNewCatModal({...newCatModal,name:e.target.value})} placeholder="VD: Đồ uống" autoFocus />
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end', marginTop:8 }}>
              <button style={{ padding:'9px 20px', background:'#f5f5f5', border:'none', borderRadius:8, cursor:'pointer', fontSize:13 }} onClick={()=>setNewCatModal({open:false,name:''})}>Hủy</button>
              <button style={s.btnPrimary()} onClick={async()=>{
                if (!newCatModal.name) return;
                try {
                  const r = await api.post('/employee/categories',{categoryName:newCatModal.name});
                  const updated = await api.get('/employee/categories');
                  setCategories(updated.data);
                  setNewProductForm({...newProductForm,categoryID:String(r.data.categoryID)});
                  setNewCatModal({open:false,name:''});
                  showMsg(`✅ Đã thêm danh mục "${r.data.categoryName}"`);
                } catch(err){showMsg('❌ '+(err.response?.data?.message||'Lỗi'),'error');}
              }}>Tạo danh mục</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal nhà cung cấp ── */}
      {newSupModal.open && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:300, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#fff', borderRadius:12, padding:28, width:420, boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ fontSize:16, fontWeight:800, marginBottom:16 }}>🏭 Thêm nhà cung cấp mới</div>
            {[['name','Tên công ty *','Công ty CP ABC'],['phone','Số điện thoại','0901234567'],['address','Địa chỉ','123 Nguyễn Huệ, Q.1']].map(([k,label,ph])=>(
              <div key={k} style={{ marginBottom:10 }}>
                <label style={s.label}>{label}</label>
                <input style={s.input} value={newSupModal[k]} onChange={e=>setNewSupModal({...newSupModal,[k]:e.target.value})} placeholder={ph} />
              </div>
            ))}
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end', marginTop:8 }}>
              <button style={{ padding:'9px 20px', background:'#f5f5f5', border:'none', borderRadius:8, cursor:'pointer', fontSize:13 }} onClick={()=>setNewSupModal({open:false,name:'',phone:'',address:''})}>Hủy</button>
              <button style={s.btnPrimary()} onClick={async()=>{
                if (!newSupModal.name) return;
                try {
                  const r = await api.post('/employee/suppliers',{companyName:newSupModal.name,contactPhone:newSupModal.phone,address:newSupModal.address});
                  const updated = await api.get('/employee/suppliers');
                  setSuppliers(updated.data);
                  setImportForm({...importForm,supplierID:String(r.data.supplierID)});
                  setNewSupModal({open:false,name:'',phone:'',address:''});
                  showMsg(`✅ Đã thêm nhà cung cấp "${r.data.companyName}"`);
                } catch(err){showMsg('❌ '+(err.response?.data?.message||'Lỗi'),'error');}
              }}>Tạo nhà cung cấp</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}