# Easy to Learn

An English course for Brazilians, from the first word to C2. Teens and adults get 72 units with six lessons each: words, grammar, listening, reading, writing and speaking. Every level ends with a test of all of that. Kids get 48 lessons of their own. The course runs in the browser. There is nothing to install, and students do not need an account.

## Open it on this computer

In the course folder, the one with `index.html`, run:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000 in the browser. A double click on `index.html` only shows a message, because browsers block the lessons and YouTube for local files.

Every lesson was played from start to end by a test program in Chromium, in Firefox and in WebKit, the engine of Safari, at phone, tablet and desktop sizes. WebKit ran without sound. The course should run in Safari 15.4 or newer, but nobody has tried it on a real iPhone. Where the browser has no speech recognition, the "Check my words" button does not appear, and students record themselves and compare. On an iPhone the button may also fail when the course is opened from the Home Screen icon. That was not tested.

## Give it to students

Send them this link: https://learn.creativemindplay.com/

The course is on a rented server in Germany, which only sends files. Any other host that does this works too, as long as the address starts with `https://`. Without that the browser blocks the microphone. The course is about 870 MB. One unit loads 6 to 14 MB of sound and a kids' lesson about 1 MB.

Until December 2026 the course was at https://anderssaints.github.io/out-loud/. GitHub Pages still answers there with the files of this repository, and `js/address.js` sends everybody on to the new address, together with the progress saved in that browser. Keep GitHub Pages switched on. It takes sites of up to [1 GB](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). Without it old links stop working, and students who have not opened the new address yet lose their progress.

Icons that students made at the old address: on an Android phone or a computer, open the icon once, so that the progress moves. Then remove it and install the course again from the new address. An icon on an iPhone or iPad keeps its own progress, so it stays at the old address and works as before. To move it, save a copy in Settings, make a new icon at the new address and load the copy there.

Each student's progress stays in their own browser. In Settings they can save a copy and load it on another device. There is no teacher page and no list of students.

On an iPhone or iPad, students should add the course to the Home Screen and always open it from that icon. In the browser, Safari [deletes what a site saved](https://webkit.org/tracking-prevention/) when a student does not use the course for 7 days. The first screen of the course tells them how.

On an Android phone, students can install the course from Chrome. They open the link, tap the three dots, then "Install and create shortcut" ("Add to Home screen" in older versions) and "Install". The course gets its own icon and opens without the address bar. It uses the same saved progress as Chrome on that phone, and it still needs the internet.

The videos play in YouTube's own player, which has links to the rest of YouTube and may show ads. Young children should watch them with an adult. The list of videos also loads its pictures from YouTube. Everything else comes from the course folder. The owner of a site for children [has to tell Google so](https://support.google.com/youtube/answer/171780) when it shows YouTube videos. For a website, that is done [in Google Search Console](https://support.google.com/webmasters/answer/3221080).

The "Check my words" button sends what the student says to the company that makes the browser (Google, Microsoft or Apple), which turns it into text. The course asks for permission before the first time. Recordings that students make to compare themselves stay on their device.

## Change the online course

Everything in this repository is public. It is also the backup of the course, because the server has none. After a change, run the checks (step 5 below) and send it to GitHub from the course folder:

```bash
git add -A && git commit -m "Change unit a1-04" && git push
```

Then copy the files that students need to the server. `LOGIN` stands for the login name and the address of the server:

```bash
rsync -rt --delete --chmod=D755,F644 --exclude='.*' --exclude-from=.gitignore --exclude=/make --exclude=/tests --exclude=/README.md ./ LOGIN:/var/www/easytolearn/
```

`git push` only works for people who may write to the repository. On a new computer, sign in once with `gh auth login` ([GitHub CLI](https://cli.github.com/)). Git also asks once for a name and an e-mail address. Both are public in every change, so use the [private address GitHub gives you](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address).

To take the course offline, remove its files from the server. "Unpublish site" on GitHub, under Settings, Pages, only switches off the old address.

## What is where

| Folder | What it holds |
|---|---|
| `data` | One file per unit, the test at the end of each level (`a1-test.json` to `c2-test.json`), the short test that finds a student's level (`placement.json`), the video list, and `course.json`, which is made from the others |
| `audio` | One recording for every word and sentence |
| `sounds` | The short sounds after an answer and the music under the kids' songs. `make/sounds.py` mixes them |
| `img` | The drawings: one cover for each unit, the words of the kids' lessons in `w`, their stories in `k-01` to `k-48`, the portraits in `face` and the pages in `page` |
| `js`, `style.css` | The app |
| `make` | The scripts that build the word list, the recordings and the drawings, samples of the invented voices, and the looks of the characters |
| `tests` | Checks for the app and for every lesson |

## Change a lesson

The course folder is a copy of this repository. To get one on another computer, run `git clone https://github.com/AndersSaints/out-loud`. Run the commands below in that folder.

1. Edit the unit in `data`, for example `data/a1-04.json`. A level test works the same way. Unit titles are in `make/titles.txt`. `voices` in the file says who reads something that its usual reader should not read, for example `"fm": "leo"` for a sample talk by a man. Put new words and sentences at the end of their list, because recordings are numbered by position: after a new line in the middle, every line below it is recorded again.
2. Rebuild the word list: `python make/index.py`
3. Record what changed:

```bash
node make/clips.mjs > make/clips.json
```

```bash
python make/audio.py make/clips.json
```

4. Only for kids' lessons: every word, story line and move has its own drawing. Step 5 names the ones that are missing, for example `img/w/cow.webp`. Draw it (see "Draw a picture") or save any picture under that name: 640 × 640 pixels for words and moves, 896 × 672 for stories and covers.
5. Check everything: `node --no-warnings --test tests/*.mjs`

The steps need `git`, [Node](https://nodejs.org/) and [uv](https://docs.astral.sh/uv/). Recording needs `ffmpeg` and an NVIDIA graphics card with 13 GB of free memory too.

**Without such a card** you can still change everything that is not read aloud: Portuguese texts, explanations, videos and pictures. For an English sentence, record it yourself and save it as an MP3 under the same name in `audio`. Then find that name in `make/recorded.json`, put the new sentence in place of the old one, and change the first value to `"own"`, so that the script never replaces your recording. A new sentence has no entry there yet. Add one like this: `"a1-04/x64": ["own", 1, "I see a small bird."]`. Step 5 tells you the file and the sentence. For step 2, install this once (about 1 GB) and use `~/outloud/bin/python` where the step says `python`:

```bash
uv venv --seed -p 3.11 ~/outloud && ~/outloud/bin/pip install "misaki[en]==0.9.4" torch==2.8.0 --extra-index-url https://download.pytorch.org/whl/cpu
```

**With such a card**, install all the tools once and use `~/outloud/bin/python` where the steps say `python`:

```bash
git clone https://github.com/inclusionAI/Ming-3.0-tts ~/Ming-3.0-tts && git -C ~/Ming-3.0-tts checkout c88c023
```

```bash
uv venv --seed -p 3.11 ~/outloud
```

```bash
~/outloud/bin/pip install -r ~/Ming-3.0-tts/requirements.txt faster-whisper==1.2.1 phonemizer-fork==3.3.2 espeakng-loader==0.2.4 praat-parselmouth==0.4.7 pyworld==0.3.5 "setuptools<81" "misaki[en]==0.9.4"
```

The first recording downloads three models, about 6 GB. After that only new or changed lines are recorded, because `make/recorded.json` lists what is already there. The script reads every line several times, listens to each take and keeps the best one. It prints the lines that the speech recogniser did not understand, so you know which ones to listen to. If a recording sounds wrong, delete its file in `audio` and run step 3 again: the script reads it anew. If the voice reads a name badly, add the name to `make/speak.py`. If the card runs out of memory, put `BATCH=96` in front of the command. If it gets too hot, `REST=.45` gives it longer breaks.

## Draw a picture

`make/draw.py` draws in the style of the course. It needs an NVIDIA graphics card. Install its tools once:

```bash
uv venv --seed -p 3.11 ~/outloud-pictures && ~/outloud-pictures/bin/pip install torch==2.8.0 diffusers==0.43.0 transformers==5.27.1 accelerate==1.16.0 pillow==13.0.0 numpy==2.4.6
```

Then say what is in the picture. The names at the end are the characters and places that must look as they always do; `make/looks` shows them all:

```bash
~/outloud-pictures/bin/python make/draw.py w/bone "A brown dog holds one big white bone in its mouth." dog
```

Six versions go into the folder `drafts`. The first time, the program downloads about 15 GB. Look at every version at full size and count wings, hands, legs and things, because the program makes mistakes there. If a version is good except for one thing, say what should be there instead. This draws six repairs of version 4:

```bash
~/outloud-pictures/bin/python make/draw.py fix w/bone 4 "The dog has one brown tail."
```

With 0 in place of the 4 it repairs the picture that is in the course now. If no version is right, run the first command again with a clearer text: who stands where, one action, the colours. Then keep the best one, here number 3:

```bash
~/outloud-pictures/bin/python make/draw.py keep w/bone 3
```

## Change a sound

`make/sounds.py` mixes the short sounds after an answer and the music under the kids' songs from recordings of real instruments. To change one, download [VCSL](https://github.com/sgossner/VCSL) (4 GB) and [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) (2.3 GB) into one folder, change the notes in the script and run it with [uv](https://docs.astral.sh/uv/) and `ffmpeg`:

```bash
uv run --with numpy python make/sounds.py ~/recordings
```

## Change a video

Edit its entry in `data/videos.json`. Everything in the entry belongs to that one video: the YouTube `id`, title, channel, level, length in seconds, `about`, what to `copy`, the questions in `talk`, and five `clips` with their start, end and tip.

## Credits and licences

- Word counts: [Wiktionary TV and film list](https://en.wiktionary.org/wiki/Wiktionary:Frequency_lists/TV/2006/explanation), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `make/spoken-words.json` is a changed version of it, with the forms of each word grouped and their counts added up. It has the same licence.
- Study hours: [Cambridge English](https://support.cambridgeenglish.org/hc/en-gb/articles/202838506-Guided-learning-hours).
- Font: Adwaita Sans, SIL Open Font License, in `fonts/LICENSE.txt`. The file holds only the letters and weights the course needs.
- Voices: made by computer with [Ming-3.0-tts](https://huggingface.co/inclusionAI/Ming-3.0-tts-0.5B), MIT licence. The voices of Nina, Grace and George come with it. Leo, Arthur, Clara, Maya, Sam, Walter, Rosa, Tico and the children Bia and Lucas were invented with [Qwen3-TTS](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign), Priya and Kate with [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2), both Apache 2.0, so they are not copies of real people. Max is Leo's voice with a robot effect.
- Sounds: made from recordings in [VCSL](https://github.com/sgossner/VCSL) and [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE), both CC0, free for any use.
- Pictures: drawn by computer for this course, most of them with [FLUX.2 [klein] 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B), some scenes with [JoyAI-Image-Edit-Plus](https://huggingface.co/jdopensource/JoyAI-Image-Edit-Plus-Diffusers), both Apache 2.0. Many were corrected or put together by small scripts afterwards. The characters were invented for the course.
- Videos: they stay on YouTube and belong to their channels. The course only plays short pieces of them in YouTube's own player.
