import { useEffect, useState } from 'react';
import { api } from '../services/api.client';

interface NetworkInfoResponse {
  host: string;
  port: number;
  controlUrl: string;
  ssid: string | null;
}

export function useWifiSsid() {
  const [ssid, setSsid] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    api<NetworkInfoResponse>('/api/network-info').then((info) => {
      if (!active) return;
      setSsid(info.ssid?.trim() ? info.ssid : null);
    }).catch(() => {
      if (active) setSsid(null);
    });
    return () => {
      active = false;
    };
  }, []);
  return ssid;
}
