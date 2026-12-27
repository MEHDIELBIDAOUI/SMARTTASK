import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <p className="text-6xl font-bold text-brand-600">404</p>
      <h1 className="mt-3 text-xl font-bold text-slate-900">Page introuvable</h1>
      <p className="mt-1 text-sm text-slate-500 max-w-sm">
        La page que vous recherchez n’existe pas ou a été déplacée.
      </p>
      <Link to="/dashboard" className="btn-primary mt-6">
        Retour au tableau de bord
      </Link>
    </div>
  );
}
