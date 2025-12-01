// frontend/src/App.js
import React, { useState, useEffect } from 'react';
import './styles.css';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5010';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [me, setMe] = useState(null);

  useEffect(() => {
    if (!token) {
      setMe(null);
      return;
    }
    fetch(`${API}/api/auth/me`, { headers: { Authorization: 'Bearer ' + token } })
      .then((r) => r.json())
      .then((d) => {
        if (d && d._id) setMe(d);
        else {
          setToken('');
          localStorage.removeItem('token');
          setMe(null);
        }
      })
      .catch(() => {
        setToken('');
        localStorage.removeItem('token');
        setMe(null);
      });
  }, [token]);

  if (!token) return <Auth setToken={(t) => { setToken(t); localStorage.setItem('token', t); }} />;

  if (!me) return <div className="loading">Loading...</div>;

  return me.role === 'manager'
    ? <ManagerApp me={me} token={token} logout={() => { localStorage.removeItem('token'); setToken(''); setMe(null); }} />
    : <EmployeeApp me={me} token={token} logout={() => { localStorage.removeItem('token'); setToken(''); setMe(null); }} />;
}

/* ================= AUTH ================= */
function Auth({ setToken }) {
  const [isRegister, setIsRegister] = useState(false);
  const [roleChoice, setRoleChoice] = useState('employee');
  const [form, setForm] = useState({ name: '', email: '', password: '', entityId: '' });
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const url = `${API}/api/auth/${isRegister ? 'register' : 'login'}`;
      const body = { email: form.email, password: form.password, role: roleChoice, entityId: form.entityId };
      if (isRegister) body.name = form.name;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      setLoading(false);
      if (!data.token) { alert(data.msg || 'Error'); return; }
      // For login ensure server returned same role (extra safety)
      if (!isRegister && data.user && data.user.role !== roleChoice) {
        alert(`This account is a ${data.user.role}. Please login with matching role.`);
        return;
      }
      setToken(data.token);
    } catch (err) {
      setLoading(false);
      alert('Network error');
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand"><h1>Leave<span>Board</span></h1><p className="tag">Leave management</p></div>

        <form onSubmit={submit} className="auth-form">
          {isRegister && <>
            <label>Name</label>
            <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
          </>}
          <label>Email</label>
          <input required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} type="email" placeholder="you@example.com" />
          <label>Password</label>
          <input required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} type="password" placeholder="password" />

          <label>{roleChoice === 'employee' ? 'Employee ID' : 'Manager ID'}</label>
          <input required value={form.entityId} onChange={e => setForm({ ...form, entityId: e.target.value.trim().toUpperCase() })} placeholder={roleChoice === 'employee' ? 'EMP001' : 'MGR01'} />

          <div className="role-row">
            <label className="role-label">Role</label>
            <div className="role-options">
              <label className={roleChoice === 'employee' ? 'pill active' : 'pill'}>
                <input type="radio" name="role" value="employee" checked={roleChoice === 'employee'} onChange={() => setRoleChoice('employee')} />
                Employee
              </label>
              <label className={roleChoice === 'manager' ? 'pill active' : 'pill'}>
                <input type="radio" name="role" value="manager" checked={roleChoice === 'manager'} onChange={() => setRoleChoice('manager')} />
                Manager
              </label>
            </div>
          </div>

          <button className="btn primary" type="submit" disabled={loading}>{loading ? 'Please wait...' : (isRegister ? 'Register' : 'Login')}</button>
          <div className="bottom-row">
            <p>{isRegister ? 'Already have an account?' : "Don't have account?"}</p>
            <button type="button" className="btn link" onClick={() => setIsRegister(!isRegister)}>{isRegister ? 'Login' : 'Register'}</button>
          </div>
        </form>
      </div>

      <div className="auth-art">
        <h2>Valid IDs</h2>
        <p>Employee IDs: EMP001 — EMP020. Manager IDs: MGR01 — MGR03.</p>
        <p>Please use one of the listed IDs when registering — once an ID is taken it cannot be reused.</p>
      </div>
    </div>
  );
}

/* ================= LAYOUT: Sidebar ================= */
function Sidebar({ me, setView, logout }) {
  return (
    <div className="sidebar">
      <div>
        <div className="sidebar-top">
          <div className="avatar">{me.name.split(' ').map(n => n[0]).slice(0, 2).join('')}</div>
          <div>
            <div className="sb-name">{me.name}</div>
            <div className="sb-role">{me.role.toUpperCase()} • {me.entityId}</div>
          </div>
        </div>

        <nav className="sb-nav">
          <button onClick={() => setView('dashboard')}>Dashboard</button>
          {me.role === 'employee' ? <>
            <button onClick={() => setView('apply')}>Apply Leave</button>
            <button onClick={() => setView('myrequests')}>My Requests</button>
          </> : <>
            <button onClick={() => setView('pending')}>Pending Requests</button>
            <button onClick={() => setView('all')}>All Requests</button>
          </>}
          <button onClick={() => setView('profile')}>Profile</button>
        </nav>
      </div>

      <div className="sb-bottom">
        <button className="btn ghost" onClick={logout}>Logout</button>
      </div>
    </div>
  );
}

/* ================= EMPLOYEE APP ================= */
function EmployeeApp({ me, token, logout }) {
  const [view, setView] = useState('dashboard');
  return (
    <div className="layout employee">
      <Sidebar me={me} setView={setView} logout={logout} />
      <main className="content">
        {view === 'dashboard' && <EmpDashboard token={token} />}
        {view === 'apply' && <Apply token={token} />}
        {view === 'myrequests' && <MyRequests token={token} />}
        {view === 'profile' && <Profile me={me} />}
      </main>
    </div>
  );
}

/* ================= MANAGER APP ================= */
function ManagerApp({ me, token, logout }) {
  const [view, setView] = useState('dashboard');
  return (
    <div className="layout manager">
      <Sidebar me={me} setView={setView} logout={logout} />
      <main className="content">
        {view === 'dashboard' && <MgrDashboard token={token} />}
        {view === 'pending' && <Pending token={token} />}
        {view === 'all' && <AllRequests token={token} />}
        {view === 'profile' && <Profile me={me} />}
      </main>
    </div>
  );
}

/* ================= PAGES ================= */

function EmpDashboard({ token }) {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    fetch(`${API}/api/dashboard/employee`, { headers: { Authorization: 'Bearer ' + token } })
      .then(r => r.json()).then(setStats);
  }, [token]);
  if (!stats) return <div className="card">Loading...</div>;
  return (
    <div>
      <h2>Employee Dashboard</h2>
      <div className="grid">
        <div className="card accent1">Total requests <div className="big">{stats.total}</div></div>
        <div className="card accent2">Pending <div className="big">{stats.pending}</div></div>
        <div className="card accent3">Approved <div className="big">{stats.approved}</div></div>
        <div className="card accent4">Balance <div className="small">Sick: {stats.leaveBalance.sickLeave} • Casual: {stats.leaveBalance.casualLeave} • Vac: {stats.leaveBalance.vacation}</div></div>
      </div>
    </div>
  );
}

function MgrDashboard({ token }) {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    fetch(`${API}/api/dashboard/manager`, { headers: { Authorization: 'Bearer ' + token } })
      .then(r => r.json()).then(setStats);
  }, [token]);
  if (!stats) return <div className="card">Loading...</div>;
  return (
    <div>
      <h2>Manager Dashboard</h2>
      <div className="grid">
        <div className="card accent2">Total requests <div className="big">{stats.total}</div></div>
        <div className="card accent3">Pending <div className="big">{stats.pending}</div></div>
        <div className="card accent1">Approved <div className="big">{stats.approved}</div></div>
      </div>
    </div>
  );
}

function Apply({ token }) {
  const [form, setForm] = useState({ leaveType: 'sick', startDate: '', endDate: '', reason: '' });
  async function submit(e) {
    e.preventDefault();
    const res = await fetch(`${API}/api/leaves`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(form)
    });
    const d = await res.json();
    if (d._id) { alert('Applied'); setForm({ leaveType: 'sick', startDate: '', endDate: '', reason: '' }); }
    else alert(d.msg || 'Error');
  }
  return (
    <div>
      <h2>Apply Leave</h2>
      <form className="card form" onSubmit={submit}>
        <label>Type</label>
        <select value={form.leaveType} onChange={e => setForm({ ...form, leaveType: e.target.value })}>
          <option value="sick">Sick</option>
          <option value="casual">Casual</option>
          <option value="vacation">Vacation</option>
        </select>
        <label>Start</label>
        <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} required />
        <label>End</label>
        <input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} required />
        <label>Reason</label>
        <textarea value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} />
        <button className="btn primary" type="submit">Apply</button>
      </form>
    </div>
  );
}

function MyRequests({ token }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    fetch(`${API}/api/leaves/my-requests`, { headers: { Authorization: 'Bearer ' + token } }).then(r => r.json()).then(setList);
  }, [token]);

  const cancelReq = async (id) => {
    if (!confirm('Cancel this request?')) return;
    const res = await fetch(`${API}/api/leaves/${id}`, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } });
    const d = await res.json();
    if (d.msg) setList(l => l.filter(x => x._id !== id));
    else alert(d.msg || 'Error');
  };

  return (
    <div>
      <h2>My Requests</h2>
      {list.length === 0 && <div className="card">No requests yet.</div>}
      {list.map(r => (
        <div className="card req" key={r._id}>
          <div className="req-left"><b>{r.leaveType.toUpperCase()}</b> <div className="muted">{new Date(r.startDate).toLocaleDateString()} — {new Date(r.endDate).toLocaleDateString()}</div></div>
          <div className="req-right">
            <div className={`status ${r.status}`}>{r.status}</div>
            {r.status === 'pending' && <button className="btn ghost" onClick={() => cancelReq(r._id)}>Cancel</button>}
          </div>
        </div>
      ))}
    </div>
  );
}

function Pending({ token }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    fetch(`${API}/api/leaves/pending`, { headers: { Authorization: 'Bearer ' + token } }).then(r => r.json()).then(setList);
  }, [token]);

  const act = async (id, type) => {
    const res = await fetch(`${API}/api/leaves/${id}/${type === 'approve' ? 'approve' : 'reject'}`, {
      method: 'PUT',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ managerComment: type === 'reject' ? 'Rejected' : '' })
    });
    const d = await res.json();
    if (d._id) setList(l => l.filter(x => x._id !== id));
    else alert(d.msg || 'Error');
  };

  return (
    <div>
      <h2>Pending Requests</h2>
      {list.length === 0 && <div className="card">No pending requests.</div>}
      {list.map(r => (
        <div className="card req" key={r._id}>
          <div className="req-left">
            <b>{r.leaveType}</b> by <b>{r.userId?.name}</b>
            <div className="muted">{new Date(r.startDate).toLocaleDateString()} — {new Date(r.endDate).toLocaleDateString()}</div>
          </div>
          <div className="req-right">
            <button className="btn primary" onClick={() => act(r._id, 'approve')}>Approve</button>
            <button className="btn danger" onClick={() => act(r._id, 'reject')}>Reject</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function AllRequests({ token }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    fetch(`${API}/api/leaves/all`, { headers: { Authorization: 'Bearer ' + token } }).then(r => r.json()).then(setList);
  }, [token]);

  return (
    <div>
      <h2>All Requests</h2>
      {list.length === 0 && <div className="card">No requests.</div>}
      {list.map(r => (
        <div className="card" key={r._id}>
          <b>{r.leaveType}</b> by {r.userId?.name} — <span className={`status ${r.status}`}>{r.status}</span>
        </div>
      ))}
    </div>
  );
}

function Profile({ me }) {
  return (
    <div>
      <h2>Profile</h2>
      <div className="card">
        <p><b>{me.name}</b></p>
        <p className="muted">{me.email}</p>
        <p>Role: <b>{me.role}</b></p>
        <p>Entity ID: <b>{me.entityId}</b></p>
      </div>
    </div>
  );
}

export default App;
