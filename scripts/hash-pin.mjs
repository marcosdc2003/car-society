// Uso: npm run hash-pin -- 1234
import { createHash } from 'node:crypto';
const pin = process.argv[2];
if (!pin) {
  console.error('Uso: npm run hash-pin -- TU_PIN');
  process.exit(1);
}
console.log(`VITE_ADMIN_PIN_HASH=${createHash('sha256').update(pin).digest('hex')}`);
