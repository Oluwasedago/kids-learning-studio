// Short German sentences and words for "Richtig schreiben" (writing.ts), written for this app (everyday life:
// school, family, animals, weather). Not taken from any school material.
//
// Notation, so the capital-letter rules can be checked automatically: ^ marks a noun (Nomen), * a verb, every
// other word is "other". The full stop sits on the last word. sentences.test.ts checks that each sentence starts
// with a capital, ends with a full stop, and that exactly the first word and the nouns are capitalised.

export type TokenKind = 'noun' | 'verb' | 'other'
export interface Token {
  word: string
  kind: TokenKind
}
export interface Sentence {
  id: string
  tokens: Token[]
  /** The sentence as written, with its full stop. */
  text: string
}

const RAW = [
  'Der ^Hund *bellt laut.',
  'Die ^Katze *schläft auf dem ^Sofa.',
  'Wir *spielen im ^Garten.',
  '^Mama *kocht heute ^Nudeln.',
  'Der ^Ball *rollt unter den ^Tisch.',
  'Ich *lese ein ^Buch.',
  'Im ^Winter *fällt ^Schnee.',
  'Die ^Sonne *scheint hell.',
  '^Papa *fährt mit dem ^Rad.',
  'Das ^Kind *malt ein ^Bild.',
  'Meine ^Oma *backt einen ^Kuchen.',
  'Der ^Vogel *singt im ^Baum.',
  'Wir *gehen morgen in den ^Zoo.',
  'Die ^Lehrerin *schreibt an die ^Tafel.',
  'Mein ^Bruder *trinkt ^Milch.',
  'Der ^Regen *ist nass und kalt.',
  'Im ^Herbst *fallen die ^Blätter.',
  'Die ^Kinder *rennen über den ^Hof.',
  'Ich *putze mir die ^Zähne.',
  'Der ^Bus *hält an der ^Schule.',
  'Mein ^Freund *wohnt in ^Berlin.',
  'Die ^Maus *frisst ^Käse.',
  'Wir *singen ein ^Lied.',
  'Der ^Fisch *schwimmt im ^Wasser.',
  'Meine ^Schwester *spielt ^Fußball.',
  'Das ^Pferd *frisst ^Heu.',
  'Heute *ist ein schöner ^Tag.',
  'Der ^Mond *leuchtet in der ^Nacht.',
  'Ich *ziehe meine ^Jacke an.',
  'Die ^Ente *schwimmt auf dem ^See.',
  '^Opa *liest die ^Zeitung.',
  'Der ^Hase *hüpft über die ^Wiese.',
  'Wir *essen heute ^Suppe.',
  'Die ^Blume *braucht ^Wasser.',
  'Mein ^Ranzen *ist schwer.',
  'Der ^Wind *weht stark.',
  'Die ^Ampel *ist rot.',
  'Ich *male mit bunten ^Stiften.',
  'Der ^Bäcker *verkauft ^Brot.',
  'Das ^Baby *lacht laut.',
  'Die ^Kuh *gibt ^Milch.',
  'Wir *bauen einen ^Schneemann.',
  'Der ^Zug *fährt schnell.',
  'Die ^Biene *fliegt zur ^Blume.',
  'Ich *trinke gern ^Tee.',
  'Der ^Apfel *ist rot und süß.',
  'Mein ^Hund *heißt ^Bello.',
  'Die ^Uhr *tickt leise.',
  'Im ^Sommer *baden wir im ^See.',
  'Die ^Tür *ist offen.',
  'Der ^Frosch *springt ins ^Wasser.',
  'Wir *fahren mit dem ^Auto.',
  'Das ^Eis *schmeckt lecker.',
  'Die ^Schule *beginnt um acht.',
  'Ich *habe einen ^Ball.',
  'Der ^Igel *sucht ^Futter.',
  'Die ^Kinder *lachen viel.',
  'Unser ^Haus *hat einen ^Garten.',
  'Der ^Koch *rührt die ^Suppe.',
  'Die ^Eule *ruft in der ^Nacht.',
  'Ich *kann schon gut *schwimmen.',
  'Der ^Arzt *hilft dem ^Kind.',
  'Die ^Straße *ist lang.',
  'Wir *spielen mit dem ^Ball.',
  'Der ^Löwe *brüllt laut.',
  'Mein ^Bett *ist weich.',
  'Die ^Schnecke *kriecht langsam.',
  'Ich *gieße die ^Blumen.',
  'Der ^Polizist *regelt den ^Verkehr.',
  'Im ^Wald *wohnen viele ^Tiere.',
  'Die ^Kerze *brennt hell.',
  'Wir *besuchen den ^Opa.',
  'Das ^Schiff *fährt über das ^Meer.',
  'Der ^Hund *holt den ^Stock.',
  'Ich *schreibe einen ^Brief.',
  'Die ^Katze *trinkt ^Milch.',
  'Der ^Clown *macht ^Witze.',
  'Morgen *ist wieder ^Sonntag.',
  'Die ^Kinder *bauen eine ^Burg.',
  'Der ^Affe *klettert auf den ^Baum.',
]

function parse(raw: string, i: number): Sentence {
  const tokens = raw.split(' ').map((w): Token => {
    const kind: TokenKind = w.startsWith('^') ? 'noun' : w.startsWith('*') ? 'verb' : 'other'
    return { word: w.replace(/^[\^*]/, '').replace(/\.$/, ''), kind }
  })
  return { id: `s${i + 1}`, tokens, text: `${tokens.map((t) => t.word).join(' ')}.` }
}

export const SENTENCES: Sentence[] = RAW.map(parse)

/** Nouns with their article, for "Nomen oder Verb?". */
export const NOUNS: { word: string; article: 'der' | 'die' | 'das' }[] = (
  [
    ['Hund', 'der'], ['Katze', 'die'], ['Haus', 'das'], ['Baum', 'der'], ['Blume', 'die'], ['Buch', 'das'],
    ['Tisch', 'der'], ['Stuhl', 'der'], ['Auto', 'das'], ['Ball', 'der'], ['Schule', 'die'], ['Lehrerin', 'die'],
    ['Apfel', 'der'], ['Brot', 'das'], ['Milch', 'die'], ['Wasser', 'das'], ['Sonne', 'die'], ['Mond', 'der'],
    ['Stern', 'der'], ['Fenster', 'das'], ['Tür', 'die'], ['Jacke', 'die'], ['Schuh', 'der'], ['Hose', 'die'],
    ['Mütze', 'die'], ['Vogel', 'der'], ['Fisch', 'der'], ['Pferd', 'das'], ['Maus', 'die'], ['Hase', 'der'],
    ['Garten', 'der'], ['Wald', 'der'], ['Berg', 'der'], ['Fluss', 'der'], ['Stadt', 'die'], ['Straße', 'die'],
    ['Zug', 'der'], ['Rad', 'das'], ['Bus', 'der'], ['Schiff', 'das'], ['Uhr', 'die'], ['Bett', 'das'],
    ['Kissen', 'das'], ['Tasche', 'die'], ['Heft', 'das'], ['Stift', 'der'], ['Tafel', 'die'], ['Kuchen', 'der'],
    ['Suppe', 'die'], ['Nudel', 'die'], ['Käse', 'der'], ['Ei', 'das'], ['Kind', 'das'], ['Mama', 'die'],
    ['Papa', 'der'], ['Oma', 'die'], ['Opa', 'der'], ['Freund', 'der'], ['Schnee', 'der'], ['Regen', 'der'],
  ] as const
).map(([word, article]) => ({ word, article }))

/**
 * Verbs in the "ich" form (so the help "Passt ich davor?" works) with the infinitive. No "ich" form here is also
 * a noun (not "Frage", "Spiele", "Fliege"…), so every card has exactly one right box.
 */
export const VERBS: { word: string; infinitive: string }[] = (
  [
    ['laufe', 'laufen'], ['renne', 'rennen'], ['springe', 'springen'], ['schwimme', 'schwimmen'], ['schreibe', 'schreiben'],
    ['singe', 'singen'], ['tanze', 'tanzen'], ['beiße', 'beißen'], ['trinke', 'trinken'], ['schlafe', 'schlafen'],
    ['höre', 'hören'], ['sehe', 'sehen'], ['koche', 'kochen'], ['baue', 'bauen'], ['fahre', 'fahren'],
    ['gehe', 'gehen'], ['komme', 'kommen'], ['hole', 'holen'], ['bringe', 'bringen'], ['gebe', 'geben'],
    ['nehme', 'nehmen'], ['werfe', 'werfen'], ['fange', 'fangen'], ['finde', 'finden'], ['putze', 'putzen'],
    ['wasche', 'waschen'], ['helfe', 'helfen'], ['rechne', 'rechnen'], ['zähle', 'zählen'], ['lerne', 'lernen'],
    ['denke', 'denken'], ['klettere', 'klettern'], ['hüpfe', 'hüpfen'], ['stehe', 'stehen'], ['wohne', 'wohnen'],
    ['kaufe', 'kaufen'], ['zeige', 'zeigen'], ['öffne', 'öffnen'], ['schließe', 'schließen'], ['schneide', 'schneiden'],
    ['klebe', 'kleben'], ['bastle', 'basteln'], ['gieße', 'gießen'], ['schaue', 'schauen'], ['kämme', 'kämmen'],
    ['streichle', 'streicheln'], ['turne', 'turnen'], ['atme', 'atmen'], ['flüstere', 'flüstern'], ['niese', 'niesen'],
    ['huste', 'husten'], ['nicke', 'nicken'], ['schaukle', 'schaukeln'], ['erzähle', 'erzählen'], ['antworte', 'antworten'],
    ['lächle', 'lächeln'], ['staune', 'staunen'], ['sammle', 'sammeln'], ['friere', 'frieren'], ['gähne', 'gähnen'],
  ] as const
).map(([word, infinitive]) => ({ word, infinitive }))
