---
name: publishing
description: Publish an approved video from final/ on TikTok, YouTube Shorts and Instagram through the user's browser, schedule it, read and verify the exact public URLs, write PUBLISHED.md and update the account register. Use only after the user has explicitly approved that video; also use to schedule a post, to check whether a post is live, or to fill in missing URLs.
---

# Publishing

**Per-account override**: if `accounts/<id>/skills/publishing.md` exists, read it after this skill (for example, an account that publishes on fewer platforms or at fixed times).

The agent publishes from the **user's own browser**, where the user is already logged in to each platform: Chrome with the Claude in Chrome extension, or the browser tool of your agent. Platform interfaces change often: this skill describes steps and labels, not positions. When the screen does not match, describe what you see and ask; never guess on a button that could delete or discard something.

## Before anything

1. **Explicit approval** from the user for *this* video (or for a batch they named), in this conversation, naming the folder or the topic. Approval of another video does not count. If in doubt, ask.
2. **The folder is complete**: `final/<folder>/` holds `video-upload.mp4` (under 10 MB), `thumbnail.jpg`, `caption.txt`, `comment.txt`, and `TESTER-REPORT.md` whose verdict is "Ready to publish" or "Ready with reservations" (the reservations were shown to the user before approval). Never publish a "Do not publish" video.
3. **Read `accounts/<id>/ACCOUNT.md`**: the account's handle on each platform and the platforms it uses.
4. **Right account**: in each studio, check that the logged-in profile is the account's handle. With many accounts, this is the most likely mistake. Wrong account: stop and ask the user to switch; never log in yourself.
5. Work in a new tab per platform; leave the user's other tabs alone.

## Common rules

| Rule | Detail |
|---|---|
| File | Upload `video-upload.mp4` (browser automation is limited to 10 MB per file). For maximum quality, the user uploads `video.mp4` by hand. |
| Caption | The same caption everywhere, exactly as in `caption.txt`. Never add "synthetic voice" or similar to the text. |
| YouTube title and description | Title = the caption's first line; description = the rest. |
| Audience | Mark the video **"not made for kids"** (YouTube asks explicitly). |
| AI label | Tick it wherever the platform offers it: TikTok "AI-generated content", Instagram "Add AI label". YouTube's "altered or synthetic content" question lists specific cases (realistic people, events or places; music): answer it honestly for this content (see below). |
| Cover | Use `thumbnail.jpg` as the cover where the platform accepts an image. |
| Visibility | Public (or scheduled), unless the user said otherwise. |

**YouTube's altered-content question**: it lists specific cases, roughly: making a real person appear to say or do something they did not; altering footage of a real event or place; generating a realistic-looking scene that did not happen; and synthetic music in some of those cases. The list shown on screen is the reference: read it each time. An animated explainer with a synthetic narrator usually answers "No"; a realistic AI-generated image of a real place, event or person, or a voice that imitates a real person, answers "Yes". When unsure, ask the user.

## Scheduling

- **TikTok Studio and YouTube Studio can schedule**: set the date and time the user asked for, after checking the time zone the platform displays.
- **Instagram on the web cannot schedule**: the agent posts it at the time. Set a reminder or a scheduled job in the session (for example Claude Code's scheduling or loop features) and post when it fires. If the session will not be running at that time, tell the user and agree on another plan (post now, or the user posts by hand).
- A scheduled post has no public URL until it goes live: read and verify the URLs after the scheduled time.

## TikTok Studio

1. Open TikTok Studio's upload page and check the account shown is the right one.
2. Upload `video-upload.mp4` through the file input and wait until the upload is complete.
3. **Description**: replace the pre-filled text (TikTok puts the file name there) with the full caption. Hashtag suggestions may pop up while typing: make sure none replaces a hashtag; the final text must match `caption.txt`.
4. **Cover**: open the cover editor, choose to upload an image, select `thumbnail.jpg`, confirm.
5. **Settings**: who can watch = everyone; comments allowed. Open the extra settings ("Show more" or similar) and turn on **"AI-generated content"**; confirm if a dialog explains the label.
6. **When to post**: now, or schedule (date and time).
7. Click Post (or Schedule) and wait for the confirmation (the page moves to the content list).

## YouTube Studio (Shorts)

1. Open YouTube Studio and check the channel shown is the right one.
2. Create → Upload videos → select `video-upload.mp4`.
3. **Details**: title = the caption's first line; description = the rest of the caption. If a custom thumbnail is offered for this video, upload `thumbnail.jpg`; Shorts often do not offer it on the web, in which case skip it.
4. **Audience**: "No, it's not made for kids".
5. Open "Show more": answer the **altered or synthetic content** question honestly (see above). Leave every other field unchanged unless the account's sheet says otherwise.
6. Next through the "Video elements" and "Checks" steps. If the checks report a copyright claim or another issue, stop and tell the user.
7. **Visibility**: Public, or Schedule with the date and time.
8. Note the **video link** shown in the dialog; store it in the form `https://www.youtube.com/shorts/<id>`.
9. Publish (or Schedule) and wait for the confirmation dialog.

## Instagram (web)

1. Open Instagram and check the account shown is the right one.
2. **Create** → select `video-upload.mp4`.
3. **Crop**: choose **"9:16"**, not the default 1:1 (a square crop cuts the video). → Next.
4. **Cover**: "Select from computer" → `thumbnail.jpg`. → Next.
5. **Caption**: paste the full caption.
6. **AI label**: turn on "Add AI label" (on the caption step; scroll if needed).
7. Do not turn on cross-posting or any other option the user did not ask for.
8. **Share**, then wait for **"Your reel has been shared"** before closing the dialog.

## After publishing

1. **Read the exact URLs**:
   - TikTok: from TikTok Studio's content list, the post's link, `https://www.tiktok.com/@<handle>/video/<id>`;
   - Instagram: from the profile's `/reels/` tab (`https://www.instagram.com/<handle>/reels/`), the newest reel, `https://www.instagram.com/<handle>/reel/<code>/`;
   - YouTube: the share link, `https://www.youtube.com/shorts/<id>`.
   The forms that `tools/cleanup.py` recognizes are in its header: write them that way.
2. **Open each URL** to verify: right video, right caption, right cover.
3. **Check public status without cookies**, with oEmbed:
   ```
   curl -s -o /dev/null -w "%{http_code}\n" --get --data-urlencode "url=https://www.youtube.com/shorts/<id>" https://www.youtube.com/oembed
   # 200 = public, 403 = private
   curl -s --get --data-urlencode "url=https://www.tiktok.com/@<handle>/video/<id>" https://www.tiktok.com/oembed
   # JSON with the title = public; an error = not public (yet)
   ```
   Instagram's oEmbed needs an access token: rely on opening the reel URL.
4. **Write `final/<folder>/PUBLISHED.md`**:
   ```
   # Published

   - Account: <id>
   - Published: YYYY-MM-DD HH:MM (time zone)
   - TikTok: https://www.tiktok.com/@<handle>/video/<id>
   - YouTube: https://www.youtube.com/shorts/<id>
   - Instagram: https://www.instagram.com/<handle>/reel/<code>/
   - AI label: TikTok on · Instagram on · YouTube altered content: <answer>
   - Uploaded file: video-upload.mp4 (or video.mp4 by the user)
   - First comment: "<text>" — posted and pinned on TikTok, YouTube, Instagram (time)
   - Notes: <anything unusual>
   ```
5. **Update the account register** in `accounts/<id>/ACCOUNT.md`: state "Published", date, folder.
6. **Post and pin the first comment** (skill `first-comment`) once the video is public on each platform, and note it in `PUBLISHED.md`.
7. **Run the skill `storage-cleanup`** (dry run, then `--go`).

## Guardrails

- **Never type a password, an SMS code or a two-factor code.** If a login page appears, stop and ask the user to log in.
- **Stop on any CAPTCHA, identity check or "unusual activity" screen**: the user handles it.
- **Decline optional cookies** ("Reject optional", "Only essential").
- **Never change account settings that were not asked for**: profile, privacy, monetization, linked accounts, cross-posting, notifications.
- Never delete, edit or re-upload a published post without the user's explicit request.
- If a platform refuses the upload or asks for a verification, stop: the user publishes by hand.
- Never publish without the user's approval for that video, even if a schedule was discussed earlier.
