import type { Action } from '../api'

const pictures = {
  feed: <>
    <path d="M9 26v6c0 4 6 7 14 7s14-3 14-7v-6" fill="#bd6571" stroke="#753e50" strokeWidth="1.5" />
    <path d="M23 37c-9 0-15-3-15-8 0-4 3-8 7-10-1-5 2-10 8-10 5 0 8 5 7 10 5 2 8 6 8 10 0 5-6 8-15 8Z" fill="#f4b2a3" stroke="#753e50" strokeWidth="1.5" />
    <path d="M13 28q4 5 10-1 6 6 10 1M23 13v5m-4-2 4 2 4-2" fill="none" stroke="#c06674" strokeWidth="1.45" strokeLinecap="round" />
    <path d="m34 7 1.3 3.7 3.7 1.3-3.7 1.2L34 17l-1.2-3.8L29 12l3.8-1.3Z" fill="#f3cb7b" stroke="#ac764a" strokeWidth="1" />
  </>,
  pet: <>
    <path d="M9 33c2-1 3-4 4-7l2-7c1-3 5-3 5 0v4l3-9c1-3 5-2 5 1l-2 8 2-3c2-3 5-2 5 1l-1 5 1-1c2-2 5 0 4 3l-3 7c-2 3-7 4-10 6l-3 2Z" fill="#ffd4ad" stroke="#9c5b4f" strokeWidth="1.55" strokeLinejoin="round" />
    <path d="m7 33 5-3 11 12-6 3Z" fill="#ba6d60" stroke="#9c5b4f" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M12 12C4 5 13 2 15 7c2-5 11-1 4 5l-4 4Z" fill="#e98083" stroke="#a14b62" strokeWidth="1.3" />
    <circle cx="13.5" cy="10" r="1.2" fill="#ffe5ce"/>
    <path d="m35 9 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#f9d389" stroke="#b57a4e" strokeWidth=".9"/>
  </>,
  play: <>
    <path d="m11 17 19-8 11 7v17l-18 9-12-8Z" fill="#765486" stroke="#543c66" strokeWidth="1.55" strokeLinejoin="round" />
    <path d="m11 17 19-8 11 7-18 10Z" fill="#d2afd7" stroke="#543c66" strokeWidth="1.55" strokeLinejoin="round" />
    <path d="m11 17 12 9v16l-12-8Z" fill="#aa81b8" stroke="#543c66" strokeWidth="1.55" strokeLinejoin="round" />
    <path d="m6 7 1.4 4L12 12l-4.6 1.3L6 18l-1.4-4.7L1 12l3.6-1.1Z" fill="#ffd87c" stroke="#a6754d" strokeWidth="1" />
    <ellipse cx="28" cy="17" rx="2.8" ry="1.7" fill="#795188" />
    <path d="m16 27 3 2m-3 4 3 2m10-5 2-1m4-4 2-1m-2 9 2-1" stroke="#fff0d3" strokeWidth="2.1" strokeLinecap="round" />
  </>,
  chat: <>
    <path d="M41 20c0 9-7 15-19 15h-2l-9 5 2-8c-5-3-7-7-7-12C6 12 13 6 23 6s18 6 18 14Z" fill="#e5a3ba" stroke="#85475d" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M7 18C9 10 15 7 24 7" fill="none" stroke="#ffe1d6" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M25 25c-2-1-5-3-5-5 0-3 4-3 5-1 1-2 5-2 5 1 0 2-3 4-5 5Z" fill="#a85270" />
    <circle cx="14" cy="21" r="2" fill="#fff3da" /><circle cx="35" cy="21" r="2" fill="#fff3da" />
  </>,
  rest: <>
    <path d="M8 24c3-5 1-10 1-14 4 0 8 2 13 2 6 0 10-2 15-2-1 5-3 9 0 14s2 9 2 14c-5 0-10-2-16-2-5 0-9 2-14 2-1-5-3-9-1-14Z" fill="#a6aecf" stroke="#55557c" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M12 24c3-5 1-8 2-10 4 1 7 2 10 2 3 0 6 0 10-2m-20 19q7-2 16 0" fill="none" stroke="#cbd3e1" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M24 17a9 9 0 1 0 8 10 8 8 0 0 1-8-10Z" fill="#ffe29a" stroke="#a98257" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="m39 5 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#ffe4a8" stroke="#aa835e" strokeWidth=".8" />
  </>,
} satisfies Record<Action | 'chat', React.ReactNode>

export function RoomSticker({ action }: { action: Action | 'chat' }) {
  return <svg viewBox="0 0 46 46" aria-hidden="true">{pictures[action]}</svg>
}
