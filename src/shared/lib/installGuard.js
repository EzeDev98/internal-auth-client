// Tells whether this window still has to install the console before it can be used.
import { isPWAInstalled } from './isPWAInstalled.js';

// Set VITE_SKIP_INSTALL_GUARD=true to let the console open in a browser tab. Any other value keeps the guard on.
const skipInstallGuard = import.meta.env.VITE_SKIP_INSTALL_GUARD === 'true';

export const isInstallRequired = () => !skipInstallGuard && !isPWAInstalled();
