(function (root) {
  'use strict';

  const MINUTE = 60_000;
  const STEP = 10 * MINUTE;
  const ONLINE_LIMIT = 100 * MINUTE;
  const LEASE = 4_000;

  function create() {
    return { balance: 0, onlineMs: 0, dailyDate: '', owner: '', leaseUntil: 0 };
  }

  function restore(data) {
    const profile = create();
    if (!data) return profile;
    if (Number.isSafeInteger(data.balance) && data.balance >= 0) profile.balance = data.balance;
    if (Number.isFinite(data.onlineMs)) profile.onlineMs = Math.max(0, Math.min(ONLINE_LIMIT, data.onlineMs));
    if (typeof data.dailyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.dailyDate)) profile.dailyDate = data.dailyDate;
    if (typeof data.owner === 'string' && Number.isFinite(data.leaseUntil)) {
      profile.owner = data.owner;
      profile.leaseUntil = data.leaseUntil;
    }
    return profile;
  }

  function today(now) {
    return new Date(now + 8 * 60 * MINUTE).toISOString().slice(0, 10);
  }

  function claim(profile, now) {
    const date = today(now);
    if (profile.dailyDate >= date) return 0;
    profile.dailyDate = date;
    profile.balance += 10;
    return 10;
  }

  function activity(profile, id, now, elapsed, release = false) {
    if (profile.onlineMs >= ONLINE_LIMIT || profile.owner !== id && profile.leaseUntil > now) return { changed: false, awarded: 0 };
    if (release && profile.owner !== id) return { changed: false, awarded: 0 };
    const time = Math.max(0, Math.min(LEASE, Number(elapsed) || 0));
    const duration = profile.owner === id ? time : 0;
    const previous = Math.floor(profile.onlineMs / STEP);
    profile.onlineMs = Math.min(ONLINE_LIMIT, profile.onlineMs + duration);
    const awarded = (Math.floor(profile.onlineMs / STEP) - previous) * 5;
    profile.balance += awarded;
    const done = release || profile.onlineMs === ONLINE_LIMIT;
    profile.owner = done ? '' : id;
    profile.leaseUntil = done ? 0 : now + LEASE;
    return { changed: true, awarded };
  }

  root.ShanheRewards = { STEP, ONLINE_LIMIT, MINUTE, create, restore, today, claim, activity };
})(globalThis);
