import { execSync } from 'node:child_process';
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

function cleanSsid(value: string | undefined): string | null {
  const ssid = value?.trim();
  return ssid ? ssid : null;
}

function windowsWifiSsid(): string | null {
  const output = execSync('netsh wlan show interfaces', { encoding: 'utf8', timeout: 5000 });
  return cleanSsid(output.match(/^\s*SSID\s*:\s*(.+?)\s*$/m)?.[1]);
}

function macWifiSsid(): string | null {
  try {
    const output = execSync('/System/Library/PrivateFrameworks/Apple80211.framework/Versions/Current/Resources/airport -I', { encoding: 'utf8', timeout: 5000 });
    const ssid = cleanSsid(output.match(/^\s*SSID:\s*(.+?)\s*$/m)?.[1]);
    if (ssid) return ssid;
  } catch {
    return macSetupSsid();
  }
  return macSetupSsid();
}

function macSetupSsid(): string | null {
  const setup = execSync('networksetup -getairportnetwork en0', { encoding: 'utf8', timeout: 5000 });
  return cleanSsid(setup.match(/Current Wi-Fi Network:\s*(.+?)\s*$/m)?.[1]);
}

function linuxWifiSsid(): string | null {
  try {
    const output = execSync('nmcli -t -f active,ssid dev wifi', { encoding: 'utf8', timeout: 5000 });
    for (const line of output.split('\n')) {
      if (line.startsWith('yes:')) {
        const ssid = cleanSsid(line.slice(4));
        if (ssid) return ssid;
      }
    }
  } catch {
    return linuxFallbackSsid();
  }
  return linuxFallbackSsid();
}

function linuxFallbackSsid(): string | null {
  const fallback = execSync('iwgetid -r', { encoding: 'utf8', timeout: 5000 });
  return cleanSsid(fallback);
}

export function wifiSsid(): string | null {
  try {
    if (process.platform === 'win32') return windowsWifiSsid();
    if (process.platform === 'darwin') return macWifiSsid();
    return linuxWifiSsid();
  } catch {
    return null;
  }
}
