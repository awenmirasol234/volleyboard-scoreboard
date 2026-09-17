import { AppIcon } from '../../../components/ui/AppIcon';
import { useWifiSsid } from '../../../hooks/useWifiSsid';

export function WifiIndicator() {
  const ssid = useWifiSsid();
  return (
    <span
      className="utility-button wifi-indicator"
      role="status"
      aria-label={ssid ? 'Connected Wi-Fi network ' + ssid : 'Wi-Fi disconnected'}
      title={ssid ? 'Connected to ' + ssid : 'Not connected to Wi-Fi'}
    >
      <AppIcon name="wifi" size={20} />
      <span>{ssid ?? 'NO WI-FI'}</span>
    </span>
  );
}
