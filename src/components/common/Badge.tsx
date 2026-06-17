import type { VehicleStatus } from '../../types';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'gray';
  size?: 'sm' | 'md';
}

export const Badge = ({ children, variant = 'default', size = 'sm' }: BadgeProps) => {
  const variantClass = {
    default: 'bg-blue-100 text-blue-800',
    success: 'bg-green-100 text-green-800',
    warning: 'bg-yellow-100 text-yellow-800',
    danger: 'bg-red-100 text-red-800',
    info: 'bg-indigo-100 text-indigo-800',
    gray: 'bg-gray-100 text-gray-700',
  }[variant];

  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm';

  return (
    <span className={`inline-flex items-center font-medium rounded-full ${variantClass} ${sizeClass}`}>
      {children}
    </span>
  );
};

export const VehicleStatusBadge = ({ status }: { status: VehicleStatus }) => {
  const config = {
    '使用中': { variant: 'success' as const, label: '使用中' },
    '修理中': { variant: 'warning' as const, label: '修理中' },
    '使用停止': { variant: 'gray' as const, label: '使用停止' },
    '廃車予定': { variant: 'danger' as const, label: '廃車予定' },
    '売却済み': { variant: 'gray' as const, label: '売却済み' },
  }[status] ?? { variant: 'gray' as const, label: status };
  return <Badge variant={config.variant}>{config.label}</Badge>;
};

export const SeverityBadge = ({ severity }: { severity: 'high' | 'medium' | 'low' }) => {
  const config = {
    high: { variant: 'danger' as const, label: '高' },
    medium: { variant: 'warning' as const, label: '中' },
    low: { variant: 'info' as const, label: '低' },
  }[severity];
  return <Badge variant={config.variant}>{config.label}</Badge>;
};
