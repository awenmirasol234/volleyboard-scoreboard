import type { MatchRecord } from '@volley/shared';
import { port } from '../../config/env.js';
import { networkAddress } from '../../infrastructure/network/network.js';

export function publicMatch(record: MatchRecord) {
  return { ...record, displayUrl: `http://${networkAddress()}:${port}/view` };
}
