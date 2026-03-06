import { useState, useRef } from "react";

// ─── Seed Data ────────────────────────────────────────────────────
const USERS = [
  { id: "mgr",  name: "Alex (You)",  role: "manager",  avatar: "A" },
  { id: "emp1", name: "Jordan M.",   role: "employee", avatar: "J", empId: 1 },
  { id: "emp2", name: "Priya S.",    role: "employee", avatar: "P", empId: 2 },
  { id: "emp3", name: "Chris D.",    role: "employee", avatar: "C", empId: 3 },
];

const EMPLOYEES = [
  { id: 1, name: "Jordan M.", avatar: "J", role: "Marketing", points: 340 },
  { id: 2, name: "Priya S.",  avatar: "P", role: "Operations", points: 510 },
  { id: 3, name: "Chris D.",  avatar: "C", role: "Sales",      points: 290 },
];

const initTasks = [
  { id: 1, empId: 1, title: "Write Q2 campaign brief",      est: 2,   started: Date.now() - 108e5, status: "active", subtasks: 4, doneSubs: 2, uploads: [], comments: [] },
  { id: 2, empId: 1, title: "Update social media calendar", est: 1,   started: Date.now() - 18e5,  status: "done",   subtasks: 0, doneSubs: 0, uploads: [], comments: [{ author:"Jordan M.", text:"All scheduled through August.", time:"10:14 AM" }] },
  { id: 3, empId: 2, title: "Restock office supplies",      est: 0.5, started: Date.now() - 54e5,  status: "active", subtasks: 5, doneSubs: 1, uploads: [], comments: [] },
  { id: 4, empId: 2, title: "Schedule team standup",        est: 0.5, started: Date.now() - 9e5,   status: "done",   subtasks: 0, doneSubs: 0, uploads: [], comments: [{ author:"Priya S.", text:"Done — invite sent to everyone.", time:"9:02 AM" }] },
  { id: 5, empId: 3, title: "Follow up with 3 leads",       est: 1.5, started: Date.now() - 36e5,  status: "active", subtasks: 0, doneSubs: 0, uploads: [], comments: [] },
  { id: 6, empId: 3, title: "Update CRM entries",           est: 1,   started: Date.now() - 12e6,  status: "active", subtasks: 6, doneSubs: 3, uploads: [], comments: [] },
];

const initSuggestions = [
  { id: 1, empId: 2, emoji: "👏", label: "Public Shoutout",  reason: "Priya finished standup 70% under estimate.",     pts: 50  },
  { id: 2, empId: 1, emoji: "⭐", label: "+30 Bonus Points", reason: "Jordan completed social calendar ahead of time.", pts: 30  },
  { id: 3, empId: 2, emoji: "💳", label: "$25 Gift Card",    reason: "Priya hit 4 on-time completions this week.",      pts: 100 },
];

// ─── Helpers ──────────────────────────────────────────────────────
function getRisk(task) {
  if (task.status === "done") return "done";
  const hrs = (Date.now() - task.started) / 36e5;
  const pad = task.subtasks > 3 ? (task.subtasks - 2) * 0.15 : 0;
  const r = (hrs / task.est) + pad;
  if (r < 0.55) return "ok";
  if (r < 1.0)  return "warn";
  return "over";
}
function getElapsed(task) { return ((Date.now() - task.started) / 36e5).toFixed(1); }
const RISK = {
  done: { label: "Done",     color: "#22c55e" },
  ok:   { label: "On track", color: "#3b82f6" },
  warn: { label: "Delayed",  color: "#f59e0b" },
  over: { label: "Overdue",  color: "#ef4444" },
};

// ─── Shared tiny components ───────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:'Geist',-apple-system,sans-serif;}
  textarea,button,input{font-family:inherit;}
  @keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
  @keyframes slideUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
  ::-webkit-scrollbar{width:3px;}::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:2px;}
`;

function Av({ name, size = 30, bg = "#6366f1" }) {
  return (
    <div style={{ width:size, height:size, borderRadius:"50%", background:bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:size*0.38, fontWeight:700, color:"#fff", flexShrink:0 }}>
      {name?.[0]?.toUpperCase()}
    </div>
  );
}

function StatusDot({ r }) {
  const m = RISK[r] || RISK.ok;
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:11, color:m.color, fontWeight:500 }}>
      <span style={{ width:6, height:6, borderRadius:"50%", background:m.color, display:"inline-block",
        animation: r === "over" ? "pulse 1.6s infinite" : "none",
        boxShadow: r === "over" ? `0 0 6px ${m.color}` : "none" }} />
      {m.label}
    </span>
  );
}

function Toast({ msg, onDone }) {
  const [v, setV] = useState(true);
  return v ? (
    <div onClick={() => { setV(false); onDone(); }} style={{ position:"fixed", bottom:24, left:"50%", transform:"translateX(-50%)", zIndex:9999,
      background:"#fff", color:"#0a0a0a", borderRadius:100, padding:"10px 22px", fontSize:13, fontWeight:500,
      whiteSpace:"nowrap", boxShadow:"0 8px 32px rgba(0,0,0,0.4)", cursor:"pointer", animation:"slideUp 0.25s ease",
      display:"flex", alignItems:"center", gap:8 }}>
      <span style={{ color:"#22c55e", fontWeight:700 }}>✓</span>{msg}
    </div>
  ) : null;
}

// ─── LOGIN SCREEN ─────────────────────────────────────────────────
function Login({ onLogin }) {
  return (
    <div style={{ minHeight:"100vh", background:"#0a0a0a", display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
      <div style={{ width:"100%", maxWidth:380, animation:"fadeIn 0.4s ease" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:40 }}>
          <div style={{ width:32, height:32, borderRadius:9, background:"#fff", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0a0a0a" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <span style={{ fontSize:17, fontWeight:600, color:"#f5f5f5", letterSpacing:"-0.02em" }}>TaskGuard</span>
        </div>

        <h1 style={{ fontSize:26, fontWeight:600, color:"#f5f5f5", letterSpacing:"-0.03em", marginBottom:8 }}>Sign in</h1>
        <p style={{ fontSize:13, color:"rgba(255,255,255,0.35)", marginBottom:32, lineHeight:1.6 }}>
          Choose your account to preview the experience.
        </p>

        <div style={{ display:"grid", gap:8 }}>
          {USERS.map(u => (
            <button key={u.id} onClick={() => onLogin(u)} style={{
              padding:"14px 18px", background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)",
              borderRadius:14, display:"flex", alignItems:"center", gap:14, cursor:"pointer", transition:"all 0.15s", textAlign:"left"
            }}
            onMouseEnter={e => { e.currentTarget.style.background="rgba(255,255,255,0.06)"; e.currentTarget.style.borderColor="rgba(255,255,255,0.15)"; }}
            onMouseLeave={e => { e.currentTarget.style.background="rgba(255,255,255,0.03)"; e.currentTarget.style.borderColor="rgba(255,255,255,0.08)"; }}>
              <Av name={u.name} size={38} bg={u.role === "manager" ? "#fff" : ["#6366f1","#8b5cf6","#06b6d4"][USERS.filter(x=>x.role==="employee").indexOf(u)]} />
              <div>
                <p style={{ fontSize:14, fontWeight:500, color:"#f0f0f0" }}>{u.name}</p>
                <p style={{ fontSize:11, color:"rgba(255,255,255,0.35)", marginTop:2, textTransform:"capitalize" }}>{u.role}</p>
              </div>
              <svg style={{ marginLeft:"auto" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
            </button>
          ))}
        </div>

        <p style={{ fontSize:11, color:"rgba(255,255,255,0.2)", textAlign:"center", marginTop:28, lineHeight:1.6 }}>
          This is a prototype. In production, employees and managers would sign in with email + password.
        </p>
      </div>
    </div>
  );
}

// ─── TASK DETAIL / COMMENTS PANEL ────────────────────────────────
function TaskPanel({ task, user, tasks, setTasks, emps, onClose }) {
  const [comment, setComment] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();
  const emp = EMPLOYEES.find(e => e.id === task.empId);
  const r = getRisk(task);

  function addComment() {
    if (!comment.trim()) return;
    setTasks(prev => prev.map(t => t.id === task.id ? {
      ...t, comments: [...t.comments, { author: user.name, text: comment.trim(), time: new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" }), isManager: user.role === "manager" }]
    } : t));
    setComment("");
  }

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setTimeout(() => {
      setTasks(prev => prev.map(t => t.id === task.id ? {
        ...t, uploads: [...t.uploads, { name: file.name, size: (file.size / 1024).toFixed(0) + " KB", time: new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" }), uploader: user.name }]
      } : t));
      setUploading(false);
    }, 800);
  }

  function markDone() {
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: "done" } : t));
    onClose();
  }

  const currentTask = tasks.find(t => t.id === task.id);

  return (
    <div style={{ position:"fixed", inset:0, zIndex:50, display:"flex", alignItems:"flex-end", justifyContent:"flex-end",
      background:"rgba(0,0,0,0.55)", backdropFilter:"blur(8px)" }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        width:"100%", maxWidth:480, height:"100vh", background:"#111", borderLeft:"1px solid rgba(255,255,255,0.08)",
        display:"flex", flexDirection:"column", animation:"slideUp 0.25s ease", overflow:"hidden"
      }}>
        {/* Panel header */}
        <div style={{ padding:"20px 24px 16px", borderBottom:"1px solid rgba(255,255,255,0.07)", flexShrink:0 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 }}>
            <StatusDot r={r} />
            <button onClick={onClose} style={{ background:"none", border:"none", color:"rgba(255,255,255,0.3)", fontSize:22, cursor:"pointer", lineHeight:1 }}>×</button>
          </div>
          <p style={{ fontSize:16, fontWeight:600, color:"#f0f0f0", letterSpacing:"-0.02em", marginBottom:6 }}>{currentTask.title}</p>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <Av name={emp?.name} size={20} bg="#6366f1" />
            <span style={{ fontSize:12, color:"rgba(255,255,255,0.35)" }}>{emp?.name} · Est {currentTask.est}h · Elapsed {getElapsed(currentTask)}h</span>
          </div>
          {currentTask.subtasks > 0 && (
            <p style={{ fontSize:11, color: currentTask.subtasks > 3 ? "#f59e0b" : "rgba(255,255,255,0.3)", marginTop:8 }}>
              {currentTask.doneSubs}/{currentTask.subtasks} subtasks complete{currentTask.subtasks > 3 ? " ⚠ possible padding" : ""}
            </p>
          )}
          {/* Mark done (employee only, task not done) */}
          {user.role === "employee" && currentTask.status !== "done" && (
            <button onClick={markDone} style={{ marginTop:12, padding:"8px 16px", borderRadius:10, background:"rgba(34,197,94,0.1)", border:"1px solid rgba(34,197,94,0.25)", color:"#22c55e", fontSize:12, fontWeight:500, cursor:"pointer" }}>
              ✓ Mark as complete
            </button>
          )}
        </div>

        <div style={{ flex:1, overflowY:"auto", padding:"20px 24px" }}>
          {/* Uploads section */}
          <div style={{ marginBottom:28 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
              <p style={{ fontSize:11, fontWeight:600, color:"rgba(255,255,255,0.35)", letterSpacing:"0.06em" }}>PROOF OF WORK</p>
              {user.role === "employee" && (
                <>
                  <button onClick={() => fileRef.current.click()} style={{ fontSize:11, color:"#6366f1", background:"none", border:"none", cursor:"pointer", fontWeight:600 }}>
                    {uploading ? "Uploading..." : "+ Upload file"}
                  </button>
                  <input ref={fileRef} type="file" style={{ display:"none" }} onChange={handleFile} />
                </>
              )}
            </div>
            {currentTask.uploads.length === 0 ? (
              <div style={{ padding:"20px", background:"rgba(255,255,255,0.02)", border:"1px dashed rgba(255,255,255,0.08)", borderRadius:12, textAlign:"center" }}>
                {user.role === "employee"
                  ? <p style={{ fontSize:12, color:"rgba(255,255,255,0.25)" }}>Upload screenshots, docs, or files as proof of work.</p>
                  : <p style={{ fontSize:12, color:"rgba(255,255,255,0.2)" }}>No uploads yet from {emp?.name}.</p>}
              </div>
            ) : (
              <div style={{ display:"grid", gap:6 }}>
                {currentTask.uploads.map((f, i) => (
                  <div key={i} style={{ padding:"10px 14px", background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:10, display:"flex", alignItems:"center", gap:10 }}>
                    <span style={{ fontSize:18 }}>📎</span>
                    <div style={{ flex:1 }}>
                      <p style={{ fontSize:12, fontWeight:500, color:"#e0e0e0" }}>{f.name}</p>
                      <p style={{ fontSize:11, color:"rgba(255,255,255,0.3)" }}>{f.size} · {f.uploader} · {f.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Comments */}
          <div>
            <p style={{ fontSize:11, fontWeight:600, color:"rgba(255,255,255,0.35)", letterSpacing:"0.06em", marginBottom:12 }}>COMMENTS</p>
            {currentTask.comments.length === 0 ? (
              <div style={{ padding:"20px", background:"rgba(255,255,255,0.02)", border:"1px dashed rgba(255,255,255,0.08)", borderRadius:12, textAlign:"center", marginBottom:12 }}>
                <p style={{ fontSize:12, color:"rgba(255,255,255,0.25)" }}>No comments yet. Leave a note.</p>
              </div>
            ) : (
              <div style={{ display:"grid", gap:10, marginBottom:12 }}>
                {currentTask.comments.map((c, i) => (
                  <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start" }}>
                    <Av name={c.author} size={28} bg={c.isManager ? "#fff" : "#6366f1"} />
                    <div style={{ flex:1 }}>
                      <div style={{ display:"flex", gap:8, alignItems:"baseline", marginBottom:4 }}>
                        <span style={{ fontSize:12, fontWeight:600, color: c.isManager ? "#f5f5f5" : "#a5b4fc" }}>{c.author}</span>
                        <span style={{ fontSize:10, color:"rgba(255,255,255,0.25)" }}>{c.time}</span>
                        {c.isManager && <span style={{ fontSize:10, color:"rgba(255,255,255,0.3)", background:"rgba(255,255,255,0.06)", padding:"1px 6px", borderRadius:100 }}>Manager</span>}
                      </div>
                      <p style={{ fontSize:13, color:"rgba(255,255,255,0.6)", lineHeight:1.55 }}>{c.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Comment input */}
        <div style={{ padding:"16px 24px 24px", borderTop:"1px solid rgba(255,255,255,0.07)", flexShrink:0 }}>
          <div style={{ display:"flex", gap:8 }}>
            <Av name={user.name} size={32} bg={user.role === "manager" ? "#fff" : "#6366f1"} />
            <div style={{ flex:1 }}>
              <textarea value={comment} onChange={e => setComment(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); addComment(); }}}
                placeholder="Leave a comment... (Enter to send)"
                rows={2}
                style={{ width:"100%", background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:12,
                  padding:"10px 14px", fontSize:13, color:"rgba(255,255,255,0.75)", resize:"none", outline:"none", lineHeight:1.55, transition:"border-color 0.15s" }}
                onFocus={e => e.target.style.borderColor="rgba(99,102,241,0.5)"}
                onBlur={e => e.target.style.borderColor="rgba(255,255,255,0.08)"}
              />
              <button onClick={addComment} disabled={!comment.trim()} style={{
                marginTop:6, padding:"7px 16px", borderRadius:9, background: comment.trim() ? "#fff" : "rgba(255,255,255,0.08)",
                color: comment.trim() ? "#0a0a0a" : "rgba(255,255,255,0.2)", border:"none", fontSize:12, fontWeight:600,
                cursor: comment.trim() ? "pointer" : "not-allowed", transition:"all 0.15s", float:"right"
              }}>Send</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MANAGER VIEW ─────────────────────────────────────────────────
function ManagerView({ user, tasks, setTasks, emps, setEmps, suggestions, setSugs, onLogout }) {
  const [tab, setTab] = useState("tasks");
  const [panel, setPanel] = useState(null);
  const [toast, setToast] = useState(null);
  const [rewardLog, setRewardLog] = useState([]);

  function approve(s) {
    const emp = emps.find(e => e.id === s.empId);
    setEmps(prev => prev.map(e => e.id === s.empId ? { ...e, points: e.points + s.pts } : e));
    setSugs(prev => prev.filter(x => x.id !== s.id));
    setRewardLog(l => [{ ...s, empName: emp.name, time: "Just now" }, ...l]);
    setToast(`${s.emoji} Reward sent to ${emp.name}`);
  }

  const atRisk = tasks.filter(t => getRisk(t) === "over").length;
  const NAV = [
    { id:"tasks",   label:"Tasks" },
    { id:"rewards", label:`Rewards${suggestions.length ? ` · ${suggestions.length}` : ""}` },
    { id:"scores",  label:"Scores" },
  ];

  return (
    <div style={{ minHeight:"100vh", background:"#0a0a0a", color:"#f5f5f5" }}>
      {/* Top bar */}
      <div style={{ height:54, borderBottom:"1px solid rgba(255,255,255,0.06)", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 24px", position:"sticky", top:0, background:"rgba(10,10,10,0.95)", backdropFilter:"blur(12px)", zIndex:10 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:26, height:26, borderRadius:8, background:"#fff", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0a0a0a" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <span style={{ fontSize:14, fontWeight:600, letterSpacing:"-0.02em" }}>TaskGuard</span>
          <span style={{ fontSize:11, color:"rgba(255,255,255,0.2)", background:"rgba(255,255,255,0.05)", padding:"2px 8px", borderRadius:100 }}>Manager</span>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          {atRisk > 0 && <span style={{ fontSize:11, color:"#ef4444", background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.2)", borderRadius:100, padding:"3px 10px", animation:"pulse 2s infinite" }}>{atRisk} overdue</span>}
          <button onClick={onLogout} style={{ fontSize:12, color:"rgba(255,255,255,0.3)", background:"none", border:"none", cursor:"pointer" }}>Sign out</button>
        </div>
      </div>

      <div style={{ maxWidth:820, margin:"0 auto", padding:"28px 24px" }}>
        {/* Stats */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:28 }}>
          {[
            { n: atRisk, l:"Overdue", c:"#ef4444" },
            { n: tasks.filter(t => t.status==="active").length, l:"In Progress", c:"#f5f5f5" },
            { n: tasks.filter(t => t.status==="done").length, l:"Completed", c:"#22c55e" },
          ].map(s => (
            <div key={s.l} style={{ padding:"16px 18px", background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.06)", borderRadius:14 }}>
              <p style={{ fontSize:24, fontWeight:600, color:s.c, letterSpacing:"-0.03em" }}>{s.n}</p>
              <p style={{ fontSize:11, color:"rgba(255,255,255,0.3)", marginTop:4 }}>{s.l}</p>
            </div>
          ))}
        </div>

        {/* Nav */}
        <div style={{ display:"flex", gap:2, borderBottom:"1px solid rgba(255,255,255,0.06)", marginBottom:24 }}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => setTab(n.id)} style={{
              padding:"8px 14px", fontSize:13, fontWeight:500, background:"none", border:"none", cursor:"pointer",
              color: tab===n.id ? "#f5f5f5" : "rgba(255,255,255,0.35)",
              borderBottom: tab===n.id ? "1px solid #f5f5f5" : "1px solid transparent",
              marginBottom:-1, transition:"all 0.15s"
            }}>{n.label}</button>
          ))}
        </div>

        {/* Tasks */}
        {tab === "tasks" && (
          <div style={{ display:"grid", gap:7, animation:"fadeIn 0.3s ease" }}>
            {tasks.map(task => {
              const r = getRisk(task);
              const emp = EMPLOYEES.find(e => e.id === task.empId);
              const hasActivity = task.comments.length + task.uploads.length;
              return (
                <div key={task.id} onClick={() => setPanel(task)} style={{
                  padding:"14px 18px", background:"rgba(255,255,255,0.02)", border:"1px solid",
                  borderColor: r==="over" ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.06)",
                  borderRadius:13, cursor:"pointer", transition:"all 0.15s", opacity: task.status==="done" ? 0.45 : 1
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = r==="over" ? "rgba(239,68,68,0.4)" : "rgba(255,255,255,0.14)"}
                onMouseLeave={e => e.currentTarget.style.borderColor = r==="over" ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.06)"}>
                  <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                    <Av name={emp?.name} size={28} bg={["#6366f1","#8b5cf6","#06b6d4"][task.empId-1]} />
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:3 }}>
                        <p style={{ fontSize:13, fontWeight:500, color: task.status==="done" ? "rgba(255,255,255,0.3)" : "#f0f0f0", textDecoration: task.status==="done"?"line-through":"none" }}>{task.title}</p>
                        {hasActivity > 0 && <span style={{ fontSize:10, color:"rgba(255,255,255,0.25)", background:"rgba(255,255,255,0.05)", padding:"1px 6px", borderRadius:100 }}>{hasActivity} update{hasActivity>1?"s":""}</span>}
                      </div>
                      <div style={{ display:"flex", gap:12, alignItems:"center" }}>
                        <StatusDot r={r} />
                        <span style={{ fontSize:11, color:"rgba(255,255,255,0.25)" }}>{emp?.name}</span>
                        <span style={{ fontSize:11, color:"rgba(255,255,255,0.2)" }}>Est {task.est}h · {getElapsed(task)}h elapsed</span>
                        {task.subtasks > 3 && <span style={{ fontSize:11, color:"#f59e0b" }}>⚠ {task.subtasks} subtasks</span>}
                      </div>
                    </div>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Rewards */}
        {tab === "rewards" && (
          <div style={{ animation:"fadeIn 0.3s ease" }}>
            <div style={{ padding:"12px 16px", background:"rgba(99,102,241,0.06)", border:"1px solid rgba(99,102,241,0.15)", borderRadius:12, marginBottom:18 }}>
              <p style={{ fontSize:12, fontWeight:600, color:"rgba(99,102,241,0.9)", marginBottom:3 }}>AI Reward Engine</p>
              <p style={{ fontSize:12, color:"rgba(255,255,255,0.4)", lineHeight:1.6 }}>AI spots strong performance and queues suggestions. <strong style={{ color:"rgba(255,255,255,0.65)", fontWeight:500 }}>Nothing sends until you approve.</strong></p>
            </div>
            {suggestions.length === 0
              ? <p style={{ textAlign:"center", padding:"50px 0", fontSize:13, color:"rgba(255,255,255,0.2)" }}>No pending suggestions — AI will queue new ones as tasks complete.</p>
              : <div style={{ display:"grid", gap:7 }}>
                  {suggestions.map(s => {
                    const emp = emps.find(e => e.id === s.empId);
                    return (
                      <div key={s.id} style={{ padding:"16px 18px", background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:13, display:"flex", alignItems:"center", gap:14 }}>
                        <span style={{ fontSize:22 }}>{s.emoji}</span>
                        <div style={{ flex:1 }}>
                          <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:3 }}>
                            <span style={{ fontSize:13, fontWeight:600, color:"#f0f0f0" }}>{s.label}</span>
                            <span style={{ fontSize:11, color:"rgba(255,255,255,0.3)" }}>for {emp?.name}</span>
                            <span style={{ fontSize:10, color:"rgba(255,255,255,0.2)", background:"rgba(255,255,255,0.05)", padding:"1px 6px", borderRadius:100 }}>+{s.pts} pts</span>
                          </div>
                          <p style={{ fontSize:12, color:"rgba(255,255,255,0.4)" }}>{s.reason}</p>
                        </div>
                        <div style={{ display:"flex", gap:6 }}>
                          <button onClick={() => approve(s)} style={{ padding:"7px 16px", borderRadius:9, background:"#fff", color:"#0a0a0a", border:"none", fontSize:12, fontWeight:600, cursor:"pointer" }}>Approve</button>
                          <button onClick={() => setSugs(p => p.filter(x => x.id !== s.id))} style={{ padding:"7px 10px", borderRadius:9, background:"transparent", border:"1px solid rgba(255,255,255,0.1)", color:"rgba(255,255,255,0.3)", fontSize:12, cursor:"pointer" }}>✕</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
            }
          </div>
        )}

        {/* Scores */}
        {tab === "scores" && (
          <div style={{ animation:"fadeIn 0.3s ease", display:"grid", gap:8 }}>
            {[...emps].sort((a,b) => b.points-a.points).map((emp, i) => {
              const max = Math.max(...emps.map(e => e.points));
              return (
                <div key={emp.id} style={{ padding:"16px 18px", background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.06)", borderRadius:13, display:"flex", alignItems:"center", gap:14 }}>
                  <span style={{ fontSize:18, width:26, textAlign:"center" }}>{"🥇🥈🥉"[i]||""}</span>
                  <Av name={emp.name} size={34} bg={["#6366f1","#8b5cf6","#06b6d4"][i]} />
                  <div style={{ flex:1 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:7 }}>
                      <div>
                        <p style={{ fontSize:13, fontWeight:500, color:"#f0f0f0" }}>{emp.name}</p>
                        <p style={{ fontSize:11, color:"rgba(255,255,255,0.3)", marginTop:1 }}>{emp.role}</p>
                      </div>
                      <p style={{ fontSize:17, fontWeight:600, color:"#f0f0f0" }}>{emp.points}<span style={{ fontSize:11, fontWeight:400, color:"rgba(255,255,255,0.3)" }}> pts</span></p>
                    </div>
                    <div style={{ height:2, background:"rgba(255,255,255,0.05)", borderRadius:2 }}>
                      <div style={{ height:"100%", width:`${(emp.points/max)*100}%`, background:"rgba(255,255,255,0.5)", borderRadius:2, transition:"width 1s ease" }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {panel && <TaskPanel task={panel} user={user} tasks={tasks} setTasks={setTasks} emps={emps} onClose={() => setPanel(null)} />}
      {toast && <Toast msg={toast} onDone={() => setToast(null)} />}
    </div>
  );
}

// ─── EMPLOYEE VIEW ────────────────────────────────────────────────
function EmployeeView({ user, tasks, setTasks, emps, onLogout }) {
  const emp = EMPLOYEES.find(e => e.id === user.empId);
  const myTasks = tasks.filter(t => t.empId === user.empId);
  const [panel, setPanel] = useState(null);
  const [toast, setToast] = useState(null);
  const done = myTasks.filter(t => t.status === "done").length;
  const active = myTasks.filter(t => t.status === "active").length;
  const sorted = [...emps].sort((a,b) => b.points-a.points);
  const myRank = sorted.findIndex(e => e.id === emp?.id) + 1;

  return (
    <div style={{ minHeight:"100vh", background:"#0a0a0a", color:"#f5f5f5" }}>
      {/* Top bar */}
      <div style={{ height:54, borderBottom:"1px solid rgba(255,255,255,0.06)", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 24px", position:"sticky", top:0, background:"rgba(10,10,10,0.95)", backdropFilter:"blur(12px)", zIndex:10 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:26, height:26, borderRadius:8, background:"#fff", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0a0a0a" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <span style={{ fontSize:14, fontWeight:600, letterSpacing:"-0.02em" }}>TaskGuard</span>
          <span style={{ fontSize:11, color:"rgba(255,255,255,0.2)", background:"rgba(255,255,255,0.05)", padding:"2px 8px", borderRadius:100 }}>Employee</span>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
            <Av name={user.name} size={24} bg="#6366f1" />
            <span style={{ fontSize:12, color:"rgba(255,255,255,0.45)" }}>{user.name}</span>
          </div>
          <button onClick={onLogout} style={{ fontSize:12, color:"rgba(255,255,255,0.3)", background:"none", border:"none", cursor:"pointer" }}>Sign out</button>
        </div>
      </div>

      <div style={{ maxWidth:720, margin:"0 auto", padding:"28px 24px" }}>
        {/* My stats */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:28 }}>
          {[
            { n: emp?.points, l:"My Points", c:"#a5b4fc" },
            { n: `#${myRank}`, l:"Team Rank", c:"#f5f5f5" },
            { n: `${done}/${myTasks.length}`, l:"Tasks Done", c:"#22c55e" },
          ].map(s => (
            <div key={s.l} style={{ padding:"16px 18px", background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.06)", borderRadius:14 }}>
              <p style={{ fontSize:24, fontWeight:600, color:s.c, letterSpacing:"-0.03em" }}>{s.n}</p>
              <p style={{ fontSize:11, color:"rgba(255,255,255,0.3)", marginTop:4 }}>{s.l}</p>
            </div>
          ))}
        </div>

        {/* Pending manager comments */}
        {myTasks.some(t => t.comments.some(c => c.isManager)) && (
          <div style={{ padding:"12px 16px", background:"rgba(99,102,241,0.06)", border:"1px solid rgba(99,102,241,0.2)", borderRadius:12, marginBottom:20, cursor:"pointer" }}
            onClick={() => setPanel(myTasks.find(t => t.comments.some(c => c.isManager)))}>
            <p style={{ fontSize:12, fontWeight:600, color:"rgba(99,102,241,0.9)", marginBottom:2 }}>💬 Manager left a comment</p>
            <p style={{ fontSize:12, color:"rgba(255,255,255,0.4)" }}>Tap a task to view and reply.</p>
          </div>
        )}

        <p style={{ fontSize:11, fontWeight:600, color:"rgba(255,255,255,0.3)", letterSpacing:"0.06em", marginBottom:14 }}>MY TASKS</p>
        <div style={{ display:"grid", gap:7 }}>
          {myTasks.map(task => {
            const r = getRisk(task);
            const hasActivity = task.comments.length + task.uploads.length;
            return (
              <div key={task.id} onClick={() => setPanel(task)} style={{
                padding:"14px 18px", background:"rgba(255,255,255,0.02)", border:"1px solid",
                borderColor: r==="over" ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.06)",
                borderRadius:13, cursor:"pointer", transition:"all 0.15s", opacity: task.status==="done" ? 0.5 : 1
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = r==="over" ? "rgba(239,68,68,0.4)" : "rgba(255,255,255,0.14)"}
              onMouseLeave={e => e.currentTarget.style.borderColor = r==="over" ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.06)"}>
                <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:4 }}>
                      <p style={{ fontSize:13, fontWeight:500, color: task.status==="done" ? "rgba(255,255,255,0.3)" : "#f0f0f0", textDecoration: task.status==="done"?"line-through":"none" }}>{task.title}</p>
                      {hasActivity > 0 && <span style={{ fontSize:10, color:"rgba(255,255,255,0.25)", background:"rgba(255,255,255,0.05)", padding:"1px 6px", borderRadius:100 }}>{hasActivity} update{hasActivity>1?"s":""}</span>}
                    </div>
                    <div style={{ display:"flex", gap:12, alignItems:"center" }}>
                      <StatusDot r={r} />
                      <span style={{ fontSize:11, color:"rgba(255,255,255,0.2)" }}>Est {task.est}h · {getElapsed(task)}h elapsed</span>
                      {task.uploads.length > 0 && <span style={{ fontSize:11, color:"rgba(255,255,255,0.25)" }}>📎 {task.uploads.length}</span>}
                    </div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    {task.status === "done"
                      ? <span style={{ fontSize:11, color:"#22c55e", background:"rgba(34,197,94,0.1)", padding:"3px 10px", borderRadius:100 }}>✓ Done</span>
                      : <span style={{ fontSize:11, color:"rgba(255,255,255,0.3)", background:"rgba(255,255,255,0.04)", padding:"3px 10px", borderRadius:100 }}>Open →</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Points info */}
        <div style={{ marginTop:28, padding:"16px 18px", background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.06)", borderRadius:14 }}>
          <p style={{ fontSize:12, fontWeight:600, color:"rgba(255,255,255,0.5)", marginBottom:10 }}>How to earn rewards</p>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
            {[["⭐","Finish tasks on time","Points"],["📣","Top performance","Shoutout"],["💳","Weekly streak","Gift card"],["🏖","Best of week","Early finish"]].map(([e,l,v]) => (
              <div key={l} style={{ display:"flex", gap:8, alignItems:"center", fontSize:12, color:"rgba(255,255,255,0.35)" }}>
                <span>{e}</span><span>{l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {panel && <TaskPanel task={panel} user={user} tasks={tasks} setTasks={setTasks} emps={emps} onClose={() => setPanel(null)} />}
      {toast && <Toast msg={toast} onDone={() => setToast(null)} />}
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState(initTasks);
  const [emps, setEmps] = useState(EMPLOYEES);
  const [sugs, setSugs] = useState(initSuggestions);

  return (
    <>
      <style>{css}</style>
      {!user
        ? <Login onLogin={setUser} />
        : user.role === "manager"
          ? <ManagerView user={user} tasks={tasks} setTasks={setTasks} emps={emps} setEmps={setEmps} suggestions={sugs} setSugs={setSugs} onLogout={() => setUser(null)} />
          : <EmployeeView user={user} tasks={tasks} setTasks={setTasks} emps={emps} onLogout={() => setUser(null)} />
      }
    </>
  );
}
