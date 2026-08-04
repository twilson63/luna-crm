// Demo dataset for the Luna Noodles CRM. Everything here is fictional.
// "Clients" are Luna Noodles' B2B customers around Charleston, SC — the
// businesses that book the truck, not people who buy a bowl at the window.

export const clients = [
  {
    key: 'holy-city-hops',
    name: 'Holy City Hops Taproom',
    status: 'customer',
    business_type: 'brewery',
    city: 'North Charleston, SC',
    notes:
      'First-ever residency host (spring 2022). Truck parks in the beer garden every second Friday. Luna handles the booking herself — taproom crowd cleaned out the brisket ramen three services running.',
  },
  {
    key: 'palmetto-software',
    name: 'Palmetto Software Group',
    status: 'customer',
    business_type: 'corporate lunch account',
    city: 'Charleston, SC (upper King St)',
    notes:
      'Standing Tuesday lunch drop for ~40 engineers. Invoiced monthly. Chef Ken preps their broth a day ahead because the office wants an 11:30 sharp handoff.',
  },
  {
    key: 'marion-market',
    name: 'Charleston Farmers Market Collective',
    status: 'customer',
    business_type: 'market organizer',
    city: 'Charleston, SC (Marion Square)',
    notes:
      'Saturday market stall since 2023. Mai runs the stand solo most weekends. Collective takes a flat site fee; renewal comes up every January.',
  },
  {
    key: 'cedar-room',
    name: 'The Cedar Room Events',
    status: 'customer',
    business_type: 'event venue',
    city: 'Charleston, SC (Morrison Dr)',
    notes:
      'Preferred late-night noodle bar for wedding receptions. Their coordinators sell the "midnight ramen send-off" hard — it books itself now.',
  },
  {
    key: 'lowcountry-hospitality',
    name: 'Lowcountry Hospitality Alliance',
    status: 'customer',
    business_type: 'nonprofit partner',
    city: 'Charleston, SC',
    notes:
      'Partner on the Give Back Pledge: weekly free bowls for hospitality workers coming off shift. Not a revenue account — tracked here so the family sees it next to everything else. Tom files the 1%-of-gross paperwork quarterly.',
  },
  {
    key: 'mixson-commons',
    name: 'Mixson Commons',
    status: 'customer',
    business_type: 'food truck court',
    city: 'North Charleston, SC (Park Circle)',
    notes:
      'Weeknight evening slot, Wednesday and Thursday. Best repeat-customer numbers of any location — Park Circle regulars know the schedule better than Tom does.',
  },
  {
    key: 'harborview-tech',
    name: 'Harborview Tech Park',
    status: 'prospect',
    business_type: 'corporate lunch account',
    city: 'Mount Pleasant, SC',
    notes:
      'Property manager wants a rotating truck program for four office buildings. Would need the second truck to cover it without dropping Marion Square lunches.',
  },
  {
    key: 'folly-surf-classic',
    name: 'Folly Beach Surf Classic',
    status: 'prospect',
    business_type: 'event organizer',
    city: 'Folly Beach, SC',
    notes:
      'Three-day surf competition in September. Organizers found us at the regular Folly weekend spot. Big volume, but beach sand and wok burners are a rough mix — Chef Ken has opinions.',
  },
  {
    key: 'musc-guild',
    name: 'MUSC Pediatric Care Guild',
    status: 'prospect',
    business_type: 'charity gala',
    city: 'Charleston, SC',
    notes:
      'Annual fundraiser gala, 300 seats. They asked about a plated noodle course — would be the first white-tablecloth gig and a trial run for the noodle lab menu.',
  },
  {
    key: 'sweetgrass-weddings',
    name: 'Sweetgrass Wedding Co.',
    status: 'prospect',
    business_type: 'wedding planner',
    city: 'Charleston, SC',
    notes:
      'Planner books 30+ weddings a season and wants a standing vendor agreement after seeing the Cedar Room setup. Mai is drafting a two-tier package.',
  },
];

export const contacts = [
  { client: 'holy-city-hops', name: 'Dana Whitfield', role: 'Taproom Manager', email: 'dana@holycityhops.example', phone: '843-555-0142' },
  { client: 'holy-city-hops', name: 'Marcus Lee', role: 'Events Coordinator', email: 'marcus@holycityhops.example', phone: '843-555-0187' },
  { client: 'palmetto-software', name: 'Priya Raman', role: 'Office Manager', email: 'priya.raman@palmettosw.example', phone: '843-555-0163' },
  { client: 'palmetto-software', name: 'Jordan Cole', role: 'AP / Invoicing', email: 'ap@palmettosw.example', phone: '843-555-0119' },
  { client: 'marion-market', name: 'Bea Simmons', role: 'Market Director', email: 'bea@chsmarketcollective.example', phone: '843-555-0170' },
  { client: 'cedar-room', name: 'Katie Tran', role: 'Senior Event Coordinator', email: 'katie@cedarroomevents.example', phone: '843-555-0155' },
  { client: 'cedar-room', name: 'Rob Delgado', role: 'Venue Operations', email: 'rob@cedarroomevents.example', phone: '843-555-0126' },
  { client: 'lowcountry-hospitality', name: 'Angela Frost', role: 'Program Director', email: 'angela@lowcountryhospitality.example', phone: '843-555-0138' },
  { client: 'mixson-commons', name: 'Sam Okafor', role: 'Site Manager', email: 'sam@mixsoncommons.example', phone: '843-555-0194' },
  { client: 'harborview-tech', name: 'Ellen Park', role: 'Property Manager', email: 'epark@harborviewtech.example', phone: '843-555-0102' },
  { client: 'folly-surf-classic', name: 'Chase Norris', role: 'Festival Director', email: 'chase@follysurfclassic.example', phone: '843-555-0149' },
  { client: 'musc-guild', name: 'Diane Whitaker', role: 'Gala Chair', email: 'dwhitaker@muscguild.example', phone: '843-555-0181' },
  { client: 'sweetgrass-weddings', name: 'Morgan Ashley', role: 'Owner / Lead Planner', email: 'morgan@sweetgrassweddings.example', phone: '843-555-0177' },
];

export const opportunities = [
  {
    client: 'holy-city-hops',
    title: 'Summer residency renewal — second Fridays',
    description: 'Renew the beer-garden residency through December. Dana wants to add a collab beer + bowl pairing night in October.',
    value_usd: 9600,
    status: 'open',
    expected_close_date: '2026-08-21',
  },
  {
    client: 'palmetto-software',
    title: 'Q3 Tuesday lunch contract',
    description: 'Quarterly renewal of the 40-bowl Tuesday drop. Priya asked about adding a vegetarian shoyu option to the standing order.',
    value_usd: 15600,
    status: 'won',
    expected_close_date: '2026-06-30',
  },
  {
    client: 'palmetto-software',
    title: 'Company all-hands catering (150 heads)',
    description: 'One-off catering for their September all-hands. Needs both trucks or a satellite prep setup — timing depends on the second truck build finishing.',
    value_usd: 4800,
    status: 'open',
    expected_close_date: '2026-09-05',
  },
  {
    client: 'marion-market',
    title: '2026 Saturday stall renewal',
    description: 'Annual site-fee agreement for the Marion Square Saturday market. Signed in January, runs the calendar year.',
    value_usd: 3200,
    status: 'won',
    expected_close_date: '2026-01-15',
  },
  {
    client: 'cedar-room',
    title: 'Fall wedding block — midnight noodle bars',
    description: 'Six confirmed receptions Oct–Nov, late-night ramen station at each. Katie is holding two more dates pending couples\' signoff.',
    value_usd: 16200,
    status: 'open',
    expected_close_date: '2026-08-28',
  },
  {
    client: 'cedar-room',
    title: 'NYE double-header',
    description: 'Two same-night receptions on New Year\'s Eve. Lost last year to a taco truck that undercut on price — Katie says the couples this year specifically asked for noodles.',
    value_usd: 6400,
    status: 'open',
    expected_close_date: '2026-10-15',
  },
  {
    client: 'mixson-commons',
    title: 'Add Monday night service slot',
    description: 'Sam offered Mondays after another vendor dropped out. Family decided against it — Monday is prep-and-rest day, and Luna won\'t budge on that.',
    value_usd: 7800,
    status: 'lost',
    expected_close_date: '2026-05-01',
  },
  {
    client: 'harborview-tech',
    title: 'Four-building lunch rotation pilot',
    description: '8-week pilot across the tech park, two buildings per day. The account that justifies the second truck — Tom has run the numbers three ways and it works.',
    value_usd: 24000,
    status: 'open',
    expected_close_date: '2026-09-15',
  },
  {
    client: 'folly-surf-classic',
    title: 'Surf Classic food village (3 days)',
    description: 'Anchor food-vendor slot for the September competition weekend. Est. 600 bowls/day. Chef Ken wants a simplified beach menu before he\'ll sign off.',
    value_usd: 18500,
    status: 'open',
    expected_close_date: '2026-08-30',
  },
  {
    client: 'musc-guild',
    title: 'Gala plated noodle course (300 seats)',
    description: 'Plated course at the spring fundraiser. First test of the noodle lab concept in a formal setting — Luna wants this one badly.',
    value_usd: 12000,
    status: 'open',
    expected_close_date: '2026-11-01',
  },
  {
    client: 'sweetgrass-weddings',
    title: 'Standing vendor agreement 2027 season',
    description: 'Two-tier package (truck service / noodle-bar station) across their 2027 wedding calendar. Mai is negotiating a per-event minimum.',
    value_usd: 30000,
    status: 'open',
    expected_close_date: '2026-12-01',
  },
  {
    client: 'lowcountry-hospitality',
    title: 'Holiday free-meal week sponsorship',
    description: 'Sponsor-funded expansion of the free-bowl program for hospitality workers during Christmas week. Angela is lining up two sponsor businesses to cover costs.',
    value_usd: 2500,
    status: 'won',
    expected_close_date: '2026-07-10',
  },
];
