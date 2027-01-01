# JT Songbook Help

The help topics for JT Songbook. The app reads `help.json` and the pictures from the `main` branch.

Change a topic in `topics/`, run `node build.mjs`, and commit what it writes: `help.json` and `topics/hidden-shortcuts.md`. The script needs Node 18 or later and nothing else. It stops at a broken link, a missing picture or a missing field. `node build.mjs --check` changes nothing and says whether both are up to date.

## A topic

One file, `topics/<id>.md`:

```
---
title: Metronome
order: 40
words: click, beat, tempo
needs: 0.4.207
show: metronome
---

# Metronome

## How do I start it?

1. Tap **Metronome** in the toolbar.
```

- `title`: also the first heading of the text. The app shows the title by itself, so `help.json` leaves that heading out.
- `order`: where the topic comes in the list. Each number once.
- `words`: more words that people search for.
- `needs`: the lowest app version that the text is right for. An older app leaves the topic out.
- `show`: what **Show me** opens, by topic id. It may be left out.

The text can have `## ` for each question, `### `, paragraphs, lists of one level with `1. ` or `- `, `**bold**`, `` `code` ``, links to `https://` or to another topic (`[Chart size](chart-size.md)`), and a picture alone on its line: `![what it shows](../pictures/metronome-window.png)`. The app shows nothing else, and the script refuses it.

A gesture that no button shows gets one line of its own:

```
> Did you know: Hold the **Metronome** button to open its window.
```

The script collects these lines in the topic Hidden shortcuts. Do not change `topics/hidden-shortcuts.md` by hand.

Ids and picture names use a-z, 0-9 and "-". Pictures are PNG, 400 KB at most, 60 in all.

## help.json

```
{
  "format": 1,
  "topics": [ { "id", "title", "order", "words": [], "needs", "show", "text" } ],
  "tips": [ { "topic", "text" } ],
  "pictures": { "metronome-window.png": { "sha256", "bytes", "width", "height" } }
}
```

`text` is the Markdown below the first heading. `show` is `""` when it is left out. `tips` are the "Did you know:" lines without those words. A change that an older app cannot read gets a new `format` number.
