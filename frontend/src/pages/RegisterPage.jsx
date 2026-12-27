import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', jobTitle: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        jobTitle: form.jobTitle.trim() || null,
        password: form.password,
      });
      toast.success('Compte créé avec succès.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err.details?.length) {
        setError(err.details.map((d) => d.message).join(' '));
      } else {
        setError(err.message || 'Inscription impossible.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Rejoignez SmartTask et collaborez avec votre équipe."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="label" htmlFor="reg-name">Nom complet *</label>
          <input
            id="reg-name"
            className="input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ex. Salma Chraibi"
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="reg-email">Adresse e-mail *</label>
          <input
            id="reg-email"
            type="email"
            className="input"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="salma@smarttask.ma"
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="reg-title">Poste / Fonction</label>
          <input
            id="reg-title"
            className="input"
            value={form.jobTitle}
            onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
            placeholder="Ex. Développeur Full Stack"
          />
        </div>

        <div>
          <label className="label" htmlFor="reg-password">Mot de passe *</label>
          <input
            id="reg-password"
            type="password"
            className="input"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="8+ caractères, 1 majuscule, 1 chiffre"
            required
          />
        </div>

        <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
          <UserPlus className="h-4 w-4" />
          {loading ? 'Création...' : 'S’inscrire'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        Déjà inscrit ?{' '}
        <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
          Se connecter
        </Link>
      </p>
    </AuthLayout>
  );
}
