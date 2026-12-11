// The Install screen: waits for the browser's install prompt or shows manual steps.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { clearInstallPrompt, getInstallState, subscribeInstall } from '../../shared/lib/installPrompt.js';
import { canPromptInstall, getInstallPlatform } from '../../shared/lib/installPlatform.js';
import { isPWAInstalled, isRunningAsApp } from '../../shared/lib/isPWAInstalled.js';
import FormScreen from '../../shared/components/FormScreen';
import BlockButton from '../../shared/components/BlockButton';
import SurfaceCard from '../../shared/components/SurfaceCard';
import EmojiTile from '../../shared/components/EmojiTile';
import InfoBanner from '../../shared/components/InfoBanner';
import { COPY, MANUAL_STEPS } from './installContent.js';
import InstallHandoff from './InstallHandoff';
import PhoneFeed from './PhoneFeed';
import styles from './Install.module.css';

const PROMPT_WAIT_MS = 10000;

export default function Install({ backTo, welcomeTo }) {
  const navigate = useNavigate();
  const [platform] = useState(getInstallPlatform);
  const { prompt, installed } = useSyncExternalStore(subscribeInstall, getInstallState);
  const promptable = canPromptInstall(platform);

  const [waitedOut, setWaitedOut] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [cancelled, setCancelled] = useState(false);

  useEffect(() => {
    if (!promptable || prompt) return undefined;
    const timer = setTimeout(() => setWaitedOut(true), PROMPT_WAIT_MS);
    return () => clearTimeout(timer);
  }, [promptable, prompt]);

  useEffect(() => {
    const query = window.matchMedia('(display-mode: standalone)');
    const onChange = (event) => {
      if (event.matches) setAccepted(true);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  if (isRunningAsApp()) return <Navigate to={welcomeTo} replace />;

  let phase = 'waiting';
  if (installed || accepted || isPWAInstalled()) phase = 'handoff';
  else if (!promptable) phase = 'manual';
  else if (installing) phase = 'installing';
  else if (prompt) phase = 'ready';
  else if (cancelled || waitedOut) phase = 'manual';

  const install = async () => {
    if (!prompt) return;
    setInstalling(true);
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === 'accepted') setAccepted(true);
      else setCancelled(true);
    } catch {
      setCancelled(true);
    } finally {
      clearInstallPrompt();
      setInstalling(false);
    }
  };

  if (phase === 'handoff') return <InstallHandoff platform={platform} />;

  return (
    <FormScreen
      framed
      hero={<PhoneFeed />}
      title={COPY.title}
      description={phase === 'manual' ? COPY.manualDescription : COPY.description}
      onBack={() => navigate(backTo)}
      footer={
        phase === 'manual' ? undefined : (
          <BlockButton busy={phase !== 'ready'} onClick={install}>
            {COPY.install}
          </BlockButton>
        )
      }
    >
      {phase === 'manual' && (
        <>
          {cancelled && <InfoBanner>{COPY.cancelled}</InfoBanner>}
          <ol className={styles.steps}>
            {MANUAL_STEPS[platform].map(({ emoji, text }, index) => (
              <SurfaceCard as="li" key={text} className={`${styles.step} entry-rise`} style={{ '--i': index }}>
                <EmojiTile emoji={emoji} />
                <div>
                  <p className={styles.stepLabel}>Step {index + 1}</p>
                  <p className={styles.stepText}>{text}</p>
                </div>
              </SurfaceCard>
            ))}
          </ol>
        </>
      )}
    </FormScreen>
  );
}
