// Install screen shown instead of the console while it is open in a browser tab.
import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { Alert, Card, CardBody, PageSection } from '@patternfly/react-core';
import Button from '../../shared/components/Button';
import AuthHeading from '../../shared/components/AuthHeading';
import { installState } from '../../shared/lib/installState.js';
import { useInstallState } from '../../shared/lib/useInstallState.js';
import styles from './InstallPage.module.css';

const PROMPT_WAIT_MS = 3000;

const MANUAL_STEPS = [
  {
    browser: 'Chrome or Edge on a computer',
    steps: 'Click the install icon at the right of the address bar, then Install.',
  },
  {
    browser: 'Chrome on Android',
    steps: 'Open the menu, tap "Add to Home screen" or "Install app", then Install.',
  },
  {
    browser: 'Safari on iPhone or iPad',
    steps: 'Tap Share, then "Add to Home Screen", then Add.',
  },
  {
    browser: 'Safari on a Mac',
    steps: 'Open the File menu and choose "Add to Dock".',
  },
];

export default function InstallPage() {
  const { blocked, canPrompt, justInstalled } = useInstallState();
  const [hasWaited, setHasWaited] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [wasCancelled, setWasCancelled] = useState(false);

  // The browser's install offer can arrive a moment after the page loads.
  useEffect(() => {
    const timer = setTimeout(() => setHasWaited(true), PROMPT_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!blocked) {
    return <Navigate to="/" replace />;
  }

  const handleInstall = async () => {
    setIsInstalling(true);
    setWasCancelled(false);
    try {
      const accepted = await installState.promptInstall();
      setWasCancelled(!accepted);
    } catch {
      setWasCancelled(true);
    } finally {
      setIsInstalling(false);
    }
  };

  const isChecking = !canPrompt && !hasWaited;
  const showInstallButton = canPrompt || isChecking || isInstalling;

  return (
    <PageSection>
      <Card className={styles.card}>
        <CardBody>
          <AuthHeading
            title="Install InternalAuth"
            subtitle="The admin console runs as an installed app, not in a browser tab."
          />

          {justInstalled && (
            <Alert variant="success" isInline title="InternalAuth is installed">
              Open InternalAuth from your apps or home screen and sign in there. You can close this tab.
            </Alert>
          )}

          {!justInstalled && showInstallButton && (
            <Button
              variant="primary"
              isBlock
              onClick={handleInstall}
              isLoading={isChecking || isInstalling}
              isDisabled={isChecking || isInstalling}
            >
              {isChecking ? 'Checking your browser' : 'Install app'}
            </Button>
          )}

          {!justInstalled && !showInstallButton && (
            <>
              <Alert
                variant={wasCancelled ? 'warning' : 'info'}
                isInline
                title={wasCancelled ? 'Installation was cancelled' : 'Install from your browser menu'}
              >
                {wasCancelled
                  ? 'Choose Try again to be offered the install again, or use the steps for your browser below.'
                  : 'Your browser did not offer a one-click install. Use the steps for your browser below.'}
              </Alert>

              <dl className={styles.steps}>
                {MANUAL_STEPS.map(({ browser, steps }) => (
                  <div key={browser}>
                    <dt>{browser}</dt>
                    <dd>{steps}</dd>
                  </div>
                ))}
              </dl>

              <Button variant="secondary" isBlock onClick={() => window.location.reload()}>
                Try again
              </Button>
            </>
          )}

          <p className={styles.note}>
            Already installed? Open InternalAuth from your apps or home screen. In Chrome or Edge you can
            also use "Open in app" in the address bar.
          </p>
        </CardBody>
      </Card>
    </PageSection>
  );
}
