// A small tinted square holding one decorative emoji.
import styles from './EmojiTile.module.css';

export default function EmojiTile({ emoji, size = 'md' }) {
  return (
    <span className={[styles.tile, size === 'sm' && styles.small].filter(Boolean).join(' ')} aria-hidden="true">
      {emoji}
    </span>
  );
}
