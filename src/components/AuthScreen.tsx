
import { useState } from 'react';
import { signUp, logIn } from '../lib/auth';
import { supabase } from '../lib/supabase';
import './AuthScreen.css';

type AuthScreenProps = {
  onAuthenticated: () => void;
};

export default function AuthScreen({
  onAuthenticated
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMessage('');
    setIsError(false);
    setLoading(true);

    try {
      if (mode === 'signup') {
        const result = await signUp(email, password, username);

        if (!result.success) {
          setIsError(true);
          setMessage(result.error ?? 'Signup failed.');
          return;
        }

        const { data: { session } } =
          await supabase.auth.getSession();

        if (session) {
          onAuthenticated();
        } else {
          setMessage(
            'Account created! Please check your email and verify your account before logging in.'
          );
        }
      } else {
        const result = await logIn(email, password);

        if (!result.success) {
          setIsError(true);
          setMessage(result.error ?? 'Login failed.');
          return;
        }

        onAuthenticated();
      }
    } catch {
      setIsError(true);
      setMessage('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode: 'login' | 'signup') {
    setMode(nextMode);
    setMessage('');
    setIsError(false);
    setPassword('');
  }

  return (
    <main className="auth-page">
      <div className="auth-card">

        <div className="auth-brand">
          <div className="auth-logo">CA</div>
          <h1>CLUTCH ARENA</h1>
          <p>PLAY FAST. CLUTCH HARD.</p>
        </div>

        <div className="auth-heading">
          <h2>
            {mode === 'login'
              ? 'Welcome Back, Player'
              : 'Create Your Player Account'}
          </h2>

          <p>
            {mode === 'login'
              ? 'Log in to enter the arena.'
              : 'Join the arena and build your legacy.'}
          </p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => changeMode('login')}
          >
            LOGIN
          </button>

          <button
            type="button"
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => changeMode('signup')}
          >
            SIGN UP
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">

          {mode === 'signup' && (
            <div className="auth-field">
              <label htmlFor="auth-username">PLAYER USERNAME</label>

              <input
                id="auth-username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                minLength={3}
                maxLength={20}
                pattern="[A-Za-z0-9_]+"
                title="Use 3–20 letters, numbers or underscores."
                autoComplete="username"
                required
              />

              <small>3–20 characters. Letters, numbers and underscores only.</small>
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-email">EMAIL ADDRESS</label>

            <input
              id="auth-email"
              type="email"
              placeholder="player@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password">PASSWORD</label>

            <div className="password-wrapper">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                autoComplete={
                  mode === 'signup'
                    ? 'new-password'
                    : 'current-password'
                }
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'HIDE' : 'SHOW'}
              </button>
            </div>

            {mode === 'signup' && (
              <small>Password must contain at least 8 characters.</small>
            )}
          </div>

          {message && (
            <div className={`auth-message ${isError ? 'error' : 'success'}`}>
              {message}
            </div>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? 'PLEASE WAIT...'
              : mode === 'login'
                ? 'ENTER THE ARENA'
                : 'CREATE ACCOUNT'}
          </button>

        </form>

        <p className="auth-footer">
          {mode === 'login'
            ? "New to the arena? "
            : 'Already have an account? '}

          <button
            type="button"
            onClick={() =>
              changeMode(mode === 'login' ? 'signup' : 'login')
            }
          >
            {mode === 'login' ? 'Create Account' : 'Log In'}
          </button>
        </p>

      </div>
    </main>
  );
}
