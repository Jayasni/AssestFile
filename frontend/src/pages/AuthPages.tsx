import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LifeBuoy } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getRoleHome } from "../lib/navigation";

function AuthLayout({ children, title, subtitle }: { children: ReactNode; title: string; subtitle: string }) {
  return (
    <main className="auth-layout">
      <section className="auth-brand">
        <Link className="brand brand-light" to="/"><LifeBuoy size={24} /> AssistFlow</Link>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </section>
      <section className="auth-form-panel">{children}</section>
    </main>
  );
}

export function LoginPage() {
  const { login, authError, clearAuthError } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (authError) {
      setError(authError);
      clearAuthError();
    }
  }, [authError, clearAuthError]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const user = await login(email, password);
      navigate(getRoleHome(user.role));
    } catch (caught) {
      const status = (caught as { response?: { status?: number } }).response?.status;
      if (caught instanceof Error && !status && caught.message) {
        setError(caught.message);
      } else {
        setError(
          status === 429
            ? "Too many attempts. Please wait before trying again."
            : "Email or password is incorrect.",
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Find answers, follow requests, and stay informed.">
      <form className="auth-form" onSubmit={submit}>
        <h2>Sign in to your account</h2>
        {error && <div className="error-banner">{error}</div>}
        <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Password
          <div className="password-field">
            <input
              id="login-password"
              aria-label="Password"
              type={show ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button type="button" onClick={() => setShow((value) => !value)} aria-label={show ? "Hide password" : "Show password"}>
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </label>
        <button className="button-primary" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
        <p className="auth-link">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await register(fullName, email, password);
      navigate("/login");
    } catch (caught) {
      setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Welcome to support" subtitle="Get help and track every support request.">
      <form className="auth-form" onSubmit={submit}>
        <h2>Create your account</h2>
        {error && <div className="error-banner">{error}</div>}
        <label>Full name<input value={fullName} onChange={(event) => setFullName(event.target.value)} required /></label>
        <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Password<input type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        <button className="button-primary" disabled={busy}>{busy ? "Creating account..." : "Create account"}</button>
        <p className="auth-link">Already registered? <Link to="/login">Sign in</Link></p>
      </form>
    </AuthLayout>
  );
}
