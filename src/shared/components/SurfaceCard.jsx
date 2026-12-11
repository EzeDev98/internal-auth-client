// A bordered surface that groups content on the screens shown before sign-in.
import styles from './SurfaceCard.module.css';

export default function SurfaceCard({ as: Tag = 'div', className, children, ...rest }) {
  return (
    <Tag className={[styles.card, className].filter(Boolean).join(' ')} {...rest}>
      {children}
    </Tag>
  );
}
