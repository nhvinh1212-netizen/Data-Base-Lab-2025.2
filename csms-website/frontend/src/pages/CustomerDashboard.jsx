import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const api = axios.create({ baseURL: 'http://localhost:3001/api' });
api.interceptors.request.use(cfg => {
  cfg.headers.Authorization = `Bearer ${localStorage.getItem('token')}`;
  return cfg;
});

const TIER = {
  Bronze:  { color: '#cd7f32', bg: '#fff8f0', next: 500,  icon: '🥉', label: 'Đồng' },
  Silver:  { color: '#8c8c8c', bg: '#f5f5f5', next: 2000, icon: '🥈', label: 'Bạc' },
  Gold:    { color: '#d48806', bg: '#fffbe6', next: 5000, icon: '🥇', label: 'Vàng' },
  Diamond: { color: '#1677ff', bg: '#e6f4ff', next: null, icon: '💎', label: 'Kim cương' },
};

export default function CustomerDashboard() {
  const [tab, setTab]         = useState('profile');
  const [profile, setProfile] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate              = useNavigate();

  const logout = () => { localStorage.clear(); navigate('/login'); };

  useEffect(() => {
    api.get('/customer/profile')
      .then(r => { setProfile(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (tab === 'history' && !history.length) {
      api.get('/customer/history').then(r => setHistory(r.data)).catch(() => {});
    }
  }, [tab]);

  const fmt = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f7ff', fontFamily: 'sans-serif' }}>
      <div style={{ textAlign: 'center', color: '#888' }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>🏪</div>
        <div>Đang tải...</div>
      </div>
    </div>
  );

  const tier    = profile ? (TIER[profile.MemberTier] || TIER.Bronze) : TIER.Bronze;
  const progress = profile && tier.next
    ? Math.min(100, Math.round(profile.TotalPointsEarned / tier.next * 100))
    : 100;

  return (
    <div style={s.page}>
      {/* Header */}
      <div style={{ ...s.header, background: `linear-gradient(135deg, ${tier.color}, ${tier.color}cc)` }}>
        <div style={s.headerLeft}>
          <div style={s.storeName}>🏪 CSMS</div>
          <div style={s.headerSub}>Cửa hàng tiện lợi</div>
        </div>
        <div style={s.headerRight}>
          <div style={s.headerName}>{profile?.FullName || 'Khách hàng'}</div>
          <button style={s.logoutBtn} onClick={logout}>Đăng xuất</button>
        </div>
      </div>

      <div style={s.content}>
        {/* Membership Card */}
        {profile && (
          <div style={{ ...s.memberCard, background: `linear-gradient(135deg, ${tier.color} 0%, ${tier.color}99 100%)` }}>
            {/* Card top */}
            <div style={s.cardTop}>
              <div>
                <div style={s.cardStoreName}>CSMS Member Card</div>
                <div style={s.cardName}>{profile.FullName}</div>
                <div style={s.cardPhone}>{profile.Phone}</div>
              </div>
              <div style={s.cardTierBadge}>
                <div style={s.cardTierIcon}>{tier.icon}</div>
                <div style={s.cardTierLabel}>{tier.label}</div>
              </div>
            </div>

            {/* Points */}
            <div style={s.cardPoints}>
              <div style={s.cardPointsMain}>
                <span style={s.cardPointsNumber}>{(profile.CurrentPoints || 0).toLocaleString()}</span>
                <span style={s.cardPointsUnit}> điểm</span>
              </div>
              <div style={s.cardPointsSub}>≈ {fmt(profile.RedeemableValueVND)} có thể dùng</div>
            </div>

            {/* Progress bar */}
            {tier.next && (
              <div style={s.cardProgress}>
                <div style={s.cardProgressBar}>
                  <div style={{ ...s.cardProgressFill, width: `${progress}%` }} />
                </div>
                <div style={s.cardProgressText}>
                  Còn <strong>{profile.PointsToNextTier}</strong> điểm lên hạng tiếp
                </div>
              </div>
            )}
            {!tier.next && (
              <div style={{ ...s.cardProgressText, textAlign: 'center', marginTop: 12 }}>
                🎉 Bạn đang ở hạng cao nhất!
              </div>
            )}

            {/* Card shine effect */}
            <div style={s.cardShine} />
          </div>
        )}

        {/* Tabs */}
        <div style={s.tabs}>
          {[['profile','👤 Thông tin'],['history','📋 Lịch sử điểm']].map(([k,v]) => (
            <button key={k} style={{ ...s.tabBtn, ...(tab===k ? s.tabBtnActive(tier.color) : {}) }}
              onClick={() => setTab(k)}>{v}</button>
          ))}
        </div>

        {/* ── PROFILE TAB ── */}
        {tab === 'profile' && profile && (
          <div style={s.section}>
            {/* Info card */}
            <div style={s.infoCard}>
              <div style={s.infoTitle}>Thông tin cá nhân</div>
              <div style={s.infoRow}>
                <span style={s.infoKey}>Họ tên</span>
                <span style={s.infoVal}>{profile.FullName}</span>
              </div>
              <div style={s.infoRow}>
                <span style={s.infoKey}>Số điện thoại</span>
                <span style={s.infoVal}>{profile.Phone}</span>
              </div>
              <div style={s.infoRow}>
                <span style={s.infoKey}>Thành viên từ</span>
                <span style={s.infoVal}>{profile.MemberSince}</span>
              </div>
              <div style={s.infoRow}>
                <span style={s.infoKey}>Tổng điểm tích lũy</span>
                <span style={{ ...s.infoVal, color: tier.color, fontWeight: 700 }}>
                  {(profile.TotalPointsEarned || 0).toLocaleString()} điểm
                </span>
              </div>
            </div>

            {/* Tier table */}
            <div style={s.infoCard}>
              <div style={s.infoTitle}>Bảng hạng thành viên</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                {Object.entries(TIER).map(([name, t]) => (
                  <div key={name} style={{
                    ...s.tierRow,
                    background: profile.MemberTier === name ? t.bg : '#fafafa',
                    border: `1.5px solid ${profile.MemberTier === name ? t.color : '#f0f0f0'}`,
                  }}>
                    <span style={{ fontSize: 20 }}>{t.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: t.color }}>{name}</div>
                      <div style={{ fontSize: 11, color: '#888' }}>
                        {t.next ? `Từ ${(name === 'Bronze' ? 0 : name === 'Silver' ? 500 : name === 'Gold' ? 2000 : 0).toLocaleString()} điểm` : 'Từ 5.000 điểm'}
                      </div>
                    </div>
                    {profile.MemberTier === name && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: t.color, background: t.bg, padding: '3px 10px', borderRadius: 20, border: `1px solid ${t.color}` }}>
                        Hạng của bạn
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Redeem info */}
            <div style={{ ...s.infoCard, background: '#f6ffed', border: '1.5px solid #b7eb8f' }}>
              <div style={s.infoTitle}>💡 Cách sử dụng điểm</div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.7, marginTop: 8 }}>
                <div>• Cứ <strong>1.000đ</strong> mua hàng = <strong>1 điểm</strong> tích lũy</div>
                <div>• <strong>1 điểm</strong> = <strong>100đ</strong> giảm giá khi thanh toán</div>
                <div>• Tối thiểu <strong>10 điểm</strong> mới được dùng</div>
                <div>• Tối đa <strong>50%</strong> giá trị hóa đơn</div>
              </div>
            </div>
          </div>
        )}

        {/* ── HISTORY TAB ── */}
        {tab === 'history' && (
          <div style={s.section}>
            {!history.length ? (
              <div style={s.empty}>
                <div style={{ fontSize: 40, marginBottom: 8 }}>🧾</div>
                <div style={{ color: '#aaa' }}>Chưa có giao dịch nào</div>
              </div>
            ) : (
              <div style={s.infoCard}>
                {history.map((r, i) => {
                  const isEarn   = r.TransactionType === 'earn';
                  const isRedeem = r.TransactionType === 'redeem';
                  return (
                    <div key={i} style={{ ...s.historyRow, borderBottom: i < history.length-1 ? '1px solid #f0f0f0' : 'none' }}>
                      <div style={{ ...s.historyIcon, background: isEarn ? '#f6ffed' : isRedeem ? '#fff2f0' : '#f5f5f5' }}>
                        {isEarn ? '➕' : isRedeem ? '➖' : '✏️'}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#333' }}>
                          {isEarn ? 'Tích điểm' : isRedeem ? 'Dùng điểm' : 'Điều chỉnh'}
                          {r.InvoiceID && <span style={{ fontSize: 11, color: '#aaa', fontWeight: 400 }}> · HĐ #{r.InvoiceID}</span>}
                        </div>
                        <div style={{ fontSize: 11, color: '#aaa', marginTop: 2 }}>
                          {new Date(r.CreatedAt).toLocaleString('vi-VN')}
                        </div>
                        {r.Note && <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{r.Note}</div>}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 15, fontWeight: 700, color: isEarn ? '#389e0d' : isRedeem ? '#ff4d4f' : '#888' }}>
                          {isEarn ? '+' : '-'}{r.Points}
                        </div>
                        <div style={{ fontSize: 11, color: '#aaa' }}>Còn {r.BalanceAfter} điểm</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  page: {
    minHeight: '100vh',
    background: '#f5f7fa',
    fontFamily: "'Segoe UI', system-ui, sans-serif",
  },
  header: {
    padding: '16px 24px',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    color: '#fff',
  },
  headerLeft: {},
  storeName:  { fontSize: 18, fontWeight: 800, letterSpacing: 1 },
  headerSub:  { fontSize: 11, opacity: 0.8, marginTop: 2 },
  headerRight: { display: 'flex', alignItems: 'center', gap: 12 },
  headerName: { fontSize: 13, fontWeight: 600 },
  logoutBtn:  { padding: '6px 14px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', borderRadius: 20, cursor: 'pointer', fontSize: 12 },

  content: { maxWidth: 480, margin: '0 auto', padding: '20px 16px' },

  memberCard: {
    borderRadius: 20,
    padding: '24px 24px 20px',
    color: '#fff',
    marginBottom: 20,
    position: 'relative',
    overflow: 'hidden',
    boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
  },
  cardTop:       { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  cardStoreName: { fontSize: 11, opacity: 0.8, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 },
  cardName:      { fontSize: 20, fontWeight: 800 },
  cardPhone:     { fontSize: 12, opacity: 0.75, marginTop: 4 },
  cardTierBadge: { textAlign: 'center' },
  cardTierIcon:  { fontSize: 36 },
  cardTierLabel: { fontSize: 11, fontWeight: 700, opacity: 0.9, marginTop: 2 },

  cardPoints:     { marginBottom: 16 },
  cardPointsMain: { display: 'flex', alignItems: 'baseline', gap: 4 },
  cardPointsNumber: { fontSize: 40, fontWeight: 900, lineHeight: 1 },
  cardPointsUnit:   { fontSize: 16, opacity: 0.8 },
  cardPointsSub:    { fontSize: 12, opacity: 0.75, marginTop: 4 },

  cardProgress:     { marginTop: 4 },
  cardProgressBar:  { height: 6, background: 'rgba(255,255,255,0.3)', borderRadius: 3, overflow: 'hidden', marginBottom: 6 },
  cardProgressFill: { height: '100%', background: '#fff', borderRadius: 3, transition: 'width .5s' },
  cardProgressText: { fontSize: 11, opacity: 0.85 },

  cardShine: {
    position: 'absolute', top: -60, right: -60,
    width: 200, height: 200,
    background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)',
    pointerEvents: 'none',
  },

  tabs: { display: 'flex', gap: 8, marginBottom: 16 },
  tabBtn: {
    flex: 1, padding: '10px', border: '1.5px solid #e0e0e0', borderRadius: 10,
    background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#888',
  },
  tabBtnActive: (color) => ({ borderColor: color, color, background: '#fff' }),

  section: { display: 'flex', flexDirection: 'column', gap: 12 },

  infoCard: {
    background: '#fff', borderRadius: 12, padding: '16px 20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  infoTitle: { fontSize: 13, fontWeight: 700, color: '#333', marginBottom: 12 },
  infoRow:   { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f5f5f5' },
  infoKey:   { fontSize: 13, color: '#888' },
  infoVal:   { fontSize: 13, fontWeight: 600, color: '#333' },

  tierRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 8 },

  empty: { textAlign: 'center', padding: '60px 0', color: '#aaa' },

  historyRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0' },
  historyIcon: { width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 },
};