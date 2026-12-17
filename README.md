# Axion

I'm Seif, a 13-year-old full-stack developer with 4 years of experience. I built Axion, a lightweight microforum powered by Node.js, cash-dom, and MongoDB. So... let's start the deep dive.

## Why is Axion called Axion?
It's just a rename. At first, it was called Axe, but [Alex Wood](https://github.com/bristermitten) (a nice guy from the Developer Den Discord server) recommended renaming it to Axion. I really like that you can now use the platform even if you aren't a carpenter.

## Getting Started

You'll need Node.js and MongoDB installed, and your MongoDB instance must be running as a replica set, because Axion uses transactions and MongoDB doesn't support them on standalone instances. Atlas already uses replica sets by default. 

```bash
git clone https://github.com/eidcoder28/Axion
cd Axion
npm install
cp .env.example .env
npm start
```

Open `.env` and fill in your variables before running `npm start`.

## Why Axion doesn't use React?
Because:

- I'm still learning modern frameworks. I currently only know: Vanilla JS, Node.js, jQuery/cash-dom, MongoDB, Express, and a few other libraries to learn how to make production-grade apps.
- I won't accept vibe-coding. Many people just say, *"AI exists. Let ChatGPT handle everything related to React for you."* That isn't actually a good approach, though. With blind vibe-coding, you won't understand how your code runs. For example, if one AI agent recommends X and another recommends Y, you won't know which approach is right, or if both are wrong. But that's completely different from using AI as a helper.
- I prefer keeping Axion lightweight. Yeah, most tutorials scream React. But they never tell you that it's overkill for a small-scale app. Scale is a thing to consider too.

These are the exact reasons that explain the "why."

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

## Note on argument values validation

In some modules (say the `comment-editor.js` module), I have this block inside `SweetAlert2`'s `preConfirm` function:

```javascript
const parsed = validators.commentInputSchema.safeParse({ content: result });

if (!parsed.success) {
    return Swal.showValidationMessage(parsed.error.issues[0].message);
}

if (parsed.data.content === this.initial) {
    return Swal.showValidationMessage(errorMsgs.noChanges());
}

return parsed.data.content;
```

This simply passes the value written in the SweetAlert2 input to Zod for validation. The first `if` check is fine, but the second one raises an important question: what if `this.initial` isn't trimmed? And the value isn't trimmed here either:

```javascript
constructor(title = "Comment editor", initial = "") {
    this.title = title;
    this.initial = initial;
    this.#instance = null;
}
```

This isn't a bug because of the trust boundary rule. The `initial` value comes from internal sources (which use already-validated API data) or defaults to an empty string (used when creating a new comment, where there is no initial text to edit 😅).

I knw an engineer might say, "That argument value might not be validated anymore in a few months." That's true, though this is just a personal project. Context matters too.

---

I hope you star and contribute to the repo, because these actions make me really, really happy.