import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../store/AppContext';
import {
  Zap, Eye, EyeOff, ArrowRight, Database, GitBranch, Cpu,
  ArrowLeft, User, Mail, Lock, CheckCircle2, AlertCircle,
} from 'lucide-react';

type Mode = 'login' | 'register' | 'forgot';

function Field({
  label, type = 'text', value, onChange, placeholder, icon: Icon, required = true,
  rightEl, hint,
}: {
  label: string; type?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; icon?: React.ElementType; required?: boolean;
  rightEl?: React.ReactNode; hint?: string;
}) {
  return (
    <div>
      <label className="block text-xs text-muted-foreground mb-1.5">
        {label}{required && <span className="text-destructive ml-0.5">*</span>}
      </label>
      <div className="relative">
        {Icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            <Icon size={14} />
          </div>
        )}
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className={`w-full py-2.5 rounded-lg bg-input-background border border-border text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-ring transition-colors ${Icon ? 'pl-9' : 'px-3'} ${rightEl ? 'pr-10' : 'pr-3'}`}
        />
        {rightEl && <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightEl}</div>}
      </div>
      {hint && <p className="text-muted-foreground/60 text-xs mt-1">{hint}</p>}
    </div>
  );
}

const FEATURES = [
  { icon: Database, label: 'Source Management', desc: 'Oracle, MySQL, CSV, Parquet & more' },
  { icon: GitBranch, label: 'Pipeline Wizard', desc: 'AI-assisted pipeline creation' },
  { icon: Cpu, label: 'Spark Execution', desc: 'Run pipelines on Apache Spark' },
];

export function LoginPage() {
  const { login, register, forgotPassword, isAuthenticated } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('login');

  const [loginUsername, setLoginUsername] = useState('admin');
  const [loginPassword, setLoginPassword] = useState('admin123');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotError, setForgotError] = useState('');

  useEffect(() => {
    if (isAuthenticated) navigate('/projects', { replace: true });
  }, [isAuthenticated, navigate]);

  const switchMode = (m: Mode) => {
    setMode(m);
    setLoginError(''); setRegError(''); setForgotError(''); setForgotSent(false);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    setTimeout(() => {
      const ok = login(loginUsername, loginPassword);
      if (ok) navigate('/projects');
      else setLoginError('Incorrect username or password. Please try again.');
      setLoginLoading(false);
    }, 700);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (regPassword !== regConfirm) { setRegError('Passwords do not match.'); return; }
    if (regPassword.length < 6) { setRegError('Password must be at least 6 characters.'); return; }
    setRegLoading(true);
    setTimeout(() => {
      const result = register({
        username: regUsername.trim(), password: regPassword,
        email: regEmail.trim().toLowerCase(),
        firstName: regFirstName.trim(), lastName: regLastName.trim(),
      });
      if (!result.success) setRegError(result.error ?? 'Registration failed.');
      else navigate('/projects');
      setRegLoading(false);
    }, 800);
  };

  const handleForgot = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotLoading(true);
    setTimeout(() => {
      const found = forgotPassword(forgotEmail.trim().toLowerCase());
      if (!found) setForgotError('No account found with that email address.');
      else setForgotSent(true);
      setForgotLoading(false);
    }, 700);
  };

  const EyeBtn = ({ show, onToggle }: { show: boolean; onToggle: () => void }) => (
    <button type="button" onClick={onToggle} className="text-muted-foreground hover:text-foreground transition-colors">
      {show ? <EyeOff size={15} /> : <Eye size={15} />}
    </button>
  );

  const ErrorMsg = ({ msg }: { msg: string }) => (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
      <AlertCircle size={13} /> {msg}
    </div>
  );

  const PrimaryBtn = ({ loading, label, disabled }: { loading: boolean; label: string; disabled?: boolean }) => (
    <button
      type="submit"
      disabled={loading || disabled}
      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground text-sm transition-colors"
      style={{ fontWeight: 500 }}
    >
      {loading
        ? <span className="animate-spin border-2 border-primary-foreground border-t-transparent rounded-full w-4 h-4" />
        : <>{label} <ArrowRight size={16} /></>
      }
    </button>
  );

  const renderForm = () => {
    if (mode === 'forgot') return (
      <div className="w-full max-w-sm">
        <button onClick={() => switchMode('login')} className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-sm mb-6 transition-colors">
          <ArrowLeft size={15} /> Back to Sign In
        </button>
        <h2 className="text-foreground mb-1" style={{ fontWeight: 700 }}>Reset Password</h2>
        <p className="text-muted-foreground text-sm mb-8">Enter your email and we'll send you a reset link.</p>

        {forgotSent ? (
          <div className="flex flex-col items-center gap-4 py-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
              <CheckCircle2 size={32} className="text-emerald-400" />
            </div>
            <div>
              <div className="text-foreground mb-1" style={{ fontWeight: 600 }}>Check your inbox</div>
              <p className="text-muted-foreground text-sm">
                A reset link was sent to <span className="text-primary">{forgotEmail}</span>.
              </p>
            </div>
            <button onClick={() => switchMode('login')} className="mt-2 text-primary hover:text-primary/80 text-sm transition-colors">
              Back to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleForgot} className="space-y-4">
            <Field label="Email Address" type="email" value={forgotEmail} onChange={setForgotEmail} placeholder="you@company.com" icon={Mail} />
            {forgotError && <ErrorMsg msg={forgotError} />}
            <PrimaryBtn loading={forgotLoading} label="Send Reset Link" disabled={!forgotEmail.trim()} />
          </form>
        )}
      </div>
    );

    if (mode === 'register') return (
      <div className="w-full max-w-sm">
        <button onClick={() => switchMode('login')} className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-sm mb-6 transition-colors">
          <ArrowLeft size={15} /> Back to Sign In
        </button>
        <h2 className="text-foreground mb-1" style={{ fontWeight: 700 }}>Create Account</h2>
        <p className="text-muted-foreground text-sm mb-6">Join PipelineHub to manage your data workflows.</p>

        <form onSubmit={handleRegister} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="First Name" value={regFirstName} onChange={setRegFirstName} placeholder="John" icon={User} />
            <Field label="Last Name" value={regLastName} onChange={setRegLastName} placeholder="Doe" />
          </div>
          <Field label="Username" value={regUsername} onChange={setRegUsername} placeholder="john.doe" icon={User} hint="Letters, numbers, dots allowed." />
          <Field label="Email Address" type="email" value={regEmail} onChange={setRegEmail} placeholder="john.doe@company.com" icon={Mail} />
          <Field label="Password" type={showRegPw ? 'text' : 'password'} value={regPassword} onChange={setRegPassword}
            placeholder="Min. 6 characters" icon={Lock} hint="At least 6 characters."
            rightEl={<EyeBtn show={showRegPw} onToggle={() => setShowRegPw(v => !v)} />} />
          <Field label="Confirm Password" type={showRegPw ? 'text' : 'password'} value={regConfirm} onChange={setRegConfirm}
            placeholder="Re-enter password" icon={Lock} />
          {regError && <ErrorMsg msg={regError} />}
          <PrimaryBtn loading={regLoading} label="Create Account"
            disabled={!regFirstName || !regLastName || !regUsername || !regEmail || !regPassword || !regConfirm} />
        </form>

        <p className="text-muted-foreground text-xs text-center mt-5">
          Already have an account?{' '}
          <button onClick={() => switchMode('login')} className="text-primary hover:text-primary/80 transition-colors">Sign in</button>
        </p>
      </div>
    );

    return (
      <div className="w-full max-w-sm">
        <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
            <Zap size={18} className="text-primary-foreground" />
          </div>
          <span className="text-foreground" style={{ fontWeight: 700, fontSize: '1.1rem' }}>PipelineHub</span>
        </div>

        <h2 className="text-foreground mb-1" style={{ fontWeight: 700 }}>Sign In</h2>
        <p className="text-muted-foreground text-sm mb-8">Access your pipeline management workspace.</p>

        <form onSubmit={handleLogin} className="space-y-4">
          <Field label="Username" value={loginUsername} onChange={setLoginUsername} placeholder="username" icon={User} />

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-muted-foreground">Password <span className="text-destructive">*</span></label>
              <button type="button" onClick={() => switchMode('forgot')} className="text-xs text-primary hover:text-primary/80 transition-colors">
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"><Lock size={14} /></div>
              <input
                type={showLoginPw ? 'text' : 'password'}
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full pl-9 pr-10 py-2.5 rounded-lg bg-input-background border border-border text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-ring transition-colors"
              />
              <button type="button" onClick={() => setShowLoginPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showLoginPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {loginError && <ErrorMsg msg={loginError} />}
          <PrimaryBtn loading={loginLoading} label="Sign In" />
        </form>

        <div className="mt-5 p-3 rounded-lg bg-muted border border-border">
          <p className="text-muted-foreground text-xs text-center">Demo credentials</p>
          <p className="text-foreground text-xs text-center mt-1">
            <span className="text-primary">admin</span> / <span className="text-primary">admin123</span>
          </p>
        </div>

        <p className="text-muted-foreground text-xs text-center mt-5">
          Don't have an account?{' '}
          <button onClick={() => switchMode('register')} className="text-primary hover:text-primary/80 transition-colors">Create one</button>
        </p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-card border-r border-border p-12">
        <div>
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Zap size={20} className="text-primary-foreground" />
            </div>
            <div>
              <div className="text-foreground" style={{ fontWeight: 700, fontSize: '1.1rem' }}>PipelineHub</div>
              <div className="text-muted-foreground text-xs">Informatica → Spark Airflow</div>
            </div>
          </div>

          <div className="mb-8">
            <h1 className="text-foreground mb-3" style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2 }}>
              Transform your<br />data workflows
            </h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Migrate Informatica pipelines to Apache Spark seamlessly. AI-assisted pipeline creation with built-in Airflow scheduling.
            </p>
          </div>

          <div className="space-y-4">
            {FEATURES.map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex items-center gap-4 p-4 rounded-xl bg-muted border border-border">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                  <Icon size={18} className="text-primary" />
                </div>
                <div>
                  <div className="text-foreground text-sm" style={{ fontWeight: 500 }}>{label}</div>
                  <div className="text-muted-foreground text-xs">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex -space-x-2">
            {['S', 'J', 'A'].map((l, i) => (
              <div key={i} className="w-8 h-8 rounded-full border-2 border-card flex items-center justify-center text-xs text-white"
                style={{ backgroundColor: ['#f15b29', '#2898bd', '#22a06b'][i], fontWeight: 600 }}>{l}</div>
            ))}
          </div>
          <p className="text-muted-foreground text-xs">Data Engineering team using PipelineHub</p>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        {renderForm()}
      </div>
    </div>
  );
}
