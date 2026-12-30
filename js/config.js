// Adresse de la base Firebase Realtime Database. Elle n'est pas secrète :
// sans la clé de la partie (contenue dans le QR code), la base refuse tout.
const PROD = 'https://jdr-long-default-rtdb.europe-west1.firebasedatabase.app';
const dev = ['localhost', '127.0.0.1'].includes(location.hostname);
export const BASE = dev ? 'http://127.0.0.1:9000' : PROD;
export const SUFFIXE = dev ? '?ns=demo-chalet-default-rtdb' : '';
