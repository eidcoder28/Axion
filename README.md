# Axion

I'm Seif Eid, a 13-year-old full-stack web developer. I built Axion, a lightweight microforum powered by Node.js, cash-dom, and MongoDB. So... let me talk about some good parts in it.

## Why is Axion called Axion?
It's just a rename. At first, it was called Axe, but [Alex Wood](https://github.com/bristermitten) (a nice guy from the Developer Den Discord server) recommended renaming it to Axion. I really like that you can now use the platform even if you aren't a carpenter.

## Getting Started

You'll need Node.js and MongoDB installed, and your MongoDB instance must be running as a replica set, because Axion uses transactions and MongoDB doesn't support them on standalone instances. Atlas already uses replica sets by default. 

```bash
git clone https://github.com/eidcoder28/Axion
cd Axion
npm install
cp .env.example .env
npm run build
npm start
```

Open `.env` and fill in your variables before running `npm start`.

## Why Axion doesn't use React?
Because I prefer keeping Axion lightweight. Yeah, most tutorials scream React. But they never tell you that it's overkill for a small-scale app. Scale is a thing to consider too.

## Comment replies

I wrote my post about how I'll handle this topic [here](https://dev.to/startupcafe/designing-a-comment-replies-system-with-infinite-nesting-in-mongodb-for-axion-2io1). ✌🏼

## Why I'm not using `trust proxy`

`trust proxy` is disabled rn because Axion isn't behind a reverse proxy yet. Enabling it without a proxy lets anyone spoof their IP and bypass rate limits.

When I put Axion behind a reverse proxy, I'll set `trust proxy` to `1`, never `true`. `true` tells Express to trust the whole proxy chain, which still allows IP spoofing.

## Note on CSRF protection
I have currently no real CSRF protection. I rely on explicitly setting (and this is an important point) `SameSite=Lax` and keeping all my state changing routes PUT/DELETE/POST (this is good because it will only transmit session cookie on safe methods like GET). It works for NOW, though it's important to note this tbf.

## Planned features
I'll be adding these features soon (Axion isn't usable as a microforum right now):
1. ~~View others' profiles.~~
2. Comment replies and likes. 
3. Lightweight markdown editor.
4. Search and tags.
5. Account recovery. 
6. Notifications.
7. Moderation tools.

I ranked them by what adds the most value. I know moderation tools and account recovery are important, but Axion isn't hosted and has no real users. That's why I'm adding the core features **needed right now** before the least important ones.

## Was this vibecoded?
No, though for some specific parts, I did use AI to generate boilerplate.

---

I hope you star and contribute to the repo, because these actions make me really, really happy!