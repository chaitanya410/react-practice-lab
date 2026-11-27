import { cx } from '../../lib/utils'
import { Icon } from './Icon'

/**
 * Button — glass / gradient button.
 *
 * variant: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success'
 * size:    'sm' | 'md' | 'lg'
 * icon / iconRight: an Icon name; iconOnly renders a square icon button (pass aria-label!)
 *
 * In React 19 `ref` is just a prop, so <Button ref={myRef} /> works without forwardRef.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  iconOnly = false,
  loading = false,
  className,
  children,
  type = 'button',
  disabled,
  ref,
  ...rest
}) {
  const iconSize = size === 'sm' ? 15 : size === 'lg' ? 19 : 17
  return (
    <button
      ref={ref}
      type={type}
      className={cx('btn', `btn-${variant}`, size !== 'md' && `btn-${size}`, iconOnly && 'btn-icon', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className="spinner" style={{ '--size': `${iconSize - 2}px` }} /> : icon && <Icon name={icon} size={iconSize} />}
      {children}
      {iconRight && !loading && <Icon name={iconRight} size={iconSize} />}
    </button>
  )
}
