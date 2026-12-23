/** The password rule of the accounts (specs/03-accounts.md): at least 8 characters. */
export const MIN_PASSWORD = 8;

export const PASSWORD_RULE_TEXT = `Use pelo menos ${MIN_PASSWORD} caracteres.`;

/** Null when the password is acceptable, else the sentence the field shows. */
export function passwordError(password: string): string | null {
  return password.length >= MIN_PASSWORD ? null : PASSWORD_RULE_TEXT;
}

/**
 * Letters and digits a person reads and types without doubt: no 0/O, no 1/l/I. Lowercase only, so the password can
 * be dictated over the phone.
 */
const READABLE = "abcdefghjkmnpqrstuvwxyz23456789";
const GROUPS = 3;
const GROUP_SIZE = 4;

/**
 * A random readable password, for the admin to copy and send: three groups of four, `k7pq-x2mn-d9hr`. `pick(n)`
 * returns a number from 0 to n-1; the default uses the browser's crypto, the tests pass their own.
 */
export function generatePassword(pick: (size: number) => number = cryptoPick): string {
  const groups: string[] = [];
  for (let g = 0; g < GROUPS; g++) {
    let group = "";
    for (let i = 0; i < GROUP_SIZE; i++) group += READABLE[pick(READABLE.length)];
    groups.push(group);
  }
  return groups.join("-");
}

function cryptoPick(size: number): number {
  // Rejection sampling: a plain modulo would favour the first letters of the alphabet.
  const limit = 256 - (256 % size);
  const buffer = new Uint8Array(1);
  for (;;) {
    crypto.getRandomValues(buffer);
    if (buffer[0] < limit) return buffer[0] % size;
  }
}
