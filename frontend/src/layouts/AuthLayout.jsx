import { CheckSquare, ShieldCheck, BarChart3, Layers } from 'lucide-react';

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-50">
      <div className="hidden lg:flex flex-col justify-between bg-slate-900 p-12 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-700/40 via-slate-900 to-slate-950" />
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 shadow-lg">
            <CheckSquare className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">SmartTask</span>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h1 className="text-3xl font-bold leading-tight">
            Pilotez vos projets et vos tâches en toute clarté.
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Plateforme Full Stack centralisée avec tableau Kanban, notifications intelligentes,
            suivi analytique et chaîne DevOps industrielle (CI/CD, Docker, Kubernetes, Prometheus & Grafana).
          </p>

          <div className="space-y-3 pt-2">
            {[
              { icon: Layers, text: 'Tableau Kanban interactif et gestion des priorités' },
              { icon: BarChart3, text: 'Statistiques temps réel et détection des retards' },
              { icon: ShieldCheck, text: 'Sécurité JWT, bcrypt et contrôle d’accès RBAC' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-sm text-slate-200">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="h-4 w-4 text-indigo-300" />
                </div>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Projet DevOps EMSI · SmartTask © 2026
        </p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600">
              <CheckSquare className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold text-slate-900">SmartTask</span>
          </div>

          <div className="card p-7 sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
