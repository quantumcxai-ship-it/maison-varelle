import images from './images.json'
export type ImageName = keyof typeof images

export type Room = {
  slug: string; name: string; line: string; intro: string; body: string
  size: string; guests: string; bed: string; outlook: string
  amenities: string[]; hero: ImageName; gallery: ImageName[]
}

export const rooms: Room[] = [
  {
    slug: 'courtyard-room', name: 'Courtyard Room', line: 'Shutters, shade and the sound of water',
    intro: 'Ground-floor rooms along the first court, set behind a deep verandah.',
    body: 'Tall green shutters fold back to the verandah, where breakfast is laid before the stone warms. Inside, the floor is hand-cut kota stone, the walls are lime plaster, and the bed stands free in the middle of the room as it would have in the old house.',
    size: '48 sq m', guests: '2 guests', bed: 'Four-poster king', outlook: 'First court',
    amenities: ['Private verandah table', 'Rain shower and stone basin', 'Block-printed cotton robes', 'Morning tea at the door', 'Writing desk', 'Evening turndown with oil lamp'],
    hero: 'bed-court', gallery: ['bed-court', 'verandah', 'vanity', 'lanterns'],
  },
  {
    slug: 'heritage-suite', name: 'Heritage Suite', line: 'Three rooms in a single line of sight',
    intro: 'Upper-gallery suites arranged as an enfilade: dressing room, bedroom, sitting room.',
    body: 'Open every door and you can see from one end of the suite to the other. Wardrobes in reclaimed teak frame the bed beyond. The sitting room faces west, with a daybed long enough to sleep on and a window for the last hour of light.',
    size: '82 sq m', guests: '2 guests, plus a child', bed: 'Four-poster king', outlook: 'Upper gallery and west garden',
    amenities: ['Separate sitting and dressing rooms', 'Linen daybed', 'Soaking tub', 'In-suite breakfast', 'Unpacking and pressing on arrival', 'Small library of regional history'],
    hero: 'dressing', gallery: ['dressing', 'bed-heritage', 'daybed', 'balcony'],
  },
  {
    slug: 'garden-pavilion', name: 'Garden Pavilion', line: 'A small house inside a walled garden',
    intro: 'Free-standing pavilions among neem and citrus, each with its own pool.',
    body: 'A gate, a gravel path, then a pavilion under wide eaves. The pool is lined in dark stone so it holds the sky. Doors open on two sides, which means that for much of the year the bedroom is really a shaded part of the garden.',
    size: '120 sq m, with 200 sq m of garden', guests: '3 guests', bed: 'Four-poster king and daybed', outlook: 'Private walled garden',
    amenities: ['Private pool', 'Outdoor dining for four', 'Double vanity and garden shower', 'Dedicated host', 'Bicycles', 'Dinner cooked at the pavilion on request'],
    hero: 'plunge-pool', gallery: ['plunge-pool', 'bed-garden', 'twin-vanity', 'pavilion'],
  },
  {
    slug: 'royal-residence', name: 'Royal Residence', line: 'The old apartments, kept whole',
    intro: 'One residence on the lake side: two bedrooms, a salon, a library and a bath house.',
    body: 'The principal bedroom sits behind marble columns and scalloped arches, screened by a single length of cloth. Beyond it are a salon that seats fourteen, a library with its own garden door, and a vaulted bath house reserved for the residence.',
    size: '310 sq m', guests: '4 guests', bed: 'Two canopied kings', outlook: 'Lake and private court',
    amenities: ['Private bath house', 'Salon and library', 'Resident host and cook', 'Private entrance and car', 'Dining for fourteen', 'Boat at the lower steps'],
    hero: 'royal-bed', gallery: ['royal-bed', 'salon', 'library', 'bath'],
  },
]

export type Venue = {
  id: string; name: string; kind: string; body: string; hours: string; image: ImageName; detail: ImageName
  menuTitle: string; menu: { course: string; dishes: { name: string; note: string }[] }[]
}

export const venues: Venue[] = [
  {
    id: 'anjuman', name: 'Anjuman', kind: 'The dining room', hours: 'Dinner, Wednesday to Sunday',
    body: 'A white room, eleven tables and one menu that follows the desert calendar. The kitchen works with millet, wild berries, slow smoke and very good ghee, and leaves the rest alone.',
    image: 'dining', detail: 'dining-detail', menuTitle: 'An evening at Anjuman',
    menu: [
      { course: 'To begin', dishes: [{ name: 'Bajra crisp', note: 'smoked curd, desert bean, lime leaf' }, { name: 'Chilled cucumber', note: 'coconut, green chilli, mustard oil' }] },
      { course: 'From the fire', dishes: [{ name: 'River fish in fig leaf', note: 'raw mango, coriander root' }, { name: 'Lamb over mango wood', note: 'mathania chilli, garlic, wheat berries' }, { name: 'Morels and new potato', note: 'saffron, black cardamom' }] },
      { course: 'To finish', dishes: [{ name: 'Milk three ways', note: 'set, reduced, frozen, with rose salt' }, { name: 'Jaggery tart', note: 'toasted sesame, clotted cream' }] },
    ],
  },
  {
    id: 'lantern-court', name: 'The Lantern Court', kind: 'Dinner in the open', hours: 'Every evening, October to March',
    body: 'Eight tables in the second court, lit only by lamps. Dinner comes as a thali, refilled until you ask us to stop. A musician usually plays somewhere out of sight.',
    image: 'court-tables', detail: 'marigold', menuTitle: 'The court thali',
    menu: [
      { course: 'On the plate', dishes: [{ name: 'Ker sangri', note: 'desert berries and beans, dried mango' }, { name: 'Gatte', note: 'gram dumplings in spiced yoghurt' }, { name: 'Dal baati', note: 'baked wheat, five lentils, ghee' }] },
      { course: 'Alongside', dishes: [{ name: 'Bajra roti', note: 'white butter, jaggery' }, { name: 'Lahsun chutney', note: 'red chilli and garlic, stone-ground' }] },
      { course: 'Sweet', dishes: [{ name: 'Ghevar', note: 'saffron syrup, pistachio' }] },
    ],
  },
  {
    id: 'indigo-bar', name: 'The Indigo Bar', kind: 'Bar and lounge', hours: 'From five until late',
    body: 'Dark timber, low lamps and a long list of Indian single malts. The cocktails borrow from the spice store and the orchard. The best seat is the one nearest the bottles.',
    image: 'bar', detail: 'candle', menuTitle: 'A short list',
    menu: [
      { course: 'House cocktails', dishes: [{ name: 'Neel', note: 'gin, butterfly pea, kaffir lime, tonic' }, { name: 'Dust Season', note: 'mezcal, tamarind, smoked salt' }, { name: 'Second Court', note: 'Indian rye, saffron vermouth, bitters' }] },
      { course: 'Without spirit', dishes: [{ name: 'Orchard', note: 'pomegranate, black salt, mint' }, { name: 'Kulhad chai', note: 'long-brewed, served in clay' }] },
      { course: 'Small plates', dishes: [{ name: 'Pickled lotus stem', note: 'chilli, mustard' }, { name: 'Kebabs from the coals', note: 'charred lime' }] },
    ],
  },
]

export type Experience = {
  id: string; title: string; lead: string; body: string; image: ImageName; detail: ImageName
  items: { name: string; note: string; when: string }[]
}

export const experiences: Experience[] = [
  {
    id: 'wellness', title: 'The bath house', lead: 'Heat, water, oil, rest. In that order.',
    body: 'A vaulted pool, a plastered hammam and four treatment rooms, built on the footprint of the old stables. Therapists work from a short list and take their time over it.',
    image: 'hammam', detail: 'treatment',
    items: [
      { name: 'Abhyanga', note: 'Warm sesame oil, two therapists', when: '90 minutes' },
      { name: 'Hammam ritual', note: 'Steam, black soap, cool water', when: '75 minutes' },
      { name: 'Dawn yoga', note: 'On the roof, before the heat', when: 'Daily, 6.15' },
    ],
  },
  {
    id: 'excursions', title: 'Beyond the walls', lead: 'The country around the house, with someone who knows it.',
    body: 'We keep the groups small and the start times early. A historian leads the fort walk, a boatman the lake, and nobody is taken anywhere to shop.',
    image: 'ridge', detail: 'lake',
    items: [
      { name: 'The ridge walk', note: 'Old ramparts at first light, breakfast at the watchtower', when: 'Half day' },
      { name: 'Lake crossing', note: 'By canopied boat to the island pavilion', when: 'At sunset' },
      { name: 'Stepwells and havelis', note: 'With an architectural historian', when: 'Full day' },
    ],
  },
  {
    id: 'local', title: 'Made by hand', lead: 'Time in the workshop, not the showroom.',
    body: 'The families who carve our screens and print our cloth work a short drive away. They have agreed to a few guests at a time. You will be given something to do.',
    image: 'printing', detail: 'carving',
    items: [
      { name: 'Block printing', note: 'Cut a motif, mix the dye, print a length', when: 'Three hours' },
      { name: 'Spice store', note: 'With the kitchen, then lunch', when: 'Late morning' },
      { name: 'Evening raga', note: 'A private recital in the mirror room', when: 'By arrangement' },
    ],
  },
  {
    id: 'celebrations', title: 'Private celebrations', lead: 'The courts, the lake steps, or the whole house.',
    body: 'Weddings, anniversaries and long birthday lunches. One person plans it with you from the first call to the last lamp, and we take only one celebration at a time.',
    image: 'jetty', detail: 'diyas',
    items: [
      { name: 'The Lantern Court', note: 'Seated dinner under open sky', when: 'Up to 80' },
      { name: 'The lake steps', note: 'Ceremony at the water', when: 'Up to 140' },
      { name: 'The whole house', note: 'Every room, for two nights or more', when: 'Exclusive use' },
    ],
  },
]

export type Category = 'Architecture' | 'Rooms' | 'Table' | 'Water' | 'Craft'
export const categories: Category[] = ['Architecture', 'Rooms', 'Table', 'Water', 'Craft']
export const gallery: { name: ImageName; category: Category; caption: string }[] = [
  { name: 'enfilade', category: 'Architecture', caption: 'The mirror passage' },
  { name: 'corridor', category: 'Architecture', caption: 'East colonnade' },
  { name: 'pool', category: 'Water', caption: 'The long pool' },
  { name: 'inlay', category: 'Craft', caption: 'Mirror inlay, upper gallery' },
  { name: 'salon', category: 'Rooms', caption: 'The salon at dusk' },
  { name: 'stair', category: 'Architecture', caption: 'Stair to the roof' },
  { name: 'dining-detail', category: 'Table', caption: 'Anjuman, before service' },
  { name: 'jharokha', category: 'Architecture', caption: 'Balconies on the street front' },
  { name: 'carving', category: 'Craft', caption: 'Cutting a printing block' },
  { name: 'bath', category: 'Water', caption: 'The bath house' },
  { name: 'bed-garden', category: 'Rooms', caption: 'Garden Pavilion' },
  { name: 'chai', category: 'Table', caption: 'Chai in clay' },
  { name: 'court', category: 'Architecture', caption: 'First court from the roof' },
  { name: 'blocks', category: 'Craft', caption: 'Blocks, washed and drying' },
  { name: 'water-pavilion', category: 'Water', caption: 'The island pavilion' },
  { name: 'library', category: 'Rooms', caption: 'Library, Royal Residence' },
  { name: 'garden', category: 'Architecture', caption: 'The lower garden' },
  { name: 'bar', category: 'Table', caption: 'The Indigo Bar' },
  { name: 'mirrorwork', category: 'Craft', caption: 'Ceiling, mirror room' },
  { name: 'pool-hall', category: 'Water', caption: 'The winter pool' },
  { name: 'dressing', category: 'Rooms', caption: 'Heritage Suite enfilade' },
  { name: 'lanterns', category: 'Architecture', caption: 'Lanterns, west loggia' },
  { name: 'anise', category: 'Table', caption: 'From the spice store' },
  { name: 'jetty', category: 'Water', caption: 'The lake steps' },
]

// x and y are positions on the plan drawing, in its 200 by 260 viewBox.
export const walk: { name: string; image: ImageName; text: string; next: string; x: number; y: number }[] = [
  { name: 'The gate', image: 'entrance', text: 'You arrive at blue hour. The doors are already open.', next: 'Cross the threshold', x: 100, y: 236 },
  { name: 'The first court', image: 'court', text: 'Four palms and a narrow channel of water, laid out to cool the air.', next: 'Follow the water', x: 100, y: 186 },
  { name: 'The colonnade', image: 'vault', text: 'Shade on the east side until noon. Your footsteps get quieter here.', next: 'Turn into the mirror passage', x: 156, y: 160 },
  { name: 'The mirror passage', image: 'enfilade', text: 'One lamp was enough to light this room. The walls did the rest.', next: 'Into the salon', x: 156, y: 112 },
  { name: 'The salon', image: 'salon', text: 'Tea is served from four. Nobody will ask for your room number.', next: 'Out to the pool', x: 100, y: 112 },
  { name: 'The long pool', image: 'pool', text: 'Thirty metres of dark stone, shaded by trees older than the house.', next: 'Down to the lake', x: 44, y: 112 },
  { name: 'The lake', image: 'water-pavilion', text: 'The garden ends at the water. The island pavilion is five minutes by boat.', next: 'Start again', x: 100, y: 34 },
]
