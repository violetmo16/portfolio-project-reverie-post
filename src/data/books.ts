export interface PastPick {
  id: string;
  month: string;
  monthKey: string; // YYYY-MM
  title: string;
  author: string;
  genres: string;
  genre: 'sf' | 'epic' | 'science-fantasy' | 'mystery';
  img: string;
}

export const CURRENT_PICK = {
  title: 'The Wolves of War',
  author: 'John Gwynne',
  coverAuthor: 'JOHN GWYNNE',
  coverTitle: ['THE WOLVES', 'OF WAR'],
  cover: '/assets/book-cover-the-wolves-of-war.webp',
  genres: 'Epic fantasy - Slavic folklore - Family and loyalty',
  blurb:
    'As war tears through their homeland, Ivan fights to protect his daughter Halia. But her dreams of wolves and forest fae hint at a power of her own, drawing them into a struggle shaped by ancient magic and rival rulers.',
  published: 'Published November 3, 2026 - The beginning of a new epic',
};

export const NEXT_PICK = {
  title: 'The Iron Garden Sutra',
  author: 'A. D. Sui',
  coverAuthor: 'A. D. SUI',
  coverTitle: ['THE IRON', 'GARDEN SUTRA'],
  cover: '/assets/book-cover-the-iron-garden-sutra.webp',
  genres: 'Sci-fi mystery - Philosophical horror',
  blurb:
    'A death monk joins researchers aboard a lost spaceship overgrown with vegetation. Something inside has survived, and their arrival has disturbed it.',
};

export const PAST_PICKS: PastPick[] = [
  {
    id: 'scion', month: 'November 2026', monthKey: '2026-11', title: 'Scion', author: 'James Islington',
    genres: 'Science fiction - Cyberpunk', genre: 'sf', img: '/assets/past-pick-scion.webp',
  },
  {
    id: 'isako', month: 'October 2026', monthKey: '2026-10', title: 'The Last Contract of Isako', author: 'Fonda Lee',
    genres: 'Science fiction - Corporate intrigue', genre: 'sf', img: '/assets/past-pick-the-last-contract-of-isako.webp',
  },
  {
    id: 'leaves', month: 'September 2026', monthKey: '2026-09', title: 'The Book of Fallen Leaves', author: 'A. S. Tamaki',
    genres: 'Epic fantasy - Political intrigue', genre: 'epic', img: '/assets/past-pick-the-book-of-fallen-leaves.webp',
  },
];

export const GENRES = [
  { id: 'epic', title: 'Epic & political fantasy', text: 'Ancient powers, complicated alliances and kingdoms on the brink of change.', img: '/assets/genre-epic-and-political-fantasy.webp' },
  { id: 'sf', title: 'Science fiction', text: 'Strange futures, faraway civilizations and discoveries that change everything.', img: '/assets/genre-science-fiction.webp' },
  { id: 'science-fantasy', title: 'Science fantasy', text: 'Where impossible technology meets equally impossible magic.', img: '/assets/genre-science-fantasy.webp' },
  { id: 'mystery', title: 'Fantasy mysteries & more', text: 'Secret histories, clever heists and quieter wonders. Not every adventure needs to save the world.', img: '/assets/genre-fantasy-mysteries.webp' },
] as const;

export const SCHEDULE = [
  { key: '2027-01', month: 'January 2027', reveal: 'December 1', skipBy: 'December 30, 2026', charge: 'January 1, 2027' },
  { key: '2027-02', month: 'February 2027', reveal: 'January 1', skipBy: 'January 30, 2027', charge: 'February 1, 2027' },
  { key: '2027-03', month: 'March 2027', reveal: 'February 1', skipBy: 'February 27, 2027', charge: 'March 1, 2027' },
];
