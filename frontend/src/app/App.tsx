import { ViewDisplay } from '../features/view/pages/ViewDisplay';
import { isViewRoute } from '../config/router';
import { ControlApp } from './ControlApp';

export function App() {
  return isViewRoute() ? <ViewDisplay /> : <ControlApp />;
}
