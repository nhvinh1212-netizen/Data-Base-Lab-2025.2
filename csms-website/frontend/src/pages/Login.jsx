import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function Login() {
  const [form, setForm]       = useState({ username: '', password: '' });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);
  const [mounted, setMounted] = useState(false);
  const navigate              = useNavigate();

  useEffect(() => { setMounted(true); }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('http://localhost:3001/api/auth/login', form);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('role', res.data.role);
      if (res.data.role === 'admin')         navigate('/admin');
      else if (res.data.role === 'employee') navigate('/employee');
      else                                   navigate('/customer');
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng nhập thất bại');
      setLoading(false);
    }
  };

  return (
    <div style={s.page}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes float1 { 0%,100% { transform: translate(0,0) rotate(0deg); } 50% { transform: translate(20px,-30px) rotate(8deg); } }
        @keyframes float2 { 0%,100% { transform: translate(0,0) rotate(0deg); } 50% { transform: translate(-25px,20px) rotate(-6deg); } }
        @keyframes float3 { 0%,100% { transform: translate(0,0) rotate(0deg); } 50% { transform: translate(15px,25px) rotate(10deg); } }
        @keyframes fadeUp { from { opacity:0; transform: translateY(24px); } to { opacity:1; transform: translateY(0); } }
        @keyframes pulse-ring { 0% { box-shadow: 0 0 0 0 rgba(34,197,94,0.4); } 70% { box-shadow: 0 0 0 12px rgba(34,197,94,0); } 100% { box-shadow: 0 0 0 0 rgba(34,197,94,0); } }
        .login-input::placeholder { color: #b8c4d0; }
        .login-input:focus { border-color: #16a34a !important; box-shadow: 0 0 0 4px rgba(22,163,74,0.12) !important; }
        .login-btn:hover { transform: translateY(-2px); box-shadow: 0 16px 32px rgba(22,163,74,0.35) !important; }
        .login-btn:active { transform: translateY(0); }
        .role-pill:hover { transform: translateY(-3px); }
        .eye-btn:hover { opacity: 1 !important; }
      `}</style>

      {/* Decorative floating product blobs */}
      <div style={{ ...s.float, top:'8%', left:'7%', animation:'float1 7s ease-in-out infinite' }}>🥤</div>
      <div style={{ ...s.float, top:'15%', right:'10%', animation:'float2 9s ease-in-out infinite', fontSize:38 }}>🍪</div>
      <div style={{ ...s.float, bottom:'12%', left:'12%', animation:'float3 8s ease-in-out infinite', fontSize:34 }}>🧃</div>
      <div style={{ ...s.float, bottom:'20%', right:'8%', animation:'float1 10s ease-in-out infinite', fontSize:30 }}>🍫</div>
      <div style={{ ...s.float, top:'45%', left:'4%', animation:'float2 11s ease-in-out infinite', fontSize:26, opacity:0.5 }}>🥛</div>
      <div style={{ ...s.float, top:'55%', right:'5%', animation:'float3 9.5s ease-in-out infinite', fontSize:28, opacity:0.5 }}>🍜</div>

      {/* Ambient gradient blobs */}
      <div style={s.glowTop} />
      <div style={s.glowBottom} />

      <div style={{ ...s.card, opacity: mounted ? 1 : 0, transform: mounted ? 'translateY(0)' : 'translateY(24px)' }}>
        {/* Left panel — branding */}
        <div style={s.leftPanel}>
          <div style={s.leftPattern} />
          <div style={s.leftContent}>
            <div style={s.logoCircle}>
              <span style={{ fontSize: 38 }}>🏪</span>
            </div>
            <div style={s.brandName}>CSMS</div>
            <div style={s.brandTagline}>Convenience Store<br/>Management System</div>

            <div style={s.divider} />

            <div style={s.featureList}>
              {[
                { icon:'⚡', text:'Quản lý kho thời gian thực' },
                { icon:'🎁', text:'Khuyến mãi & tích điểm tự động' },
                { icon:'📊', text:'Báo cáo doanh thu trực quan' },
              ].map((f, i) => (
                <div key={i} style={{ ...s.featureItem, animation:`fadeUp .6s ease ${0.3 + i*0.1}s both` }}>
                  <span style={s.featureIcon}>{f.icon}</span>
                  <span>{f.text}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={s.leftFooter}>Nhóm 13 · HUST Database Project</div>
        </div>

        {/* Right panel — form */}
        <div style={s.rightPanel}>
          <div style={{ animation:'fadeUp .6s ease .15s both' }}>
            <div style={s.welcomeBadge}>👋 Chào mừng trở lại</div>
            <h1 style={s.formTitle}>Đăng nhập</h1>
            <p style={s.formSub}>Truy cập hệ thống quản lý cửa hàng của bạn</p>
          </div>

          <form onSubmit={handleLogin} style={{ marginTop: 28 }}>
            <div style={{ animation:'fadeUp .6s ease .25s both' }}>
              <label style={s.label}>Tên đăng nhập</label>
              <div style={s.inputWrap}>
                <span style={s.inputIcon}>👤</span>
                <input
                  className="login-input"
                  style={s.input}
                  placeholder="Nhập tên đăng nhập"
                  value={form.username}
                  onChange={e => setForm({ ...form, username: e.target.value })}
                  autoFocus
                />
              </div>
            </div>

            <div style={{ marginTop: 18, animation:'fadeUp .6s ease .35s both' }}>
              <label style={s.label}>Mật khẩu</label>
              <div style={s.inputWrap}>
                <span style={s.inputIcon}>🔒</span>
                <input
                  className="login-input"
                  style={{ ...s.input, paddingRight: 44 }}
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                />
                <button type="button" className="eye-btn" style={s.eyeBtn} onClick={() => setShowPw(!showPw)}>
                  {showPw ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            {error && (
              <div style={{ ...s.error, animation:'fadeUp .4s ease both' }}>
                <span>⚠️</span> {error}
              </div>
            )}

            <button className="login-btn" style={{ ...s.btn, opacity: loading ? 0.75 : 1, animation:'fadeUp .6s ease .45s both' }} type="submit" disabled={loading}>
              {loading ? (
                <span style={s.spinnerWrap}>
                  <span style={s.spinner} /> Đang xử lý...
                </span>
              ) : (
                <>Đăng nhập <span style={{ marginLeft: 4 }}>→</span></>
              )}
            </button>
          </form>

          <div style={{ ...s.roles, animation:'fadeUp .6s ease .55s both' }}>
            <div style={s.rolesLabel}>Dành cho</div>
            <div style={s.roleGrid}>
              {[
                { icon:'🛡️', label:'Admin', color:'#3b82f6', bg:'#eff6ff' },
                { icon:'🧑‍💼', label:'Nhân viên', color:'#16a34a', bg:'#f0fdf4' },
                { icon:'🛍️', label:'Khách hàng', color:'#9333ea', bg:'#faf5ff' },
              ].map((r, i) => (
                <div key={i} className="role-pill" style={{ ...s.rolePill, background:r.bg }}>
                  <span style={{ fontSize: 18 }}>{r.icon}</span>
                  <span style={{ color: r.color, fontWeight: 700, fontSize: 12 }}>{r.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div style={{ ...s.copyright, opacity: mounted ? 1 : 0 }}>
        © 2025 CSMS · Hệ thống quản lý chuỗi cửa hàng tiện lợi
      </div>
    </div>
  );
}

const s = {
  page: {
    minHeight: '100vh',
    width: '100%',
    background: 'linear-gradient(135deg, #f0fdf4 0%, #fefce8 45%, #eff6ff 100%)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Segoe UI', -apple-system, system-ui, sans-serif",
    position: 'relative',
    overflow: 'hidden',
    padding: '24px 16px',
  },

  glowTop: {
    position: 'absolute', top: -200, left: -100, width: 500, height: 500,
    background: 'radial-gradient(circle, rgba(34,197,94,0.12) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  glowBottom: {
    position: 'absolute', bottom: -200, right: -100, width: 500, height: 500,
    background: 'radial-gradient(circle, rgba(59,130,246,0.10) 0%, transparent 70%)',
    pointerEvents: 'none',
  },

  float: {
    position: 'absolute',
    fontSize: 32,
    opacity: 0.7,
    pointerEvents: 'none',
    filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.08))',
    userSelect: 'none',
  },

  card: {
    display: 'flex',
    width: '100%',
    maxWidth: 880,
    minHeight: 560,
    background: '#fff',
    borderRadius: 28,
    overflow: 'hidden',
    boxShadow: '0 30px 80px -20px rgba(15,40,25,0.25), 0 10px 30px -10px rgba(15,40,25,0.15)',
    position: 'relative',
    zIndex: 2,
    transition: 'opacity .6s ease, transform .6s ease',
  },

  leftPanel: {
    flex: '0 0 38%',
    background: 'linear-gradient(160deg, #16a34a 0%, #15803d 55%, #14532d 100%)',
    color: '#fff',
    padding: '44px 36px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
  },

  leftPattern: {
    position: 'absolute',
    inset: 0,
    backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.08) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.06) 0%, transparent 50%)',
    pointerEvents: 'none',
  },

  leftContent: { position: 'relative', zIndex: 1 },

  logoCircle: {
    width: 72, height: 72,
    background: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    marginBottom: 20,
    border: '1px solid rgba(255,255,255,0.25)',
    backdropFilter: 'blur(8px)',
    animation: 'pulse-ring 2.5s ease-in-out infinite',
  },

  brandName: {
    fontSize: 30,
    fontWeight: 800,
    letterSpacing: 2,
    marginBottom: 8,
  },

  brandTagline: {
    fontSize: 13.5,
    opacity: 0.85,
    lineHeight: 1.6,
    fontWeight: 500,
  },

  divider: {
    height: 1,
    background: 'rgba(255,255,255,0.2)',
    margin: '28px 0 24px',
  },

  featureList: { display: 'flex', flexDirection: 'column', gap: 16 },

  featureItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    fontSize: 13,
    fontWeight: 500,
    opacity: 0.95,
  },

  featureIcon: {
    width: 32, height: 32,
    background: 'rgba(255,255,255,0.15)',
    borderRadius: 10,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 15,
    flexShrink: 0,
  },

  leftFooter: {
    fontSize: 11,
    opacity: 0.6,
    position: 'relative',
    zIndex: 1,
    fontWeight: 500,
  },

  rightPanel: {
    flex: 1,
    padding: '48px 48px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },

  welcomeBadge: {
    display: 'inline-block',
    fontSize: 12,
    fontWeight: 700,
    color: '#16a34a',
    background: '#f0fdf4',
    padding: '6px 14px',
    borderRadius: 20,
    marginBottom: 14,
  },

  formTitle: {
    fontSize: 28,
    fontWeight: 800,
    color: '#0f172a',
    margin: '0 0 6px',
  },

  formSub: {
    fontSize: 14,
    color: '#94a3b8',
    margin: 0,
    fontWeight: 500,
  },

  label: {
    fontSize: 12,
    fontWeight: 700,
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    display: 'block',
    marginBottom: 7,
  },

  inputWrap: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },

  inputIcon: {
    position: 'absolute',
    left: 14,
    fontSize: 16,
    pointerEvents: 'none',
    opacity: 0.6,
  },

  input: {
    width: '100%',
    padding: '13px 14px 13px 42px',
    border: '1.5px solid #e2e8f0',
    borderRadius: 12,
    fontSize: 14,
    outline: 'none',
    color: '#0f172a',
    background: '#f8fafc',
    boxSizing: 'border-box',
    transition: 'border-color .15s, box-shadow .15s',
  },

  eyeBtn: {
    position: 'absolute',
    right: 10,
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: 16,
    opacity: 0.55,
    padding: 6,
    transition: 'opacity .15s',
  },

  error: {
    marginTop: 14,
    padding: '10px 14px',
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: 10,
    fontSize: 13,
    color: '#dc2626',
    fontWeight: 500,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },

  btn: {
    width: '100%',
    marginTop: 22,
    padding: '14px',
    background: 'linear-gradient(135deg, #16a34a, #15803d)',
    color: '#fff',
    border: 'none',
    borderRadius: 12,
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
    letterSpacing: 0.3,
    boxShadow: '0 10px 24px rgba(22,163,74,0.3)',
    transition: 'transform .18s, box-shadow .18s',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },

  spinnerWrap: { display: 'flex', alignItems: 'center', gap: 10 },
  spinner: {
    width: 15, height: 15,
    border: '2px solid rgba(255,255,255,0.4)',
    borderTopColor: '#fff',
    borderRadius: '50%',
    display: 'inline-block',
    animation: 'spin 0.7s linear infinite',
  },

  roles: {
    marginTop: 32,
    paddingTop: 22,
    borderTop: '1px solid #f1f5f9',
  },

  rolesLabel: {
    fontSize: 11,
    fontWeight: 700,
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },

  roleGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 10,
  },

  rolePill: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    padding: '12px 8px',
    borderRadius: 14,
    border: '1.5px solid transparent',
    cursor: 'default',
    transition: 'transform .2s',
  },

  copyright: {
    marginTop: 24,
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: 500,
    position: 'relative',
    zIndex: 2,
    transition: 'opacity .8s ease .3s',
  },
};