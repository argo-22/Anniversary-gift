/* ==========================================================================
   content.js — ALL personal text, answers, file paths and coordinates.
   The engine (game.js) contains none of it. To make the real version:
   edit this file and drop media into assets/. Nothing else needs to change.

   Everything marked [PLACEHOLDER] must be replaced before sending the link.
   ========================================================================== */
window.CONTENT = {

  // true  -> shows a "prototype" ribbon and prints missing file paths on screen.
  // false -> the real thing. Set this to false when all material is in.
  placeholderMode: true,

  title: 'Closing the Distance',

  intro: {
    eyebrow: 'For Sun',
    lines: [
      '[PLACEHOLDER] A line or two that sets it up. Five small puzzles, five small things I made for you.',
      '[PLACEHOLDER] No timers, nothing to lose. Take your time.'
    ],
    button: 'Begin'
  },

  // Header map. Each finished level moves both pins toward the destination.
  map: {
    you:  { label: 'Tualatin', lat: 45.38, lon: -122.76 },
    her:  { label: '[Her city]', lat: 28.61, lon: 77.21 },   // [PLACEHOLDER] currently New Delhi
    dest: { label: 'Japan', lat: 35.68, lon: 139.69 },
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
      photo: 'assets/photo.jpg',             // [PLACEHOLDER] aspect ratio is read from the file itself
      hints: [
        '[PLACEHOLDER hint] Start with the corners, then the edges.',
        '[PLACEHOLDER hint] Look for the sky along the top row.'
      ],
      reward: {
        kind: 'photo',
        heading: 'There we are',
        caption: '[PLACEHOLDER] Where and when this photo was taken.',
        note: '[PLACEHOLDER] One line about that day.'
      }
    },

    /* ---------------------------------------------------------------- 2 */
    {
      type: 'order',
      title: 'First things first',
      prompt: 'Put these in the order they happened, earliest at the top. Press Check to lock the ones you have right.',
      items: [                               // TRUE order, earliest first
        { text: '[PLACEHOLDER] Milestone one',   date: 'Jan 2000' },
        { text: '[PLACEHOLDER] Milestone two',   date: 'Feb 2001' },
        { text: '[PLACEHOLDER] Milestone three', date: 'Mar 2002' },
        { text: '[PLACEHOLDER] Milestone four',  date: 'Apr 2003' },
        { text: '[PLACEHOLDER] Milestone five',  date: 'May 2004' }
      ],
      hints: [
        '[PLACEHOLDER hint] A nudge about which one came first.'
      ],
      reward: {
        kind: 'letter',
        heading: 'A letter for you',
        envelope: 'Tap to open',
        greeting: 'Sun,',
        paragraphs: [
          '[PLACEHOLDER] First paragraph of the letter.',
          '[PLACEHOLDER] Second paragraph of the letter.',
          '[PLACEHOLDER] Third paragraph of the letter.'
        ],
        signoff: 'Yours,',
        signature: 'Archit'
      }
    },

    /* ---------------------------------------------------------------- 3 */
    {
      type: 'code',
      title: 'Only we know',
      prompt: '[PLACEHOLDER clue] A date only the two of us would know. (Prototype code: 01 / 02 / 03)',
      code: '010203',                        // [PLACEHOLDER] digits only
      groups: [                              // sizes must add up to code length
        { label: 'Day',   size: 2 },
        { label: 'Month', size: 2 },
        { label: 'Year',  size: 2 }
      ],
      button: 'Try the lock',
      hints: [
        '[PLACEHOLDER hint] A gentle nudge.',
        '[PLACEHOLDER hint] A stronger nudge.',
        '[PLACEHOLDER hint] Practically the answer.'
      ],
      reward: {
        kind: 'audio',
        heading: 'Press play',
        file: 'assets/voice-note.m4a',       // [PLACEHOLDER]
        note: '[PLACEHOLDER] A line to go with the voice note. Headphones, maybe.',
        missing: 'The voice note is on its way. I will say it to you myself.'
      }
    },

    /* ---------------------------------------------------------------- 4 */
    {
      type: 'memory',
      title: 'Match the moment',
      prompt: 'Each photo has a caption somewhere. Find the pairs. No timer.',
      pairs: [                               // [PLACEHOLDER] six memories
        { photo: 'assets/memory-1.jpg', fallback: '☕', caption: '[PLACEHOLDER] The coffee one' },
        { photo: 'assets/memory-2.jpg', fallback: '🌧️', caption: '[PLACEHOLDER] The rain one' },
        { photo: 'assets/memory-3.jpg', fallback: '🎬', caption: '[PLACEHOLDER] The film one' },
        { photo: 'assets/memory-4.jpg', fallback: '🏔️', caption: '[PLACEHOLDER] The mountain one' },
        { photo: 'assets/memory-5.jpg', fallback: '🍜', caption: '[PLACEHOLDER] The noodle one' },
        { photo: 'assets/memory-6.jpg', fallback: '🚆', caption: '[PLACEHOLDER] The train one' }
      ],
      hints: [
        '[PLACEHOLDER hint] Captions are the cards with words on them. Flip one photo and one caption.'
      ],
      reward: {
        kind: 'video',
        heading: 'One more thing',
        file: 'assets/video.mp4',            // [PLACEHOLDER]
        poster: '',                          // optional still image
        note: '[PLACEHOLDER] A line to go with the video.',
        missing: 'The video is not ready yet. You will get it from me directly.'
      }
    },

    /* ---------------------------------------------------------------- 5 */
    {
      type: 'words',
      title: 'Say it properly',
      prompt: 'Tap the words to build the sentence. Tap a word in the sentence to take it back.',
      sentence: '[PLACEHOLDER] this is the sentence she puts back together',
      hints: [
        '[PLACEHOLDER hint] It starts with the word in brackets.'
      ],
      reward: {
        kind: 'postcard',
        heading: 'This came for you',
        // Front of the card, before she turns it over
        frontTitle: 'A postcard from the future',
        frontHint: 'Tap to turn it over',
        frontEmoji: '✉️',
        // Back of the card
        postmark: 'SOMEDAY SOON',
        stamp: '🌸',
        to: 'To: Sana Nagar',
        from: 'From: the two of us, a little later',
        place: 'Japan',
        lines: [
          '[PLACEHOLDER] Wish you were here. You will be.',
          '[PLACEHOLDER] No dates yet, no tickets yet. Just a promise that this is where we go next, and that we plan it together.'
        ],
        // Wish list she fills in
        wishTitle: 'So, what do we do first?',
        wishPrompt: 'Pick everything you want. This is the first draft of our plan.',
        wishes: [                            // [PLACEHOLDER] make these specific to her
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
        shareButton: 'Send my picks to Archit',
        shareIntro: 'Japan. Here is what I want us to do:',
        shareEmpty: 'Japan. Surprise me.',
        copied: 'Copied. Paste it to me on WhatsApp.',
        closing: '[PLACEHOLDER] Happy anniversary. Call me.'
      }
    }
  ]
};
