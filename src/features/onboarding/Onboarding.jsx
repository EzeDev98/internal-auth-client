// The Onboarding screen, the first screen in a browser tab.
import { useNavigate } from 'react-router';
import ScreenContainer from '../../shared/components/ScreenContainer';
import BlockButton from '../../shared/components/BlockButton';
import SurfaceCard from '../../shared/components/SurfaceCard';
import EmojiTile from '../../shared/components/EmojiTile';
import LineIcon from '../../shared/components/LineIcon';
import { APP_NAME, DEMO, FEATURES, HEADLINE, START, SUBLINE } from './onboardingContent.js';
import styles from './Onboarding.module.css';

export default function Onboarding({ installTo }) {
  const navigate = useNavigate();

  return (
    <ScreenContainer>
      <span className={styles.logo}>{APP_NAME}</span>
      <header className={styles.head}>
        <h1 className={styles.headline}>{HEADLINE}</h1>
        <p className={styles.subline}>{SUBLINE}</p>
      </header>
      <div className={styles.demo} aria-hidden="true">
        <div className={styles.say}>
          <span>{DEMO.entryEmoji}</span>
          <span className={styles.typed} style={{ '--steps': DEMO.entry.length }}>{DEMO.entry}</span>
        </div>
        <SurfaceCard className={styles.result}>
          <EmojiTile emoji={DEMO.resultEmoji} />
          <div className={styles.resultText}>
            <p>{DEMO.label}</p>
            <p className={styles.resultNote}>{DEMO.note}</p>
          </div>
          <p className={styles.status}>{DEMO.status}</p>
          <span className={styles.action}>{DEMO.action}</span>
        </SurfaceCard>
      </div>
      <ul className={styles.features}>
        {FEATURES.map(({ id, emoji, title, description }, index) => (
          <SurfaceCard as="li" key={id} className={`${styles.feature} entry-rise`} style={{ '--i': index }}>
            <EmojiTile emoji={emoji} />
            <div>
              <p className={styles.featureTitle}>{title}</p>
              <p className={styles.featureText}>{description}</p>
            </div>
          </SurfaceCard>
        ))}
      </ul>
      <div className={styles.footer}>
        <BlockButton onClick={() => navigate(installTo)}>
          {START}
          <LineIcon name="arrow-right" className={styles.arrow} />
        </BlockButton>
      </div>
    </ScreenContainer>
  );
}
