# Dr EWZ Notes: rules for every session that edits this repo

The live app is branch `main`, served by GitHub Pages. It is the ONLY source. Ignore `v2-preview*` and any copy kept elsewhere.

- Before every change: `git pull --ff-only` on `main`. Several sessions work here at the same time. Before pushing, pull again and never force-push.
- Edit only your own section's files. Never put back an older copy of a shared file (`index.html`, `sw.js`, `content/index.json`).
- The repo is PUBLIC: no names, amounts, patient or trainee data, passwords or links to private pages in any file or commit message.
- After every change: new number in `sw.js` (`const C`), and a new `?v=` on any changed script or style.
- Run `node tools/check-entities.mjs .` and open the page at phone width (390 px) before pushing.
- Text is Egyptian Arabic with English medical terms. No lecturer names.

| Section | Files |
|---|---|
| Shell, quizzes, progress | `index.html`, `party.js`, `search.js` |
| Endocrine (MRCP) | `content/endo.json` |
| Guidelines | `content/cardio.json` |
| Echo | `content/echo.json`, `content/tte.json`, `echo/` |
| Cath | `content/cath.json`, `cath/` (simulators open through `echo/sim/embed.js`) |
| ECG | `content/ecg.json`, `ecg/real/` |
| ملاحظاتي: highlight, pen, written and voice notes on topics and questions | `marks.js`, `marks.css` |
| Google sign-in and sync of progress, languages and notes | `sync.js`, `login.html` |
| ECG of the day and reminders | `daily.js`, end of `sw.js` |
| ترتيباتي (private, encrypted on the device) | `tartib.*`, `finance.js` |
| Two-weekly reminder to save a copy of Khadim al-Quran to Drive (date in `S.bkp`, synced) | `backup.js`, end of `sw.js` |
| Duty roster (encrypted, key only on the owner's devices) | `duty.js`, `content/duty.json`, `tools/duty-encrypt.mjs`, end of `sw.js` |
| Maqamat | `maqamat.*` |
| Languages: player | `lang.js`, `lang.css` (no language content inside) |
| Languages: English, German | `lang/en/`, `lang/de/` |
| ملفاتي: aspirin, warfarin, euglycemic DKA, ABG | `content/drugs.json`, images in `social/` |
| مكتبة اهتمام من القلب: published posts, scripts, designs | `content/social.json`, `social/` |

Reminders: `daily.js` stores settings and dates in the cache `ewz-day`. `sw.js` must never delete that cache or `mq-inbox`.

Library: a top node with `"lib": true` in `content/index.json`, and a chapter with `"lib": true`, show posts without quizzes or study progress. Its topics keep `"sets": []`. Block types used there: `post` (text with a copy button) and `go` (link to another topic, `to: "tp-drugs-aspirin"`). Add only posts that are already published, or his own text with no names in it. The `ideas` group holds ideas for next posts: when one is published, add it to its section with its image and remove the idea.

Marks: `marks.js` finds each block by its text and keeps notes on the device only (IndexedDB `ewz-marks`). It needs `window.EWZ`, `data-q` on `.qzw`, and the classes `.bk`, `.idea`, `.stem`, `#fb .fb`: keep them when you edit the shell. Editing a paragraph's text can leave an old note without a place, so change text only when it is needed.

Sync: `sync.js` keeps `mrcp-state-v1` (through `EWZ.state`), `ewz-lang-v1` and the notes (through `MK`) in the hidden app folder of the owner's own Google Drive, file `ewz-data.json` and recordings `ewz-v-*`. A new key added to the state `S` must be added to `SK` or `SO` there, or it will not travel. Never send `tartib`, `finance` or the maqamat recordings.

Exam weight: `blueprint` in `content/index.json` holds the official MRCP(UK) question counts out of 200 for every specialty: `[Part 1, Part 2 up to diet 2027.2, Part 2 from 2027.3]`. A new MRCP chapter only needs `"exam": "<specialty>"` in its `chapters` entry, and `examCard` shows the weight at the top of the chapter.

## Saving tokens

- `content/mcardio.json`, `ecg.json`, `endo.json`, `cardio.json`, `echo.json`, `cath.json` and `tte.json` are each ONE line, up to 4.5 MB. Never read, `cat` or plain-`grep` them: one match prints the whole file.
- List the topics of a chapter:
  `node -e 'const d=require("./content/ecg.json");for(const t of d.topics)console.log(t.id,"|",t.en,"|",JSON.stringify(t).length)'`
- Find a word: `grep -obF "Wellens" content/ecg.json | head`, then `tail -c +OFFSET content/ecg.json | head -c 1500`.
- Edit with a short Node script that changes one topic by its `id` and writes the file back on one line. Print only the changed part.
- Open only your own section's files from the table above, and only the images you need to see.
- `.claude/settings.json` blocks files nobody edits by hand (three.js, meshes, audio, fonts).
