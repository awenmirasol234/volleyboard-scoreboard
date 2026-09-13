import os from 'node:os';

function isPrivateLanAddress(address: string): boolean {
  const parts = address.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return parts[0] === 10
    || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31)
    || (parts[0] === 192 && parts[1] === 168);
}

function isVirtualInterface(name: string): boolean {
  return /tailscale|zerotier|vpn|virtual|docker|wsl|hyper-v|vmware|virtualbox/i.test(name);
}

export function networkAddress() {
  const interfaces = os.networkInterfaces();
  const candidates: Array<{ address: string; score: number }> = [];
  for (const [name, entries] of Object.entries(interfaces)) {
    for (const entry of entries ?? []) {
      if (entry.family !== 'IPv4' || entry.internal) continue;
      const privateLan = isPrivateLanAddress(entry.address);
      const virtual = isVirtualInterface(name);
      candidates.push({ address: entry.address, score: (privateLan ? 100 : 0) - (virtual ? 50 : 0) });
    }
  }
  candidates.sort((left, right) => right.score - left.score);
  return candidates[0]?.address ?? 'localhost';
}
