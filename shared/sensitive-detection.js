import { BIP39_WORDS } from "./bip39-words.js";

const SENSITIVE_PATTERNS = [
  [
    "Private key",
    /-----BEGIN [A-Z0-9 ]*PRIVATE KEY( BLOCK)?-----|[xyz]prv[1-9A-HJ-NP-Za-km-z]{80,}|\bnsec1[02-9ac-hj-np-z]{58}\b/,
  ],
  [
    "Private key",
    /(^|[^0-9a-fA-F])(0x)?[0-9a-fA-F]{64}($|[^0-9a-fA-F])|(^|\W)[1-9A-HJ-NP-Za-km-z]{50,90}($|\W)|\[\s*(\d{1,3}\s*,\s*){63}\d{1,3}\s*\]/,
  ],
  [
    "API key or token",
    /(sk-|sk_live_|sk_test_|rk_live_|whsec_|gh[pousr]_|github_pat_|glpat-|hf_|npm_|AKIA|ASIA|AIza|ya29\.|SG\.|xox[abprs]-)[\w.-]{12,}|eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+|\b\d{8,10}:[\w-]{35}|hooks\.slack\.com\/services\/|discord(app)?\.com\/api\/webhooks\//,
  ],
  [
    "API key or token",
    /\bbearer\s+[\w.~+/=-]{16,}|[?&#](token|access_token|key|api_key|password|secret|code)=[^&\s]{6,}|[\w-]*(secret|token|api[_-]?key|access[_-]?key)[\w-]*["']?\s*[:=]\s*["']?\S{6,}/i,
  ],
  ["Recovery code", /\b(recovery|backup) (code|key|phrase)s?\b[\s:=-]*\S*\d\S*/i],
  [
    "Recovery code",
    /^\s*(([a-z\d]{4,6}-[a-z\d]{4,6}|\d{4} \d{4})\s*?\n\s*)+([a-z\d]{4,6}-[a-z\d]{4,6}|\d{4} \d{4})\s*$/i,
  ],
  ["Password", /(\b|_)(password|passwd|pwd|passcode|pin|secret|seed|mnemonic|private key)\b\s*(is|[:=])\s*\S+/i],
  [
    "Password",
    /\b[a-z][a-z+.-]*:\/\/[^\s/:@]+:[^\s/@]+@|^(password|passw0rd|qwerty|letmein|admin|iloveyou|welcome)[\d!@#$%^&*._]+$/i,
  ],
  [
    "Bank details",
    /\b(account|acct|a\/c|iban|routing|aba|sort ?code|bsb|ifsc|clabe|bvn|nuban|konto(nummer)?|cuenta|compte|conta)\b[^\n]{0,20}?(?<![\d-])(?!\d{4}-\d\d-\d\d)\d(?:[ -]?\d){5,}/i,
  ],
  ["Bank details", /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b|^\d{10}$/],
  ["Bank details", /\b[A-Z]{4}0[A-Z0-9]{6}\b|\b(SWIFT|BIC|[Ss]wift)( [Cc]ode)?\s*[:=]\s*[A-Z]{6}[A-Z0-9]{2,5}\b|\b\d\d-\d\d-\d\d\b[^\n]{0,20}\b\d{8}\b/],
  [
    "Bank details",
    /^(?=[\s\S]*\b(\w*bank|banco|banque|chase|wells ?fargo|hsbc|barclays|revolut|monzo|santander|hdfc|icici|sbi|gtb|opay|palmpay|moniepoint|kuda|zenith|uba|fcmb|stanbic|wema)\b)[\s\S]*?(?<!\d)\d{8,17}(?!\d)/i,
  ],
  ["One-time code", /^(\d{4,8}|\d{3}[- ]\d{3}|G-\d{6})$/],
  [
    "One-time code",
    /\b(otp|one[- ]time|verification|verify|login|security|auth\w*) ?(code|pin)?\b[^\n]{0,30}?(?<!\d)\d{4,8}(?!\d)|(?<!\d)\d{4,8}(?!\d)[^\n]{0,30}?\b(otp|verification|one[- ]time|to verify|to log ?in)\b/i,
  ],
];

// Finds a whole or embedded BIP-39 phrase
function isSeedPhrase(text) {
  const words = text
    .toLowerCase()
    .replace(/\d+[.)]?/g, " ")
    .split(/[^a-z]+/)
    .filter(Boolean);
  let consecutiveCount = 0;
  return words.some((word) => (consecutiveCount = BIP39_WORDS.has(word) ? consecutiveCount + 1 : 0) >= 12);
}

function passesLuhnCheck(digits) {
  const checksum = [...digits].reverse().reduce((sum, character, index) => {
    const digit = Number(character) * (index % 2 ? 2 : 1);
    return sum + (digit > 9 ? digit - 9 : digit);
  }, 0);
  return checksum % 10 === 0;
}

// Finds a card number anywhere in the text
function containsCardNumber(text) {
  const candidates = text.match(/(?<![\w-])[2-6](?:[ .-]?\d){12,18}(?![\w-])/g) ?? [];
  return candidates.some((candidate) => passesLuhnCheck(candidate.replace(/\D/g, "")));
}

// Public addresses, links, IDs and file paths
const HARMLESS_TOKEN =
  /^(https?:\/\/|www\.|~?\.{0,2}\/)|^[\w.+-]+@[\w-]+\.[\w.]+$|^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$|^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$|\.(js|mjs|ts|json|zip|css|html|md|py|txt|csv|pdf|png|jpe?g|docx|xlsx)$/i;

function looksLikePassword(text) {
  if (/\s/.test(text) || text.length < 8 || text.length > 128 || HARMLESS_TOKEN.test(text)) return false;
  const characterKinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((kind) => kind.test(text)).length;
  return characterKinds >= 3 || (characterKinds === 2 && text.length >= 20 && /\d/.test(text));
}

// Returns the sensitive type, or null
export function detectSensitiveType(rawText) {
  const text = rawText.trim();
  if (isSeedPhrase(text)) return "Seed phrase";
  if (containsCardNumber(text)) return "Card number";
  const match = SENSITIVE_PATTERNS.find(([, pattern]) => pattern.test(text));
  if (match) return match[0];
  return looksLikePassword(text) ? "Password" : null;
}
