import { requireNativeModule } from 'expo';

const KeepAlive = requireNativeModule<{ start(): void; stop(): void }>('KeepAlive');

export const startKeepAlive = () => KeepAlive.start();
export const stopKeepAlive = () => KeepAlive.stop();
