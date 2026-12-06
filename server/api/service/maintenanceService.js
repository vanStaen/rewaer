import { Appsetting } from "../../models/Appsetting.js";
import {
  buildMaintenance,
  MAINTENANCE_OFF,
  parseMaintenance,
} from "../../lib/maintenance.js";

const KEY = "maintenance";

// The state is read for every API request while it is cached, and read
// again from the database after this delay (other dynos may change it).
export const CACHE_TTL_IN_MS = 10000;

let cached = null;
let cachedAt = 0;

export const maintenanceService = {
  async get() {
    if (cached && Date.now() - cachedAt < CACHE_TTL_IN_MS) {
      return cached;
    }
    try {
      const row = await Appsetting.findOne({ where: { key: KEY } });
      cached = row ? parseMaintenance(row.value) : { ...MAINTENANCE_OFF };
      cachedAt = Date.now();
    } catch (err) {
      // Keep the last known state: a database hiccup must not take the
      // app offline, nor bring it back online
      console.error("Could not read the maintenance mode:", err);
      if (!cached) return { ...MAINTENANCE_OFF };
    }
    return cached;
  },

  /** Turns the maintenance mode on or off: { enabled, message } */
  async set(input) {
    cachedAt = 0;
    const current = await this.get();
    const next = buildMaintenance(input, current);
    await Appsetting.upsert({ key: KEY, value: JSON.stringify(next) });
    cached = next;
    cachedAt = Date.now();
    return next;
  },

  // For the tests
  resetCache() {
    cached = null;
    cachedAt = 0;
  },
};
