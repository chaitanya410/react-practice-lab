/**
 * fakeApi — an in-memory "backend" so every exercise works offline.
 *
 * Every function:
 *  - returns a Promise (just like fetch),
 *  - waits a realistic, configurable delay,
 *  - supports cancellation through an AbortController `signal`,
 *  - can fail on purpose so loading / error / retry states are easy to demo.
 */

/* --------------------------------- data --------------------------------- */

const TONES = ['violet', 'cyan', 'pink', 'green', 'amber', 'blue', 'rose', 'indigo']

export const users = [
  { id: 1, name: 'Aarav Sharma', username: 'aarav', email: 'aarav@example.dev', role: 'Frontend Engineer', city: 'Pune' },
  { id: 2, name: 'Diya Patel', username: 'diya', email: 'diya@example.dev', role: 'Product Designer', city: 'Ahmedabad' },
  { id: 3, name: 'Kabir Mehta', username: 'kabir', email: 'kabir@example.dev', role: 'Backend Engineer', city: 'Mumbai' },
  { id: 4, name: 'Ananya Iyer', username: 'ananya', email: 'ananya@example.dev', role: 'Engineering Manager', city: 'Bengaluru' },
  { id: 5, name: 'Rohan Gupta', username: 'rohan', email: 'rohan@example.dev', role: 'DevOps Engineer', city: 'Delhi' },
  { id: 6, name: 'Meera Nair', username: 'meera', email: 'meera@example.dev', role: 'QA Engineer', city: 'Kochi' },
  { id: 7, name: 'Vihaan Rao', username: 'vihaan', email: 'vihaan@example.dev', role: 'Mobile Engineer', city: 'Hyderabad' },
  { id: 8, name: 'Isha Kulkarni', username: 'isha', email: 'isha@example.dev', role: 'Data Engineer', city: 'Nagpur' },
].map((user, i) => ({ ...user, tone: TONES[i % TONES.length], initials: initials(user.name) }))

const PRODUCT_NAMES = [
  'Aurora Headphones', 'Nimbus Keyboard', 'Quartz Mouse', 'Halo Desk Lamp', 'Vertex Monitor',
  'Pulse Smartwatch', 'Echo Speaker', 'Drift Backpack', 'Zen Notebook', 'Orbit Charger',
  'Prism Webcam', 'Atlas Standing Desk', 'Comet USB Hub', 'Lumen Ring Light', 'Nova Earbuds',
  'Sierra Water Bottle', 'Fjord Hoodie', 'Cascade Mug', 'Ember Candle', 'Glacier Mouse Pad',
  'Summit Chair', 'Pixel Tablet Stand', 'Tidal Phone Case', 'Breeze Desk Fan', 'Polar Cooling Pad',
  'Mosaic Sticker Pack', 'Canyon Laptop Sleeve', 'Meadow Plant Pot', 'Solstice Sunglasses', 'Harbor Wallet',
  'Kinetic Fitness Band', 'Spectrum LED Strip', 'Vortex Blender', 'Cinder Coffee Grinder', 'Lagoon Bluetooth Tracker',
  'Rift VR Headset', 'Nebula Projector', 'Granite Power Bank', 'Willow Bookshelf', 'Zephyr Air Purifier',
  'Onyx Mechanical Pencil', 'Ridge Hiking Boots', 'Velvet Throw Pillow', 'Beacon Smart Bulb', 'Mirage Picture Frame',
  'Saffron Tea Set', 'Crystal Wine Glass', 'Delta Drone',
]
const CATEGORIES = ['Audio', 'Workspace', 'Wearables', 'Lifestyle', 'Home', 'Accessories']

export const products = PRODUCT_NAMES.map((name, i) => ({
  id: i + 1,
  name,
  category: CATEGORIES[i % CATEGORIES.length],
  price: 499 + ((i * 7919) % 9000),
  rating: Math.round((3.2 + ((i * 37) % 18) / 10) * 10) / 10,
  stock: (i * 13) % 40,
}))

const TOPICS = ['Hooks', 'Performance', 'Testing', 'Routing', 'State', 'Patterns', 'Accessibility', 'Tooling']
const TITLES = [
  'Why your effect runs twice',
  'Memoization is not free',
  'Keys are identity, not decoration',
  'Lifting state without the pain',
  'When to reach for useReducer',
  'Context is not a state manager',
  'Refs: the escape hatch',
  'Designing custom hooks',
  'Suspense for data, explained',
  'Transitions keep the UI responsive',
]

export const posts = Array.from({ length: 120 }, (_, i) => {
  const author = users[i % users.length]
  return {
    id: i + 1,
    title: `${TITLES[i % TITLES.length]} #${i + 1}`,
    body: `A short note about ${TOPICS[i % TOPICS.length].toLowerCase()} in React — written by ${author.name.split(' ')[0]}.`,
    tag: TOPICS[i % TOPICS.length],
    authorId: author.id,
    author: author.name,
    tone: author.tone,
    likes: (i * 17) % 230,
    readMinutes: 2 + (i % 9),
  }
})

/* ------------------------------- helpers -------------------------------- */

export function abortError() {
  return new DOMException('The request was aborted.', 'AbortError')
}

export function isAbortError(error) {
  return error?.name === 'AbortError'
}

/** Promise-based delay that rejects immediately when the signal aborts. */
export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError())
    const id = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(id)
        reject(abortError())
      },
      { once: true },
    )
  })
}

/** Generic fake request: resolves `data` after `delay` ms, fails with probability `failRate`. */
export async function fakeRequest(data, { delay = 700, failRate = 0, signal, errorMessage = 'Server error (500)' } = {}) {
  await sleep(delay, signal)
  if (Math.random() < failRate) throw new Error(errorMessage)
  return typeof structuredClone === 'function' ? structuredClone(data) : JSON.parse(JSON.stringify(data))
}

const randomBetween = (min, max) => Math.round(min + Math.random() * (max - min))

/* --------------------------------- API ---------------------------------- */

export const api = {
  getUsers({ signal, delay = 800, failRate = 0 } = {}) {
    return fakeRequest(users, { signal, delay, failRate })
  },

  /** Random latency on purpose — perfect for demonstrating race conditions. */
  async getUser(id, { signal, delay = randomBetween(300, 1600), failRate = 0 } = {}) {
    await sleep(delay, signal)
    if (Math.random() < failRate) throw new Error('Server error (500)')
    const user = users.find((u) => u.id === Number(id))
    if (!user) throw new Error(`User #${id} not found (404)`)
    return { ...user, fetchedIn: delay }
  },

  async getPostsByUser(userId, { signal, delay = 700 } = {}) {
    await sleep(delay, signal)
    return posts.filter((p) => p.authorId === Number(userId)).slice(0, 4)
  },

  async searchProducts(query = '', { signal, delay = 550 } = {}) {
    await sleep(delay, signal)
    const q = query.trim().toLowerCase()
    if (!q) return products.slice(0, 8)
    return products.filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
  },

  /** Page-based pagination: { items, page, totalPages, total, hasMore } */
  async getPosts({ page = 1, limit = 10, signal, delay = 650 } = {}) {
    await sleep(delay, signal)
    const start = (page - 1) * limit
    const items = posts.slice(start, start + limit)
    const totalPages = Math.ceil(posts.length / limit)
    return { items, page, limit, total: posts.length, totalPages, hasMore: page < totalPages }
  },

  /** Rejects for names that are "taken" — handy for form-action demos. */
  async updateProfile({ name }, { signal, delay = 1100 } = {}) {
    await sleep(delay, signal)
    const clean = String(name ?? '').trim()
    if (clean.length < 3) throw new Error('Name must be at least 3 characters.')
    if (['admin', 'root', 'react'].includes(clean.toLowerCase())) throw new Error(`“${clean}” is already taken.`)
    return { name: clean, updatedAt: new Date().toLocaleTimeString() }
  },

  /** Fails whenever the text contains the word "fail" — lets you trigger a rollback on purpose. */
  async sendMessage(text, { signal, delay = 1200 } = {}) {
    await sleep(delay, signal)
    if (/fail/i.test(text)) throw new Error('Message could not be delivered.')
    return { id: crypto.randomUUID(), text, sentAt: new Date().toLocaleTimeString() }
  },

  async toggleLike(postId, liked, { signal, delay = 900, failRate = 0.25 } = {}) {
    await sleep(delay, signal)
    if (Math.random() < failRate) throw new Error('Network hiccup — like was not saved.')
    return { postId, liked }
  },

  async subscribe(email, { signal, delay = 1000 } = {}) {
    await sleep(delay, signal)
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Please enter a valid email address.')
    if (email.toLowerCase().startsWith('taken')) throw new Error('This email is already subscribed.')
    return { email, subscribedAt: new Date().toLocaleTimeString() }
  },
}

function initials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}
