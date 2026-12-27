import { getPriorityMeta, getProjectStatusMeta, getRoleMeta, getStatusMeta } from '../utils/constants';

export function StatusBadge({ status }) {
  const meta = getStatusMeta(status);
  return (
    <span className={`badge ${meta.color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const meta = getPriorityMeta(priority);
  return <span className={`badge ${meta.color}`}>{meta.label}</span>;
}

export function ProjectStatusBadge({ status }) {
  const meta = getProjectStatusMeta(status);
  return <span className={`badge ${meta.color}`}>{meta.label}</span>;
}

export function RoleBadge({ role }) {
  const meta = getRoleMeta(role);
  return <span className={`badge ${meta.color}`}>{meta.label}</span>;
}
