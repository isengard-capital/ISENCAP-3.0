import { useInView } from '../hooks/useInView';

/** Fades its content in the first time it scrolls into view (used sparingly). */
export default function Reveal({ as: Tag = 'div', variant = 'up', delay = 0, className = '', style, children, ...rest }) {
  const [ref, inView] = useInView({ once: true });
  return (
    <Tag
      ref={ref}
      className={`reveal reveal--${variant}${inView ? ' is-visible' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--d': `${delay}ms`, ...style }}
      {...rest}
    >
      {variant === 'rise' ? <span className="reveal__rise">{children}</span> : children}
    </Tag>
  );
}
