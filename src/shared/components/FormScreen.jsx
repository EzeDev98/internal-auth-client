// Frame for a screen with a back button, a hero, a title, content and actions.
import ScreenContainer from './ScreenContainer';
import LineIcon from './LineIcon';
import styles from './FormScreen.module.css';

export default function FormScreen({
  title,
  description,
  hero,
  onBack,
  backLabel = 'Back',
  footer,
  framed = false,
  children,
}) {
  return (
    <ScreenContainer
      framed={framed}
      bar={onBack && (
        <button type="button" aria-label={backLabel} className={styles.back} onClick={onBack}>
          <LineIcon name="arrow-left" className={styles.backIcon} />
        </button>
      )}
    >
      {hero}
      <header className={styles.head}>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </header>
      <div className={[styles.body, framed && styles.bodyFramed].filter(Boolean).join(' ')}>
        <div className={styles.fields}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </ScreenContainer>
  );
}
