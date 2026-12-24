// Prints a new key pair for browser push notifications. Paste both into your env.
import * as webpush from "web-push";
const { publicKey, privateKey } = webpush.generateVAPIDKeys();
console.log(`VAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${privateKey}`);
