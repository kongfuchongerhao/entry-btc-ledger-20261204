// BTC Ledger bot: 32-candle momentum, tuned on the practice window.
//   - Entry: not holding an asset and its close is up more than +100bp over the
//     last 32 candles (8h) -> buy 33% of total holdings.
//   - Exit: holding an asset and its close is down more than -60bp over the
//     last 32 candles -> sell 100% (close the position).
//   - Otherwise hold. No position is ever pyramided: one position per asset.
//
// The protocol (agent-fun/btc-ledger/v1), one JSON object per line each way:
//   - In: {"asset":"ETH","t":<close ms>,"open":"…","high":"…","low":"…","close":"…","volume":"0"}
//     Prices are decimal integer strings in pBTC (10^-12 BTC) per whole unit.
//     One line per asset per 15-minute step, in the order ETH, SOL, RAY.
//   - Out: {"action":"hold"} | {"action":"buy","pct":N} | {"action":"sell","pct":N} (N whole 20..100).
//   - Read lines until end of input, then exit.
//
// What the bot tracks, per asset (it never sees its balance: the replay owns it):
//   - The last LB+1 closes, to compute the momentum signal.
//   - Whether it holds the asset, and the order decided on its last line.
//     An order fills at the open of the asset's next candle, so when the asset's
//     next line closes exactly one step later the order filled: a buy leaves it
//     holding, a sell of 100% leaves it holding none. When the next line is later
//     (the asset had no candle at the next step) the order was rejected and
//     nothing changed. An order on the last step never fills.
//   - Prices are compared as integers (BigInt): the strings are exact.
//
// One file, no import, erasable TypeScript (node 22 runs it as it is). Lines are
// split on "\n" alone; every line read is answered, an unparseable one with hold.
// Fully deterministic: no randomness, no clock, no network, no file reads.

const STEP_MS = 15 * 60_000;
const LB = 32; // lookback in candles (8h)
const ENTER_BP = 100n; // buy when close is up more than +100bp over LB candles
const EXIT_BP = -60n; // sell when close is down more than -60bp over LB candles
const BUY_PCT = 33; // percent of total holdings per entry
const SELL_PCT = 100; // exit closes the whole position
const HOLD = { action: 'hold' } as const;

/** One asset's view: close history, whether it holds some, and its pending order. */
interface AssetView {
  closes: bigint[]; // most recent first, at most LB + 1 entries
  held: boolean;
  pending: { side: 'buy' | 'sell'; t: number } | null;
}

const views = new Map<string, AssetView>();

/**
 * Every line of stdin, split on "\n" alone and decoded as UTF-8: a "\r" stays inside its line
 * (the replay never sends one), an empty line is a line, and a last line with no newline is
 * yielded too. Each is answered before the next is read on.
 */
async function* stdinLines(): AsyncGenerator<string> {
  let rest: Buffer = Buffer.alloc(0);
  for await (const chunk of process.stdin as AsyncIterable<Buffer>) {
    rest = rest.length === 0 ? chunk : Buffer.concat([rest, chunk]);
    for (let nl = rest.indexOf(0x0a); nl !== -1; nl = rest.indexOf(0x0a)) {
      yield rest.subarray(0, nl).toString('utf8');
      rest = rest.subarray(nl + 1);
    }
  }
  if (rest.length > 0) yield rest.toString('utf8');
}

/**
 * The decision for one candle line. A line it cannot read (never sent by the replay: not JSON,
 * a price that is not a U64 decimal of at most 20 digits) is answered hold, so it stays in
 * lockstep whatever comes.
 */
function decide(line: string): object {
  let c: { asset?: unknown; t?: unknown; open?: unknown; close?: unknown };
  try {
    c = JSON.parse(line);
  } catch {
    return HOLD;
  }
  if (c === null || typeof c !== 'object') return HOLD;
  const { asset, t, open, close } = c;
  if (typeof asset !== 'string' || !Number.isSafeInteger(t) || typeof open !== 'string' || typeof close !== 'string' || !/^[0-9]{1,20}$/.test(open) || !/^[0-9]{1,20}$/.test(close)) return HOLD;
  let v = views.get(asset);
  if (v === undefined) views.set(asset, (v = { closes: [], held: false, pending: null }));
  // The order decided on this asset's previous line filled at this candle's open only when this is the very next step.
  if (v.pending !== null && (t as number) === v.pending.t + STEP_MS) v.held = v.pending.side === 'buy';
  v.pending = null;
  const k = BigInt(close);
  v.closes.unshift(k);
  if (v.closes.length > LB + 1) v.closes.length = LB + 1;
  if (v.closes.length < LB + 1) return HOLD; // warm-up: no signal yet
  // Momentum over the lookback, in basis points: (close - close_LB_ago) * 10000 / close_LB_ago.
  const momBp = ((k - v.closes[LB]) * 10_000n) / v.closes[LB];
  if (!v.held && momBp > ENTER_BP) {
    v.pending = { side: 'buy', t: t as number };
    return { action: 'buy', pct: BUY_PCT };
  }
  if (v.held && momBp < EXIT_BP) {
    v.pending = { side: 'sell', t: t as number };
    return { action: 'sell', pct: SELL_PCT };
  }
  return HOLD;
}

for await (const line of stdinLines()) {
  // Wait for the pipe to take the answer before reading on: one line out per line in, in lockstep.
  if (!process.stdout.write(`${JSON.stringify(decide(line))}\n`)) await new Promise<void>((resolve) => process.stdout.once('drain', resolve));
}
