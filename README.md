# Axion

I'm Seif Eid, a full-stack web developer. I built Axion, a lightweight microforum powered by Node.js, cash-dom, and MongoDB. So... let me talk about some good parts in it.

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

## How I'll add comment replies

I'm reusing the `comments` collection instead of making a separate one for replies. A reply is just a comment. Keeping them in the same collection means I don't need extra edit or delete routes, and I don't have to query two collections to load a thread.

I'm also not embedding a `replies` array inside comment documents. With infinite nesting, finding or updating deeply nested items gets slow, and massive threads could hit MongoDB's 16MB limit (this is more of a theoretical problem here, even my mom pointed this out). Every document stays flat and uses two extra fields:

- `parentId`: The `_id` of the parent comment or reply (`null` for comments).
- `ancestors`: An array of `_id`s going back to the root comment (`[]` for comments).

This lets me delete an entire reply tree in one query (`Comment.deleteMany({ ancestors: deletedReplyId })`) without slow recursive lookups. To keep writes fast without transactions or document locks, replies insert normally, and a background worker cleans up rare orphaned replies if a parent gets deleted mid-request.

I wrote my full post about this topic [here](https://dev.to/startupcafe/designing-a-comment-replies-system-with-infinite-nesting-in-mongodb-for-axion-3h80). ✌🏼

## Why I'm not using `trust proxy`

`trust proxy` is disabled rn because Axion isn't behind a reverse proxy yet. Enabling it without a proxy lets anyone spoof their IP and bypass rate limits.

When I put Axion behind a reverse proxy, I'll set `trust proxy` to `1`, never `true`. `true` tells Express to trust the whole proxy chain, which still allows IP spoofing.

## Note on CSRF protection
I have currently no real CSRF protection. I rely on explicitly setting (and this is an important point) `SameSite=Lax` and keeping all my state changing routes PUT/DELETE/POST (this is good because it will only transmit session cookie on safe methods like GET). It works for NOW, though it's important to note this tbf.

## Planned features
I'll be adding these features soon (Axion isn't usable as a microforum right now):
1. View others' profiles.
2. Comment replies and likes. 
3. Lightweight markdown editor.
4. Search and tags.
5. Account recovery. 
6. Notifications.
7. Moderation tools.

I ranked them by what adds the most value. I know moderation tools and account recovery are important, but Axion isn't hosted and has no real users. That's why I'm adding the core features **needed right now** before the least important ones.

---

I hope you star and contribute to the repo, because these actions make me really, really happy!