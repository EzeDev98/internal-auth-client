// A banner for a short piece of information, led by an emoji or an info icon.
import EmojiTile from './EmojiTile';
import LineIcon from './LineIcon';
import styles from './InfoBanner.module.css';

export default function InfoBanner({ emoji, children }) {
  return (
    <div role="status" className={styles.banner}>
      {emoji ? <EmojiTile emoji={emoji} size="sm" /> : <LineIcon name="info" className={styles.icon} />}
      <div className={styles.text}>{children}</div>
    </div>
  );
}
