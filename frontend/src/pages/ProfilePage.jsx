import { useState } from 'react';
import { Save, KeyRound } from 'lucide-react';
import Avatar from '../components/Avatar';
import { RoleBadge } from '../components/Badges';
import { userService } from '../services';
import { AVATAR_COLORS } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    jobTitle: user?.jobTitle || '',
    avatarColor: user?.avatarColor || '#4F46E5',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const data = await userService.updateProfile({
        name: profile.name.trim(),
        jobTitle: profile.jobTitle.trim() || null,
        avatarColor: profile.avatarColor,
      });
      updateUser(data.user);
      toast.success('Profil mis à jour.');
    } catch (err) {
      toast.error(err.message || 'Erreur lors de la mise à jour.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('Les nouveaux mots de passe ne correspondent pas.');
      return;
    }
    setSavingPwd(true);
    try {
      await userService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Mot de passe modifié avec succès.');
    } catch (err) {
      if (err.details?.length) {
        toast.error(err.details.map((d) => d.message).join(' '));
      } else {
        toast.error(err.message || 'Modification impossible.');
      }
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mon profil</h1>
        <p className="mt-1 text-sm text-slate-500">
          Gérez vos informations personnelles et la sécurité de votre compte.
        </p>
      </div>

      <div className="card p-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5 mb-5">
          <Avatar user={{ ...user, avatarColor: profile.avatarColor, name: profile.name }} size="lg" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{user?.name}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <div className="mt-1.5"><RoleBadge role={user?.role} /></div>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="prof-name">Nom complet</label>
              <input
                id="prof-name"
                className="input"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="prof-title">Fonction / Poste</label>
              <input
                id="prof-title"
                className="input"
                value={profile.jobTitle}
                onChange={(e) => setProfile({ ...profile, jobTitle: e.target.value })}
                placeholder="Ex. Ingénieur DevOps"
              />
            </div>
          </div>

          <div>
            <span className="label">Couleur d’avatar</span>
            <div className="flex items-center gap-2.5">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setProfile({ ...profile, avatarColor: color })}
                  className={`h-7 w-7 rounded-full transition-transform ${
                    profile.avatarColor === color ? 'ring-2 ring-offset-2 ring-slate-800 scale-110' : ''
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Choisir la couleur ${color}`}
                />
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button type="submit" className="btn-primary" disabled={savingProfile}>
              <Save className="h-4 w-4" />
              {savingProfile ? 'Enregistrement...' : 'Enregistrer le profil'}
            </button>
          </div>
        </form>
      </div>

      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <KeyRound className="h-4 w-4 text-slate-500" />
          <h2 className="text-base font-semibold text-slate-900">Changer le mot de passe</h2>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="pwd-current">Mot de passe actuel</label>
            <input
              id="pwd-current"
              type="password"
              className="input"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="pwd-new">Nouveau mot de passe</label>
              <input
                id="pwd-new"
                type="password"
                className="input"
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                placeholder="8+ car., 1 majuscule, 1 chiffre"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="pwd-confirm">Confirmer le nouveau</label>
              <input
                id="pwd-confirm"
                type="password"
                className="input"
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn-secondary" disabled={savingPwd}>
            {savingPwd ? 'Mise à jour...' : 'Mettre à jour le mot de passe'}
          </button>
        </form>
      </div>
    </div>
  );
}
