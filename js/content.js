/* ==========================================================================
   content.js — ALL personal text, answers, file paths and coordinates.
   The engine (game.js) contains none of it. To change anything she sees,
   edit this file and drop media into assets/. Nothing else needs to change.
   ========================================================================== */
window.CONTENT = {

  // true -> shows a "prototype" ribbon and prints missing file paths on screen (for testing only).
  placeholderMode: false,

  title: 'Closing the Distance',

  intro: {
    eyebrow: 'For Sun',
    lines: [
      'Five small puzzles, five small things I made for you.'
    ],
    button: 'Begin'
  },

  // Header map. Each finished level moves both pins toward the destination.
  map: {
    // City-centre coordinates. Distances are measured on the WGS-84 ellipsoid:
    // Portland to Tokyo 7,816 km, Mumbai to Tokyo 6,730 km, Portland to Mumbai 12,682 km.
    you:  { label: 'Portland', lat: 45.5152, lon: -122.6784 },
    her:  { label: 'Mumbai',   lat: 19.0760, lon: 72.8777 },
    dest: { label: 'Japan',    lat: 35.6762, lon: 139.6503 },   // central Tokyo
    unit: 'km apart',
    together: 'Same place, at last.'
  },

  levels: [

    /* ---------------------------------------------------------------- 1 */
    {
      type: 'puzzle',
      title: 'Piece us together',
      prompt: 'Drag a tile and drop it on another to swap them. Tiles glow green and lock when they are home.',
      grid: 4,                               // 4 x 4
      photo: 'assets/photo.jpg',             // aspect ratio is read from the file itself
      hints: [
        'Find the blue dress first. It runs right down the middle.',
        'The night sky and the railing go along the top. The marble floor is at the bottom.'
      ],
      reward: {
        kind: 'photo',
        heading: 'There you are',
        caption: 'My APJ Takiya Kalam Sun in her element <3',
        note: '7 September 2024'
      }
    },

    /* ---------------------------------------------------------------- 2 */
    {
      type: 'order',
      title: 'First things first',
      prompt: 'Tap the moments in the order they happened, earliest first. Tap one on the timeline to put it back.',
      items: [                               // TRUE order, earliest first. Dates show as each one locks.
        { photo: 'assets/moment-k.jpg', date: '28 Aug 2023' },
        { photo: 'assets/moment-r.jpg', date: '25 Jul 2024' },
        { photo: 'assets/moment-b.jpg', date: '6 Sep 2024' },
        { photo: 'assets/moment-w.jpg', date: '15 Mar 2025' },
        { photo: 'assets/moment-p.jpg', date: '30 Aug 2025' }
      ],
      hints: [
        'One of these is from 2023, two from 2024 and two from 2025.',
        'The showroom came first.'
      ],
      reward: {
        kind: 'letter',
        heading: 'A letter for you',
        envelope: 'Tap to open',
        greeting: 'Happy First Anniversary, my Baby Sun,',
        paragraphs: [
          'This officially marks the end of the first chapter of our book. How do you feel about it? Honestly speaking, I still feel the same (cliché). There is no doubt that our collective growth has been hampered due to our situation. But I think we have grown in different ways that not a lot of people get to experience.',
          'Now that I look back on the past year, we did some pretty cool shit together. We had the most legendary wedding of all time. Koh Samui was nothing short of a core memory. I think in that moment, we reached a singularity point where our DNAs couldn’t have matched more.',
          'We got the opportunity to live a life in an alien country. This baby Sun, I genuinely feel, was a game changer. It taught us how to coexist when there is no escape, no noise. We learnt how to support each other without a fallback option. We taught each other new things. We understood the value of fitness while doing everything else in parallel, without excuses. We observed what kind of parents we would like to be instead of “what a kid should be doing”.',
          'This past year, baby, I think, has only broadened our consciousness and has given us the confidence to think bigger. I do not doubt that if we are together, we can even thrive on a deserted island. I think it was a pretty cool introductory chapter to our book, and I cannot wait to write the next one with you. I love you, my baby girl Sun.'
        ],
        signoff: 'Yours,',
        signature: 'Arch'
      }
    },

    /* ---------------------------------------------------------------- 3 */
    {
      type: 'code',
      title: 'Only we know',
      prompt: 'When was the first time we rode an e‑bike together?',
      code: '280626',                        // 28 / 06 / 26, digits only
      groups: [                              // sizes must add up to code length
        { label: 'Day',   size: 2 },
        { label: 'Month', size: 2 },
        { label: 'Year',  size: 2 }
      ],
      button: 'Try the lock',
      hints: [
        'It was on a trip.'
      ],
      reward: {
        kind: 'audio',
        heading: 'Press play',
        file: 'assets/voice-note.m4a',
        note: 'Wear your AirPods.',
        missing: 'The voice note is on its way. I will say it to you myself.'
      }
    },

    /* ---------------------------------------------------------------- 4 */
    {
      type: 'memory',
      title: 'Match the moment',
      prompt: 'Every Sun belongs to a city. Flip a Sun and a city to find the pairs. No timer.',
      cityBack: '✈',                    // what the city cards show before they are flipped
      pairs: [
        { label: 'Foodie Sun',  city: 'Chicago',  photo: 'assets/sun-foodie.jpg' },
        { label: 'Hiker Sun',   city: 'Seattle',  photo: 'assets/sun-hiker.jpg' },
        { label: 'Gyani Sun',   city: 'LA',       photo: 'assets/sun-gyani.jpg' },
        { label: 'Stylish Sun', city: 'Bangkok',  photo: 'assets/sun-stylish.jpg' },
        { label: 'Weird Sun',   city: 'Kolkata',  photo: 'assets/sun-weird.jpg' },
        { label: 'Dead Sun',    city: 'Portland', photo: 'assets/sun-dead.jpg' }
      ],
      hints: [
        'The cards with a plane on them are cities. Flip one of those, then the Sun who belongs there.'
      ],
      reward: {
        kind: 'video',
        heading: 'One more thing',
        file: 'assets/video.mp4',            // 720p, ~19 MB, 2 min
        poster: '',                          // optional still image
        note: '',                            // optional line under the video
        missing: 'The video is not ready yet. You will get it from me directly.'
      }
    },

    /* ---------------------------------------------------------------- 5 */
    {
      type: 'words',
      title: 'In your words',
      prompt: 'Something you often say to me. Tap the words to put it back together. Tap a word in the sentence to take it back.',
      sentence: 'No Arch, not Uniqlo, can you please wear something decent when you are with me!',
      hints: [
        'You were talking about my clothes.',
        'It starts with “No Arch,”'
      ],
      reward: {
        kind: 'postcard',
        heading: 'This came for you',
        // Front of the card, before she turns it over
        frontTitle: 'A postcard from the future',
        frontHint: 'Tap to turn it over',
        frontEmoji: '✉️',
        // Back of the card
        postmark: 'COMING SOON',
        stamp: '🌸',
        to: 'To: Sana Nagar',
        place: 'Japan',
        lines: [
          'Baby girl Sun, I cannot wait to plan this with you and explore Japan together.'
        ],
        // Wish list she fills in
        wishTitle: 'So, what do we do first?',
        wishPrompt: 'Pick everything you want. This is the first draft of our plan.',
        wishes: [
          '🌸 Cherry blossoms',
          '🍁 Autumn in Kyoto',
          '🍜 Ramen at midnight',
          '♨️ An onsen town',
          '🚄 Bullet train window seat',
          '⛩️ Fushimi Inari at sunrise',
          '🗻 Mount Fuji',
          '🍣 Sushi breakfast',
          '🦌 The deer in Nara',
          '🛍️ Getting lost in Tokyo'
        ],
        shareButton: 'Send my picks to Arch',
        shareIntro: 'Japan. Here is what I want us to do:',
        shareEmpty: 'Japan. Surprise me.',
        copied: 'Copied. Paste it to me on WhatsApp.',
        closing: 'Happy Anniversary Sun, Call me.'
      }
    }
  ]
};
