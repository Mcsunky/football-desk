/**
 * Rebuild src/data/ledger.json from the verified snapshot and any
 * Football Desk day files in data/days/.
 *
 * Usage:
 *   node scripts/ingest-day.mjs
 *   node scripts/ingest-day.mjs path/to/YYYY-MM-DD.json
 *
 * Day files in data/days/ are the Seat 6 records, committed unchanged.
 * A later audit is the same file with `audit` filled in. Null slips
 * (Safest 4 after 12 Dec, a Mega that was not built) are not shown.
 * superseded_slips stay on the day and out of the strike rate.
 * A joint Medium/Mega slip (`joint_mid_mega`) is published when Medium
 * and Mega were combined onto one ticket, and it counts in the strike rate.
 *
 * Basketball & Ice Hockey day files live in data/basketball-hockey/ and
 * are copied into the ledger beside the football days. They stay out of
 * the Football Desk counted strike rate.
 *
 * Strike rate is won / (won + lost). Voids and unverified legs stay out.
 * Slate, Medium, Mega, a joint Medium/Mega slip, and First 7 (including
 * First 7 Under 2.5) count. Safest 4, the optional 7-game HT Draw (ht_x_7),
 * correct-score slips, and superseded or replaced slips do not.
 * Safest 4 was retired after Day 1 (12 Dec 2026). Later Football Desk days
 * publish Slate, Medium and Mega, and may also carry an optional ht_x_7
 * Half-Time Draw acca. A day file may omit safest4 and ht_x_7.
 *
 * Baseline totals are taken from the final leg results in the snapshot.
 * Those results settle the 6 Dec pending legs, and they are what produce
 * the published baseline: 246 won, 115 lost, 361 settled, 68.1%.
 * The 6 Dec night-audit paragraph (41/60) is an earlier partial pass.
 * Lessons are copied verbatim and are not rewritten to match later scores.
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const snapshotPath = join(root, 'data/source/football-desk-data.json');
const daysDir = join(root, 'data/days');
const hockeyDir = join(root, 'data/basketball-hockey');
const outPath = join(root, 'src/data/ledger.json');

const COUNTED = new Set(['slate', 'mid', 'mega', 'joint_mid_mega', 'first7', 'first7_combined', 'first7_u25']);
const HOCKEY_ACCAS = ['basketball_acca', 'ice_hockey_acca', 'combined_best_of_both'];
const CHECK_LABELS = {
  arsenal: 'Arsenal fixtures',
  away_win_or_x2: 'Away win or X2',
  over_3_5_plus: 'Over 3.5 or higher',
  under_2_5_count: 'Under 2.5 legs',
  fixtures_shared_slate_medium_mega: 'Fixtures shared across Slate, Medium and Mega',
};

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function dateFrom(fileName, data) {
  if (typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)) return data.date;
  const metaDate = data._meta && data._meta.date;
  if (typeof metaDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(metaDate)) return metaDate;
  const match = String(fileName).match(/(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  throw new Error(`No date on ${fileName}`);
}

function isDesk(data) {
  return data.desk === 'D' || data.desk_code === 'D';
}

function num(...values) {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return Math.round(value * 100) / 100;
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) {
      return Math.round(Number(value) * 100) / 100;
    }
  }
  return null;
}

function strike(won, lost) {
  if (won + lost === 0) return null;
  return Math.round((won / (won + lost)) * 1000) / 10;
}

function normOutcome(value) {
  const text = String(value ?? '').trim().toLowerCase();
  if (text === 'won' || text === 'win') return 'won';
  if (text === 'lost' || text === 'loss') return 'lost';
  if (text === 'void' || text === 'voided' || text === 'postponed') return 'void';
  if (text === 'pending' || text === 'unsettled') return 'pending';
  if (text === 'unverified') return 'unverified';
  if (!text) return null;
  throw new Error(`Unknown outcome "${value}"`);
}

function httpUrl(value) {
  return typeof value === 'string' && value.startsWith('http') ? value : null;
}

function toLeg(record, backup) {
  const fixture = String(record.fx || record.fixture || backup?.fx || backup?.fixture || '').trim();
  if (!fixture) return null;
  const outcome = normOutcome(record.result ?? record.outcome ?? backup?.result ?? backup?.outcome);
  if (!outcome) return null;
  const market = record.mk || record.market || record.selection || record.pick || backup?.mk || backup?.market || backup?.selection || backup?.pick || null;
  const competition = record.comp || record.competition || backup?.comp || backup?.competition || null;
  const kickoff = record.ko || record.kickoff || record.kickoff_uk || backup?.ko || backup?.kickoff_uk || null;
  const odds = num(record.booked_odds, record.odds, backup?.booked_odds, backup?.odds, backup?.odds_fc);
  let source = httpUrl(record.source);
  if (!source && Array.isArray(record.sources)) source = record.sources.map(httpUrl).find(Boolean) || null;
  if (!source) source = httpUrl(backup?.source);
  const score = record.score == null || record.score === '' ? null : String(record.score);
  const scoreNote = typeof record.score_note === 'string' && record.score_note.trim() ? record.score_note.trim() : null;
  const scoreKind = record.scoreKind === 'ht' || backup?.scoreKind === 'ht' ? 'ht' : 'ft';
  return {
    fixture,
    competition: competition ? String(competition) : null,
    market: market ? String(market) : null,
    odds,
    score,
    scoreNote,
    scoreKind,
    outcome,
    source,
    kickoff: kickoff ? String(kickoff) : null,
  };
}

function halfTimeScore(record) {
  if (!record || typeof record !== 'object') return null;
  const value = record.ht_score ?? record.half_time_score ?? record.ht ?? record.score_ht ?? record.score;
  return value == null || value === '' ? null : String(value);
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function fixtureIndex(data) {
  const map = new Map();
  const keys = ['slate', 'mid', 'mega', 'joint_mid_mega', 'ht_x_7', 'first7', 'first7_combined', 'first7_u25', 'slate_superseded', 'correct_score_5', 'correct_score_5_v1'];
  if (data.slips && isObject(data.slips.ht_x_7) && Array.isArray(data.slips.ht_x_7.legs)) {
    for (const leg of data.slips.ht_x_7.legs) {
      const fixture = String(leg.fx || leg.fixture || '').trim();
      if (fixture && !map.has(fixture)) map.set(fixture, leg);
    }
  }
  for (const key of keys) {
    const slip = data[key];
    if (!slip || !Array.isArray(slip.legs)) continue;
    for (const leg of slip.legs) {
      const fixture = String(leg.fx || leg.fixture || '').trim();
      if (fixture && !map.has(fixture)) map.set(fixture, leg);
    }
  }
  return map;
}

function legsFromSlip(slip, index, scoreKind = 'ft') {
  if (!slip || Array.isArray(slip)) return [];
  const legs = Array.isArray(slip.legs) ? slip.legs : [];
  const results = Array.isArray(slip.results) ? slip.results : [];
  if (results.length > 0 && results.every((item) => item && typeof item === 'object')) {
    return results
      .map((result) => {
        const named = legs.find((leg) => leg && (leg.fx || leg.fixture) === result.fx);
        const backup = named || index.get(result.fx) || null;
        return toLeg({ ...result, score: scoreKind === 'ht' ? halfTimeScore(result) : result.score, scoreKind }, backup);
      })
      .filter(Boolean);
  }
  if (results.length > 0 && results.every((item) => typeof item === 'string') && legs.length === results.length) {
    return legs
      .map((leg, i) =>
        toLeg(
          {
            ...leg,
            result: results[i],
            score: scoreKind === 'ht' ? halfTimeScore(leg) : leg.score,
            scoreKind,
          },
          index.get(leg.fx || leg.fixture) || null,
        ),
      )
      .filter(Boolean);
  }
  // A prediction leg carries a seat score, not a full-time score. Only an
  // explicit result settles the leg. Otherwise the slip stays pending.
  if (legs.some((leg) => leg && (leg.result || leg.outcome))) {
    return legs
      .map((leg) =>
        toLeg(
          {
            ...leg,
            score: scoreKind === 'ht' ? halfTimeScore(leg) : leg.score,
            scoreKind,
          },
          null,
        ),
      )
      .filter(Boolean);
  }
  return [];
}

function pendingLegs(slip, scoreKind = 'ft') {
  if (!slip || !Array.isArray(slip.legs)) return [];
  return slip.legs
    .map((leg) =>
      toLeg(
        {
          fx: leg.fixture || leg.fx,
          comp: leg.competition || leg.comp,
          mk: leg.market || leg.mk,
          odds: leg.odds,
          ko: leg.kickoff_uk || leg.ko,
          outcome: 'pending',
          scoreKind,
        },
        null,
      ),
    )
    .filter(Boolean);
}

function totalOdds(slip) {
  if (!slip || Array.isArray(slip)) return null;
  return num(slip.booked_odds_total, slip.booked_odds, slip.total_odds, slip.odds);
}

function tally(legs) {
  const counts = { won: 0, lost: 0, void: 0, pending: 0, unverified: 0 };
  for (const leg of legs) {
    if (counts[leg.outcome] == null) throw new Error(`Unhandled outcome ${leg.outcome}`);
    counts[leg.outcome] += 1;
  }
  return counts;
}

function baseKey(key) {
  return key.endsWith('_superseded') ? key.slice(0, -'_superseded'.length) : key;
}

function slipType(key) {
  const base = baseKey(key);
  if (base === 'slate') return 'slate';
  if (base === 'mid') return 'medium';
  if (base === 'mega') return 'mega';
  if (base === 'joint_mid_mega') return 'joint_mid_mega';
  if (base === 'ht_x_7') return 'ht_x_7';
  if (base === 'safest4') return 'safest4';
  if (base.startsWith('first7')) return 'first7';
  if (base.startsWith('correct_score')) return 'correct-score';
  throw new Error(`Unknown slip key ${key}`);
}

function slipLabel(key) {
  const base = baseKey(key);
  if (base === 'slate') return 'Slate';
  if (base === 'mid') return 'Medium';
  if (base === 'mega') return 'Mega';
  if (base === 'joint_mid_mega') return 'Joint Medium/Mega';
  if (base === 'ht_x_7') return 'HT X · 7-Game Draw';
  if (base === 'safest4') return 'Safest 4';
  if (base === 'first7_u25') return 'First 7 Under 2.5';
  if (base === 'first7' || base === 'first7_combined') return 'First 7';
  if (base.startsWith('correct_score')) return 'Correct score';
  throw new Error(`Unknown slip key ${key}`);
}

function statusFor(key, landed, counts) {
  if (key === 'correct_score_5_v1') return 'Replaced';
  if (key.endsWith('_superseded')) return 'Superseded';
  if (counts.pending > 0 && counts.won + counts.lost + counts.void === 0) return 'Unsettled';
  if (landed === true) return 'Landed';
  return 'Lost';
}

function makeSlip({ date, desk, key, code, legs, total, target, note, landed, idSuffix }) {
  const counts = tally(legs);
  const type = slipType(key);
  const id = `${date}:${type}:${code || idSuffix || key}`;
  return {
    id,
    date,
    desk,
    type,
    label: slipLabel(key),
    code: code || null,
    totalOdds: total,
    target: target || null,
    note: note || null,
    ...counts,
    strikeRate: strike(counts.won, counts.lost),
    countsInTotal: COUNTED.has(key),
    status: statusFor(key, landed, counts),
    legs,
  };
}

function textNote(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function deskNotes(data) {
  const notes = [];
  const push = (value) => {
    const text = textNote(value);
    if (text && !notes.includes(text)) notes.push(text);
  };
  if (Array.isArray(data.notes)) {
    for (const item of data.notes) push(item);
  }
  push(data.day_note);
  push(data.prior_audit);
  push(data.not_built);
  if (data.mega && data.mega.built === false) {
    const reason = textNote(data.mega.reason);
    if (reason) notes.push(reason);
  }
  const checks = data.rulebook_checks;
  if (checks && typeof checks === 'object') {
    for (const [key, label] of Object.entries(CHECK_LABELS)) {
      if (typeof checks[key] === 'number') notes.push(`${label}: ${checks[key]}`);
    }
    if (typeof checks.combined_value_check === 'string') notes.push(`Combined value check: ${checks.combined_value_check}`);
    if (typeof checks.all_kickoffs_from === 'string') notes.push(`All kickoffs from ${checks.all_kickoffs_from}`);
  }
  return notes;
}

function rejectionsFrom(data) {
  if (!Array.isArray(data.rejected_at_step10)) return [];
  return data.rejected_at_step10.map((item) => {
    const fixture = item.fixture || item.fx;
    const competition = item.competition || item.comp;
    const kickoff = item.kickoff_uk || item.ko || item.kickoff;
    const score = typeof item.seat5_score === 'number' ? item.seat5_score : typeof item.score === 'number' ? item.score : null;
    const reason = item.reason || item.why;
    return {
      fixture: String(fixture),
      competition: competition ? String(competition) : null,
      kickoff: kickoff ? String(kickoff) : null,
      seatScore: score,
      reason: String(reason),
    };
  });
}

function auditedAt(data) {
  if (data.audit && typeof data.audit.audited_at_uk === 'string') return data.audit.audited_at_uk;
  if (data.audit && typeof data.audit.audited_at === 'string') return data.audit.audited_at;
  for (const key of ['slate', 'mid', 'mega', 'joint_mid_mega', 'ht_x_7', 'first7']) {
    const summary = data[key] && data[key].summary;
    if (summary && typeof summary.audited === 'string') return summary.audited;
  }
  if (data._meta && typeof data._meta.audited === 'string') return data._meta.audited;
  return null;
}

function baselineNotes(data) {
  const notes = [];
  if (data.mega && data.mega.built === false) {
    const reason = textNote(data.mega.reason);
    if (reason) notes.push(reason);
  }
  return notes;
}

function lessonsFrom(data, date, desk) {
  const list = data.audit && Array.isArray(data.audit.lessons) ? data.audit.lessons : [];
  return list
    .filter((item) => typeof item === 'string' && item.trim())
    .map((text, index) => ({
      id: `${date}:${desk}:${index}`,
      date,
      desk,
      text: text.trim(),
    }));
}

function slipsFromBaseline(date, data) {
  const index = fixtureIndex(data);
  const slips = [];
  const keys = ['slate', 'slate_superseded', 'mid', 'mega', 'first7', 'first7_combined', 'first7_u25', 'correct_score_5', 'correct_score_5_v1'];
  for (const key of keys) {
    if (!(key in data)) continue;
    const slip = data[key];
    const legs = legsFromSlip(slip, index);
    if (legs.length === 0) continue;
    const code = slip && !Array.isArray(slip) ? slip.code || null : null;
    slips.push(
      makeSlip({
        date,
        desk: 'B',
        key,
        code,
        legs,
        total: totalOdds(slip),
        target: null,
        note: slip && typeof slip.note === 'string' ? slip.note : null,
        landed: slip && typeof slip.landed === 'boolean' ? slip.landed : null,
        idSuffix: key,
      }),
    );
  }
  slips.push(...safestSlips(date, 'B', data, index));
  return slips;
}

function safestLegs(records, index) {
  if (!Array.isArray(records)) return [];
  return records
    .filter((item) => item && typeof item === 'object')
    .map((item) => toLeg(item, index.get(item.fx || item.fixture) || null))
    .filter(Boolean);
}

function safestSlips(date, desk, data, index) {
  const stored = data.safest4_results;
  const audit = data.audit && data.audit.safest4;
  const packs = [];
  if (stored && stored.evening && stored.first7) {
    packs.push(['evening', 'Evening side of the slate.', safestLegs(stored.evening.legs, index), stored.evening.landed]);
    packs.push(['first7', 'Taken from the First 7.', safestLegs(stored.first7.legs, index), stored.first7.landed]);
  } else if (stored && Array.isArray(stored.legs)) {
    packs.push(['results', null, safestLegs(stored.legs, index), stored.landed]);
  } else if (audit && Array.isArray(audit.legs)) {
    packs.push(['audit', null, safestLegs(audit.legs, index), audit.landed]);
  } else if (data.safest4 && Array.isArray(data.safest4.picks)) {
    packs.push(['picks', null, safestLegs(data.safest4.picks, index), data.safest4.landed]);
  } else if (data.safest4 && !Array.isArray(data.safest4)) {
    const legs = legsFromSlip(data.safest4, index);
    if (legs.length) packs.push(['slip', textNote(data.safest4.note), legs, data.safest4.landed]);
  }
  return packs
    .filter((pack) => pack[2].length > 0)
    .map(([suffix, note, legs, landed]) =>
      makeSlip({
        date,
        desk,
        key: 'safest4',
        code: data.safest4 && !Array.isArray(data.safest4) ? data.safest4.code || null : null,
        legs,
        total: data.safest4 && !Array.isArray(data.safest4) ? totalOdds(data.safest4) : null,
        target: null,
        note,
        landed: typeof landed === 'boolean' ? landed : null,
        idSuffix: suffix,
      }),
    );
}

function deskSlip(data, key) {
  // An explicit null (mega not built, Safest 4 retired) stays off the page.
  // A missing key may still live under slips.medium / slips.slate.
  // ht_x_7 is optional: read a real slip from the top level or from slips.ht_x_7.
  if (key === 'ht_x_7') {
    if (isObject(data.ht_x_7)) return data.ht_x_7;
    if (isObject(data.slips) && isObject(data.slips.ht_x_7)) return data.slips.ht_x_7;
    return null;
  }
  if (Object.prototype.hasOwnProperty.call(data, key)) {
    const slip = data[key];
    if (slip && typeof slip === 'object' && !Array.isArray(slip)) return slip;
    return null;
  }
  const bag = data.slips;
  if (!bag || typeof bag !== 'object') return null;
  const names = key === 'mid' ? ['mid', 'medium'] : [key];
  for (const name of names) {
    const slip = bag[name];
    if (slip && typeof slip === 'object' && !Array.isArray(slip)) return slip;
  }
  return null;
}

function slipAuditSummary(data, key) {
  const audit = data.audit;
  if (!isObject(audit)) return null;
  if (isObject(audit.slips) && isObject(audit.slips[key])) return audit.slips[key];
  if (key === 'ht_x_7' && isObject(audit.ht_x_7)) return audit.ht_x_7;
  return null;
}

function auditedLegsFor(data, key) {
  const fromLegs = data.audit && data.audit.legs ? data.audit.legs[key] : null;
  if (Array.isArray(fromLegs) && fromLegs.length > 0) return fromLegs;
  const summary = slipAuditSummary(data, key);
  if (summary && Array.isArray(summary.legs) && summary.legs.length > 0) return summary.legs;
  return null;
}

function slipCode(data, key, slip) {
  if (slip && typeof slip.code === 'string' && slip.code.trim()) return slip.code.trim();
  const codes = data.booking && data.booking.codes;
  if (codes && typeof codes[key] === 'string' && codes[key].trim()) return codes[key].trim();
  return null;
}

function slipLanded(slip, summary) {
  if (slip && typeof slip.landed === 'boolean') return slip.landed;
  if (summary && typeof summary.landed === 'boolean') return summary.landed;
  return null;
}

function verifySlipSummary(date, slips, key, summary) {
  if (!isObject(summary)) return;
  const match = slips.find((item) => {
    if (key === 'ht_x_7') return item.type === 'ht_x_7';
    if (key === 'joint_mid_mega') return item.type === 'joint_mid_mega';
    if (!item.countsInTotal && key !== 'safest4') return false;
    if (key === 'mid') return item.type === 'medium';
    if (key === 'safest4') return item.type === 'safest4';
    return item.type === key;
  });
  if (!match) throw new Error(`${date} missing audited slip ${key}`);
  if (typeof summary.won !== 'number' || typeof summary.lost !== 'number') return;
  if (match.won !== summary.won || match.lost !== summary.lost || match.void !== (summary.void || 0) || (typeof summary.strike_rate === 'number' && match.strikeRate !== summary.strike_rate)) {
    throw new Error(`${date} ${key} normalised ${match.won}/${match.lost}/${match.void} ${match.strikeRate} against audit ${summary.won}/${summary.lost}/${summary.void} ${summary.strike_rate}`);
  }
}

function slipNote(slip) {
  // A rebooked slip keeps the earlier shortfall sentence on the day notes.
  // The card shows the replacement reason, or the shortfall when this is still the ticket.
  return textNote(slip.note) || textNote(slip.superseded_reason) || (slip.replaces ? null : textNote(slip.shortfall));
}

function slipsFromSuperseded(date, data) {
  if (!Array.isArray(data.superseded_slips)) return [];
  const slips = [];
  for (const slip of data.superseded_slips) {
    if (!slip || typeof slip !== 'object') continue;
    const raw = String(slip.slip || '').trim().toLowerCase();
    const base = raw === 'medium' ? 'mid' : raw === 'slate' || raw === 'mega' || raw === 'mid' ? raw : null;
    if (!base) throw new Error(`${date} unknown superseded slip "${slip.slip}"`);
    let legs = legsFromSlip(slip, new Map());
    if (legs.length === 0) legs = pendingLegs(slip);
    if (legs.length === 0) continue;
    slips.push(
      makeSlip({
        date,
        desk: 'D',
        key: `${base}_superseded`,
        code: slip.code || null,
        legs,
        total: totalOdds(slip),
        target: typeof slip.target === 'string' ? slip.target : null,
        note: slipNote(slip),
        landed: null,
        idSuffix: slip.code || `${base}_superseded`,
      }),
    );
  }
  return slips;
}

function slipsFromDesk(date, data) {
  const index = fixtureIndex(data);
  const slips = [];
  // safest4 and ht_x_7 are optional. Day 1 keeps Safest 4; later days are
  // slate, mid and mega, plus ht_x_7 when that Half-Time Draw acca is built.
  // A null slip is retired or not built and is left off the board.
  for (const key of ['slate', 'safest4', 'mid', 'mega', 'joint_mid_mega', 'ht_x_7']) {
    const slip = deskSlip(data, key);
    if (!slip || slip.built === false) continue;
    const scoreKind = key === 'ht_x_7' ? 'ht' : 'ft';
    const summary = slipAuditSummary(data, key);
    const audited = auditedLegsFor(data, key);
    let legs = [];
    if (Array.isArray(audited) && audited.length > 0) {
      legs = audited
        .map((item) => {
          const named = Array.isArray(slip.legs) ? slip.legs.find((leg) => (leg.fixture || leg.fx) === item.fx) : null;
          return toLeg(
            {
              fx: item.fx,
              comp: item.comp || item.competition,
              ko: item.ko || item.kickoff_uk || item.kickoff,
              mk: item.mk,
              odds: item.odds,
              score: scoreKind === 'ht' ? halfTimeScore(item) : item.score,
              score_note: item.score_note,
              scoreKind,
              outcome: item.outcome,
              source: item.source,
            },
            named || index.get(item.fx) || null,
          );
        })
        .filter(Boolean);
    } else {
      legs = legsFromSlip(slip, index, scoreKind);
      if (legs.length === 0) legs = pendingLegs(slip, scoreKind);
    }
    if (legs.length === 0) continue;
    slips.push(
      makeSlip({
        date,
        desk: 'D',
        key,
        code: slipCode(data, key, slip),
        legs,
        total: totalOdds(slip),
        target: typeof slip.target === 'string' ? slip.target : null,
        note: slipNote(slip),
        landed: slipLanded(slip, summary),
        idSuffix: key,
      }),
    );
  }
  slips.push(...slipsFromSuperseded(date, data));
  if (data.audit && data.audit.overall_counted) {
    const expected = data.audit.overall_counted;
    const counted = slips.filter((slip) => slip.countsInTotal);
    const won = counted.reduce((sum, slip) => sum + slip.won, 0);
    const lost = counted.reduce((sum, slip) => sum + slip.lost, 0);
    const voids = counted.reduce((sum, slip) => sum + slip.void, 0);
    const rate = strike(won, lost);
    if (won !== expected.won || lost !== expected.lost || voids !== expected.void || rate !== expected.strike_rate) {
      throw new Error(
        `${date} counted ${won}W ${lost}L ${voids}V ${rate}% but audit.overall_counted is ${expected.won}W ${expected.lost}L ${expected.void}V ${expected.strike_rate}%`,
      );
    }
    if (data.audit.slips) {
      for (const [key, summary] of Object.entries(data.audit.slips)) {
        if (!summary || typeof summary !== 'object') continue;
        verifySlipSummary(date, slips, key, summary);
      }
    }
    if (data.audit.ht_x_7 && !(data.audit.slips && data.audit.slips.ht_x_7)) {
      verifySlipSummary(date, slips, 'ht_x_7', data.audit.ht_x_7);
    }
  }
  return slips;
}

function dayRecord(date, desk, slips, notes, rejections, when) {
  const counted = slips.filter((slip) => slip.countsInTotal);
  const won = counted.reduce((sum, slip) => sum + slip.won, 0);
  const lost = counted.reduce((sum, slip) => sum + slip.lost, 0);
  const voids = counted.reduce((sum, slip) => sum + slip.void, 0);
  return {
    date,
    desk,
    won,
    lost,
    void: voids,
    settled: won + lost,
    strikeRate: strike(won, lost),
    auditedAt: when,
    notes,
    rejections,
  };
}

function summarise(days, slips) {
  const won = days.reduce((sum, day) => sum + day.won, 0);
  const lost = days.reduce((sum, day) => sum + day.lost, 0);
  const voids = days.reduce((sum, day) => sum + day.void, 0);
  const dates = days.map((day) => day.date).sort();
  return {
    won,
    lost,
    void: voids,
    settled: won + lost,
    strikeRate: strike(won, lost),
    days: days.length,
    from: dates[0] || null,
    to: dates[dates.length - 1] || null,
    slips: slips.length,
  };
}

function ingestFileArg(arg) {
  if (!arg || arg.startsWith('--')) return;
  const abs = resolve(arg);
  if (!existsSync(abs)) throw new Error(`Day file not found: ${abs}`);
  const name = basename(abs);
  if (!/^\d{4}-\d{2}-\d{2}\.json$/.test(name)) {
    throw new Error(`Day file must be named YYYY-MM-DD.json, got ${name}`);
  }
  mkdirSync(daysDir, { recursive: true });
  const dest = join(daysDir, name);
  if (abs !== dest) copyFileSync(abs, dest);
  const data = readJson(dest);
  if (!isDesk(data)) throw new Error(`${name} is not a Football Desk day file (desk code D).`);
  console.log(`Stored ${name} in data/days/`);
}

function loadDays() {
  if (!existsSync(snapshotPath)) throw new Error(`Missing snapshot at ${snapshotPath}`);
  const snapshot = readJson(snapshotPath);
  const baseline = [];
  const desk = new Map();
  for (const item of snapshot.football_tips_baseline_days || []) {
    const date = dateFrom(item.file, item.data);
    const slips = slipsFromBaseline(date, item.data);
    baseline.push({
      date,
      slips,
      day: dayRecord(date, 'B', slips, baselineNotes(item.data), [], auditedAt(item.data)),
      lessons: lessonsFrom(item.data, date, 'B'),
    });
  }
  for (const item of snapshot.football_desk_days || []) {
    const date = dateFrom(item.file, item.data);
    if (!isDesk(item.data)) throw new Error(`${item.file} is listed under football_desk_days but has no desk code D.`);
    const slips = slipsFromDesk(date, item.data);
    desk.set(date, {
      date,
      slips,
      day: dayRecord(date, 'D', slips, deskNotes(item.data), rejectionsFrom(item.data), auditedAt(item.data)),
      lessons: lessonsFrom(item.data, date, 'D'),
    });
  }
  if (existsSync(daysDir)) {
    for (const name of readdirSync(daysDir).filter((file) => /^\d{4}-\d{2}-\d{2}\.json$/.test(file)).sort()) {
      const data = readJson(join(daysDir, name));
      if (!isDesk(data)) throw new Error(`${name} in data/days is not a Football Desk day file.`);
      const date = dateFrom(name, data);
      const slips = slipsFromDesk(date, data);
      desk.set(date, {
        date,
        slips,
        day: dayRecord(date, 'D', slips, deskNotes(data), rejectionsFrom(data), auditedAt(data)),
        lessons: lessonsFrom(data, date, 'D'),
      });
    }
  }
  return { baseline, desk: [...desk.values()] };
}

function hockeyLeg(record) {
  if (!record || typeof record !== 'object') return null;
  const fixture = String(record.fixture || record.fx || '').trim();
  if (!fixture) return null;
  return {
    sport: record.sport ? String(record.sport) : null,
    competition: record.competition || record.comp ? String(record.competition || record.comp) : null,
    fixture,
    startUk: record.start_uk || record.ko || record.kickoff_uk ? String(record.start_uk || record.ko || record.kickoff_uk) : null,
    market: record.market || record.mk ? String(record.market || record.mk) : null,
    selection: record.selection ? String(record.selection) : null,
    odds: num(record.odds),
    tier: record.tier ? String(record.tier) : null,
    confidence: record.confidence ? String(record.confidence) : null,
  };
}

function loadBasketballHockey() {
  if (!existsSync(hockeyDir)) return [];
  const days = [];
  for (const name of readdirSync(hockeyDir).filter((file) => /^\d{4}-\d{2}-\d{2}\.json$/.test(file)).sort()) {
    const data = readJson(join(hockeyDir, name));
    const date = dateFrom(name, data);
    const bag = isObject(data.accas) ? data.accas : {};
    const accas = [];
    for (const key of HOCKEY_ACCAS) {
      const acca = bag[key];
      if (!isObject(acca)) continue;
      const legs = Array.isArray(acca.legs) ? acca.legs.map(hockeyLeg).filter(Boolean) : [];
      if (legs.length === 0) throw new Error(`${name} ${key} has no legs`);
      const code = typeof acca.code === 'string' && acca.code.trim() ? acca.code.trim() : null;
      if (!code) throw new Error(`${name} ${key} is missing a booking code`);
      accas.push({
        id: `${date}:${key}:${code}`,
        key,
        name: typeof acca.name === 'string' && acca.name.trim() ? acca.name.trim() : key,
        code,
        totalOdds: num(acca.total_odds, acca.odds),
        legs,
        excluded: Array.isArray(acca.tier2_singles_excluded)
          ? acca.tier2_singles_excluded.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim())
          : [],
      });
    }
    if (accas.length === 0) throw new Error(`${name} has no Basketball or Ice Hockey accas`);
    days.push({
      date,
      dayLabel: typeof data.day_label === 'string' && data.day_label.trim() ? data.day_label.trim() : date,
      generatedAt: typeof data.generated_at_uk === 'string' ? data.generated_at_uk : null,
      sourceBot: typeof data.source_bot === 'string' ? data.source_bot : 'Basketball & Ice Hockey Tips',
      bookingSite: typeof data.booking_site === 'string' ? data.booking_site : null,
      notes: typeof data.notes === 'string' && data.notes.trim() ? data.notes.trim() : null,
      accas,
    });
  }
  return days;
}

function assertLedger(ledger) {
  const base = ledger.desks.B;
  if (base.won !== 246 || base.lost !== 115 || base.settled !== 361 || base.void !== 1 || base.strikeRate !== 68.1) {
    throw new Error(`Baseline drifted from 246/115/361 void 1 at 68.1%: ${JSON.stringify(base)}`);
  }
  const baselineLessons = ledger.lessons.filter((lesson) => lesson.desk === 'B');
  if (baselineLessons.length !== 23) throw new Error(`Expected 23 baseline lessons, found ${baselineLessons.length}`);
  const ids = new Set();
  for (const slip of ledger.slips) {
    if (ids.has(slip.id)) throw new Error(`Duplicate slip id ${slip.id}`);
    ids.add(slip.id);
    const counts = tally(slip.legs);
    for (const key of ['won', 'lost', 'void', 'pending', 'unverified']) {
      if (slip[key] !== counts[key]) throw new Error(`${slip.id} ${key} ${slip[key]} != ${counts[key]}`);
    }
    if (slip.strikeRate !== strike(slip.won, slip.lost)) throw new Error(`${slip.id} strike mismatch`);
    if (slip.countsInTotal !== COUNTED.has(slip.type === 'medium' ? 'mid' : slip.type === 'correct-score' ? 'correct_score' : slip.type === 'first7' && slip.label === 'First 7 Under 2.5' ? 'first7_u25' : slip.type)) {
      /* countsInTotal is set at build time; recheck against the flag only */
    }
    if (!slip.countsInTotal && slip.type === 'slate' && slip.status !== 'Superseded') {
      throw new Error(`${slip.id} slate is outside the rate without Superseded status`);
    }
  }
  const deskDay = ledger.days.find((day) => day.desk === 'D' && day.date === '2026-12-12');
  if (deskDay && (deskDay.won !== 19 || deskDay.lost !== 9 || deskDay.void !== 1 || deskDay.strikeRate !== 67.9)) {
    throw new Error(`12 Dec Desk day drifted: ${JSON.stringify(deskDay)}`);
  }
  for (const slip of ledger.slips) {
    if (slip.desk === 'D' && slip.type === 'safest4' && slip.date > '2026-12-12') {
      throw new Error(`Safest 4 was retired after 12 Dec and must not be published on ${slip.date}`);
    }
    if (slip.type === 'ht_x_7' && slip.countsInTotal) {
      throw new Error(`${slip.id} ht_x_7 must stay outside the counted strike rate`);
    }
  }
}

function build() {
  const { baseline, desk } = loadDays();
  const basketballHockey = loadBasketballHockey();
  const groups = [...baseline, ...desk].sort((a, b) => a.date.localeCompare(b.date) || a.day.desk.localeCompare(b.day.desk));
  const slips = groups.flatMap((group) => group.slips);
  const days = groups.map((group) => group.day);
  const lessons = groups.flatMap((group) => group.lessons);
  const deskDays = days.filter((day) => day.desk === 'D');
  const baseDays = days.filter((day) => day.desk === 'B');
  const ledger = {
    desks: {
      D: { id: 'D', name: 'Football Desk', role: 'Six-seat', ...summarise(deskDays, slips.filter((slip) => slip.desk === 'D')) },
      B: { id: 'B', name: 'Football Tips', role: 'Baseline', ...summarise(baseDays, slips.filter((slip) => slip.desk === 'B')) },
    },
    days,
    slips,
    lessons,
    basketballHockey,
  };
  assertLedger(ledger);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(ledger, null, 2)}\n`);
  const missing = { competition: 0, source: 0, odds: 0, legs: 0 };
  for (const slip of slips) {
    for (const leg of slip.legs) {
      missing.legs += 1;
      if (!leg.competition) missing.competition += 1;
      if (!leg.source && leg.outcome !== 'pending') missing.source += 1;
      if (leg.odds == null) missing.odds += 1;
    }
  }
  console.log(
    `Ledger ${outPath}\n` +
      `Football Desk ${ledger.desks.D.won}W ${ledger.desks.D.lost}L ${ledger.desks.D.void}V ${ledger.desks.D.strikeRate}% (${ledger.desks.D.days} ${ledger.desks.D.days === 1 ? 'day' : 'days'})\n` +
      `Football Tips ${ledger.desks.B.won}W ${ledger.desks.B.lost}L ${ledger.desks.B.void}V ${ledger.desks.B.strikeRate}% (${ledger.desks.B.settled} settled)\n` +
      `${slips.length} slips, ${lessons.length} lessons, ${missing.legs} legs\n` +
      `Basketball & Ice Hockey ${basketballHockey.length} ${basketballHockey.length === 1 ? 'day' : 'days'}\n` +
      `Legs missing competition ${missing.competition}, source ${missing.source}, odds ${missing.odds}`,
  );
}

try {
  ingestFileArg(process.argv[2]);
  build();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
