// The install illustration: an arrow sliding into a phone.
import { PHONE_EMOJI } from './installContent.js';
import styles from './Install.module.css';

export default function PhoneFeed() {
  return (
    <div className={styles.feed} aria-hidden="true">
      <svg className={styles.feedArrow} viewBox="40 40 120 120">
        <polygon points="48,48 152,100 48,152 82,100" />
      </svg>
      <span className={styles.feedPhone}>{PHONE_EMOJI}</span>
    </div>
  );
}
