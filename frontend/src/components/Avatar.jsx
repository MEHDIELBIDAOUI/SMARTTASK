import { getInitials } from '../utils/formatters';

export default function Avatar({ user, size = 'md', className = '' }) {
  const sizeClass =
    size === 'sm' ? 'h-7 w-7 text-[11px]' : size === 'lg' ? 'h-11 w-11 text-sm' : 'h-8 w-8 text-xs';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white select-none ${sizeClass} ${className}`}
      style={{ backgroundColor: user?.avatarColor || '#4F46E5' }}
      title={user?.name || ''}
    >
      {getInitials(user?.name)}
    </span>
  );
}
