---
name: first-comment
description: Write and post the account's own first comment under every published video (TikTok, YouTube Shorts, Instagram), then pin it, to start the conversation. Use at every delivery (write `comment.txt`) and right after every publication (post it).
---

# First comment

Every published video gets a first comment from the account itself, posted as soon as the video is public, on every platform it was published on, and pinned where the interface allows it. A pinned question gives viewers something easy to answer and starts the thread.

**Per-account override**: if `accounts/<id>/skills/first-comment.md` exists, read it after this skill; what it says wins (for example, an account that does not want a first comment on one platform).

## Write the comment (at delivery)

Write it together with the caption (skill `writing-caption`), in `final/<folder>/comment.txt`, on one line. Show it to the user with the video and the caption: their approval of the video covers this comment unless they change it.

- **A real question** with a real answer, that people can answer in a word or with their own experience. For example: "Before this video, which one would you have bet on?", "Have you been there?", or "What did you score?" for a quiz whose caption does not already ask it.
- **Different from the caption's question**: never the same sentence twice under the same video. Open another angle: the guess before the video, the viewer's own experience, or a related case.
- **Under 120 characters**, in the account's tone (see `accounts/<id>/ACCOUNT.md`). At most one emoji, at the end, and only if it points at something (👇 towards the replies).
- **Facts**: any fact in the comment is in the fact sheet, with the same number, exactly as in the caption.
- **Quiz**: never any answer in the comment, not even hidden.
- **Never**:
  - engagement bait that platforms demote: "Comment YES if…", "Type 1 or 2", "Tag a friend", "Like if…";
  - links, hashtags, or mentions of other accounts;
  - "subscribe" (the video already says it);
  - the promise of a sequel that is not ready.

## Post the comment (after publishing)

Post it right after publishing, once the video is **public** (oEmbed check without cookies, skill `publishing`). A scheduled video cannot be commented on before it goes live: post the comment at the scheduled time, with the same reminder as the Instagram post.

On each platform, from the user's browser, logged in as the account:

| Platform | Where | Pin |
|---|---|---|
| TikTok | the video page, `https://www.tiktok.com/@<handle>/video/<id>`, "Comments" tab: the "Add comment…" box, then the send arrow | **not available on the web** (as of December 2026 the "…" menu only offers "Delete", and TikTok Studio neither): the user can pin it from the phone app |
| YouTube | the watch page, `https://www.youtube.com/watch?v=<id>` (comments are easier to reach there than on the Shorts player): "Add a comment…", then "Comment" | the comment's "⋮" menu, "Pin". It requires the channel's one-time phone verification (advanced features): if YouTube asks for it, cancel, skip pinning and tell the user |
| Instagram | the reel page, `https://www.instagram.com/<handle>/reel/<code>/`: "Add a comment…", then "Post" | hover the comment, "…" menu next to "Reply", "Pin comment" (works on the web) |

1. Check that the logged-in account is the right one (avatar and name next to the comment box).
   **Before typing, check that the comment box has the focus** (for example, `document.activeElement` is an editable field): on YouTube, keystrokes outside the box trigger the player's keyboard shortcuts.
2. Paste the text of `comment.txt` exactly. Check that no suggestion (hashtag, mention) slipped in, then post.
3. Reload the page, check the comment appears and is signed by the account, then pin it.
4. Add a line to `PUBLISHED.md`: `- First comment: "<text>" — posted and pinned on TikTok, YouTube, Instagram (time)`. Name any platform where it could not be posted or pinned, and say why.

## Rules

- **One comment per video**: the one in `comment.txt`. The account does not reply to, like or delete viewers' comments unless the user asks.
- If a platform asks for a verification, shows a limit ("You're commenting too fast") or rejects the comment, stop. Do not retry in a loop; tell the user.
- Never comment under another account's video.
- If an episode has no `comment.txt`, write one following the rules above and show it to the user with the approval request.

## What this rests on

The pinned first comment is a common practice among short-video creators. Platforms demote engagement bait (Meta describes it in its content distribution guidelines), hence the "Never" list above. We found no verified study that measures the effect of a pinned comment: judge it on the account's own statistics (comments per video, replies under the pinned comment).
