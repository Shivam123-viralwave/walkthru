// Marketing copy for Walkthru. All sample videos on the site are real renders from Walkthru's own engine.
export const SAMPLES = [
  { id: 'lake-villa', template: 'Classic', title: 'Lake-view villa with garden', meta: '₹2.4 Cr · Lonavala', music: 'Calm morning' },
  { id: 'city-luxe', template: 'Luxury', title: 'Penthouse with skyline views', meta: '₹4.75 Cr · Worli, Mumbai', music: 'Evening luxe' },
  { id: 'starter-flat', template: 'Fast cut', title: 'Bright 2 BHK near metro', meta: '₹68 L · Hinjewadi, Pune', music: 'Bright & upbeat' },
] as const

export const STEPS = [
  { n: '01', title: 'Drop in your listing photos', text: 'Use the photos you already took — 3 to 25 of them, straight from your phone or your photographer. Drag to reorder and name each room.' },
  { n: '02', title: 'Add the details buyers ask about', text: 'Price, location, bedrooms, bathrooms and area. They appear on the opening shot, so the first two seconds answer the first three questions.' },
  { n: '03', title: 'Pick a style and a soundtrack', text: 'Classic, Luxury or Fast cut. Each sets the pace, camera moves, transitions and type. Use our music or upload your own.' },
  { n: '04', title: 'Send it on WhatsApp', text: 'Get an MP4 that plays inside WhatsApp, plus a share page with a “Chat on WhatsApp” button that opens a chat with you.' },
]

export const FEATURES = [
  { icon: 'Move3d', title: 'Camera moves on every photo', text: 'Slow push-ins, pans and pull-outs, eased so stills feel filmed. Shots never repeat the same move back to back.' },
  { icon: 'BadgeIndianRupee', title: 'Price and specs up front', text: 'The opening shot carries the price tag, title, area and bed/bath count in your brand colour.' },
  { icon: 'Tags', title: 'Room captions', text: 'Label each shot — “Open kitchen”, “Main bedroom” — so buyers know what they are looking at without sound.' },
  { icon: 'IdCard', title: 'Your brand on every video', text: 'Logo, agent name, brokerage and WhatsApp number on every shot and on the closing card. Set it once.' },
  { icon: 'Music', title: 'Music that fits', text: 'Three built-in tracks made for property tours, or upload your own MP3. Fades in and out on its own.' },
  { icon: 'RectangleVertical', title: 'Vertical, square and wide', text: '9:16 for Status and Reels, 1:1 for feed posts, 16:9 for YouTube and property portals — from one listing.' },
  { icon: 'Sparkles', title: 'Listing caption, written for you', text: 'Get a WhatsApp-ready caption with hashtags written from your listing details. Edit it before you send.' },
  { icon: 'Eye', title: 'See who watched', text: 'Each video gets a share page that counts views and taps on “Chat on WhatsApp”, so you know which listing gets attention.' },
]

export const AUDIENCES = {
  agents: {
    label: 'Agents & brokers', short: 'Agents',
    hero: 'Send buyers a video, not 30 photos.',
    sub: 'A short tour with the price, the rooms and your number gets watched and forwarded. A photo dump gets scrolled past.',
    points: [
      ['A video for every listing', 'Make one in minutes from your existing photos, even for rentals and resale flats you would never book a shoot for.'],
      ['Built for WhatsApp', 'MP4 files sized to send in a chat, and a share link with a button that opens a WhatsApp chat with you.'],
      ['Your name stays on it', 'When buyers forward the video to family, your logo and number travel with it.'],
    ],
    sample: 'starter-flat',
  },
  photographers: {
    label: 'Property photographers', short: 'Photographers',
    hero: 'Deliver a video with every shoot.',
    sub: 'Turn the photos you already edited into a branded tour for your client. Offer it as an add-on without filming a frame.',
    points: [
      ['No extra time on site', 'Use the same stills you deliver. Walkthru adds the motion, titles and music.'],
      ['Your client’s brand, not yours', 'Set the agent’s logo, colour and number for each job so the video is ready to post.'],
      ['Every format in one go', 'Vertical for Reels, square for feed and wide for portals from one set of photos.'],
    ],
    sample: 'lake-villa',
  },
  agencies: {
    label: 'Agencies & builders', short: 'Agencies',
    hero: 'One look across every listing.',
    sub: 'Give every agent on the team the same templates, colours and closing card, so each video looks like your brand.',
    points: [
      ['Consistent branding', 'One brand kit with your logo and colours applied to every render.'],
      ['Launch projects faster', 'Make walkthroughs for each unit type from the show-flat photos on launch day.'],
      ['Know what gets watched', 'View counts and WhatsApp taps per video show which projects pull interest.'],
    ],
    sample: 'city-luxe',
  },
} as const
export type AudienceKey = keyof typeof AUDIENCES

export const COMPARE = {
  rows: [
    ['Cost per listing', 'A videographer booking for each property', 'Included in your plan, from ₹100 a video'],
    ['Turnaround', 'Days, after shooting and editing', 'Minutes, from photos you already have'],
    ['Scheduling', 'Owner, agent and crew on site together', 'Nothing to schedule'],
    ['Changes', 'Another round with the editor', 'Change the text or order and render again'],
    ['Formats', 'Usually one cut', 'Vertical, square and wide'],
  ],
}

export const PLANS = [
  { id: 'free', name: 'Free', monthly: 0, yearly: 0, videos: '3 videos to start', note: 'Small “Made with Walkthru” mark', features: ['All three styles', 'Vertical, square and wide', 'Share page with WhatsApp button', 'Built-in music'] },
  { id: 'starter', name: 'Starter', monthly: 1499, yearly: 1199, videos: '15 videos a month', note: 'For individual agents', features: ['No Walkthru mark', 'Your logo and colours', 'Upload your own music', 'AI listing captions'] },
  { id: 'pro', name: 'Pro', monthly: 3499, yearly: 2799, videos: '50 videos a month', note: 'For busy agents and photographers', popular: true, features: ['Everything in Starter', 'Up to 25 photos per video', 'Priority rendering', 'View and WhatsApp-tap counts'] },
  { id: 'agency', name: 'Agency', monthly: null, yearly: null, videos: 'Custom volume', note: 'For teams, agencies and builders', features: ['Shared brand kit', 'Team seats', 'Bulk renders for projects', 'Invoice billing'] },
] as const

export const FAQ = [
  { q: 'What photos work best?', a: 'Bright, level photos in landscape or portrait, at least 600 px on the short side. Phone photos are fine. Put the best exterior or living-room shot first: it becomes the opening shot with your price and title.' },
  { q: 'Will the video play inside WhatsApp?', a: 'Yes. Videos are H.264 MP4 with AAC sound and are kept under 16 MB, which WhatsApp sends as a playable video in the chat rather than a document.' },
  { q: 'How do I send the video to a client on WhatsApp?', a: 'On your phone, tap “Send on WhatsApp” and pick the chat: the video file goes straight in. On a computer, download the MP4 and attach it in WhatsApp Web, or send the share link, which opens a page with the video and a button to chat with you.' },
  { q: 'How long does a video take?', a: 'Usually under a minute for a 6-photo vertical video. You can leave the page; the video keeps rendering and appears in My videos.' },
  { q: 'Can I change the video after it’s made?', a: 'Yes. Change the photos, order, captions, price or style and render again. Each render uses one video credit.' },
  { q: 'What happens if a render fails?', a: 'The credit goes straight back to your balance and you can try again.' },
  { q: 'Can I use my own music?', a: 'Yes, upload an MP3, M4A, AAC or WAV. Only use music you have the rights to. The built-in tracks are made for Walkthru and free to use in your videos.' },
  { q: 'Do you add a watermark?', a: 'Free videos carry a small “Made with Walkthru” mark in the corner. Paid plans have no Walkthru mark — only your own branding.' },
]
