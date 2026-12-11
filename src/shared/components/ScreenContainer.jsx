// The outer frame of the screens shown before sign-in: the introduction and Install.
import styles from './ScreenContainer.module.css';

export default function ScreenContainer({ bar, framed = false, children }) {
  return (
    <main className={[styles.screen, framed && styles.framed].filter(Boolean).join(' ')}>
      <div className={styles.inner}>
        <div className={styles.bar}>{bar}</div>
        <div className={[styles.group, framed && 'entry-rise'].filter(Boolean).join(' ')}>{children}</div>
      </div>
    </main>
  );
}
