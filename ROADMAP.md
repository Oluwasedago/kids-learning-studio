# Roadmap

Legend: **done** · **to verify** (built, needs checking on a device or with a source) · **planned**

## v1 (now)

| Area | Status |
|---|---|
| App shell, offline start, GitHub Pages deploy, brand icons | done; offline start fixed 24 Oct 2026 (the service worker saved almost nothing before); daily update check and "Update now" for parents |
| Setup wizard (birth month + year, school class, language), demo, restore on first start | done |
| Two-layer access control (on/off → earn/open, unlock for today with PIN) | done |
| Forgotten PIN: an email or secret word given at setup, a recovery code, or a reset after 24 hours | done |
| Missions: 10, 25 or 50 questions (parent's choice), one try each (green right / red wrong, the answer never shown), pass mark 70 %, a star per 10 questions, earned time | done |
| Skills ladder by school class (58 skills, Stage 0–6), adaptive within one stage of the class | done |
| Learning streak like Duolingo: days in a row, earned streak freezes, milestones, shown to parents | done |
| Skill-to-stage placement and US / Berlin equivalents | to verify against each curriculum framework |
| Class-to-stage mapping (England Year, US Grade, German Klasse, Nigerian Primary) in `src/lessons/classes.ts` | assumed from the usual ages; to verify |
| German and French app texts (`src/i18n/de.ts`, `fr.ts`) | translated by the developer; to check by native speakers |
| German and French lessons and facts (`src/lessons/text-de.ts`, `text-fr.ts`, `facts.ts`) | translated by the developer, checked by the content test for completeness and one right answer; wording to check by native speakers |
| Animal facts, "Did you know?" facts, capitals, flag colours | second check done 23 Oct 2026 (pictures matched to facts, ambiguous questions fixed); `src/lessons/content.test.ts` checks every question type for exactly one true answer |
| Games: memory, word builder, puzzle, snake, code breaker | done |
| Library: 40 animals and 40 places of the world with real photos (Wikimedia Commons, credited), photo questions in World | done; facts to verify again like all facts |
| World map: tap a country (flag, capital, people, size, languages, money, neighbours), quiz for continents / countries, works offline once opened | done; zoom per continent with 64 px targets for small countries; population World Bank 2024; flags fetched in the background for offline use; facts to verify like all facts; to test on Fire, Android, iPad |
| Reading aloud: round mute button on every screen (and on the parent page), one voice at a time, tap again to stop, stops on leaving | done; to test with the voices on Fire, Android, iPad |
| Media: radio (Die Maus / WDR, Fun Kids, Mon Petit France Inter, Babyradio in Spanish) | to verify: each station's terms for other players (none published); whether Babyradio has adverts |
| Media: story speed (slow, a bit slower, normal) | done |
| Media: video library (how things are made / work, live animal cams; official channels) | done; run `node scripts/check-videos.mjs` before each release (live ids can change) |
| English as a foreign language: own level (two stages below the class in German or French), help line in the app language | done; the two-stage gap is ASSUMED from schools starting English in the third year |
| Questions not repeated too soon (last 300 per subject avoided) and bigger word lists and question banks | done |
| Story feeds (English and German) built daily by the deploy workflow; Kooky Kids World as links | done; feeds' terms to verify like the radio |
| Advent calendar (December), Christmas around the world, Christmas words | done |
| Khan Academy Kids card (off by default) | done; opening the installed app on Fire to verify |
| Reading and writing practice in German (`src/practice`, own document `practice`, in backups) | done; missions and adaptive levels untouched |
| Blitzlesen: parent's weekly list (or a built-in starter list), timed reads, words marked wrong, best time ("Pokal"), daily dots, history bars | done; to verify on the Fire tablet: touch targets and holding a word to hear it (needs a German voice) |
| Laute lernen: letter sounds with written hints, spaced practice (boxes 0-3, 0/1/3/7 days), "say the sound" and "which letter?" | done; hints to check with the class teacher against the class's sound chart (Anlauttabelle) |
| Recorded sound clips (parent, at most 2 s and 150 KB each, or imported files) | done; to verify: recording and playback on the Fire tablet and in the Amazon Kids browser, and the storage size of about 35 clips |
| Richtig schreiben: capitals, write it right (paper or typed), where the sentence ends, noun or verb; 80 own sentences, 60 nouns, 60 verbs | done; German wording to check by a native speaker |
| Lernwörter: parent's weekly spelling words, hear and write (paper or typed), a sentence with a known word, test with trend | done; to verify: a German voice on the Fire tablet (otherwise "Elternmodus": the parent reads the word) |
| "Heute" practice card: checklist, one star a day when all is done; parent chooses the parts and daily minutes | done |
| Practice in reports (runs, Blitzlesen times, sounds known, writing accuracy, problem words) and CSV export (counts only) | done; the CSV share sheet on Fire to verify |
| ANTON card (off by default), opens the ANTON web app | done; opening it in the Amazon Kids browser to verify |
| Phone layout (320–390 px, larger text) | done; checked automatically for overflow on every screen |
| Media: LibriVox stories (public domain) | done; recordings are public domain in the USA, to verify per country |
| Media: parent-approved YouTube videos (youtube-nocookie) | done |
| Family calls (tel:, WhatsApp, FaceTime links) | to verify which links open on Fire, Android, iPad |
| Reports (day/week/month, needs help, mistakes) + email via the parent's mail app | done; mailto on Fire to verify |
| Backup / restore + reminder; persistent storage | done; share sheet on iPad and storage on Fire to verify |
| Reading aloud: best voice on the device, parent voice picker | done; voices on Fire to verify |
| Install page (device steps, QR code) | done; Fire and Amazon Kids steps to verify |

## Not possible from the code (needs a person or a device)

- Repository "About" text and topics on GitHub: needs the repository owner (the token has no Administration right).
- Checks on real devices: Amazon Fire voices (a German one for Lernwörter and Blitzlesen), Amazon Kids browser,
  microphone recording of sound clips, mailto, share sheet, family-call links.
- The letter-sound hints and clips against the class's own sound chart (ask the teacher).
- Terms of use of the radio streams (WDR, Fun Kids, Radio France).
- Native-speaker reading of the German and French texts.

## v1.1 (plugins, each optional and off by default)

- Recorded voice clips for the fixed words (letters, numbers, animals, fruit) made with an open-source neural
  voice, so reading aloud sounds natural on every device and offline (licence of each voice to check).
- Backup to the parent's own Google Drive (needs a sign-in; to verify).
- Calendar links (needs a small proxy because calendars do not allow browser access).
- Automatic email reports through the parent's own email service.
- AI-made lessons with the parent's own API key.
- School-notices plugin.
- More languages (app texts in `src/i18n/`, lesson texts in `src/lessons/text-*.ts`).
- More stories (other public-domain recordings) and stations, after checking their terms.

## v2 (native)

- Native app with alarms and bedtime lock, a toddler mode, and app-store releases.
