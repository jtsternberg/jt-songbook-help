# Notes for agents

**This repository is public.** Nothing from a band, a live site or the app's private code repository: no site addresses, names of people, links to private issues, code or secrets. Songs and lyrics are in the public domain. Sets in pictures are made up. Check the whole diff, each picture and the commit message for this before you push.

## When to change a topic

- With each change to what a person sees or does in the app, before that version ships. Look for the button's name in all topics.
- What is on `main` is live: the sites fetch it every few hours. Set `needs` to the app version that has the feature. An older app leaves out the whole topic, so merge the topic together with the release and not before.
- Markdown is the only original. The Google Docs made from it are copies in one direction, and nobody edits them.

## How to write

- For a musician with a phone in hand. Short sentences, plain words.
- Headings are questions as people ask them: "How do I change the key just for me?"
- Then numbered steps, 5 at most, with the exact names of the buttons in bold.
- Say who can do it when not everyone can.
- Each topic makes sense on its own. No "see above".
- Do each step in the running app before you write it down. Neither the code nor an old text is proof.
- `words` has what people type when they do not know the name of the feature.

The fields and the Markdown you can use are in `README.md`.

## "Did you know:"

A gesture that no button shows gets one line, `> Did you know: …`, one or two sentences, below the question it helps with. That is a double tap, a hold, a swipe, a pull, a key, or a tap on something that does not look like a button. Look for them in the app's touch and key handlers and in its product rules, and try each one. Write it once: the script collects them in Hidden shortcuts.

## Pictures

- From the app's test page, never from a live site. Made-up sets, traditional songs.
- Dark, 390 wide at double size (780 pixels), cut to the part that matters, one for a question at most.
- Say what it shows in the alt text. Take it again when the screen changes.

## Before a commit

Run `node build.mjs` and commit what it writes. `node build.mjs --check` must say OK.

## After the merge

Merging is not the last step. Whoever merges a topic then copies the topics to Google Drive, because the notebook that answers questions reads them there. The script is `scripts/copy-help-to-drive.mjs` in jt-songbook. Follow the section "The help topics in Google Drive" in its `CLAUDE.md`.
