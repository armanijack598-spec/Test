# Fairness audit

Run `npm run audit` for the deterministic isolated regression suite, or `npm test` for the entire test suite including the audit. Set `AUDIT_SEED` and `AUDIT_RUNS` to repeat or expand a seed range; the default is 64 seeds × 250 operations. No persistent profile, network session, or production game is involved.

The suite checks item and ammo conservation, unique weapon ownership, rejected stale pickups, stack and reserve bounds, blocked pickup and splash damage, weapon switch cooldown, swept projectile collision, invalid input, and simultaneous match resolution. The smoke suite separately checks chest/vault rewards and practice-mode progression isolation. Balance evaluation fails if any seeded match fails to finish.

Normal matches no longer expose the developer menu. Select Practice mode before deployment to use it without earning XP, tokens, or career stats. In a same-tick final elimination, neither contestant receives a victory or progression. Delayed frames are caught up with fixed simulation steps; a gap over 250 ms pauses simulation instead of committing an unbounded backlog. Safe-zone targets must have a clear center.

This is still a local solo game. Client-side state and cosmetic storage are not a trusted multiplayer authority; a server with validated input, authoritative combat and inventory, and durable reward receipts is necessary before competitive multiplayer. Display size still affects the actual visible area, and ordinary participation rewards remain unchanged. Splash damage intentionally retains its existing owner-immunity rule.
