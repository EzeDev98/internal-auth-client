// Full-width primary button with a busy state, used on the screens shown before sign-in.
import styles from './BlockButton.module.css';

export default function BlockButton({ busy = false, onClick, children, ...rest }) {
  const handleClick = (event) => {
    if (busy) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      type="button"
      className={[styles.button, busy && styles.busy].filter(Boolean).join(' ')}
      aria-busy={busy || undefined}
      onClick={handleClick}
      {...rest}
    >
      <span className={styles.label}>{children}</span>
      {busy && <span className={styles.spinner} aria-hidden="true" />}
    </button>
  );
}
