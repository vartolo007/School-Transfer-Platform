import type { ButtonHTMLAttributes } from 'react';
import { Link } from 'react-router';

type Variant = 'primary' | 'secondary' | 'danger';

export default function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={`btn btn-${variant} ${className}`} {...props} />;
}

export function ButtonLink({ to, children, variant = 'primary' }: { to: string; children: string; variant?: Variant }) {
  return <Link to={to} className={`btn btn-${variant}`}>{children}</Link>;
}
