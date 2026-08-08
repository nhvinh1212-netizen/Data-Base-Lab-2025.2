import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const api = axios.create({ baseURL: 'http://localhost:3001/api' });
api.interceptors.request.use(cfg => {
  cfg.headers.Authorization = `Bearer ${localStorage.getItem('token')}`;
  return cfg;
});

const TAB = {
  revenue:    { label: 'Doanh thu',     icon: '📊' },
  stock:      { label: 'Tồn kho',       icon: '📦' },
  expiring:   { label: 'Sắp hết hạn',  icon: '⚠️' },
  promotions: { label: 'Khuyến mãi',   icon: '🎁' },
  employees:  { label: 'Nhân viên',     icon: '👥' },
  customers:  { label: 'Khách hàng',   icon: '🧑‍🤝‍🧑' },
  payroll:    { label: 'Chốt lương',   icon: '💰' },
};

export default function AdminDashboard() {
  const [tab, setTab]         = useState('revenue');
  const [data, setData]       = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg]         = useState({ text:'', type:'success' });
  const navigate              = useNavigate();

  const [empForm, setEmpForm] = useState({ fullName:'', shift:'', baseSalary:'', username:'', password:'' });
  const [payForm, setPayForm] = useState({ month: new Date().getMonth()+1, year: new Date().getFullYear() });
  const [payrollData, setPayrollData]   = useState([]);
const [loadingPayroll, setLoadingPayroll] = useState(false);
const [editingRow, setEditingRow]     = useState(null); // { employeeID, totalShifts, bonus, deductions }
  const [promoForm, setPromoForm] = useState({ promotionName:'', startDate:'', endDate:'', description:'' });
  const [selectedPromo, setSelectedPromo] = useState(null);
  const [discounts, setDiscounts] = useState([]);
  const [products, setProducts]   = useState([]);
  const [discountForm, setDiscountForm] = useState({ productID:'', discountPercent:'', maxDiscountAmount:'' });

  const logout = () => { localStorage.clear(); navigate('/login'); };
  const showMsg = (text, type='success') => { setMsg({ text, type }); setTimeout(() => setMsg({ text:'', type:'success' }), 3000); };

  const load = async (t) => {
    if (t === 'promotions') {
      setLoading(true);
      try {
        const [pr, pd] = await Promise.all([api.get('/admin/promotions'), api.get('/admin/products')]);
        setData(pr.data); setProducts(pd.data);
      } catch { setData([]); }
      setLoading(false); return;
    }
    if (t === 'employees' || t === 'payroll') {
      setLoading(true);
      try { const r = await api.get('/admin/employees'); setData(r.data); } catch { setData([]); }
      setLoading(false); return;
    }
    setLoading(true);
    try { const r = await api.get(`/admin/${t}`); setData(r.data); } catch { setData([]); }
    setLoading(false);
  };

  const loadPayroll = async (month, year) => {
  setLoadingPayroll(true);
  try {
    const r = await api.get(`/admin/payroll/${month}/${year}`);
    setPayrollData(r.data);
  } catch { setPayrollData([]); }
  setLoadingPayroll(false);
};

  useEffect(() => {
  load(tab);
  if (tab === 'payroll') loadPayroll(payForm.month, payForm.year);
}, [tab]);

  const addEmployee = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/employees', empForm);
      showMsg('✅ Tạo nhân viên thành công');
      setEmpForm({ fullName:'', shift:'', baseSalary:'', username:'', password:'' });
      load('employees');
    } catch (err) { showMsg('❌ ' + (err.response?.data?.message || 'Lỗi'), 'error'); }
  };

  const closePayroll = async (e) => {
    e.preventDefault();
    try {
      const r = await api.post('/admin/payroll/close', payForm);
      showMsg('✅ ' + r.data.message);
    } catch (err) { showMsg('❌ ' + (err.response?.data?.message || 'Lỗi'), 'error'); }
  };

  const fmt = (n) => Number(n || 0).toLocaleString('vi-VN');

  // ── Styles ──────────────────────────────────────────────────
  const c = {
    blue:   '#1677ff',
    green:  '#52c41a',
    red:    '#ff4d4f',
    orange: '#fa8c16',
    gray:   '#f5f7fa',
    border: '#e8eaed',
    text:   '#1a1a2e',
    muted:  '#8c8c8c',
  };

  const s = {
    page:    { fontFamily: "'Segoe UI', system-ui, sans-serif", minHeight:'100vh', background: c.gray, display:'flex', flexDirection:'column' },
    header:  { background:'linear-gradient(135deg, #1677ff, #0958d9)', color:'#fff', padding:'0 32px', height:60, display:'flex', alignItems:'center', justifyContent:'space-between', boxShadow:'0 2px 12px rgba(22,119,255,0.3)', flexShrink:0 },
    hLeft:   { display:'flex', alignItems:'center', gap:12 },
    hLogo:   { fontSize:24 },
    hTitle:  { fontSize:18, fontWeight:800, letterSpacing:1 },
    hSub:    { fontSize:11, opacity:0.75 },
    hRight:  { display:'flex', alignItems:'center', gap:12 },
    hUser:   { fontSize:13, opacity:0.9 },
    hBtn:    { padding:'6px 16px', background:'rgba(255,255,255,0.15)', color:'#fff', border:'1px solid rgba(255,255,255,0.3)', borderRadius:20, cursor:'pointer', fontSize:12, fontWeight:600 },
    sidebar: { width:200, background:'#fff', borderRight:`1px solid ${c.border}`, padding:'16px 0', flexShrink:0 },
    navItem: (active) => ({
      display:'flex', alignItems:'center', gap:10, padding:'11px 20px',
      cursor:'pointer', fontSize:13, fontWeight: active ? 700 : 500,
      color: active ? c.blue : c.text,
      background: active ? '#e6f4ff' : 'transparent',
      borderRight: active ? `3px solid ${c.blue}` : '3px solid transparent',
      transition:'all .15s',
    }),
    navIcon: { fontSize:16, width:20, textAlign:'center' },
    main:    { flex:1, display:'flex', overflow:'hidden' },
    content: { flex:1, padding:28, overflowY:'auto' },
    pageTitle: { fontSize:20, fontWeight:800, color:c.text, marginBottom:24, display:'flex', alignItems:'center', gap:10 },
    card:    { background:'#fff', borderRadius:12, padding:24, marginBottom:20, boxShadow:'0 1px 4px rgba(0,0,0,0.06)', border:`1px solid ${c.border}` },
    cardTitle: { fontSize:14, fontWeight:700, color:c.text, marginBottom:16, paddingBottom:12, borderBottom:`1px solid ${c.border}` },
    table:   { width:'100%', borderCollapse:'collapse' },
    th:      { padding:'10px 14px', textAlign:'left', fontSize:12, fontWeight:700, color:c.muted, textTransform:'uppercase', letterSpacing:0.5, borderBottom:`2px solid ${c.border}`, background:'#fafbfc' },
    td:      { padding:'12px 14px', fontSize:13, borderBottom:`1px solid ${c.border}`, color:c.text },
    input:   { width:'100%', padding:'9px 12px', border:`1.5px solid ${c.border}`, borderRadius:8, fontSize:13, outline:'none', boxSizing:'border-box', marginBottom:10, background:'#fafbfc', color:'#1a1a2e' },
    label:   { fontSize:12, fontWeight:600, color:c.muted, textTransform:'uppercase', letterSpacing:0.5, display:'block', marginBottom:6 },
    btnPrimary: { padding:'10px 24px', background:`linear-gradient(135deg, ${c.blue}, #0958d9)`, color:'#fff', border:'none', borderRadius:8, cursor:'pointer', fontSize:13, fontWeight:700, boxShadow:`0 2px 8px rgba(22,119,255,0.3)` },
    btnDanger:  { padding:'6px 14px', background:'#fff2f0', color:c.red, border:`1px solid #ffccc7`, borderRadius:6, cursor:'pointer', fontSize:12, fontWeight:600 },
    btnGhost:   { padding:'6px 14px', background:'#f0f0f0', color:c.muted, border:'none', borderRadius:6, cursor:'pointer', fontSize:12 },
    badge: (color, bg) => ({ padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:700, color, background:bg, display:'inline-block' }),
    msgBox: (type) => ({
      padding:'12px 16px', borderRadius:8, marginBottom:20, fontSize:13, fontWeight:500,
      background: type==='error' ? '#fff2f0' : '#f6ffed',
      border: `1px solid ${type==='error' ? '#ffccc7' : '#b7eb8f'}`,
      color: type==='error' ? '#cf1322' : '#389e0d',
    }),
    row2: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 },
    formGrid: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:16 },
  };

  const renderTable = (rows, cols) => {
    if (!rows.length) return <div style={{ textAlign:'center', padding:'40px 0', color:c.muted, fontSize:13 }}>Không có dữ liệu.</div>;
    const keys = cols || Object.keys(rows[0]);
    return (
      <div style={{ overflowX:'auto' }}>
        <table style={s.table}>
          <thead><tr>{keys.map(k => <th key={k} style={s.th}>{k}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={i} style={{ background: i%2===0 ? '#fff' : '#fafbfc' }}>
              {keys.map(k => <td key={k} style={s.td}>{r[k] ?? '—'}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
    );
  };

  return (
    <div style={s.page}>
      {/* Header */}
      <div style={s.header}>
        <div style={s.hLeft}>
          <span style={s.hLogo}>🏪</span>
          <div>
            <div style={s.hTitle}>CSMS</div>
            <div style={s.hSub}>Admin Dashboard</div>
          </div>
        </div>
        <div style={s.hRight}>
          <span style={s.hUser}>👤 Admin</span>
          <button style={s.hBtn} onClick={logout}>Đăng xuất</button>
        </div>
      </div>

      <div style={s.main}>
        {/* Sidebar */}
        <div style={s.sidebar}>
          <div style={{ padding:'8px 20px 16px', fontSize:10, fontWeight:700, color:c.muted, textTransform:'uppercase', letterSpacing:1 }}>Menu</div>
          {Object.entries(TAB).map(([k, v]) => (
            <div key={k} style={s.navItem(tab===k)} onClick={() => { setTab(k); setMsg({ text:'', type:'success' }); }}>
              <span style={s.navIcon}>{v.icon}</span>
              <span>{v.label}</span>
            </div>
          ))}
        </div>

        {/* Main content */}
        <div style={s.content}>
          {msg.text && <div style={s.msgBox(msg.type)}>{msg.text}</div>}

          <div style={s.pageTitle}>
            <span>{TAB[tab]?.icon}</span>
            <span>{TAB[tab]?.label}</span>
          </div>

          {/* ── DOANH THU / SẮP HẾT HẠN / KHÁCH HÀNG ── */}
          {['revenue','expiring','customers'].includes(tab) && (
            <div style={s.card}>
              <div style={s.cardTitle}>{TAB[tab]?.label}</div>
              {loading ? <div style={{ textAlign:'center', padding:40, color:c.muted }}>⏳ Đang tải...</div> : renderTable(data)}
            </div>
          )}

          {/* ── TỒN KHO ── */}
          {tab === 'stock' && (
            <div style={s.card}>
              <div style={s.cardTitle}>Tồn kho theo từng lô hàng</div>
              {loading ? <div style={{ textAlign:'center', padding:40, color:c.muted }}>⏳ Đang tải...</div> : (
                <div style={{ overflowX:'auto' }}>
                  <table style={s.table}>
                    <thead><tr>
                      {['Batch ID','Sản phẩm','ĐV','Danh mục','Kho','Kệ','Tổng','Ngày nhập','HSD','Còn (ngày)'].map(h => (
                        <th key={h} style={s.th}>{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>{data.map((r, i) => (
                      <tr key={i} style={{ background: r.DaysUntilExpiry <= 7 ? '#fff1f0' : r.DaysUntilExpiry <= 30 ? '#fffbe6' : i%2===0 ? '#fff' : '#fafbfc' }}>
                        <td style={s.td}><span style={{ fontWeight:700, color:c.blue }}>#{r.BatchID}</span></td>
                        <td style={s.td}><strong>{r.ProductName}</strong></td>
                        <td style={s.td}>{r.Unit}</td>
                        <td style={s.td}>{r.CategoryName}</td>
                        <td style={s.td}>{r.StockQuantity}</td>
                        <td style={s.td}>{r.ShelfQuantity}</td>
                        <td style={s.td}><strong>{r.TotalRemaining}</strong></td>
                        <td style={s.td}>{r.ImportDate?.slice(0,10)}</td>
                        <td style={{ ...s.td, color: r.DaysUntilExpiry<=30 ? c.orange : c.text, fontWeight: r.DaysUntilExpiry<=30 ? 700 : 400 }}>
                          {r.ExpiryDate?.slice(0,10)}
                        </td>
                        <td style={s.td}>
                          <span style={s.badge(
                            r.DaysUntilExpiry<=7 ? c.red : r.DaysUntilExpiry<=30 ? c.orange : '#389e0d',
                            r.DaysUntilExpiry<=7 ? '#fff1f0' : r.DaysUntilExpiry<=30 ? '#fff7e6' : '#f6ffed'
                          )}>
                            {r.DaysUntilExpiry<=30 ? `⚠️ ${r.DaysUntilExpiry}` : r.DaysUntilExpiry} ngày
                          </span>
                        </td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ── KHUYẾN MÃI ── */}
          {tab === 'promotions' && (
            <>
              <div style={s.card}>
                <div style={s.cardTitle}>➕ Tạo chương trình khuyến mãi mới</div>
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await api.post('/admin/promotions', promoForm);
                    showMsg('✅ Tạo KM thành công');
                    setPromoForm({ promotionName:'', startDate:'', endDate:'', description:'' });
                    load('promotions');
                  } catch (err) { showMsg('❌ ' + (err.response?.data?.message||'Lỗi'), 'error'); }
                }}>
                  <div style={{ marginBottom:10 }}>
                    <label style={s.label}>Tên chương trình *</label>
                    <input style={s.input} placeholder="VD: Khuyến mãi hè 2025" required
                      value={promoForm.promotionName}
                      onChange={e => setPromoForm({...promoForm, promotionName: e.target.value})} />
                  </div>
                  <div style={s.row2}>
                    <div>
                      <label style={s.label}>Ngày bắt đầu *</label>
                      <input style={s.input} type="date" required value={promoForm.startDate}
                        onChange={e => setPromoForm({...promoForm, startDate: e.target.value})} />
                    </div>
                    <div>
                      <label style={s.label}>Ngày kết thúc *</label>
                      <input style={s.input} type="date" required value={promoForm.endDate}
                        onChange={e => setPromoForm({...promoForm, endDate: e.target.value})} />
                    </div>
                  </div>
                  <div style={{ marginBottom:16 }}>
                    <label style={s.label}>Mô tả</label>
                    <input style={s.input} placeholder="Mô tả ngắn về chương trình..."
                      value={promoForm.description}
                      onChange={e => setPromoForm({...promoForm, description: e.target.value})} />
                  </div>
                  <button style={s.btnPrimary} type="submit">🎁 Tạo khuyến mãi</button>
                </form>
              </div>

              <div style={s.card}>
                <div style={s.cardTitle}>Danh sách chương trình khuyến mãi</div>
                {loading ? <div style={{ textAlign:'center', padding:40, color:c.muted }}>⏳ Đang tải...</div> : (
                  <div style={{ overflowX:'auto' }}>
                    <table style={s.table}>
                      <thead><tr>
                        {['ID','Tên chương trình','Bắt đầu','Kết thúc','Trạng thái','Số SP',''].map(h=>(
                          <th key={h} style={s.th}>{h}</th>
                        ))}
                      </tr></thead>
                      <tbody>
                        {data.map((p, i) => {
                          const now = new Date(), start = new Date(p.StartDate), end = new Date(p.EndDate);
                          const active = now>=start && now<=end, coming = now<start;
                          return (
                            <tr key={i} style={{ background: active ? '#f6ffed' : i%2===0 ? '#fff' : '#fafbfc' }}>
                              <td style={s.td}><span style={{ fontWeight:700, color:c.blue }}>#{p.PromotionID}</span></td>
                              <td style={s.td}><strong>{p.PromotionName}</strong><div style={{ fontSize:11, color:c.muted, marginTop:2 }}>{p.Description}</div></td>
                              <td style={s.td}>{p.StartDate?.slice(0,10)}</td>
                              <td style={s.td}>{p.EndDate?.slice(0,10)}</td>
                              <td style={s.td}>
                                <span style={s.badge(
                                  active ? '#389e0d' : coming ? c.blue : c.muted,
                                  active ? '#f6ffed' : coming ? '#e6f4ff' : '#f5f5f5'
                                )}>
                                  {active ? '🟢 Đang chạy' : coming ? '🔵 Sắp tới' : '⚫ Kết thúc'}
                                </span>
                              </td>
                              <td style={s.td}><strong>{p.TotalProducts}</strong> sản phẩm</td>
                              <td style={s.td}>
                                <button
                                  style={{ padding:'6px 14px', fontSize:12, background: selectedPromo?.PromotionID===p.PromotionID ? '#fff2f0' : '#e6f4ff', color: selectedPromo?.PromotionID===p.PromotionID ? c.red : c.blue, border:'none', borderRadius:6, cursor:'pointer', fontWeight:600 }}
                                  onClick={async () => {
                                    if (selectedPromo?.PromotionID===p.PromotionID) { setSelectedPromo(null); setDiscounts([]); }
                                    else { setSelectedPromo(p); const r = await api.get(`/admin/promotions/${p.PromotionID}/discounts`); setDiscounts(r.data); }
                                  }}>
                                  {selectedPromo?.PromotionID===p.PromotionID ? '✕ Đóng' : '⚙️ Quản lý SP'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {selectedPromo && (
                <div style={{ ...s.card, borderLeft:`4px solid ${c.blue}` }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
                    <div>
                      <div style={{ fontSize:16, fontWeight:800, color:c.blue }}>🎁 {selectedPromo.PromotionName}</div>
                      <div style={{ fontSize:12, color:c.muted, marginTop:4 }}>{selectedPromo.StartDate?.slice(0,10)} → {selectedPromo.EndDate?.slice(0,10)}</div>
                    </div>
                  </div>
                  <div style={{ background:'#f8faff', borderRadius:8, padding:16, marginBottom:16, border:`1px solid #d6e4ff` }}>
                    <div style={{ fontSize:13, fontWeight:700, marginBottom:12, color:c.blue }}>➕ Thêm sản phẩm vào KM</div>
                    <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr 1fr auto', gap:8, alignItems:'end' }}>
                      <div>
                        <label style={s.label}>Sản phẩm</label>
                        <select style={{ ...s.input, marginBottom:0 }}
                          value={discountForm.productID}
                          onChange={e => setDiscountForm({...discountForm, productID: e.target.value})}>
                          <option value="">-- Chọn sản phẩm --</option>
                          {products.map(p => (
                            <option key={p.ProductID} value={p.ProductID}>{p.Name} — {fmt(p.BasePrice)}đ</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={s.label}>% Giảm</label>
                        <input style={{ ...s.input, marginBottom:0 }} type="number" placeholder="20" min={1} max={100}
                          value={discountForm.discountPercent}
                          onChange={e => setDiscountForm({...discountForm, discountPercent: e.target.value})} />
                      </div>
                      <div>
                        <label style={s.label}>Giảm tối đa (đ)</label>
                        <input style={{ ...s.input, marginBottom:0 }} type="number" placeholder="Không giới hạn"
                          value={discountForm.maxDiscountAmount}
                          onChange={e => setDiscountForm({...discountForm, maxDiscountAmount: e.target.value})} />
                      </div>
                      <button style={{ ...s.btnPrimary, padding:'9px 20px' }} onClick={async () => {
                        if (!discountForm.productID || !discountForm.discountPercent) { showMsg('⚠️ Chọn SP và nhập % giảm', 'error'); return; }
                        try {
                          await api.post(`/admin/promotions/${selectedPromo.PromotionID}/discounts`, discountForm);
                          const r = await api.get(`/admin/promotions/${selectedPromo.PromotionID}/discounts`);
                          setDiscounts(r.data);
                          setDiscountForm({ productID:'', discountPercent:'', maxDiscountAmount:'' });
                          load('promotions');
                          showMsg('✅ Đã thêm sản phẩm');
                        } catch (err) { showMsg('❌ '+(err.response?.data?.message||'Lỗi'), 'error'); }
                      }}>Thêm</button>
                    </div>
                  </div>
                  {discounts.length === 0 ? (
                    <div style={{ textAlign:'center', padding:'24px 0', color:c.muted, fontSize:13 }}>Chưa có sản phẩm nào trong KM này.</div>
                  ) : (
                    <table style={s.table}>
                      <thead><tr>
                        {['Sản phẩm','Giá gốc','Giảm %','Tối đa','Giá sau KM',''].map(h=><th key={h} style={s.th}>{h}</th>)}
                      </tr></thead>
                      <tbody>{discounts.map((d, i) => {
                        const amt = Math.min(d.BasePrice*d.DiscountPercent/100, d.MaxDiscountAmount||Infinity);
                        return (
                          <tr key={i}>
                            <td style={s.td}><strong>{d.ProductName}</strong></td>
                            <td style={s.td}>{fmt(d.BasePrice)}đ</td>
                            <td style={{ ...s.td, color:c.red, fontWeight:700 }}>{d.DiscountPercent}%</td>
                            <td style={s.td}>{d.MaxDiscountAmount ? fmt(d.MaxDiscountAmount)+'đ' : '—'}</td>
                            <td style={{ ...s.td, color:'#389e0d', fontWeight:700 }}>{fmt(Math.round(d.BasePrice-amt))}đ</td>
                            <td style={s.td}>
                              <button style={s.btnDanger} onClick={async () => {
                                await api.delete(`/admin/promotions/discounts/${d.DiscountID}`);
                                const r = await api.get(`/admin/promotions/${selectedPromo.PromotionID}/discounts`);
                                setDiscounts(r.data); load('promotions'); showMsg('✅ Đã xóa');
                              }}>Xóa</button>
                            </td>
                          </tr>
                        );
                      })}</tbody>
                    </table>
                  )}
                </div>
              )}
            </>
          )}

          {/* ── NHÂN VIÊN ── */}
          {tab === 'employees' && (
            <>
              <div style={s.card}>
                <div style={s.cardTitle}>➕ Thêm nhân viên mới</div>
                <form onSubmit={addEmployee}>
                  <div style={s.formGrid}>
                    <div>
                      <label style={s.label}>Họ tên *</label>
                      <input style={s.input} placeholder="Nguyễn Văn A" required value={empForm.fullName} onChange={e => setEmpForm({...empForm, fullName:e.target.value})} />
                    </div>
                    <div>
                      <label style={s.label}>Ca làm</label>
                      <input style={s.input} placeholder="Sáng / Chiều / Tối" value={empForm.shift} onChange={e => setEmpForm({...empForm, shift:e.target.value})} />
                    </div>
                    <div>
                      <label style={s.label}>Lương cơ bản (đ/ca) *</label>
                      <input style={s.input} type="number" placeholder="150000" required value={empForm.baseSalary} onChange={e => setEmpForm({...empForm, baseSalary:e.target.value})} />
                    </div>
                    <div>
                      <label style={s.label}>Tên đăng nhập *</label>
                      <input style={s.input} placeholder="username" required value={empForm.username} onChange={e => setEmpForm({...empForm, username:e.target.value})} />
                    </div>
                  </div>
                  <div style={{ marginBottom:16 }}>
                    <label style={s.label}>Mật khẩu *</label>
                    <input style={s.input} type="password" placeholder="••••••••" required value={empForm.password} onChange={e => setEmpForm({...empForm, password:e.target.value})} />
                  </div>
                  <button style={s.btnPrimary} type="submit">👤 Tạo nhân viên</button>
                </form>
              </div>
              <div style={s.card}>
                <div style={s.cardTitle}>Danh sách nhân viên</div>
                {loading ? <div style={{ textAlign:'center', padding:40, color:c.muted }}>⏳ Đang tải...</div> : renderTable(data)}
              </div>
            </>
          )}

          {tab === 'payroll' && (
  <>
    {/* Chọn tháng/năm */}
    <div style={s.card}>
      <div style={s.cardTitle}>📅 Chọn tháng xem & chốt lương</div>
      <div style={{ display:'flex', gap:12, alignItems:'flex-end', flexWrap:'wrap' }}>
        <div>
          <label style={s.label}>Tháng</label>
          <input style={{ ...s.input, width:100 }} type="number" min={1} max={12}
            value={payForm.month}
            onChange={e => setPayForm({...payForm, month:+e.target.value})} />
        </div>
        <div>
          <label style={s.label}>Năm</label>
          <input style={{ ...s.input, width:110 }} type="number" min={2024}
            value={payForm.year}
            onChange={e => setPayForm({...payForm, year:+e.target.value})} />
        </div>
        <button style={s.btnPrimary} onClick={() => loadPayroll(payForm.month, payForm.year)}>
          🔍 Xem dữ liệu
        </button>
        <button style={{ ...s.btnPrimary, background:'linear-gradient(135deg,#389e0d,#237804)', boxShadow:'0 2px 8px rgba(56,158,13,0.3)' }}
          onClick={async () => {
            try {
              const r = await api.post('/admin/payroll/close', payForm);
              showMsg('✅ ' + r.data.message);
              loadPayroll(payForm.month, payForm.year);
            } catch (err) { showMsg('❌ ' + (err.response?.data?.message||'Lỗi'), 'error'); }
          }}>
          💰 Chốt lương tháng {payForm.month}/{payForm.year}
        </button>
      </div>
    </div>

    {/* Bảng nhập liệu */}
    <div style={s.card}>
      <div style={s.cardTitle}>
        👥 Bảng lương tháng {payForm.month}/{payForm.year}
        <span style={{ fontSize:12, fontWeight:400, color:c.muted, marginLeft:8 }}>
          Click vào hàng để chỉnh sửa số ca, thưởng, khấu trừ
        </span>
      </div>
      {loadingPayroll ? (
        <div style={{ textAlign:'center', padding:40, color:c.muted }}>⏳ Đang tải...</div>
      ) : (
        <div style={{ overflowX:'auto' }}>
          <table style={s.table}>
            <thead><tr>
              {['Nhân viên','Ca','Lương/ca','Số ca','Thưởng (đ)','Khấu trừ (đ)','Lương dự tính','Thực lĩnh',''].map(h => (
                <th key={h} style={s.th}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {payrollData.map((row, i) => {
                const isEditing = editingRow?.employeeID === row.EmployeeID;
                const shifts    = isEditing ? editingRow.totalShifts : (row.TotalShifts || 0);
                const bonus     = isEditing ? editingRow.bonus       : (row.Bonus || 0);
                const deduct    = isEditing ? editingRow.deductions  : (row.Deductions || 0);
                const estimated = shifts * row.BaseSalary + +bonus - +deduct;

                return (
                  <tr key={i} style={{ background: isEditing ? '#e6f4ff' : i%2===0 ? '#fff' : '#fafbfc' }}>
                    <td style={s.td}><strong>{row.FullName}</strong></td>
                    <td style={s.td}>{row.Shift || '—'}</td>
                    <td style={s.td}>{Number(row.BaseSalary).toLocaleString('vi-VN')}đ</td>

                    {/* Số ca */}
                    <td style={s.td}>
                      {isEditing ? (
                        <input style={{ ...s.input, width:70, marginBottom:0, padding:'5px 8px' }} type="number" min={0}
                          value={editingRow.totalShifts}
                          onChange={e => setEditingRow({...editingRow, totalShifts:+e.target.value})} />
                      ) : <span>{row.TotalShifts ?? '—'}</span>}
                    </td>

                    {/* Thưởng */}
                    <td style={s.td}>
                      {isEditing ? (
                        <input style={{ ...s.input, width:110, marginBottom:0, padding:'5px 8px' }} type="number" min={0}
                          value={editingRow.bonus}
                          onChange={e => setEditingRow({...editingRow, bonus:+e.target.value})} />
                      ) : <span style={{ color: row.Bonus > 0 ? '#389e0d' : c.muted }}>{row.Bonus > 0 ? '+'+Number(row.Bonus).toLocaleString('vi-VN')+'đ' : '—'}</span>}
                    </td>

                    {/* Khấu trừ */}
                    <td style={s.td}>
                      {isEditing ? (
                        <input style={{ ...s.input, width:110, marginBottom:0, padding:'5px 8px' }} type="number" min={0}
                          value={editingRow.deductions}
                          onChange={e => setEditingRow({...editingRow, deductions:+e.target.value})} />
                      ) : <span style={{ color: row.Deductions > 0 ? c.red : c.muted }}>{row.Deductions > 0 ? '-'+Number(row.Deductions).toLocaleString('vi-VN')+'đ' : '—'}</span>}
                    </td>

                    {/* Lương dự tính */}
                    <td style={{ ...s.td, color: c.blue, fontWeight:600 }}>
                      {Number(estimated).toLocaleString('vi-VN')}đ
                    </td>

                    {/* Thực lĩnh (sau khi chốt) */}
                    <td style={{ ...s.td, fontWeight:700, color: row.NetSalary ? '#389e0d' : c.muted }}>
                      {row.NetSalary ? Number(row.NetSalary).toLocaleString('vi-VN')+'đ' : '⏳ Chưa chốt'}
                    </td>

                    {/* Nút thao tác */}
                    <td style={s.td}>
                      {isEditing ? (
                        <div style={{ display:'flex', gap:6 }}>
                          <button style={{ padding:'5px 12px', background:'#f6ffed', color:'#389e0d', border:'1px solid #b7eb8f', borderRadius:6, cursor:'pointer', fontSize:12, fontWeight:600 }}
                            onClick={async () => {
                              try {
                                await api.put('/admin/payroll', { employeeID:row.EmployeeID, month:payForm.month, year:payForm.year, totalShifts:editingRow.totalShifts, bonus:editingRow.bonus, deductions:editingRow.deductions });
                                showMsg('✅ Đã lưu');
                                setEditingRow(null);
                                loadPayroll(payForm.month, payForm.year);
                              } catch (err) { showMsg('❌ '+(err.response?.data?.message||'Lỗi'), 'error'); }
                            }}>Lưu</button>
                          <button style={{ padding:'5px 10px', background:'#f5f5f5', border:'none', borderRadius:6, cursor:'pointer', fontSize:12 }}
                            onClick={() => setEditingRow(null)}>Hủy</button>
                        </div>
                      ) : (
                        <button style={{ padding:'5px 12px', background:'#e6f4ff', color:c.blue, border:'1px solid #91caff', borderRadius:6, cursor:'pointer', fontSize:12, fontWeight:600 }}
                          onClick={() => setEditingRow({ employeeID:row.EmployeeID, totalShifts:row.TotalShifts||0, bonus:row.Bonus||0, deductions:row.Deductions||0 })}>
                          ✏️ Sửa
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  </>
)}
        </div>
      </div>
    </div>
  );
}