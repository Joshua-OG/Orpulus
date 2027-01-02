// Everything the site says about the Suite's modules and cross-module jobs.
// Used by the 3D scene (labels, icons) and by the page (click-around Suite, jobs).

export const AREAS = [
  { id: 'make', name: 'Plan and make', text: 'Know what to run next, run it right, and see how the line is really doing.' },
  { id: 'quality', name: 'Quality and change', text: 'Catch problems early, keep a clear record, and make sure fixes stick.' },
  { id: 'move', name: 'Buy, store and ship', text: 'Orders, stock and suppliers in one picture, from purchase to delivery.' },
  { id: 'people', name: 'People and upkeep', text: 'The right people, trained and ready, on machines that keep running.' },
  { id: 'connect', name: 'See and connect', text: 'One place to look, one sign-in, and modules that keep each other up to date.' },
];

// icon: one path on a 24 px grid, drawn as a 1.7 px line.
// abbr: the name the industry uses, shown small beside the plain one.
export const MODULES = [
  { id: 'plan', area: 'make', name: 'Planning', icon: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M7 14h5M10 17.5h7',
    line: 'Turn demand into a plan your plant can actually run.',
    does: ['Bring orders, stock and capacity into one plan', 'See shortages before they stop a line', 'Hand the plan straight to production and purchasing'] },
  { id: 'mes', area: 'make', name: 'Production', abbr: 'MES', icon: 'M3 21V10l6 4v-4l6 4V6l6 4v11zM7 17.5h2M12 17.5h2M17 17.5h1',
    line: 'Guide every job at every station, and know the count without asking.',
    does: ['Step-by-step screens that check each scan, torque and measurement', 'A full history for every serial number or lot', 'A live line board that points to the bottleneck'] },
  { id: 'spc', area: 'make', name: 'Process control', abbr: 'SPC', icon: 'M3 4v17h18M6 8h15M6 17h15M6.5 13l3-2 3 3 3.5-4.5 3.5 2',
    line: 'See a process drifting before it makes bad parts.',
    does: ['Live control charts for the sizes that matter', 'A plain-words explanation when a rule breaks', 'Lots are checked before they can ship'] },
  { id: 'sim', area: 'make', name: 'Flow studio', abbr: 'Simulation', icon: 'M4 8h5v8H4zM15 4h5v6h-5zM15 14h5v6h-5zM9 12h3M12 7v10M12 7h3M12 17h3',
    line: 'Try a change on screen before you move a machine.',
    does: ['Model a line, its stations and its buffers', 'Compare options side by side', 'Find the step that limits your output'] },

  { id: 'qms', area: 'quality', name: 'Quality', abbr: 'QMS', icon: 'M12 3l8 3v6c0 4.5-3.3 7.8-8 9-4.7-1.2-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5',
    line: 'Handle a quality problem once, properly, with the evidence attached.',
    does: ['Record nonconformances with lots, photos and measurements', 'Put stock on hold everywhere in one step', 'Decide to release, rework or scrap, and have every module follow'] },
  { id: 'docs', area: 'quality', name: 'Documents', icon: 'M6 3h8l5 5v13H6zM14 3v5h5M9 12.5h7M9 16.5h7',
    line: 'Everyone works from the latest approved version.',
    does: ['Review, approve and release controlled documents', 'New instructions reach the station by themselves', 'Training sign-off tied to each revision'] },
  { id: 'moc', area: 'quality', name: 'Change control', abbr: 'MOC', icon: 'M4 9a8 8 0 0 1 14.5-3M19 3v4h-4M20 15a8 8 0 0 1-14.5 3M5 21v-4h4',
    line: 'Change a part, a process or a machine without surprises.',
    does: ['Score the risk as you describe the change', 'Send it to the right people for approval', 'Track every follow-up until the change is really in place'] },
  { id: 'ci', area: 'quality', name: 'Improvement', abbr: 'CI', icon: 'M3 21h5v-5h5v-5h5V6h3M14 3h7v7',
    line: 'Keep improvement work visible until it pays off.',
    does: ['Run projects, floor walks and audits in one place', 'Tie each idea to the number it should move', 'See what is stuck and who can help'] },

  { id: 'erp', area: 'move', name: 'Orders', abbr: 'ERP', icon: 'M4 4h2.5l2 11h9.5l2-7.5H7.3M10 19.5h.01M17 19.5h.01',
    line: 'Sales, purchasing and stock that agree with the shop floor.',
    does: ['Take a customer order through to a production order', 'Buy to real demand', 'One item list and bill of materials for every module'] },
  { id: 'wms', area: 'move', name: 'Warehouse', abbr: 'WMS', icon: 'M3 21V9l9-5 9 5v12M7 21v-9h10v9M7 15h10M7 18h10',
    line: 'Know what you have, where it is, and whether it is good to use.',
    does: ['Receive, put away, pick, pack and count by scan', 'Track lots, serial numbers and expiry dates', 'Print pallet, item and shelf labels'] },
  { id: 'edi', area: 'move', name: 'Customer data', abbr: 'EDI', icon: 'M3 8h15M14 4l4 4-4 4M21 16H6M10 12l-4 4 4 4',
    line: 'Exchange orders and shipping notices without retyping.',
    does: ['Receive orders and send confirmations', 'Send shipping notices that match the pallet label', 'See every message, and fix the ones that failed'] },
  { id: 'sourcing', area: 'move', name: 'SupplyIQ', abbr: 'Sourcing', icon: 'M12 3v18M5 7h14M5 7l-3 7h6zM19 7l-3 7h6zM8 21h8',
    line: 'Pick suppliers on facts, and spot risk early.',
    does: ['Run quote requests with sealed bids', 'Score suppliers on delivery and quality', 'Keep contracts, with a reminder before they end'] },

  { id: 'cmms', area: 'people', name: 'Maintenance', abbr: 'CMMS', icon: 'M14.5 6.5a4 4 0 0 1 5-3l-2.5 2.5 1 2 2 1 2.5-2.5a4 4 0 0 1-5.5 5L8 20.5a2.1 2.1 0 0 1-3-3l9-8.5a4 4 0 0 1 .5-2.5z',
    line: 'Fix it faster, and stop it breaking next time.',
    does: ['Work orders open by themselves when a line stops', 'Plan preventive work around production', 'Reserve and issue spare parts on the same screen'] },
  { id: 'skills', area: 'people', name: 'Skills', icon: 'M12 3l9 4.5-9 4.5-9-4.5zM6.5 10v5c1.5 1.7 3.5 2.5 5.5 2.5s4-.8 5.5-2.5v-5M21 7.5V14',
    line: 'See who can run what today, and who needs training.',
    does: ['Track skills and qualifications by person', 'Get warned before a qualification runs out', 'Stations check that the operator is qualified'] },
  { id: 'hr', area: 'people', name: 'People', abbr: 'HR', icon: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M17.5 14.3c2.1.8 3.5 3 3.5 5.7',
    line: 'People records that live next to the work.',
    does: ['Keep employee records in one place', 'Give each person a page of their own', 'Run reviews where the facts already are'] },
  { id: 'pmo', area: 'people', name: 'Programs', abbr: 'Launches', icon: 'M4 5h9v3H4zM8 10.5h9v3H8zM12 16h8v3h-8z',
    line: 'Bring a new part to launch with nothing forgotten.',
    does: ['Plan launches with owners and due dates', 'See which tasks hold up the date', 'Connect launch work to parts, documents and suppliers'] },

  { id: 'dashboard', area: 'connect', name: 'Command', abbr: 'Home', icon: 'M4 16a8 8 0 1 1 16 0M12 16l4-5M4 19.5h16M12 8v1M6.3 10.3l.7.7',
    line: 'Start the day knowing what needs you.',
    does: ['Plant numbers and today\'s problems on one screen', 'A big-screen mode for the shop floor', 'Ask a question and see the records behind the answer'] },
  { id: 'data', area: 'connect', name: 'Data', abbr: 'Analytics', icon: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
    line: 'Answer your own questions without waiting for a report.',
    does: ['History from every module in one place', 'Build your own charts and tables', 'Trace a number back to its source'] },
  { id: 'hub', area: 'connect', name: 'Hub', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 9V4M12 20v-5M9.4 13.5l-4.4 2.5M19 8l-4.4 2.5M9.4 10.5L5 8M19 16l-4.4-2.5',
    line: 'When something happens in one module, the others know.',
    does: ['Brings every message from one module to the others', 'Set your own rules, with no code', 'Follow any order, lot or machine on one time line'] },
  { id: 'core', area: 'connect', name: 'Access', icon: 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11M12 15v2.5',
    line: 'One sign-in, and people see only what they should.',
    does: ['Ask for access, and the owner approves it', 'Set an end date, with a reminder before it', 'A record of who changed what'] },
];

export const byId = Object.fromEntries(MODULES.map((m) => [m.id, m]));

// Everyday jobs that cross the modules, told step by step.
// Each step: [module, what happens, place on the plant map, what travels there].
export const FLOWS = [
  // The full flow, in the same ten steps as the Suite's work instructions.
  { id: 'ship', name: 'Order to payment', lead: 'One customer order runs through ten steps and nine modules, and nobody types it twice.',
    steps: [['edi', 'The order comes in from your customer', 'customer', 'note'], ['plan', 'The work is planned around machines and material', 'office', 'note'], ['erp', 'What is missing is ordered', 'supplier', 'note'], ['wms', 'The goods are received by scan', 'receiving', 'box'], ['qms', 'The delivery is inspected before anyone uses it', 'quality', 'box'], ['wms', 'Material is brought to the line', 'line', 'box'], ['mes', 'The parts are made, step by step', 'line', 'note'], ['spc', 'Every measurement is checked as it is taken', 'quality', 'note'], ['wms', 'The order is picked, packed and shipped', 'shipping', 'box'], ['erp', 'The invoice goes out and the payment is matched', 'customer', 'note']] },
  { id: 'repair', name: 'Breakdown to repair', lead: 'A stopped machine calls for help by itself, and the clock runs until it is back.',
    steps: [['mes', 'The operator reports the stop and the reason', 'line', 'note'], ['cmms', 'A work order opens for the technician', 'maintenance', 'note'], ['wms', 'The spare part is issued', 'warehouse', 'person'], ['cmms', 'The fix is made and recorded', 'line', 'person'], ['mes', 'The line restarts and downtime is closed', 'line', 'note']] },
  { id: 'hold', name: 'Early warning to hold', lead: 'A drifting process is caught, and suspect parts cannot slip through to a customer.',
    steps: [['spc', 'A measurement breaks a rule', 'line', 'note'], ['qms', 'A quality record opens with the evidence', 'quality', 'note'], ['wms', 'The affected stock is blocked', 'warehouse', 'note'], ['mes', 'The line holds the lot', 'line', 'note'], ['qms', 'You decide, and every module follows', 'quality', 'box']] },
  { id: 'receive', name: 'Delivery to line', lead: 'Material comes in, gets checked and reaches the right station before anyone has to look for it.',
    steps: [['erp', 'A purchase order goes to the supplier', 'supplier', 'note'], ['wms', 'The delivery is received by scan', 'receiving', 'box'], ['qms', 'Samples are checked before anything is used', 'quality', 'box'], ['wms', 'Good parts get a shelf and a label', 'warehouse', 'box'], ['mes', 'The station scans the part and starts', 'line', 'box']] },
  { id: 'restock', name: 'Empty shelf to refill', lead: 'A shelf runs low, and the refill is on its way before the line has to wait.',
    steps: [['mes', 'The line uses parts, and the count goes down', 'line', 'note'], ['wms', 'The warehouse brings more to the station', 'warehouse', 'note'], ['erp', 'Low stock turns into a purchase request', 'office', 'note'], ['sourcing', 'The right supplier gets the order', 'supplier', 'note'], ['wms', 'The new stock arrives and is put away', 'receiving', 'box']] },
  { id: 'launch', name: 'New part to launch', lead: 'Everyone sees the same launch plan, and what still stands between you and the start date.',
    steps: [['pmo', 'The launch gets a plan, owners and dates', 'office', 'note'], ['sourcing', 'Suppliers are compared and chosen', 'supplier', 'note'], ['qms', 'First parts are measured and approved', 'quality', 'box'], ['skills', 'Operators are trained and signed off', 'line', 'person'], ['mes', 'The first real order runs', 'line', 'box']] },
  { id: 'complaint', name: 'Complaint to lasting fix', lead: 'A customer reports a problem. You find the cause, fix it, and can show that it stayed fixed.',
    steps: [['qms', 'The complaint is recorded', 'customer', 'note'], ['mes', 'The serial number shows how the part was made', 'line', 'note'], ['wms', 'Similar parts are found and held', 'warehouse', 'note'], ['moc', 'The process is changed, with approval', 'office', 'note'], ['ci', 'The fix is watched until it holds', 'quality', 'note']] },
  { id: 'change', name: 'Idea to safe change', lead: 'Everyone who is affected by a change knows about it, agrees to it and acts on it.',
    steps: [['moc', 'Someone proposes a change and its risk is scored', 'line', 'note'], ['core', 'The right people approve it', 'office', 'note'], ['docs', 'Instructions are updated and released', 'quality', 'note'], ['mes', 'Stations switch to the new version', 'line', 'note'], ['moc', 'Every follow-up is ticked off', 'office', 'note']] },
  { id: 'access', name: 'New person to ready', lead: 'A new operator gets access and training before their first shift, not after.',
    steps: [['core', 'They ask for the access they need', 'office', 'person'], ['core', 'The owner approves it', 'warehouse', 'note'], ['docs', 'They sign off their training documents', 'quality', 'person'], ['skills', 'Their qualification is recorded', 'office', 'note'], ['mes', 'The station lets them start', 'line', 'person']] },
];
