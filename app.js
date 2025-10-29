

const fs = require('fs');
const path = require('path');

// Helper: convert a single digit char to numeric value for bases up to 36
function digitValue(ch) {
  if ('0' <= ch && ch <= '9') return ch.charCodeAt(0) - '0'.charCodeAt(0);
  const lower = ch.toLowerCase();
  if ('a' <= lower && lower <= 'z') return 10 + (lower.charCodeAt(0) - 'a'.charCodeAt(0));
  throw new Error(`Invalid digit character: ${ch}`);
}

// Convert string representing an integer in base `b` to BigInt
function parseBigIntFromBase(str, base) {
  if (typeof base === 'string') base = parseInt(base, 10);
  if (!Number.isInteger(base) || base < 2 || base > 36) {
    throw new Error(`Unsupported base: ${base}`);
  }
  let result = 0n;
  const bigBase = BigInt(base);

  // Optionally support a leading '-' for negative numbers
  let i = 0;
  let negative = false;
  if (str[0] === '-') {
    negative = true;
    i = 1;
  }

  for (; i < str.length; i++) {
    const ch = str[i];
    // skip underscores if any (allow readability)
    if (ch === '_') continue;
    const dv = digitValue(ch);
    if (dv >= base) {
      throw new Error(`Digit "${ch}" not valid for base ${base}`);
    }
    result = result * bigBase + BigInt(dv);
  }
  return negative ? -result : result;
}

// Main
function main() {
  const argv = process.argv.slice(2);
  if (argv.length < 1) {
    console.error('Usage: node findConstant.js <input_json_file>');
    process.exit(1);
  }
  const filename = argv[0];
  let data;
  try {
    const raw = fs.readFileSync(filename, 'utf-8');
    data = JSON.parse(raw);
  } catch (err) {
    console.error('Failed to read or parse JSON file:', err.message);
    process.exit(1);
  }

  // Default 'a' = 1 if not provided
  const a = data.a ? parseBigIntFromBase(String(data.a), 10) : 1n;

  const keys = data.keys || {};
  const n = keys.n !== undefined ? Number(keys.n) : null;
  const k = keys.k !== undefined ? Number(keys.k) : null;

  // Collect decoded roots
  const decodedRoots = [];
  for (const prop of Object.keys(data)) {
    if (prop === 'keys' || prop === 'a') continue;
   
    const rootInfo = data[prop];
    if (!rootInfo || !rootInfo.base || !rootInfo.value) continue;
    try {
      const r = parseBigIntFromBase(rootInfo.value, parseInt(rootInfo.base, 10));
      decodedRoots.push(r);
    } catch (err) {
      console.error(`Error decoding root ${prop}:`, err.message);
      process.exit(1);
    }
  }

  if (n !== null && decodedRoots.length !== n) {
    console.warn(`Warning: keys.n = ${n} but found ${decodedRoots.length} root entries. Proceeding with found roots.`);
  }

  // Compute product of roots
  let product = 1n;
  for (const r of decodedRoots) product *= r;

  // c = a * (-1)^n * productOfRoots
  const sign = (decodedRoots.length % 2 === 0) ? 1n : -1n;
  const c = a * sign * product;

  console.log('Decoded roots (BigInt):', decodedRoots);
  console.log('Number of decoded roots:', decodedRoots.length);
  if (n !== null) console.log('keys.n:', n);
  if (k !== null) console.log('keys.k:', k);
  console.log('Assumed a (leading coefficient):', a.toString());
  console.log('Constant term c =', c.toString());
}

// Run
main();
