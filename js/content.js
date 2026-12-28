// Every word on the site. Text in [square brackets] is a blank and shows up highlighted.

export const content = {
  site: {
    signName: 'Spinels Abode',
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
    crystal: 'These are spinels. I’m named after them. I love them lots.',
  },

  arrive: {
    title: 'Hi, I’m Spinel.',
    text: 'This tower is my place. Come on in, I’ll be waiting for you on every floor.',
  },

  roof: {
    title: 'Roof terrace',
    name: 'Spinel',
    bio: 'Curious tech-enthusiast.',
  },

  about: {
    title: 'Living room',
    text: 'I study to become an application developer. I am a big fan of open-source projects. I am a big fan of anime and japanese/chinese games.',
    facts: [
      'I am Swiss,',
      'I am still in school, studying Computer Science,',
      'I love Rust and want Python to rot in hell <3',
    ],
    pictures: ['assets/images/a2.jpg', 'assets/images/mizook.jpg', 'assets/images/teto.webp'],
  },

  favourites: {
    title: 'Record room',
    record: {
      song: 'DᐳEᐳAᐳTᐳHᐳMᐳEᐳTᐳAᐳL',
      artist: 'Panchiko',
      file: 'assets/music/Deathmetal.m4a',
    },
    // One case each, any number of them. `image` is the cover, like 'assets/images/cover.jpg'. Without one, a cover is drawn.
    music: [ // square pictures fit best
      { title: 'What even is b@#$%core? - hkmori', image: 'assets/images/insearchofalifeworthliving.webp' }, // TODO
      { title: 'AiAiA - Ado', image: 'assets/images/AiAiA.webp' }, // TODO
      { title: 'One Last You - Jen Bird (Xenoblade Chronicles 2 Soundtrack)', image: 'assets/images/xc2soundtrack.jpg' }, // TODO
    ],
    games: [ // upright pictures, 3:4
      { title: 'NieR:Automata', image: 'assets/images/nierautomata.webp' }, // TODO
      { title: 'Xenoblade Chronicles 2', image: 'assets/images/xenobladechronicles2.webp' }, // TODO
      { title: 'Doki Doki Literature Club', image: 'assets/images/ddlc.jpg' }, // TODO
    ],
    anime: [ // upright pictures, 5:7
      { title: 'Cyberpunk Edgerunners', image: 'assets/images/cyberpunkedgerunners.jpg' }, // TODO
      { title: 'Neon Genesis Evangelion: The End of Evangelion', image: 'assets/images/ngeteoe.jpg' }, // TODO
      { title: 'Serial Experiments Lain', image: 'assets/images/serialexperimentslain.jpg' }, // TODO
    ],
  },

  workshop: {
    title: 'Workshop',
    text: 'Things I’ve built, broken and occasionally finished.',
    projects: [
      // `link` may stay empty
      { name: 'Media-Flyout', text: 'Rust-written flyout for all kinds of media', link: 'https://github.com/Spinelpersonal/media-flyout' },
      { name: 'jump n run', text: 'jump n run game written in GML (Game Maker Language)', link: '' },
      { name: 'Claude Code chat', text: 'Headless claude cli that responds via audio output using local tts', link: '' },
    ],
  },

  now: {
    title: 'Study',
    items: [
      { label: 'Playing', text: 'Nier:Replicant ver.1.22474487139... & Hypixel Skyblock' },
      { label: 'Learning', text: 'C# and Rust' },
      { label: 'Obsessed with', text: 'grinding for a Hypermaxed Hyperion' },
    ],
  },

  lobby: {
    title: 'Lobby',
    text: 'Thanks for visiting. You can find me here:',
    links: [
      { name: 'GitHub', url: 'https://github.com/Spinelpersonal' },
      { name: 'Discord: spinatine', url: 'https://discord.com/users/1513585702162403532' },
      { name: 'Skycrypt (Skyblock account)', url: 'https://sky.shiiyu.moe/stats/Spinelplaiz/Watermelon' },
      { name: 'Backloggd', url: 'https://backloggd.com/u/Spinelplaiz/' }, // TODO
    ],
  },

  // The hidden floor
  basement: {
    title: 'Basement',
    text: 'Meow meow meow meow meow meow',
  },
};
