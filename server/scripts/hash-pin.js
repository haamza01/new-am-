import bcrypt from 'bcryptjs';
const pin = process.argv[2];
if (!pin || pin.length < 4) {
  console.error('Usage: npm run generate:pin -- 7391');
  process.exit(1);
}
console.log(await bcrypt.hash(pin, 12));
