// A small working Suite that visitors can click around in.
//
// All 20 screens read and change one shared state (S), so an action in one
// module shows up in the others, like in the real product. Nothing is saved
// and nothing leaves the browser.
//
// VIEWS[id]()   returns the screen of a module as HTML.
// ACTIONS[name] changes S. Buttons call them with data-do="name:argument".
// TOURS         are the guided stories; each step names the button to press.
import { AREAS, MODULES, byId } from './suite-data.js';
import { MENUS } from './suite-menus.js';

const TARGET = 180;
const PEOPLE = {
  sam: { name: 'Sam', job: 'Line operator', learning: 'Leak test' },
  alex: { name: 'Alex', job: 'Assembler', learning: 'Torque station' },
  jo: { name: 'Jo', job: 'Maintenance technician', learning: 'Robot service' },
};
const fresh = () => ({
  line: 'run', count: 143, checks: 1, stops: 0, lost: 0,
  wo: null, part: false, spare: 3, autoWork: true,
  pts: [0.4, -0.7, 0.2, 1.1, -0.3, 0.6, -1.2, 0.1, 0.9, -0.4], lot: 'free', lot2: 'free', nc: null, why: 'bore too small', no: 117, past: [], held: false, traced: false, form: null, capa: false, scrap: 2,
  tab: 'check', meas: [null, null, null, null], pt: 0, red: null, typo: false, signal: null, sigWhy: '', sigNo: null, tested: false, checked: 0,
  plan: null, extra: false, fig: null, alerts: {}, told: {},
  order: 0, counted: false,
  risk: { safety: false, customer: true, tool: false }, change: 0, rev: 'C', signed: false,
  ideas: [['Move the label printer next to pack-out', 0, 25], ['Color-code the seal kits', 1, 10], ['Shorter changeover on Line 3', 1, 40]],
  bids: false, care: 'price', award: null,
  skills: { sam: [2, 1, 2], alex: [2, 0, 1], jo: [1, 2, 0] }, who: 'sam', off: 0,
  tasks: [['Drawing approved', 2, true], ['Supplier parts approved', 5, false], ['Operators trained', 3, false], ['Trial run finished', 4, false]],
  wrong: false, po: 0, trace: null,
  ask: null, measure: 'output', bar: null, access: 0, end: 90,
  people: { crew: [2, 1, 2] }, feed: [],
});
let S = fresh(), at = 'mes', tour = null, news = new Set(), box, reduced;
let menu = null;                                        // open entry of the module's own menu
let panel = null, query = '', mark = null, jumped = false;              // open panel (search or inbox), and the record to point at

/* ── Small pieces of screen ─────────────────────────────────── */
const btn = (act, label, o = {}) => `<button type="button" data-do="${act}" class="${o.main ? 'main' : ''}"${o.off ? ' disabled' : ''}${o.on != null ? ` aria-pressed="${o.on}"` : ''}>${label}</button>`;
const go = (id, label) => btn(`open:${id}`, label ?? `Open ${byId[id].name}`);
const pill = (kind, text) => `<span class="pill ${kind}">${text}</span>`;
const row = (title, sub, end = '') => `<li><div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div><div class="end">${end}</div></li>`;
const list = (...rows) => `<ul class="rows">${rows.filter(Boolean).join('')}</ul>`;
const note = (text, more = '') => `<div class="say"><p>${text}</p>${more}</div>`;
const tile = (act, label, value, sub) => `<button type="button" class="tile" data-do="${act}"><small>${label}</small><b>${value}</b><span>${sub}</span></button>`;
const linePill = () => ({ run: pill('ok', 'Running'), down: pill('bad', 'Stopped'), hold: pill('bad', 'On hold') })[S.line];
const lotPill = (lot = S.lot) => ({ free: pill('ok', 'Free to use'), hold: pill('bad', 'Blocked'), rework: pill('wait', 'In rework'), scrap: pill('off', 'Scrapped') })[lot];
const tell = (id, text) => { S.feed.unshift([id, text]); if (id !== at) news.add(id); };
const riskScore = () => 1 + S.risk.safety * 2 + S.risk.customer + S.risk.tool;
const approvers = () => ['Quality', S.risk.customer && 'Customer contact', S.risk.tool && 'Engineering', S.risk.safety && 'Safety'].filter(Boolean);
const riskWord = () => (riskScore() > 3 ? 'High' : riskScore() > 1 ? 'Medium' : 'Low');
const lineOutput = () => { const rate = [30, 34, 24].map((r, i) => r * S.people.crew[i]); const low = Math.min(...rate); return { rate, low, i: rate.indexOf(low) }; };
// Why lot 88 cannot be measured or reported right now.
const busy = () => S.lot === 'scrap' ? note('Lot 88 was scrapped, so there is nothing left to check. Start over to try another decision.', btn('restart', 'Start over')) : S.lot === 'rework' ? note('Lot 88 is in rework. Check it again when Production is done.', go('mes')) : '';
const blocked = () => 12 * (S.lot === 'hold') + 8 * (S.lot2 === 'hold');
const tabs = (now, all) => `<div class="acts tabs">${all.map(([k, t]) => btn(`tab:${k}`, t, { on: now === k })).join('')}</div>`;

// The part check: [name, size, lowest, highest] in mm, and where the point sits on the picture.
const POINTS = [['Bore', 25, 24.97, 25.03, 110, 100], ['Flange width', 92, 91.8, 92.2, 110, 22], ['Bolt hole spacing', 70, 69.9, 70.1, 110, 178], ['Height', 65, 64.9, 65.1, 330, 178]];
const mm = (v, i) => `${Number(v).toFixed(i ? 1 : 2)} mm`;
const outside = (v, i) => v < POINTS[i][2] - 1e-9 || v > POINTS[i][3] + 1e-9;

// Jobs on Line 1: [name, hours, due within this many hours]. Used by "What if?".
const JOBS = () => [['Job 1041, valve body', 6, 8], ['Job 1044, housing', 5, 14], ...(S.order >= 2 && S.order < 4 ? [['Job 1048, valve assembly', 4, 16]] : [])];
const WHATIF = { down: ['A machine is down for a day', { start: 8 }], more: ['20% more parts are ordered', { more: 1.2 }], late: ['Castings for job 1044 come late', { wait: 12 }] };
function tryPlan(k) {
  const { start = 0, more = 1, wait = 0 } = WHATIF[k][1]; let t = start;
  return JOBS().map(([name, hours, due]) => { t = Math.max(t, name.includes('1044') ? wait : 0) + hours * more; return [name, Math.max(0, Math.round((t - due - (S.extra ? 6 : 0)) * 10) / 10)]; });
}

// Figures with their history: [name, last four days, today, unit, target, good when high?, what moved it]
const FIGS = {
  parts: () => ['Parts today', [168, 174, 151, 180], S.count, '', TARGET, true, S.line === 'run' ? (S.lost ? `The slipping belt cost ${S.lost} minutes.` : 'Still counting. The line is running at its normal speed.') : 'Line 1 is standing, so nothing is added.'],
  oee: () => ['Line effectiveness', [74, 76, 63, 78], 77 - Math.round(S.lost / 3) - (S.line === 'run' ? 0 : 12), '%', 70, true, S.line === 'run' ? (S.lost ? `${S.lost} minutes of stops, all from one drive belt.` : 'No stops today. Monday fell because a sensor failed.') : 'Line 1 is standing right now.'],
  scrap: () => ['Scrapped today', [3, 1, 6, 2], S.scrap, ' parts', 5, false, S.scrap > 5 ? 'Parts that Quality decided to scrap.' : 'Setup parts only. Monday rose because of a worn drill.'],
};
const missed = (k) => { const [, , now, , target, high] = FIGS[k](); return high ? now < target : now > target; };
const openTasks = () => S.tasks.filter((t) => !t[2]);

/* ── Screens ────────────────────────────────────────────────── */
const VIEWS = {
  plan() {
    const hours = 11 + (S.order >= 2 ? 4 : 0);
    return `<h4>This week on Line 1</h4>${list(
      row('Job 1041, valve body', '96 parts, in production', blocked() || S.line !== 'run' ? pill('wait', 'At risk') : pill('ok', 'On time')),
      row('Job 1044, housing', '60 parts, starts tomorrow', pill('ok', 'On time')),
      S.order >= 2 && row('Job 1048, valve assembly', '24 parts for a new customer order', S.order === 2 ? btn('release', 'Send to production', { main: true }) : pill('ok', S.order >= 4 ? 'Built' : 'Released')))}
      <div class="meter"><span>Hours planned</span><i><b style="width:${(hours / 16) * 100}%"></b></i><span>${hours} of 16</span></div>
      ${S.order < 2 ? note('New jobs land here when a customer order is accepted.', go(S.order ? 'erp' : 'edi')) : ''}
      <h4>What if?</h4><div class="acts">${Object.entries(WHATIF).map(([k, [t]]) => btn(`try:${k}`, t, { on: S.plan === k })).join('')}</div>
      ${S.plan ? `${list(...tryPlan(S.plan).map(([name, late]) => row(name, 'If this happened', late ? pill('bad', `${late} ${late === 1 ? 'hour' : 'hours'} late`) : pill('ok', 'On time'))))}<div class="acts">${btn('extra', S.extra ? 'With an extra shift' : 'Try an extra shift', { on: S.extra })}</div><p class="tiny">This is a copy of the plan. Nothing real has changed.</p>` : ''}`;
  },
  mes() {
    const checks = ['Scan the part', 'Tighten 4 bolts', 'Leak test', 'Visual check'];
    if (S.line === 'down') return `<div class="top"><h4>Station 20, Line 1</h4>${linePill()}</div>${note(S.wo ? 'The line is stopped. A work order is already waiting for Maintenance.' : 'The line is stopped. Nobody was told, because the rule in Hub was off when it stopped.', S.wo ? go('cmms') : btn('callhelp', 'Call Maintenance', { main: true }))}${S.lot === 'rework' ? note('Lot 88 waits here for rework until the line runs again.') : ''}`;
    if (S.line === 'hold') return `<div class="top"><h4>Station 20, Line 1</h4>${linePill()}</div>${note('A bad measurement put this line on hold. Quality has to decide first.', go('qms'))}`;
    return `<div class="top"><h4>Station 20, Line 1</h4>${linePill()}</div>
      <ol class="checks">${checks.map((c, i) => `<li class="${i < S.checks ? 'done' : ''}"><span>${c}</span>${i < S.checks ? pill('ok', 'Passed') : i === S.checks ? btn('check', i === 3 ? 'Pass and finish part' : 'Do this step', { main: true }) : pill('off', 'Next')}</li>`).join('')}</ol>
      ${S.wrong ? `<div class="say alarm" role="alert"><p><b>Wrong part.</b> This label belongs to another part, so nothing was booked. Take it away and scan the right one.</p></div>` : ''}
      ${S.lot === 'rework' ? note(`${S.lot2 === 'rework' ? 'Lots 88 and 89 are' : 'Lot 88 is'} waiting here for rework.`, btn('reworked', 'Finish the rework', { main: true })) : ''}
      <div class="meter"><span>Parts today</span><i><b style="width:${Math.min(100, (S.count / TARGET) * 100)}%"></b></i><span>${S.count} of ${TARGET}</span></div>
      <div class="acts">${S.order === 3 ? btn('build', 'Build order 1048', { main: true }) : ''}${btn('wrong', 'Scan a wrong part')}${btn('stop', 'Report a stop')}</div>
      <p class="tiny">Work instruction: revision ${S.rev}</p>`;
  },
  spc() {
    const head = tabs(S.tab, [['check', 'Part check'], ['chart', 'Chart and signal'], ['release', 'May it ship?']]);
    return head + SPC[S.tab]();
  },
  sim() {
    const o = lineOutput(), names = ['Machining', 'Assembly', 'Test and pack'];
    return `<h4>What if we moved people?</h4><ul class="rows">${names.map((s, i) => `<li><div><b>${s}</b><small>${o.rate[i]} parts an hour${i === o.i ? ', this is the bottleneck' : ''}</small><i class="bar${i === o.i ? ' hot' : ''}"><b style="width:${Math.min(100, o.rate[i] / 1.2)}%"></b></i></div>
      <div class="end step">${btn(`less:${i}`, '<span aria-hidden="true">−</span><span class="sr">One person fewer, ${s}</span>', { off: S.people.crew[i] < 2 })}<output>${S.people.crew[i]} ${S.people.crew[i] === 1 ? 'person' : 'people'}</output>${btn(`more:${i}`, '<span aria-hidden="true">+</span><span class="sr">One person more, ${s}</span>', { off: S.people.crew[i] > 3 })}</div></li>`).join('')}</ul>
      <p class="big-num"><b>${o.low}</b> good parts an hour with ${S.people.crew.reduce((a, b) => a + b)} people</p>`;
  },
  qms() {
    if (S.form) return `<h4>New problem report</h4><p class="ask">What is wrong with lot 88?</p><div class="acts">${['Scratched surface', 'Wrong label', 'Burr on the edge'].map((w) => btn(`what:${w}`, w, { on: S.form.what === w })).join('')}</div>
      <ul class="rows"><li><div><b>Put these parts on hold</b><small>${S.form.hold ? 'Nobody can use or ship them until Quality decides' : 'People can still use them'}</small></div><div class="end">${btn('tick', `${S.form.hold ? 'Yes' : 'No'}<span class="sr">, put these parts on hold</span>`, { on: S.form.hold })}</div></li></ul>
      <div class="acts">${btn('create', 'Create the report', { main: true })}${btn('cancel', 'Cancel')}</div>`;
    if (S.nc === 'open') return `<div class="top"><h4>Problem 0${S.no}: ${S.why}</h4>${pill('bad', 'Open')}</div>${list(
      row('Found by', S.held ? 'Process control, Line 1' : 'A report from the floor', S.held && S.sigNo === S.no ? go('spc', 'See the chart') : ''), row('Lot 88', '12 parts', lotPill()),
      S.traced && row('Lot 89', '8 parts, made on the same machine the same day', S.lot2 === 'hold' ? lotPill('hold') : btn('holdmore', 'Put it on hold too', { main: true })), row('Production', 'Line 1', linePill()))}
      ${S.traced ? '' : note('Could other parts have the same problem?', btn('extend', 'Trace and extend'))}
      <p class="ask">What should happen to ${S.lot2 === 'hold' ? 'the 20 parts' : 'the 12 parts'}?</p><div class="acts">${btn('decide:rework', 'Rework them', { main: !S.traced || S.lot2 === 'hold' })}${btn('decide:scrap', 'Scrap them')}${btn('decide:free', 'Use them as they are')}</div>`;
    return `<h4>Quality records</h4>${list(
      ...[S.nc && { no: S.no, why: S.why, how: S.nc, capa: S.capa }, ...S.past].filter(Boolean).flatMap((q) => [
        row(`Problem 0${q.no}: ${q.why}`, { free: 'Decision: use as is. In the full Suite you also request a concession.', rework: 'Decision: rework', scrap: 'Decision: scrap' }[q.how], pill('ok', 'Closed')),
        q.capa && row(`Corrective action 0${q.no - 73}`, `So that “${q.why}” does not come back. Someone else checks later that it worked.`, pill('wait', 'In progress'))]),
      row('Problem 0112: missing label', 'Closed last week', pill('ok', 'Closed')))}
      ${S.nc && !S.capa ? note('Decided. Now make sure it does not come back.', btn('capa', 'Open a corrective action', { main: true })) : ''}${busy() || `<div class="acts">${btn('report', 'Report a problem', { main: !S.nc })}</div>`}`;
  },
  docs() {
    const ready = S.change === 2 && S.rev === 'C';
    return `<h4>Work instruction: valve assembly</h4>${list(
      row('Revision D', S.rev === 'D' ? 'In use at every station' : ready ? 'Approved and ready to release' : 'Draft, waiting for the change to be approved', S.rev === 'D' ? pill('ok', 'In use') : ready ? btn('revise', 'Release it', { main: true }) : pill('wait', 'Draft')),
      row('Revision C', S.rev === 'D' ? 'Withdrawn, kept for the record' : 'In use at every station', S.rev === 'D' ? pill('off', 'Withdrawn') : pill('ok', 'In use')))}
      ${S.rev === 'D' ? note(S.signed ? 'You have read revision D. Your training record is up to date.' : 'Revision D is new. Please read it and sign off.', S.signed ? go('skills') : btn('sign', 'I have read it', { main: true })) : ready ? '' : note('A document only changes after the change behind it is approved.', go('moc'))}`;
  },
  moc() {
    const q = [['safety', 'Does it affect safety?'], ['customer', 'Will the customer notice?'], ['tool', 'Does it need new tooling?']];
    return `<div class="top"><h4>Change 031: new seal supplier</h4>${pill(riskScore() > 3 ? 'bad' : riskScore() > 1 ? 'wait' : 'ok', `${riskWord()} risk`)}</div>
      <ul class="rows">${q.map(([k, t]) => `<li><div><b>${t}</b></div><div class="end">${btn(`risk:${k}`, `${S.risk[k] ? 'Yes' : 'No'}<span class="sr">, ${t}</span>`, { on: S.risk[k], off: S.change > 0 })}</div></li>`).join('')}</ul>
      <p class="tiny">Needs approval from: ${approvers().join(', ')}</p>
      ${S.change === 0 ? `<div class="acts">${btn('send', 'Send for approval', { main: true })}</div>` : S.change === 1 ? note('Sent. The approvers find it in Access.', go('core')) : S.rev === 'C' ? note('Approved. The new instruction can be released.', go('docs')) : note('Done. The instruction is released and the change is in place.')}`;
  },
  ci() {
    const cols = ['Ideas', 'Trying it', 'Working'], saved = S.ideas.filter((i) => i[1] === 2).reduce((a, i) => a + i[2], 0);
    return `<div class="board">${cols.map((c, k) => `<div><h4>${c}</h4>${S.ideas.map(([t, col, min], i) => (col === k ? `<article><b>${t}</b><small>${min} min a day</small>${k < 2 ? btn(`idea:${i}`, k ? 'It works' : 'Try it') : pill('ok', 'Saved')}</article>` : '')).join('')}</div>`).join('')}</div><p class="big-num"><b>${saved}</b> minutes saved every day</p>`;
  },
  erp() {
    return `<h4>Customer orders</h4>${list(
      S.order >= 1 && row('Order 1048', '24 valve assemblies, due Friday', S.order === 1 ? btn('job', 'Accept and plan it', { main: true }) : pill(S.order === 6 ? 'ok' : 'wait', ['', '', 'Planned', 'In production', 'Built', 'Packed', 'Shipped'][S.order])),
      row('Order 1044', '60 housings, due next week', pill('wait', 'Planned')), row('Order 1041', '96 valve bodies, due Thursday', pill('wait', 'In production')))}
      <h4>Purchase approvals</h4>${list(row('Purchase order 2210', '40 drive belts, $5,600. Above the limit, and you made this order.', S.po === 1 ? pill('ok', 'Approved by Finance') : pill('wait', 'Waiting')))}
      ${S.po === 1 ? '' : S.po === 'self' ? note('Not allowed. The person who made an order cannot approve it.', btn('po:other', 'Ask Finance to approve', { main: true })) : `<div class="acts">${btn('po:self', 'Approve it myself')}${btn('po:other', 'Ask Finance to approve')}</div>`}
      ${S.order === 0 ? note('Orders can arrive by themselves from your customer\'s system.', go('edi')) : ''}
      ${S.spare < 3 ? note(`Spare belts are down to ${S.spare}. A purchase request was drafted for you.`) : ''}`;
  },
  wms() {
    const blocked = S.lot === 'hold' || S.lot2 === 'hold', which = S.lot2 !== 'hold' ? 'lot 88' : S.lot === 'hold' ? 'lots 88 and 89' : 'lot 89';
    return `<h4>Stock</h4>${list(
      row('Valve bodies, lot 88', 'Shelf A-04, 12 parts', lotPill()), row('Valve bodies, lot 89', 'Shelf A-05, 8 parts', lotPill(S.lot2)), row('Drive belts', 'Shelf C-11, spare parts', `<span>${S.spare} left</span>`),
      row('Seal kits', S.counted ? 'Shelf B-02, counted just now' : 'Shelf B-02, last counted 34 days ago', S.counted ? pill('ok', '118 counted') : btn('counted', 'Count them')))}
      ${S.order === 4 ? note(blocked ? 'Order 1048 is built, but part of its stock is blocked. Quality has to decide first.' : 'Order 1048 is built and ready to pack.', blocked ? go('qms') : btn('pack', 'Pack and label order 1048', { main: true })) : S.order === 5 ? note('Order 1048 is packed. Tell the customer it is coming.', go('edi')) : blocked ? note(`Nobody can pick ${which} while Quality decides.`, go('qms')) : ''}`;
  },
  edi() {
    return `<h4>Messages with your customer</h4><p class="tiny">Practice mode: nothing is sent to a real customer or supplier until you switch that on.</p>${list(
      S.order >= 6 && row('Shipping notice 1048', 'Sent, matches the pallet label', pill('ok', 'Delivered')), S.order >= 2 && row('Order confirmation 1048', 'Sent when the order was accepted', pill('ok', 'Delivered')),
      S.order >= 1 && row('Purchase order 1048', '24 valve assemblies, due Friday', pill('ok', 'Received')), row('Forecast, next 8 weeks', 'Received this morning', pill('ok', 'Received')))}
      ${S.order === 0 ? `<div class="acts">${btn('receive', 'Receive a customer order', { main: true })}</div>` : S.order === 1 ? note('Order 1048 is waiting to be accepted.', go('erp')) : S.order === 5 ? `<div class="acts">${btn('notice', 'Send the shipping notice', { main: true })}</div>` : ''}`;
  },
  sourcing() {
    const bids = [['Supplier A', 4.1, 98, 99], ['Supplier B', 3.6, 88, 95], ['Supplier C', 3.9, 96, 99.6]];
    if (!S.bids) return `<h4>Quote request: seal kits</h4>${list(...bids.map(([n]) => row(n, 'Bid received', pill('off', 'Sealed'))))}<div class="acts">${btn('bids', 'Open all bids', { main: true })}</div><p class="tiny">Nobody can see a price until the closing time.</p>`;
    const rank = { price: (b) => b[1], delivery: (b) => -b[2], quality: (b) => -b[3] }[S.care], order = [...bids].sort((a, b) => rank(a) - rank(b));
    return `<h4>What matters most?</h4><div class="acts">${['price', 'delivery', 'quality'].map((c) => btn(`care:${c}`, c[0].toUpperCase() + c.slice(1), { on: S.care === c })).join('')}</div>${list(...order.map((b, i) => row(`${b[0]}${i ? '' : ', best match'}`, `$${b[1].toFixed(2)} each, ${b[2]}% on time, ${b[3]}% good parts`, S.award === b[0] ? pill('ok', 'Chosen') : btn(`award:${b[0]}`, 'Choose', { main: !i && !S.award }))))}`;
  },
  cmms() {
    if (!S.wo) return `<h4>Work orders</h4>${list(row('Grease the Line 2 conveyor', 'Planned for Saturday, when the line is free', pill('off', 'Planned')))}${S.line === 'down' ? note('Line 1 is standing, but nobody called Maintenance yet.', go('mes')) : note('Nothing is broken. Stop a line in Production and watch a work order appear.', go('mes'))}`;
    return `<div class="top"><h4>Work order 552: Line 1 conveyor</h4>${pill(S.wo === 'done' ? 'ok' : S.wo === 'started' ? 'wait' : 'bad', { open: 'New', started: 'Jo is on it', done: 'Finished' }[S.wo])}</div>${list(
      row('Reason', 'Drive belt slipping, reported by the operator'), row('Spare part', S.part ? 'Belt taken from shelf C-11' : `Drive belt, ${S.spare} in stock`, S.wo === 'started' && !S.part ? btn('part', 'Use one belt', { main: true }) : S.part ? pill('ok', 'Issued') : ''))}
      <div class="acts">${S.wo === 'open' ? btn('start', 'Start the repair', { main: true }) : ''}${S.wo === 'started' ? btn('finish', 'Finish and restart the line', { main: S.part, off: !S.part }) : ''}${S.wo === 'done' ? go('dashboard', 'See the result in Command') : ''}</div>`;
  },
  skills() {
    const words = ['Not yet', 'Learning', 'Qualified'], st = ['Assembly', 'Leak test', 'Pack-out'], here = (id) => !(id === 'sam' && S.off === 2);
    const gaps = st.filter((_, i) => !Object.keys(PEOPLE).some((p) => here(p) && S.skills[p][i] === 2));
    return `<h4>Who can run what? Tap a box to change it.</h4><div class="grid4"><span></span>${st.map((s) => `<b>${s}</b>`).join('')}${Object.keys(PEOPLE).map((p) => `<b>${PEOPLE[p].name}${here(p) ? '' : '<small>Off Friday</small>'}</b>${st.map((_, i) => `<button type="button" class="lv${S.skills[p][i]}" data-do="skill:${p}.${i}" aria-label="${PEOPLE[p].name}, ${st[i]}: ${words[S.skills[p][i]]}">${words[S.skills[p][i]]}</button>`).join('')}`).join('')}</div>
      ${note(gaps.length ? `Nobody here on Friday is qualified for: ${gaps.join(', ')}.` : 'Every station is covered on Friday.')}${S.signed ? '<p class="tiny">Your sign-off for instruction revision D is on record.</p>' : ''}`;
  },
  hr() {
    const p = PEOPLE[S.who];
    return `<div class="acts">${Object.entries(PEOPLE).map(([k, v]) => btn(`who:${k}`, v.name, { on: S.who === k })).join('')}</div><h4>${p.name}, ${p.job.toLowerCase()}</h4>${list(
      row('Learning now', p.learning), row('Next review', 'In 6 weeks, with notes from the year'),
      S.who === 'sam' ? row('Day off', 'Asked for this Friday', S.off === 2 ? pill('ok', 'Approved') : btn('off', 'Approve', { main: true })) : row('Day off', 'No open requests'))}${S.off === 2 && S.who === 'sam' ? note('Skills now checks that Friday is still covered.', go('skills')) : ''}`;
  },
  pmo() {
    const late = openTasks().reduce((a, t) => a + t[1], 0), done = S.tasks.length - openTasks().length;
    return `<div class="top"><h4>Launch: valve assembly, version 2</h4>${late <= 7 ? pill('ok', 'On track') : pill('wait', 'Tight')}</div><ul class="rows">${S.tasks.map(([t, d, ok], i) => `<li><div><b>${t}</b><small>${ok ? 'Done' : `${d} days of work left`}</small></div><div class="end">${btn(`task:${i}`, `${ok ? 'Reopen' : 'Mark done'}<span class="sr">: ${t}</span>`, { main: !ok })}</div></li>`).join('')}</ul>
      <div class="meter"><span>Ready</span><i><b style="width:${(done / S.tasks.length) * 100}%"></b></i><span>${late ? `${late} days left` : 'Ready to launch'}</span></div>`;
  },
  dashboard() {
    const a = { line: S.line === 'run' ? [S.stops ? `Line 1 is running again. It lost ${S.lost} minutes to a slipping belt.` : 'Line 1 is running. There were no stops today.', 'mes'] : S.line === 'down' ? ['Line 1 stopped because the drive belt slipped.', S.wo ? 'cmms' : 'mes'] : ['Line 1 is on hold because one part was outside its limits.', 'qms'],
      order: blocked() ? [S.order === 4 ? `Orders 1041 and 1048 are at risk. ${blocked()} parts they need are on hold.` : `Order 1041 is at risk. ${blocked()} of its parts are on hold.`, 'wms'] : S.order && S.order < 6 ? ['No order is late. Order 1048 is on its way and due Friday.', 'erp'] : ['No order is at risk today.', 'erp'] }[S.ask];
    return `<h4>Good morning. Here is your plant.</h4><div class="tiles">${tile('open:mes', 'Line 1', { run: 'Running', down: 'Stopped', hold: 'On hold' }[S.line], S.lost ? `${S.lost} min lost today` : 'No time lost today')}${tile('open:qms', 'Quality', S.nc === 'open' ? '1 open' : 'All clear', blocked() ? `${blocked()} parts on hold` : 'No stock on hold')}${tile('open:erp', 'Order 1048', ['Not here yet', 'New', 'Planned', 'Released', 'Built', 'Packed', 'Shipped'][S.order], S.order ? 'Due Friday' : 'Try Customer data')}</div>
      <p class="ask">Press a figure to see what moved it</p><div class="tiles three">${Object.entries(FIGS).map(([k, f]) => { const [name, , now, unit, target, high] = f(); return `<button type="button" class="tile" data-do="fig:${k}" aria-pressed="${S.fig === k}"><small>${name}</small><b>${now}${unit}</b><span>${high ? 'At least' : 'At most'} ${target}${unit}</span></button>`; }).join('')}</div>${S.fig ? figure(S.fig) : ''}
      <p class="ask">Ask a question</p><div class="acts">${btn('ask:line', 'How is Line 1 doing?', { on: S.ask === 'line' })}${btn('ask:order', 'Is any order at risk?', { on: S.ask === 'order' })}</div>${a ? note(a[0], go(a[1], `Source: ${byId[a[1]].name}`)) : ''}`;
  },
  data() {
    const d = { output: [168, 174, 151, 180, S.count], scrap: [3, 1, 6, 2, S.scrap], lost: [8, 0, 34, 5, S.lost] }[S.measure], unit = { output: 'parts', scrap: 'parts', lost: 'minutes' }[S.measure], top = Math.max(...d, 1), days = ['Thu', 'Fri', 'Mon', 'Tue', 'Today'];
    const why = { output: ['A normal day.', 'A normal day.', 'A 34-minute stop held the line back.', 'Best day this week.', 'Still counting.'], scrap: ['Setup parts.', 'Setup parts.', 'A worn drill, found by Process control.', 'Setup parts.', S.lot === 'scrap' ? (S.lot2 === 'scrap' ? 'Lots 88 and 89 were scrapped.' : 'Lot 88 was scrapped.') : 'Setup parts.'], lost: ['Changeover.', 'No stops.', 'A sensor failed on Line 1.', 'Changeover.', S.lost ? 'A drive belt slipped on Line 1.' : 'No stops so far.'] }[S.measure];
    return `<div class="acts">${[['output', 'Parts made'], ['scrap', 'Scrap'], ['lost', 'Minutes lost']].map(([k, t]) => btn(`measure:${k}`, t, { on: S.measure === k })).join('')}</div><div class="cols">${d.map((v, i) => `<button type="button" data-do="bar:${i}" aria-pressed="${S.bar === i}" aria-label="${days[i]}: ${v} ${unit}"><span>${v}</span><i style="height:${(v / top) * 108 + 2}px"></i><small>${days[i]}</small></button>`).join('')}</div>${note(S.bar == null ? 'Tap a column to see what was behind it.' : `${days[S.bar]}: ${d[S.bar]} ${unit}. ${why[S.bar]}`)}`;
  },
  hub() {
    return `<h4>A rule you can switch</h4>${list(row('When a line stops, open a work order', S.autoWork ? 'On: Maintenance hears about it at once' : 'Off: someone has to call', btn('rule', `${S.autoWork ? 'On' : 'Off'}<span class="sr">, open a work order when a line stops</span>`, { on: S.autoWork })))}
      <h4>Follow an order, a lot or a machine</h4><div class="acts">${Object.entries(TRACE).map(([k, [name]]) => btn(`trace:${k}`, name, { on: S.trace === k })).join('')}</div>${S.trace ? timeline(S.trace) : ''}`;
  },
  core() {
    return `${S.change === 1 ? `<h4>Approvals</h4>${list(row('Change 031, new seal supplier', `${riskWord()} risk. Needs: ${approvers().join(', ')}`, pill('wait', 'Waiting')))}${note('You sent this change, so other people have to approve it.', btn('approve', 'Ask them to approve', { main: true }))}` : ''}<h4>Access requests</h4>${list(row('Dana, new warehouse lead', S.access === 'ended' ? 'Had access to Warehouse' : S.access ? `Can use Warehouse for ${S.end} days` : 'Asks for: Warehouse', S.access === 'ended' ? pill('off', 'Access ended') : S.access ? pill('ok', 'Approved') : pill('wait', 'Waiting')))}
      ${S.access === 'ended' ? note('Dana can no longer open Warehouse.', btn('grant', 'Give access again')) : S.access ? note('Dana can sign in now. You will get a reminder before the access ends.', btn('revoke', 'Take access away')) : `<p class="ask">For how long?</p><div class="acts">${[30, 90, 365].map((d) => btn(`end:${d}`, d === 365 ? '1 year' : `${d} days`, { on: S.end === d })).join('')}</div><div class="acts">${btn('grant', 'Approve', { main: true })}</div>`}`;
  },
};

/* ── Process control, one screen per tab ────────────────────── */
const SPC = {
  check() {
    if (S.nc === 'open') return note(`Problem 0${S.no} is open${S.lot === 'hold' ? ', and lot 88 is on hold' : ''}. Quality has to decide before you go on.`, go('qms'));
    if (busy()) return busy();
    const all = S.meas.every((v) => v != null), [name, , lo, hi] = POINTS[S.pt], far = S.red != null && Math.abs(S.red - POINTS[S.pt][1]) > POINTS[S.pt][1] * 0.1;
    return `<div class="check"><svg class="drawing" viewBox="0 0 440 200" aria-hidden="true">
        <g class="d-part" stroke-width="2"><rect x="50" y="40" width="120" height="120" rx="14"/><circle cx="110" cy="100" r="42"/><circle class="d-hole" cx="110" cy="100" r="24"/>${[[68, 58], [152, 58], [68, 142], [152, 142]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" class="d-hole"/>`).join('')}<path d="M280 40h22v36h56V52h22v96h-22v-24h-56v36h-22z"/></g>
        <g class="d-dim" stroke-width="1.5" fill="none"><path d="M50 34V14M170 34V14M50 22H170M68 150v36M152 150v36M68 178h84M280 166v20M380 154v32M280 178h100"/><path d="M110 76v48M86 100h48" stroke-dasharray="5 4"/></g>
        ${POINTS.map(([, , , , x, y], i) => `<g class="pt${i === S.pt && !all ? ' on' : ''}${S.meas[i] != null ? ' ok' : ''}${i === S.pt && S.red != null ? ' red' : ''}" data-do="pick:${i}"><circle cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${y + 5}">${i + 1}</text></g>`).join('')}</svg>
      <ol class="points">${POINTS.map(([n, , a, b], i) => `<li><button type="button" data-do="pick:${i}" aria-pressed="${i === S.pt && !all}"><b>${i + 1}. ${n}</b><span>${S.meas[i] != null ? `${mm(S.meas[i], i)}, inside` : `${mm(a, i).replace(' mm', '')} to ${mm(b, i)}`}</span></button></li>`).join('')}</ol></div>
      ${all ? note('All four points are inside their limits.', btn('save', 'Save and take the next part', { main: true }))
        : S.red != null ? `<div class="say alarm"><p id="suite-red"><b>${far ? 'Is this right?' : 'Outside the limits.'}</b> ${name} reads ${mm(S.red, S.pt)}, and it should be ${mm(lo, S.pt).replace(' mm', '')} to ${mm(hi, S.pt)}.</p><div class="acts">${btn('remeasure', 'Measure again')}${btn('confirm', 'Confirm it', { main: true }).replace('<button', '<button aria-describedby="suite-red"')}</div></div>`
        : `<form class="measure" novalidate><label for="suite-value">${name}, in mm</label><input id="suite-value" name="value" inputmode="decimal" autocomplete="off" maxlength="8" ${S.typo ? 'aria-invalid="true" aria-describedby="suite-typo"' : ''}/><button type="submit">Enter</button></form>${S.typo ? '<p class="tiny" id="suite-typo" role="alert">Please type a number, for example 25.01.</p>' : ''}
      <div class="acts">${btn('gauge:good', 'Read the gauge: good part', { main: true })}${btn('gauge:bad', 'Read the gauge: bad part')}</div>`}
      ${S.checked ? `<p class="tiny">${S.checked} ${S.checked === 1 ? 'part' : 'parts'} checked today</p>` : ''}`;
  },
  chart() {
    const n = S.pts.length, x = (i) => 40 + (i * 470) / 15, y = (v) => 85 - v * 19, bad = Math.abs(S.pts[n - 1]) > 3;
    return `<div class="top"><h4>Bore size, valve body</h4>${S.signal === 'open' ? pill('bad', 'Signal to answer') : bad ? pill('bad', 'Out of control') : pill('ok', 'In control')}</div>
      <svg class="plot" viewBox="0 0 530 176" role="img" aria-label="Control chart, latest bore ${bad ? 'outside' : 'inside'} the control limits">
        ${[3, -3].map((l) => `<path d="M40 ${y(l)}H512" stroke="#a3b0c4" stroke-width="1.5" stroke-dasharray="6 4"/>`).join('')}<path d="M40 85H512" stroke="#334155"/>
        <text x="42" y="${y(3) - 6}">Upper control limit</text><text x="42" y="${y(-3) + 22}">Lower control limit</text>
        <polyline points="${S.pts.map((v, i) => `${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="#818cf8" stroke-width="2"/>
        ${S.pts.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${Math.abs(v) > 3 ? 7 : 4.5}" fill="${Math.abs(v) > 3 ? '#f43f5e' : '#818cf8'}" stroke="#0d1117" stroke-width="2"/>`).join('')}</svg>
      ${S.signal === 'open' ? `<p><b>What happened:</b> ${S.sigWhy}. One point is beyond its line, so look for the cause.</p><p class="ask">What caused it?</p><div class="acts">${['Worn drill', 'Wrong setup', 'Dirt on the fixture'].map((c) => btn(`cause:${c}`, c)).join('')}</div>`
        : S.signal ? note(`Answered. Cause: ${S.signal.toLowerCase()}.`, S.nc === 'open' ? go('qms') : '') : note('Points between the two lines are normal, even if they go up and down. The lines are tighter than the drawing, so a drift shows before a part is bad.', btn('tab:check', 'Measure a part'))}`;
  },
  release() {
    const why = [S.nc === 'open' && [`Problem 0${S.no} is open`, 'Quality has to decide first', go('qms')], S.nc !== 'open' && S.lot === 'rework' && ['The parts are in rework', 'Production has to finish them', go('mes')],
      S.signal === 'open' && ['A signal has no answer', 'Somebody has to write down the cause', btn('tab:chart', 'Answer it')], !S.tested && S.lot !== 'scrap' && ['The leak test is missing', 'Needed for every lot before it ships', S.nc === 'open' || S.lot === 'rework' ? '' : btn('test', 'Log a passed test')]].filter(Boolean);
    return `<div class="top"><h4>Lot 88, valve bodies</h4>${S.lot === 'scrap' ? pill('off', 'Scrapped') : why.length ? pill('bad', 'Do not ship') : pill('ok', 'May ship')}</div>${S.lot === 'scrap' ? note('These parts were scrapped, so there is nothing to ship.') : why.length ? list(...why.map((w) => row(...w))) : note('Tests passed, no open signal and nothing on hold. Warehouse can ship this lot.', go('wms'))}`;
  },
};

// One figure over five days, its target, what moved it, and "tell me when".
function figure(k) {
  const [name, past, now, unit, target, high, moved] = FIGS[k](), all = [...past, now], top = Math.max(...all, target) * 1.22, x = (i) => 30 + i * 112, y = (v) => 128 - (v / top) * 108, days = ['Thu', 'Fri', 'Mon', 'Tue', 'Today'];
  return `<div class="figure"><p class="tiny">${name}. The dashed line is the target: ${target}${unit}.</p><svg class="plot" viewBox="0 0 530 158" role="img" aria-label="${name}: ${all.map((v, i) => `${days[i]} ${v}${unit}`).join(', ')}. Target ${target}${unit}.">
      <path d="M20 ${y(target)}H500" stroke="#a3b0c4" stroke-width="1.5" stroke-dasharray="6 4"/>
      <polyline points="${all.map((v, i) => `${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="#818cf8" stroke-width="2.5"/>${all.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="5" fill="#818cf8"/><text x="${x(i)}" y="${y(v) + (v < target ? 24 : -11)}" text-anchor="middle">${v}</text><text x="${x(i)}" y="154" text-anchor="middle">${days[i]}</text>`).join('')}</svg>
    ${note(`<b>What moved it:</b> ${moved}`, btn(`alert:${k}`, S.alerts[k] ? 'You will be told' : `Tell me when it ${missed(k) ? (high ? 'reaches' : 'is back to') : high ? 'falls below' : 'goes above'} ${target}${unit}`, { on: !!S.alerts[k] }))}</div>`;
}

/* ── The module's own menu, as in the Suite ─────────────────── */
function menuBar() {
  const { at: here, bar } = MENUS[at], now = at === 'spc' && S.tab === 'chart' ? 'Signals' : at === 'qms' && S.form ? 'Problems' : here, open = bar.find(([n]) => n === menu), short = byId[at].abbr;
  $('.menu-bar').innerHTML = `<p>${icon(at)}<b>${MENUS[at].name ?? (short && /^[A-Z]{3}$/.test(short)) ? MENUS[at].name ?? short : byId[at].name}</b></p><ul>${bar.map(([n, pages]) => `<li><button type="button" data-menu="${n}" aria-expanded="${n === menu}"${n === now ? ' class="here"' : ''}>${n}${n === now ? '<span class="sr"> (you are here)</span>' : ''}${pages.length ? '<i aria-hidden="true"></i>' : ''}</button></li>`).join('')}</ul>${open ? `<div class="pages"><p>${open[1].length ? `<b>${open[0]}</b> in the full Suite: ${open[1].join(' · ')}` : `<b>${open[0]}</b> opens straight from the bar in the full Suite.`}</p></div>` : ''}`;
}

/* ── Inbox and search ───────────────────────────────────────── */
// Everything that waits for somebody. key = a record below.
const waiting = () => [
  S.nc === 'open' && { key: 'problem', name: `Decide about problem 0${S.no}`, sub: `${S.lot2 === 'hold' ? 20 : 12} parts, ${S.why}` }, S.wo === 'open' && { key: 'work', name: 'Repair the Line 1 conveyor', sub: 'Work order 552, the line is standing' },
  S.signal === 'open' && { key: 'signal', name: 'Answer a signal', sub: 'Process control, Line 1' }, S.nc !== 'open' && S.lot === 'rework' && { key: 'rework', name: 'Rework lot 88', sub: 'Production, Line 1' },
  S.order === 1 && { key: 'order', name: 'Accept order 1048', sub: '24 valve assemblies, due Friday' }, S.po !== 1 && { key: 'po', name: 'Purchase order 2210 needs a second person', sub: 'You made it, so Finance has to approve' },
  S.change === 1 && { key: 'change', name: 'Change 031 waits for approval', sub: `New seal supplier, ${riskWord().toLowerCase()} risk` }, S.access === 0 && { key: 'access', name: 'Access request', sub: 'Dana would like to use Warehouse' }, S.off === 0 && { key: 'dayoff', name: 'Day off', sub: 'Sam asked for Friday' },
].filter(Boolean);
// Records that search and the inbox can open: [name, kind, module, the line to point at, set-up].
const RECORDS = {
  order: ['Order 1048', 'Customer order', 'erp', 'Order 1048'], order41: ['Order 1041', 'Customer order', 'erp', 'Order 1041'], order44: ['Order 1044', 'Customer order', 'erp', 'Order 1044'], po: ['Purchase order 2210', 'Purchase order, drive belts', 'erp', 'Purchase order 2210'],
  lot: ['Lot 88', 'Stock, valve bodies', 'wms', 'lot 88'], lot2: ['Lot 89', 'Stock, valve bodies', 'wms', 'lot 89'], belts: ['Drive belts', 'Spare part', 'wms', 'Drive belts'], seals: ['Seal kits', 'Stock', 'wms', 'Seal kits'],
  problem: ['Problem record, lot 88', 'Quality record', 'qms', 'Problem 01', () => { S.form = null; }], signal: ['Bore size, Line 1', 'Control chart', 'spc', null, () => { S.tab = 'chart'; }], check: ['Part check, valve body', 'Measuring on a picture', 'spc', null, () => { S.tab = 'check'; }], ship: ['Release of lot 88', 'May it ship?', 'spc', null, () => { S.tab = 'release'; }],
  work: ['Work order 552', 'Repair, Line 1 conveyor', 'cmms', 'Work order 552'], line: ['Line 1, Station 20', 'Machine', 'mes', 'Station 20'], rework: ['Rework of lot 88', 'Production', 'mes', 'rework'], change: ['Change 031, approval', 'New seal supplier', 'core', 'Change 031'], moc: ['Change 031, details', 'New seal supplier', 'moc', 'Change 031'],
  doc: ['Work instruction, valve assembly', 'Document', 'docs', 'Revision'], access: ['Access for Dana', 'Access request', 'core', 'Dana'], dayoff: ['Sam', 'Line operator', 'hr', 'Day off', () => { S.who = 'sam'; }], alex: ['Alex', 'Assembler', 'hr', null, () => { S.who = 'alex'; }], jo: ['Jo', 'Maintenance technician', 'hr', null, () => { S.who = 'jo'; }],
  launch: ['Launch, valve assembly version 2', 'Project', 'pmo', 'Launch'],
};
const exists = { order: () => S.order > 0, problem: () => !!S.nc, work: () => !!S.wo, rework: () => S.lot === 'rework', change: () => S.change === 1 };
function results() {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const all = [...Object.entries(RECORDS).filter(([k]) => !exists[k] || exists[k]()).map(([k, [name, kind, id]]) => [`rec:${k}`, name, kind, id]), ...MODULES.map((m) => [`open:${m.id}`, m.name, `Module${m.abbr ? `, ${m.abbr}` : ''}`, m.id])];
  return all.filter(([, name, kind]) => words.every((w) => `${name} ${kind}`.toLowerCase().includes(w))).slice(0, 7);
}
const hits = () => { const r = results(); return r.length ? r.map(([act, name, kind, id]) => `<li><button type="button" data-do="${act}">${icon(id)}<span><b>${name}</b><small>${kind}</small></span></button></li>`).join('') : `<li class="none">${query.trim() ? 'Nothing found. Try 1048, lot 88, belt or Sam.' : 'Type an order, a lot, a part, a person or a machine. For example 1048, lot 88 or Sam.'}</li>`; };
function drawPanel() {
  const el = $('.panel'), w = waiting();
  $('.in-box').innerHTML = `Inbox<b>${w.length}</b>`; $('.in-box').setAttribute('aria-label', `Inbox, ${w.length} waiting`);
  for (const [c, k] of [['.in-box', 'inbox'], ['.find', 'search']]) $(c).setAttribute('aria-expanded', panel === k);
  el.hidden = !panel;
  if (!panel) { el.innerHTML = ''; return; }
  el.innerHTML = panel === 'search' ? `<label for="suite-find">Find anything in the Suite</label><input id="suite-find" type="search" autocomplete="off" maxlength="40"/><ul aria-live="polite">${hits()}</ul>`
    : `<h4>Waiting for you</h4><ul>${w.length ? w.map((x) => `<li><button type="button" data-do="rec:${x.key}"><span><b>${x.name}</b><small>${x.sub}</small></span></button></li>`).join('') : '<li class="none">Nothing is waiting for you.</li>'}</ul>`;
  if (panel === 'search') $('#suite-find').value = query;
}
function openPanel(which) {
  panel = panel === which ? null : which; query = '';
  drawPanel();
  if (panel) (panel === 'search' ? $('#suite-find') : $('.panel button') ?? $('.panel')).focus();
}

// One time line across all modules, from the same messages as "Who heard about it".
const TRACE = { order: ['Order 1048', /1048/], lot: ['Lot 88', /lots? 88|problem 01\d\d|scrapped parts/i], line: ['Line 1', /line 1|work order 552|lost time/i] };
function timeline(k) {
  const [name, match] = TRACE[k], hits = S.feed.filter(([, text]) => match.test(text)).reverse();
  return hits.length ? `<ol class="line">${hits.map(([id, text]) => `<li><b>${byId[id].name}</b><span>${text}</span>${go(id, 'Open')}</li>`).join('')}</ol>` : note(`Nothing has happened to ${name} yet. Follow one of the stories at the top, then come back.`);
}

/* ── What the buttons do ────────────────────────────────────── */
// Control limits are 0.012 mm either side, tighter than the drawing (0.03).
const chartPoint = (bore) => { S.pts.push(Math.max(-4.1, Math.min(4.1, Math.round((bore - 25) / 0.004 * 1e3) / 1e3))); if (S.pts.length > 16) S.pts.shift(); };
// Opens a problem record. measured = found at the line, which then has to wait too.
function problem(why, hold, measured) {
  if (S.nc) { S.past.unshift({ no: S.no, why: S.why, how: S.nc, capa: S.capa }); S.no++; }        // the first record stays
  Object.assign(S, { form: null, nc: 'open', why, traced: false, capa: false, tested: false, held: measured, lot: hold ? 'hold' : 'free', lot2: 'free' });
  if (measured && S.line === 'run') { S.line = 'hold'; tell('mes', 'Line 1 is on hold.'); }
  if (hold) tell('wms', 'Lot 88 is blocked, 12 parts.');
  tell('qms', `Problem 0${S.no} opened: ${why}.`);
}
const ACTIONS = {
  wrong() { S.wrong = true; },
  check() { S.wrong = false; if (++S.checks > 3) { S.checks = 0; S.count++; tell('mes', `Part finished. That makes ${S.count} today.`); } },
  stop() { if (!S.spare) { S.spare = 3; tell('wms', 'New drive belts arrived, 3 in stock.'); } S.line = 'down'; S.stops++; S.part = false; tell('dashboard', 'Line 1 shows as stopped.'); if (S.autoWork) ACTIONS.callhelp(); else { S.wo = null; tell('hub', 'The rule is off, so nobody was called.'); } },
  callhelp() { S.wo = 'open'; tell('cmms', 'Work order 552 opened for the Line 1 conveyor.'); },
  start() { S.wo = 'started'; tell('mes', 'Jo is on the way to Line 1.'); },
  part() { S.part = true; S.spare = Math.max(0, S.spare - 1); tell('wms', `One drive belt issued, ${S.spare} left.`); tell('erp', 'Purchase request drafted for new belts.'); },
  finish() { S.wo = 'done'; S.line = S.held ? 'hold' : 'run'; S.lost += 12; tell('mes', S.line === 'run' ? 'Line 1 is running again.' : 'Repaired, but still on hold for Quality.'); tell('data', '12 minutes of lost time recorded.'); },
  restart() { begin(tour?.id ?? null); },
  tab(k) { S.tab = k; },
  pick(i) { S.pt = +i; S.meas[S.pt] = null; S.red = null; S.typo = false; },
  value(v) {
    const n = Number(String(v).trim().replace(',', '.')); S.typo = !String(v).trim() || !Number.isFinite(n) || n < 0;
    if (S.typo) return;
    if (outside(n, S.pt)) { S.red = n; return; }
    S.meas[S.pt] = n; S.red = null;
    const next = S.meas.findIndex((m) => m == null); if (next >= 0) S.pt = next;
  },
  gauge(how) {
    const [, size, lo, hi] = POINTS[S.pt], half = (hi - lo) / 2;
    ACTIONS.value((size + half * (how === 'bad' ? (S.pt ? 1.4 : -1.4) : [0.3, -0.25, 0.1, 0.2, -0.2][(S.checked + S.pt) % 5])).toFixed(3));
  },
  remeasure() { S.red = null; },
  save() {
    chartPoint(S.meas[0]); if (Math.abs(S.pts.at(-1)) > 3) Object.assign(S, { signal: 'open', sigNo: null, sigWhy: `bore ${S.pts.at(-1) > 0 ? 'above' : 'below'} the control limit, but still good to use`, tab: 'chart' });
    S.checked++; S.meas = [null, null, null, null]; S.pt = 0; tell('mes', 'Part check passed: 4 of 4 points on Line 1.'); },
  confirm() {
    if (S.red == null) return;
    const [name, size] = POINTS[S.pt]; if (S.pt === 0) chartPoint(S.red);
    problem(`${name.toLowerCase()} too ${S.red > size ? 'big' : 'small'}`, true, true);
    if (S.pt === 0) Object.assign(S, { signal: 'open', sigWhy: S.why, sigNo: S.no });
    S.red = null; S.meas = [null, null, null, null]; S.pt = 0;
  },
  cause(c) { S.signal = c; if (S.sigNo) tell('qms', `Cause added to problem 0${S.sigNo}: ${c.toLowerCase()}.`); else tell('ci', `A drift on Line 1 was answered: ${c.toLowerCase()}.`); if (c === 'Worn drill') tell('cmms', 'Change the drill on Line 1 at the next break.'); },
  test() { S.tested = true; tell('wms', 'Leak test passed for lot 88.'); },
  report() { S.form = { what: 'Scratched surface', hold: true }; }, what(w) { S.form.what = w; }, tick() { S.form.hold = !S.form.hold; }, cancel() { S.form = null; },
  create() { const { what, hold } = S.form; S.form = null; problem(what.toLowerCase(), hold, false); },
  extend() { S.traced = true; }, holdmore() { S.lot2 = 'hold'; tell('wms', 'Lot 89 is on hold too, 8 parts.'); },
  decide(how) {
    const both = S.lot2 === 'hold', lots = both ? 'Lots 88 and 89' : 'Lot 88', are = both ? 'are' : 'is';
    S.nc = how; S.lot = how; if (both) S.lot2 = how; S.held = false; if (Math.abs(S.pts.at(-1)) > 3) chartPoint(25.002);
    if (how === 'scrap') { S.scrap += both ? 20 : 12; tell('data', `${both ? 20 : 12} scrapped parts recorded.`); }
    tell('wms', { free: `${lots} ${are} free to use again.`, rework: `${lots} moved to rework.`, scrap: `${lots} taken out of stock.` }[how]);
    if (S.line === 'hold') { S.line = 'run'; tell('mes', 'Line 1 may run again.'); }
  },
  reworked() { if (S.lot2 === 'rework') S.lot2 = 'free'; S.lot = 'free'; S.tested = false; tell('wms', 'Lot 88 is reworked and free to use again.'); tell('spc', 'Lot 88 needs a new leak test before it ships.'); },
  capa() { S.capa = true; tell('ci', `New case: stop “${S.why}” from coming back.`); },
  try(k) { S.plan = S.plan === k ? null : k; }, extra() { S.extra = !S.extra; },
  fig(k) { S.fig = S.fig === k ? null : k; }, alert(k) { S.alerts[k] = !S.alerts[k]; S.told[k] = missed(k); },
  po(who) { if (who === 'self') S.po = 'self'; else { S.po = 1; tell('wms', 'A delivery of 40 drive belts is expected.'); tell('dashboard', 'Purchase order 2210 was approved by a second person.'); } },
  trace(k) { S.trace = k; },
  receive() { S.order = 1; tell('erp', 'New customer order 1048.'); },
  job() { S.order = 2; tell('plan', 'Job 1048 is ready to plan.'); tell('edi', 'Order confirmation 1048 sent to the customer.'); },
  release() { S.order = 3; tell('mes', 'Job 1048 is waiting at Line 1.'); },
  build() { S.order = 4; S.count += 24; tell('wms', 'Order 1048 is built: 24 valve assemblies are ready to pack.'); tell('dashboard', `Parts today went up to ${S.count}.`); },
  pack() { S.order = 5; tell('edi', 'Pallet label for order 1048 printed. The shipping notice is ready.'); },
  notice() { S.order = 6; tell('erp', 'Order 1048 marked as shipped.'); tell('dashboard', 'Order 1048 shows as shipped.'); },
  counted() { S.counted = true; tell('erp', 'Seal kit stock corrected to 118.'); },
  risk(k) { S.risk[k] = !S.risk[k]; },
  send() { S.change = 1; tell('core', 'Change 031 is waiting for approval.'); },
  approve() { S.change = 2; tell('docs', 'Instruction revision D can be released.'); tell('moc', 'Change 031 was approved.'); },
  revise() { S.rev = 'D'; tell('mes', 'Stations now show revision D.'); tell('moc', 'Change 031 is in place.'); },
  sign() { S.signed = true; tell('skills', 'Your sign-off is on record.'); },
  idea(i) { const x = S.ideas[i]; x[1]++; if (x[1] === 2) tell('dashboard', `An idea now saves ${x[2]} minutes a day.`); },
  bids() { S.bids = true; }, care(c) { S.care = c; },
  award(s) { S.award = s; tell('dashboard', `${s} was chosen for the seal kits.`); if (!S.change) tell('moc', 'A new supplier needs a change review.'); },
  less(i) { S.people.crew[i]--; }, more(i) { S.people.crew[i]++; },
  skill(k) { const [p, i] = k.split('.'); S.skills[p][i] = (S.skills[p][i] + 1) % 3; if (S.skills[p][i] === 2) tell('mes', `${PEOPLE[p].name} can now sign in at this station.`); },
  who(k) { S.who = k; }, off() { S.off = 2; tell('skills', 'Sam is off on Friday. Coverage checked.'); },
  task(i) { S.tasks[i][2] = !S.tasks[i][2]; if (!openTasks().length) tell('dashboard', 'Valve assembly, version 2 is ready to launch.'); },
  ask(q) { S.ask = q; }, measure(m) { S.measure = m; S.bar = null; }, bar(i) { S.bar = +i; },
  rule() { S.autoWork = !S.autoWork; },
  end(d) { S.end = +d; }, grant() { S.access = 1; tell('wms', 'Dana can sign in to Warehouse.'); }, revoke() { S.access = 'ended'; tell('wms', 'Dana\'s access has ended.'); },
};

/* ── Guided stories ─────────────────────────────────────────── */
const TOURS = {
  repair: { name: 'A machine breaks', from: 'mes', end: 'Fixed. Six modules were kept up to date, and nobody typed anything twice.', steps: [
    ['stop', 'You run Line 1 and the conveyor stops. Press “Report a stop”.'], ['open:cmms', 'Maintenance already knows. Open Maintenance.'], ['start', 'You are Jo, the technician. Start the repair.'],
    ['part', 'The belt is worn. Take a new one from stock.'], ['finish', 'Belt fitted. Restart the line.'], ['open:dashboard', 'Now see what the plant manager sees. Open Command.'], ['ask:line', 'Ask how Line 1 is doing.']] },
  bad: { name: 'A bad part turns up', from: 'spc', end: 'Found, blocked, reworked. The bad parts never reached a customer.', steps: [
    ['gauge:bad', 'You are measuring a part. Read the gauge on a bad one.'], ['confirm', 'It is outside its limits. Confirm it.'], ['open:wms', 'The parts are already blocked. Look in Warehouse.'], ['open:qms', 'Someone has to decide. Open Quality.'],
    ['extend', 'Could other parts be bad too? Trace them.'], ['holdmore', 'Lot 89 came off the same machine. Put it on hold too.'], ['decide:rework', 'Send all 20 parts to rework.'], ['open:mes', 'The line runs again. Open Production.'], ['reworked', 'Finish the rework, and the parts are good to use.']] },
  order: { name: 'An order comes in', from: 'edi', end: 'Shipped, from first message to last, without retyping a thing.', steps: [
    ['receive', 'Your customer sends an order. Receive it.'], ['open:erp', 'It is now in Orders. Go there.'], ['job', 'Accept the order.'], ['open:plan', 'Planning has a new job. Open it.'], ['release', 'Send the job to production.'], ['open:mes', 'Off to the shop floor. Open Production.'], ['build', 'Build the order.'], ['open:wms', 'Open Warehouse to pack it.'], ['pack', 'Pack it and print the label.'], ['open:edi', 'Back to Customer data.'], ['notice', 'Tell your customer it is on the way.']] },
};

/* ── Drawing ────────────────────────────────────────────────── */
const icon = (id) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${byId[id].icon}"/></svg>`;
const $ = (s) => box.querySelector(s);

// Something the visitor did is in the way of the next step: what to press first, and why.
function detour(want) {
  if (want === 'open:cmms' && S.line === 'down' && !S.wo) return [at === 'mes' ? 'callhelp' : 'open:mes', 'The rule in Hub is off, so call Maintenance yourself.'];
  if (!want || want.startsWith('open:') || $(`.view [data-do="${want}"]`)) return null;
  const step = (id, act, why) => [at === id && $(`.view [data-do="${act}"]`) ? act : `open:${id}`, why];
  if (S.form && at === 'qms') return ['cancel', 'First close this report.'];
  if (['stop', 'build', 'reworked', 'start', 'part', 'finish'].includes(want) && S.line === 'down') return !S.wo || S.wo === 'done' ? step('mes', 'callhelp', 'First call Maintenance to Line 1.') : want === 'build' || want === 'reworked' ? step('cmms', S.wo === 'open' ? 'start' : S.part ? 'finish' : 'part', 'First get Line 1 running again.') : null;
  if ((S.line === 'hold' && ['stop', 'build', 'finish'].includes(want)) || (want === 'pack' && blocked())) return step('qms', 'decide:rework', 'First Quality has to decide about the parts on hold.');
  if (want === 'gauge:bad' && (S.lot === 'rework')) return step('mes', 'reworked', 'First finish the rework.');
  if (want === 'gauge:bad' && S.lot === 'scrap') return ['restart', 'Lot 88 is scrapped. Start over to begin this story again.'];
  if (want === 'gauge:bad' && S.meas.every((m) => m != null)) return step('spc', 'save', 'This part is good. Save it and take the next one.');
  return null;
}
let lastGuide = '', lastFeed = '';
function guideBar(why) {
  if (!tour) return `<p><b>New here?</b> Follow a short story, or just click around.</p><div class="acts">${Object.entries(TOURS).map(([k, t]) => `<button type="button" data-tour="${k}">${t.name}</button>`).join('')}</div>`;
  const t = TOURS[tour.id], done = tour.i >= t.steps.length;
  return `<p><b>${done ? 'Done' : `Step ${tour.i + 1} of ${t.steps.length}`}</b> ${done ? tour.end ?? t.end : why ?? t.steps[tour.i][1]}</p><div class="acts"><button type="button" data-tour="">${done ? 'Try something else' : 'Leave the story'}</button></div>`;
}
function draw(moved) {
  const m = byId[at], on = box.contains(document.activeElement) && document.activeElement, key = on && on.dataset.do, typing = on && on.id === 'suite-value', inPanel = on && $('.panel').contains(on), inNav = on && !!on.closest('.nav');
  const reached = S.count >= TARGET;
  $('.goal').innerHTML = `<span>Today's goal</span><i><b style="width:${Math.min(100, (S.count / TARGET) * 100)}%"></b></i><span><b>${S.count} of ${TARGET} parts</b>${reached ? ', reached' : S.line === 'run' ? '' : ', waiting for Line 1'}</span>`;
  $('.goal').classList.toggle('held', S.line !== 'run' && !reached);
  $('.guide').classList.toggle('on', !!tour);
  for (const b of box.querySelectorAll('.nav button')) {
    const id = b.dataset.do.slice(5), fresh = news.has(id);
    b.setAttribute('aria-pressed', id === at);
    b.classList.toggle('new', fresh);
    b.querySelector('.sr').textContent = fresh ? ', new activity' : '';
  }
  const sel = $('.nav-small select');
  for (const o of sel.options) o.textContent = byId[o.value].name + (news.has(o.value) ? ' (new)' : '');
  sel.value = at;
  $('.head').innerHTML = `${icon(at)}<div><h3>${m.name}${m.abbr ? `<small>${m.abbr}</small>` : ''}</h3><p>${m.line}</p></div><button type="button" class="real">See the real screen</button>`;
  menuBar();
  const s = $('.view');
  s.innerHTML = VIEWS[at]();
  if (moved && !reduced) { s.classList.remove('swap'); void s.offsetWidth; s.classList.add('swap'); }
  const feed = S.feed.length ? S.feed.slice(0, 5).map(([id, text]) => `<li><button type="button" data-do="open:${id}">${icon(id)}<span><b>${byId[id].name}</b>${text}</span></button></li>`).join('') : '<li class="none">Nothing yet. Press a button in a module and watch who hears about it.</li>';
  if (feed !== lastFeed) { $('.feed ol').innerHTML = feed; lastFeed = feed; }
  $('.does ul').innerHTML = m.does.map((d) => `<li>${d}</li>`).join('');
  box.querySelectorAll('.next').forEach((e) => e.classList.remove('next'));
  let want = tour && TOURS[tour.id].steps[tour.i]?.[0];
  const way = tour && detour(want), bar = guideBar(way?.[1]);
  if (bar !== lastGuide || !$('.guide p')) { $('.guide').innerHTML = bar; lastGuide = bar; }        // unchanged text is not read out again
  $('.guide .phone-only')?.remove();
  const before = !way && want && !want.startsWith('open:') && !$(`.view [data-do="${want}"]`) && TOURS[tour.id].steps.slice(0, tour.i).map((x) => x[0]).filter((x) => !x.startsWith('open:') && $(`.view [data-do="${x}"]`)).pop();
  if (way) want = way[0];
  else if (before) want = before;                       // a step was undone: do it again
  else if (want && !want.startsWith('open:') && !$(`.view [data-do="${want}"]`)) {
    // The visitor wandered off: point back to the module this step is in.
    const { steps, from } = TOURS[tour.id];
    want = steps.slice(0, tour.i).map((x) => x[0]).filter((x) => x.startsWith('open:')).pop() ?? `open:${from}`;
  }
  if (want) box.querySelectorAll(`.view [data-do="${want}"], .nav [data-do="${want}"], .nav-small [data-do="${want}"]`).forEach((e) => e.classList.add('next'));
  // On a phone the module buttons are a menu, so the story offers its own button.
  const hop = $('.guide .acts');
  if (want?.startsWith('open:') && !$(`.view [data-do="${want}"]`)) hop.insertAdjacentHTML('afterbegin', `<button type="button" class="next phone-only hop" data-do="${want}">Open ${byId[want.slice(5)].name}</button>`);
  drawPanel();
  let hit = null;
  if (mark) { hit = [...s.querySelectorAll('.rows li, .top, .say, h4')].find((e) => e.textContent.includes(mark)); hit?.classList.add('found'); }
  if (!on) return;
  // Keep the keyboard where the work is: the same button if it is still there, else the new screen.
  const same = key && [...box.querySelectorAll(`.view [data-do="${key}"]:not(:disabled), .nav [data-do="${key}"]`)].find((e) => e.offsetParent && (!key.startsWith('open:') || inNav));
  if (typing && $('#suite-value')) $('#suite-value').focus({ preventScroll: true });
  else if (typing) ($('.view .main') ?? s).focus({ preventScroll: true });
  else if (same) same.focus({ preventScroll: true });
  else if (key || inPanel || !box.contains(document.activeElement)) s.focus({ preventScroll: true });
  if (jumped && (inPanel || moved)) (hit ?? (s.getBoundingClientRect().top > innerHeight - 120 || s.getBoundingClientRect().top < 0 ? $('.head') : null))?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  jumped = false;
}
// Steps that only become possible after the ones before them, so doing one early counts.
const SURE = /^(confirm|holdmore|decide|reworked|start|part|finish|job|release|build|pack|notice)/;
function act(what) {
  const cut = what.indexOf(':'); let name = cut < 0 ? what : what.slice(0, cut), arg = cut < 0 ? '' : what.slice(cut + 1);
  const from = at; mark = null; jumped = name === 'rec' || name === 'open';
  if (name === 'rec') { const [, , id, point, set] = RECORDS[arg]; set?.(); mark = point; at = id; what = `open:${id}`; name = 'open'; news.delete(at); panel = null; }
  else if (name === 'open') { at = arg; news.delete(at); panel = null; if (arg === 'spc') S.tab = S.nc === 'open' ? 'chart' : 'check'; } else ACTIONS[name](arg);
  for (const k in S.alerts) { const now = missed(k); if (S.alerts[k] && now !== S.told[k]) tell('dashboard', `You asked to be told: ${FIGS[k]()[0].toLowerCase()} is now ${FIGS[k]()[2]}${FIGS[k]()[3]}.`); S.told[k] = now; }
  if (name === 'restart') return;
  if (tour) {
    const steps = TOURS[tour.id].steps, fits = (w) => w === what || (w?.startsWith('decide:') && name === 'decide');
    const i = fits(steps[tour.i]?.[0]) ? tour.i : SURE.test(name) ? steps.findIndex(([w], k) => k > tour.i && fits(w)) : -1;
    if (i >= 0) tour.i = i + 1;
    if (tour.id === 'bad' && name === 'decide' && arg !== 'rework') { tour.i = steps.length; tour.end = arg === 'scrap' ? 'The bad parts were scrapped. None of them reached a customer.' : 'You decided to use the parts as they are, and that decision is on record.'; }
    if (tour.id === 'repair' && tour.i >= steps.length && S.line !== 'run') tour.end ??= S.line === 'hold' ? 'The machine is repaired, but Quality still has to release Line 1.' : 'The repair was done, but Line 1 has stopped again.';
    if (tour.id === 'bad') {                                   // steps whose work is already done
      if (tour.i <= 1 && S.nc !== 'open') tour.i = S.red != null ? 1 : 0;
      if (tour.i === 4 && S.nc === 'open' && S.traced) tour.i = 5;
      if (tour.i === 5 && S.lot2 === 'hold') tour.i = 6;
      if (tour.i >= 2 && tour.i <= 6 && S.nc !== 'open') tour.i = S.nc === 'rework' ? 7 : steps.length;
    }
    if (tour?.id === 'bad' && name === 'create') tour.i = S.lot === 'hold' ? 2 : 3;                // reported by hand instead of measured
  }
  if (at !== from) menu = null;
  draw(at !== from);
}
function begin(id) {
  S = fresh(); news = new Set(); panel = null; mark = null; menu = null; tour = id ? { id, i: 0 } : null;
  if (id) at = TOURS[id].from;
  draw(true);
}

export function openModule(id) { if (id !== at) act(`open:${id}`); }
export const focusScreen = () => $('.view').focus({ preventScroll: true });
export function startApp(el, opts) {
  box = el; reduced = opts.reduced;
  box.innerHTML = `<div class="app-bar"><svg aria-hidden="true"><use href="#mark"/></svg><b>Orpulus</b><span class="full">Manufacturing Suite</span>
      <button type="button" class="find" aria-expanded="false"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5"/></svg><span>Search or jump to…</span><kbd>Ctrl K</kbd></button>
      <span class="on-air">Live</span><button type="button" class="in-box" aria-expanded="false">Inbox</button><button type="button" class="theme" aria-label="Dark mode">Dark</button><button type="button" class="again">Start over</button><span class="clock"></span></div>
    <div class="goal"></div>
    <div class="panel" tabindex="-1" hidden></div>
    <div class="guide" aria-live="polite"></div>
    <div class="nav">${AREAS.map((a) => `<div role="group" aria-label="${a.name}"><h4>${a.name}</h4>${MODULES.filter((m) => m.area === a.id).map((m) => `<button type="button" data-do="open:${m.id}">${icon(m.id)}<span>${m.name}<span class="sr"></span></span></button>`).join('')}</div>`).join('')}</div>
    <div class="nav-small"><label for="module-pick">Module</label><select id="module-pick">${AREAS.map((a) => `<optgroup label="${a.name}">${MODULES.filter((m) => m.area === a.id).map((m) => `<option value="${m.id}">${m.name}</option>`).join('')}</optgroup>`).join('')}</select></div>
    <div class="menu-bar"></div>
    <div class="work"><div class="main-pane"><div class="head"></div><div class="view" tabindex="-1"></div></div>
      <aside class="feed"><h4>Who heard about it</h4><ol aria-live="polite"></ol></aside></div>
    <div class="does"><h4>In the full module</h4><ul></ul></div>
    <dialog class="shot" aria-labelledby="shot-title"><div><h4 id="shot-title"></h4><button type="button" class="shut">Close</button></div><img alt="" width="1240" height="781"/><p>A real screen of the Suite, release 2026.12.27, with test data. <a href="instructions.html">See all work instructions</a></p></dialog>`;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button, [data-do]');
    if (!b) return;
    if (b.classList.contains('again')) begin(null);
    else if (b.classList.contains('real')) {
      const img = $('.shot img'); img.src = `img/guide/${MENUS[at].pic}.jpg`; img.alt = `The ${byId[at].name} module in the real Suite`;
      $('#shot-title').textContent = `${byId[at].name} in the real Suite`; $('.shot').showModal();
    } else if (b.classList.contains('shut')) $('.shot').close();
    else if (b.classList.contains('theme')) { const dark = box.classList.toggle('dark-ui'); b.textContent = dark ? 'Light' : 'Dark'; b.setAttribute('aria-label', dark ? 'Light mode' : 'Dark mode'); }
    else if (b.dataset.menu) { const n = b.dataset.menu; menu = menu === n ? null : n; menuBar(); $(`.menu-bar [data-menu="${n}"]`).focus(); }
    else if (b.classList.contains('find')) openPanel('search');
    else if (b.classList.contains('in-box')) openPanel('inbox');
    else if (b.dataset.tour != null) begin(b.dataset.tour || null);
    else if (b.dataset.do) act(b.dataset.do);
  });
  $('.shot').addEventListener('click', (e) => { if (e.target === $('.shot')) $('.shot').close(); });
  box.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.matches('.measure')) act(`value:${e.target.elements.value.value}`); });
  box.addEventListener('input', (e) => { if (e.target.id === 'suite-find') { query = e.target.value; $('.panel ul').innerHTML = hits(); } });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel) { const back = panel === 'search' ? '.find' : '.in-box'; panel = null; drawPanel(); $(back).focus(); }
    else if (e.target.id === 'suite-find' && e.key === 'Enter') { const r = results()[0]; if (r) { e.preventDefault(); act(r[0]); } }
  });
  // Ctrl K works like in the Suite, but only while the demo fills most of the screen.
  addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'k') return;
    if ($('.shot').open) return;
    const r = box.getBoundingClientRect(); if (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) < innerHeight * 0.5) return;
    e.preventDefault(); if (panel !== 'search') openPanel('search'); else $('#suite-find').focus();
  });
  const time = () => { $('.clock').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
  time(); setInterval(time, 20000);
  $('#module-pick').addEventListener('change', (e) => act(`open:${e.target.value}`));
  draw();
}
