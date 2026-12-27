import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      toast.success('Connexion réussie.');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Identifiants invalides.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Connexion"
      subtitle="Accédez à votre espace de gestion de projets SmartTask."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="label" htmlFor="login-email">Adresse e-mail</label>
          <input
            id="login-email"
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nom@smarttask.ma"
            autoComplete="email"
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="login-password">Mot de passe</label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              className="input pr-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Votre mot de passe"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Afficher ou masquer le mot de passe"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
          <LogIn className="h-4 w-4" />
          {loading ? 'Connexion en cours...' : 'Se connecter'}
        </button>
      </form>

      <div className="mt-5 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-600">
        <p className="font-semibold text-slate-700 mb-1">Comptes de démonstration (après seed) :</p>
        <p>Admin : <code className="text-slate-800">admin@smarttask.ma</code> / <code className="text-slate-800">Admin@2026!</code></p>
        <p>Manager : <code className="text-slate-800">sara.benali@smarttask.ma</code> / <code className="text-slate-800">Manager@2026!</code></p>
        <p>Membre : <code className="text-slate-800">youssef.tazi@smarttask.ma</code> / <code className="text-slate-800">Member@2026!</code></p>
      </div>

      <p className="mt-5 text-center text-sm text-slate-600">
        Pas encore de compte ?{' '}
        <Link to="/register" className="font-medium text-brand-600 hover:text-brand-700">
          Créer un compte
        </Link>
      </p>
    </AuthLayout>
  );
}
