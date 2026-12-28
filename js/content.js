// Every word on the site. Text in [square brackets] is a blank and shows up highlighted.

export const content = {
  site: {
    signName: '[Nickname]', // TODO: nickname on the neon sign
  },

  // Things Spinel, the robot, says out loud
  robot: {
    name: 'Spinel',
    hello: 'Hi there! Scroll down and come on up.',
    roof: 'Best view in the whole tower.',
    about: 'Make yourself at home.',
    favourites: 'Try the record player. Go on.',
    workshop: 'Don’t touch the wet paint.',
    now: 'This desk is tidier than usual.',
    lobby: 'That’s the whole tower. See you soon!',
    petted: ['Oh! Hello.', 'That tickles my antenna.', 'Again, please.'],
    sleepy: 'Five more minutes…',
    noRecord: 'No record on here yet. I’ll hum instead.',
    paint: ['I did say wet paint.', 'Now it has your name on it. Sort of.', 'Fine. It’s modern art.'],
    bell: 'You rang?',
    stars: ['I can see your house from here.', 'Third star on the left is mine.'],
    emptyBox: 'That box is still empty.',
    basement: 'Oh. You weren’t supposed to find this.',
    crystal: 'These are spinels. I’m named after them.',
  },

  arrive: {
    title: 'Hi, I’m Spinel.',
    text: 'This tower is my place. Come on in, I’ll be waiting for you on every floor.',
  },

  roof: {
    title: 'Roof terrace',
    name: '[NICKNAME]', // TODO: nickname
    bio: '[ONE LINE ABOUT ME]', // TODO: one short sentence
  },

  about: {
    title: 'Living room',
    text: '[A FEW SENTENCES ABOUT ME]', // TODO: two to four sentences
    facts: [
      '[FACT 1]', // TODO
      '[FACT 2]', // TODO
      '[FACT 3]', // TODO
    ],
    pictures: ['', '', ''], // optional photos above the sofa: 'assets/images/photo.jpg'
  },

  favourites: {
    title: 'Record room',
    record: {
      song: '[RECORD PLAYER SONG]', // TODO: song title
      artist: '[ARTIST]', // TODO
      file: '', // TODO: 'assets/music/song.mp3'
    },
    // One case each, any number of them. `image` is the cover, like 'assets/images/cover.jpg'. Without one, a cover is drawn.
    music: [ // square pictures fit best
      { title: '[ARTIST OR ALBUM 1]', image: '' }, // TODO
      { title: '[ARTIST OR ALBUM 2]', image: '' }, // TODO
      { title: '[ARTIST OR ALBUM 3]', image: '' }, // TODO
    ],
    games: [ // upright pictures, 3:4
      { title: '[GAME 1]', image: '' }, // TODO
      { title: '[GAME 2]', image: '' }, // TODO
      { title: '[GAME 3]', image: '' }, // TODO
    ],
    anime: [ // upright pictures, 5:7
      { title: '[ANIME 1]', image: '' }, // TODO
      { title: '[ANIME 2]', image: '' }, // TODO
      { title: '[ANIME 3]', image: '' }, // TODO
    ],
  },

  workshop: {
    title: 'Workshop',
    text: 'Things I’ve built, broken and occasionally finished.',
    projects: [
      // `link` may stay empty
      { name: '[PROJECT 1]', text: '[WHAT IT IS]', link: '' }, // TODO
      { name: '[PROJECT 2]', text: '[WHAT IT IS]', link: '' }, // TODO
      { name: '[PROJECT 3]', text: '[WHAT IT IS]', link: '' }, // TODO
    ],
  },

  now: {
    title: 'Study',
    items: [
      { label: 'Playing', text: '[CURRENT GAME]' }, // TODO
      { label: 'Learning', text: '[WHAT I’M LEARNING]' }, // TODO
      { label: 'Obsessed with', text: '[CURRENT OBSESSION]' }, // TODO
    ],
  },

  lobby: {
    title: 'Lobby',
    text: 'Thanks for visiting. You can find me here:',
    links: [
      { name: '[LINK 1]', url: '' }, // TODO: { name: 'GitHub', url: 'https://…' }
      { name: '[LINK 2]', url: '' }, // TODO
      { name: '[LINK 3]', url: '' }, // TODO
      { name: '[LINK 4]', url: '' }, // TODO
    ],
  },

  // The hidden floor
  basement: {
    title: 'Basement',
    text: '[SECRET MESSAGE]', // TODO: something only curious visitors get to read
  },
};
