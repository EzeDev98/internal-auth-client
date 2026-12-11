// The last install step: moves the person from the browser tab to the installed app.
import { useState } from 'react';
import FormScreen from '../../shared/components/FormScreen';
import BlockButton from '../../shared/components/BlockButton';
import InfoBanner from '../../shared/components/InfoBanner';
import { DONE_EMOJI, HANDOFF_COPY, HANDOFF_PLACE, PHONE_EMOJI } from './installContent.js';
import PhoneFeed from './PhoneFeed';
import styles from './Install.module.css';

const CLOSE_FALLBACK_MS = 400;

export default function InstallHandoff({ platform }) {
  const [closeBlocked, setCloseBlocked] = useState(false);
  const place = HANDOFF_PLACE[platform] ?? HANDOFF_PLACE.android;

  const handleContinue = () => {
    window.close();
    setTimeout(() => setCloseBlocked(true), CLOSE_FALLBACK_MS);
  };

  return (
    <FormScreen
      framed
      hero={closeBlocked ? <span className={styles.hero} aria-hidden="true">{DONE_EMOJI}</span> : <PhoneFeed />}
      title={closeBlocked ? HANDOFF_COPY.doneTitle : HANDOFF_COPY.installingTitle}
      description={HANDOFF_COPY.description(place)}
      footer={
        closeBlocked ? undefined : (
          <BlockButton onClick={handleContinue}>{HANDOFF_COPY.continue}</BlockButton>
        )
      }
    >
      <InfoBanner emoji={PHONE_EMOJI}>{HANDOFF_COPY.banner(place)}</InfoBanner>
      {closeBlocked && <p className={styles.footnote}>{HANDOFF_COPY.closeNote}</p>}
    </FormScreen>
  );
}
