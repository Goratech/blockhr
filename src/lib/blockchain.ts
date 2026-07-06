export function generateTxHash(): string {
  const chars = '0123456789abcdef';
  let hash = '0x';
  for (let i = 0; i < 64; i++) {
    hash += chars[Math.floor(Math.random() * chars.length)];
  }
  return hash;
}

export function generateRecordHash(): string {
  const chars = '0123456789abcdef';
  let hash = '0x';
  for (let i = 0; i < 40; i++) {
    hash += chars[Math.floor(Math.random() * chars.length)];
  }
  return hash;
}

export function generateLogHash(): string {
  return generateRecordHash();
}

export function generateBlockNumber(): number {
  return Math.floor(18000000 + Math.random() * 500000);
}

export function shortenHash(hash: string, chars = 6): string {
  if (!hash) return '';
  return `${hash.slice(0, chars + 2)}...${hash.slice(-chars)}`;
}

export function formatWalletAddress(address: string, chars = 4): string {
  if (!address) return '';
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export function simulateBlockchainDelay(minMs = 1500, maxMs = 3000): Promise<void> {
  const ms = minMs + Math.random() * (maxMs - minMs);
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function generateSHA256Hash(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return '0x' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function generateFileSHA256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return '0x' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

const TREASURY_BALANCE = 5_000_000;

export function checkTreasuryBalance(amount: number): { sufficient: boolean; balance: number } {
  return { sufficient: amount <= TREASURY_BALANCE, balance: TREASURY_BALANCE };
}

export function fetchExchangeRate(): { rate: number; pair: string; timestamp: string } {
  const baseRate = 1580;
  const fluctuation = (Math.random() - 0.5) * 40;
  return {
    rate: Math.round((baseRate + fluctuation) * 100) / 100,
    pair: 'NGN/USDT',
    timestamp: new Date().toISOString(),
  };
}

export function checkEmployeeEligibility(employee: { status: string; wallet_address: string | null }): {
  eligible: boolean;
  reason?: string;
} {
  if (employee.status !== 'active') {
    return { eligible: false, reason: `Employee status is "${employee.status}" — must be active` };
  }
  if (!employee.wallet_address) {
    return { eligible: false, reason: 'No wallet address linked — cannot transfer on-chain' };
  }
  return { eligible: true };
}

export function simulateConsensus(): boolean {
  return Math.random() > 0.05;
}
