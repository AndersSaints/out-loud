# Out Loud

An English course for Brazilians, from the first word to C2. It has 72 units for teens and adults and 24 lessons for kids. It runs in the browser. There is nothing to install, and students do not need an account.

## Open it on this computer

In the course folder, the one with `index.html`, run:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000 in the browser. A double click on `index.html` only shows a message, because browsers block the lessons and YouTube for local files.

The course was tested in Chromium at phone, tablet and desktop sizes, and in WebKit, the engine of Safari, at phone and tablet sizes without sound. It should run in Safari 15.4 or newer and in Firefox, but it was not tried on a real iPhone or in Firefox. Where the browser has no speech recognition, the "Check my words" button does not appear, and students record themselves and compare. On an iPhone the button may also fail when the course is opened from the Home Screen icon. That was not tested.

## Give it to students

Send them this link: https://anderssaints.github.io/out-loud/

The course is on GitHub Pages, which costs nothing. The [limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) are 1 GB for the site and about 100 GB of traffic a month. The course is about 210 MB and one unit loads 1 to 3 MB of sound, so thousands of students can use it. GitHub Pages is [not for selling things](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features#pages). If you want to charge for the course one day, move it to another host first. Any host that serves plain files works, as long as the address starts with `https://`. Without that the browser blocks the microphone.

Each student's progress stays in their own browser. In Settings they can save a copy and load it on another device. There is no teacher page and no list of students.

On an iPhone or iPad, students should add the course to the Home Screen and always open it from that icon. In the browser, Safari [deletes what a site saved](https://webkit.org/tracking-prevention/) after 7 days without a visit. The first screen of the course tells them how.

The videos play in YouTube's own player, which has links to the rest of YouTube and may show ads. Young children should watch them with an adult. The list of videos also loads its pictures from YouTube. Everything else comes from the course folder. YouTube asks the owner of a site for children to [say so in Google Search Console](https://support.google.com/webmasters/answer/3221080).

The "Check my words" button sends what the student says to the company that makes the browser (Google, Microsoft or Apple), which turns it into text. The course asks for permission before the first time. Recordings that students make to compare themselves stay on their device.

## Change the online course

Everything in this repository is public. After a change, run the checks and send it to GitHub from the course folder. The new version is online a few minutes later:

```bash
git add -A && git commit -m "Change unit a1-04" && git push
```

To take the course offline, open the repository on GitHub, then Settings, Pages, and choose "Unpublish site".

## What is where

| Folder | What it holds |
|---|---|
| `data` | One file per unit, the video list, the level test, and `course.json`, which is made from the others |
| `audio` | One recording for every word and sentence |
| `img` | The unit stickers and the characters |
| `js`, `style.css` | The app |
| `make` | The scripts that build the word list and the recordings, and samples of the invented voices |
| `tests` | Checks for the app and for every lesson |

## Change a lesson

The course folder is a copy of this repository. To get one on another computer, run `git clone https://github.com/AndersSaints/out-loud`. Run the commands below in that folder.

1. Edit the unit in `data`, for example `data/a1-04.json`. Unit titles are in `make/titles.txt`. Put new words and sentences at the end of their list, because recordings are numbered by position: after a new line in the middle, every line below it is recorded again.
2. Rebuild the word list: `python make/index.py`
3. Record what changed:

```bash
node make/clips.mjs > make/clips.json
```

```bash
python make/audio.py make/clips.json
```

4. Check everything: `node --test tests/*.mjs`

Steps 2 and 3 need `git`, `ffmpeg`, [Node](https://nodejs.org/), [uv](https://docs.astral.sh/uv/) and an NVIDIA graphics card with 13 GB of free memory. Install the tools once and use `~/outloud/bin/python` where the steps say `python`:

```bash
git clone https://github.com/inclusionAI/Ming-3.0-tts ~/Ming-3.0-tts && git -C ~/Ming-3.0-tts checkout c88c023
```

```bash
uv venv --seed -p 3.11 ~/outloud
```

```bash
~/outloud/bin/pip install -r ~/Ming-3.0-tts/requirements.txt faster-whisper==1.2.1 phonemizer-fork==3.3.2 espeakng-loader==0.2.4 praat-parselmouth==0.4.7 pyworld==0.3.5 "setuptools<81" "misaki[en]==0.9.4"
```

The first recording downloads three models, about 6 GB. After that only new or changed lines are recorded, because `make/recorded.json` lists what is already there. The script reads every line several times, listens to each take and keeps the best one. It prints the lines that the speech recogniser did not understand, so you know which ones to listen to. If a recording sounds wrong, delete its file in `audio` and run step 3 again: the script reads it anew. If the voice reads a name badly, add the name to `make/speak.py`. If the card runs out of memory, put `BATCH=96` in front of the command.

To change a video, edit its entry in `data/videos.json`. Everything in the entry belongs to that one video: the YouTube `id`, title, channel, level, length in seconds, `about`, what to `copy`, the questions in `talk`, and five `clips` with their start, end and tip.

## Credits and licences

- Word counts: [Wiktionary TV and film list](https://en.wiktionary.org/wiki/Wiktionary:Frequency_lists/TV/2006/explanation), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `make/spoken-words.json` is a changed version of it, with the forms of each word grouped and their counts added up. It has the same licence.
- Study hours: [Cambridge English](https://support.cambridgeenglish.org/hc/en-gb/articles/202838506-Guided-learning-hours).
- Font: Adwaita Sans, SIL Open Font License, in `fonts/LICENSE.txt`. The file holds only the letters the course needs.
- Voices: made by computer with [Ming-3.0-tts](https://huggingface.co/inclusionAI/Ming-3.0-tts-0.5B), MIT licence. Nina, Grace and George (a few British words) are voices that come with it. Leo, Arthur, Clara and Tico were invented with [Qwen3-TTS](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign), Apache 2.0, so they are not copies of real people. Max is Leo's voice with a robot effect.
- Pictures: made on this computer with FLUX.1 Fill [dev]. [Its licence](https://huggingface.co/black-forest-labs/FLUX.1-dev/blob/main/LICENSE.md) says the pictures can be used commercially, but the tool itself only for non-commercial purposes. If you plan to charge for the course, ask Black Forest Labs or replace the files in `img`.
- Videos: they stay on YouTube and belong to their channels. The course only plays short pieces of them in YouTube's own player.
