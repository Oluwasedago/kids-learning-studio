import type { Lang } from '@/i18n'
import type { Progress } from '@/data/types'

// The Advent calendar (1 to 24 December) and two Christmas extras: how children celebrate in eight countries,
// and a word game with the doors opened so far. Shown from 1 to 31 December (on by default; parents can switch
// it off). Secular on purpose (the app has no religious content): winter, food, decorations and customs.
// Texts are our own; customs are common knowledge, kept simple. Doors earn no stars, so the learning streak still
// means learning. Pure functions (tested in advent.test.ts).

type Words = Record<Lang, string>

export interface Door {
  day: number
  /** public/emoji/<name>.png */
  emoji: string
  /** The word behind the door, with its article, in each language. */
  word: Words
  fact: Words
}

const d = (day: number, emoji: string, word: [string, string, string], fact: [string, string, string]): Door => ({
  day,
  emoji,
  word: { en: word[0], de: word[1], fr: word[2] },
  fact: { en: fact[0], de: fact[1], fr: fact[2] },
})

export const DOORS: Door[] = [
  d(1, 'snowman', ['the snowman', 'der Schneemann', 'le bonhomme de neige'], ['A snowman often gets a carrot for a nose.', 'Ein Schneemann bekommt oft eine Karotte als Nase.', 'Un bonhomme de neige a souvent une carotte pour nez.']),
  d(2, 'candle', ['the candle', 'die Kerze', 'la bougie'], ['In winter the days are short, so people light candles and little lights.', 'Im Winter sind die Tage kurz, darum zünden Menschen Kerzen und kleine Lichter an.', 'En hiver, les jours sont courts : on allume des bougies et des petites lumières.']),
  d(3, 'star', ['the star', 'der Stern', 'l’étoile'], ['Stars are giant suns. They are just very, very far away.', 'Sterne sind riesige Sonnen. Sie sind nur sehr, sehr weit weg.', 'Les étoiles sont des soleils géants. Elles sont juste très, très loin.']),
  d(4, 'gloves', ['the gloves', 'die Handschuhe', 'les gants'], ['In mittens, your fingers keep each other warm.', 'In Fäustlingen wärmen sich die Finger gegenseitig.', 'Dans des moufles, les doigts se tiennent chaud.']),
  d(5, 'deer', ['the reindeer', 'das Rentier', 'le renne'], ['Female reindeer have antlers too.', 'Bei Rentieren haben auch die Weibchen ein Geweih.', 'Chez les rennes, les femelles ont aussi des bois.']),
  d(6, 'polarbear', ['the polar bear', 'der Eisbär', 'l’ours polaire'], ['Under its white fur, a polar bear has black skin.', 'Unter dem weißen Fell hat der Eisbär schwarze Haut.', 'Sous sa fourrure blanche, l’ours polaire a la peau noire.']),
  d(7, 'animal-penguin', ['the penguin', 'der Pinguin', 'le manchot'], ['Penguins cannot fly, but they are very good swimmers.', 'Pinguine können nicht fliegen, aber sehr gut schwimmen.', 'Les manchots ne savent pas voler, mais ils nagent très bien.']),
  d(8, 'cookie', ['the biscuit', 'der Keks', 'le biscuit'], ['In England people say "biscuit", in America "cookie".', 'In England sagt man „biscuit“, in Amerika „cookie“.', 'En Angleterre on dit « biscuit », en Amérique « cookie ».']),
  d(9, 'snowflake', ['the snowflake', 'die Schneeflocke', 'le flocon de neige'], ['A snowflake has six arms. Count them!', 'Eine Schneeflocke hat sechs Arme. Zähl mal nach!', 'Un flocon de neige a six branches. Compte-les !']),
  d(10, 'tangerine', ['the tangerine', 'die Mandarine', 'la mandarine'], ['Tangerines have lots of vitamin C.', 'Mandarinen haben viel Vitamin C.', 'Les mandarines contiennent beaucoup de vitamine C.']),
  d(11, 'bell', ['the bell', 'die Glocke', 'la cloche'], ['In the song "Jingle Bells", little bells ring on a sleigh.', 'Im Lied „Jingle Bells“ klingeln kleine Glocken an einem Schlitten.', 'Dans la chanson « Jingle Bells », des clochettes sonnent sur un traîneau.']),
  d(12, 'sled', ['the sledge', 'der Schlitten', 'la luge'], ['You ride a sledge down a hill. A sleigh is pulled by horses or reindeer.', 'Mit einem Schlitten fährt man den Berg hinunter. Einen großen Schlitten ziehen Pferde oder Rentiere.', 'On descend une colline en luge. Un traîneau est tiré par des chevaux ou des rennes.']),
  d(13, 'scarf', ['the scarf', 'der Schal', 'l’écharpe'], ['A scarf keeps your neck warm when it is cold outside.', 'Ein Schal hält den Hals warm, wenn es draußen kalt ist.', 'Une écharpe garde le cou au chaud quand il fait froid dehors.']),
  d(14, 'iceskate', ['the ice skate', 'der Schlittschuh', 'le patin à glace'], ['Water turns into ice at 0 degrees Celsius.', 'Wasser wird bei 0 Grad Celsius zu Eis.', 'L’eau se transforme en glace à 0 degré Celsius.']),
  d(15, 'cocoa', ['the hot chocolate', 'der Kakao', 'le chocolat chaud'], ['Hot chocolate is made from cocoa beans. They grow in warm countries such as Côte d’Ivoire, Ghana and Nigeria.', 'Kakao wird aus Kakaobohnen gemacht. Sie wachsen in warmen Ländern wie der Elfenbeinküste, Ghana und Nigeria.', 'Le chocolat est fait avec des fèves de cacao. Elles poussent dans des pays chauds comme la Côte d’Ivoire, le Ghana et le Nigeria.']),
  d(16, 'animal-owl', ['the owl', 'die Eule', 'la chouette'], ['Owls can turn their heads a long way round.', 'Eulen können ihren Kopf sehr weit herumdrehen.', 'Les chouettes peuvent tourner la tête très loin.']),
  d(17, 'xmas', ['the Christmas tree', 'der Tannenbaum', 'le sapin de Noël'], ['Fir trees stay green, even in winter.', 'Tannen bleiben auch im Winter grün.', 'Les sapins restent verts, même en hiver.']),
  d(18, 'notes', ['the song', 'das Lied', 'la chanson'], ['In winter many people sing songs together, like "Jingle Bells".', 'Im Winter singen viele Menschen zusammen Lieder, zum Beispiel „Jingle Bells“.', 'En hiver, beaucoup de gens chantent ensemble, par exemple « Vive le vent ».']),
  d(19, 'snow', ['the snow', 'der Schnee', 'la neige'], ['Snow is made of tiny ice crystals.', 'Schnee besteht aus winzigen Eiskristallen.', 'La neige est faite de minuscules cristaux de glace.']),
  d(20, 'animal-fox', ['the fox', 'der Fuchs', 'le renard'], ['In winter a fox grows a thicker coat to keep warm.', 'Im Winter bekommt der Fuchs ein dickeres Fell, um warm zu bleiben.', 'En hiver, le renard a un pelage plus épais pour avoir chaud.']),
  d(21, 'moon', ['the moon', 'der Mond', 'la lune'], ['In the northern half of the world, the longest night is around 21 December. Then the days get longer again.', 'Auf der Nordhalbkugel ist um den 21. Dezember die längste Nacht. Danach werden die Tage wieder länger.', 'Dans l’hémisphère Nord, la nuit la plus longue est vers le 21 décembre. Ensuite, les jours rallongent.']),
  d(22, 'ribbon', ['the bow', 'die Schleife', 'le nœud'], ['First paper, then a bow: that is how you wrap a present.', 'Erst Papier, dann eine Schleife: So packt man ein Geschenk ein.', 'D’abord du papier, puis un nœud : c’est comme ça qu’on emballe un cadeau.']),
  d(23, 'santa', ['Father Christmas', 'der Weihnachtsmann', 'le père Noël'], ['Father Christmas is called Santa Claus in America and le père Noël in France.', 'Der Weihnachtsmann heißt in Amerika Santa Claus und in Frankreich le père Noël.', 'Le père Noël s’appelle Santa Claus en Amérique et Father Christmas en Angleterre.']),
  d(24, 'gift', ['the present', 'das Geschenk', 'le cadeau'], ['In some countries presents come on 24 December, in others on the morning of 25 December.', 'In manchen Ländern gibt es die Geschenke am 24. Dezember, in anderen am Morgen des 25. Dezember.', 'Dans certains pays, les cadeaux arrivent le 24 décembre, dans d’autres le matin du 25 décembre.']),
]

/** Where each door sits in the 6 × 4 grid (mixed up, like a real calendar). */
export const GRID_ORDER = [17, 5, 22, 9, 1, 14, 11, 24, 3, 19, 7, 20, 2, 13, 8, 16, 23, 6, 21, 10, 15, 4, 18, 12]

/** The calendar is shown from 1 to 31 December. */
export const adventShown = (now: Date) => now.getMonth() === 11

/** A door can be opened from its own day in December (missed doors can still be opened later). */
export const canOpen = (day: number, now: Date) => now.getMonth() === 11 && now.getDate() >= day

const doorKey = (day: number, now: Date) => `${now.getFullYear()}-12-${String(day).padStart(2, '0')}`

export const isOpened = (p: Progress, day: number, now: Date) => (p.doors ?? []).includes(doorKey(day, now))

/** Opens a door (if allowed and still closed). */
export function openDoor(p: Progress, day: number, now: Date, ms = Date.now()): Progress {
  if (!canOpen(day, now) || isOpened(p, day, now)) return p
  return { ...p, doors: [...(p.doors ?? []), doorKey(day, now)], updatedAt: ms }
}

/** Sleeps until a door can be opened (0 when it can). */
export const sleepsUntil = (day: number, now: Date) => (now.getMonth() === 11 ? Math.max(0, day - now.getDate()) : day)

// ---- Christmas around the world ----

export interface ChristmasCountry {
  /** ISO code (flag-icons). */
  code: string
  name: Words
  emoji: string
  text: Words
}

export const CHRISTMAS_WORLD: ChristmasCountry[] = [
  {
    code: 'de',
    name: { en: 'Germany', de: 'Deutschland', fr: 'Allemagne' },
    emoji: 'candle',
    text: {
      en: 'In the four weeks before Christmas, one more candle is lit every Sunday on a wreath. Presents come on the evening of 24 December.',
      de: 'In den vier Wochen vor Weihnachten brennt jeden Sonntag eine Kerze mehr am Kranz. Die Geschenke gibt es am Abend des 24. Dezember.',
      fr: 'Pendant les quatre semaines avant Noël, on allume chaque dimanche une bougie de plus sur une couronne. Les cadeaux arrivent le soir du 24 décembre.',
    },
  },
  {
    code: 'gb',
    name: { en: 'United Kingdom', de: 'Großbritannien', fr: 'Royaume-Uni' },
    emoji: 'gift',
    text: {
      en: 'Children hang up a stocking. On the morning of 25 December it is full of little presents. At dinner two people pull a cracker until it goes bang.',
      de: 'Die Kinder hängen einen Strumpf auf. Am Morgen des 25. Dezember ist er voller kleiner Geschenke. Beim Essen ziehen zwei Leute an einem „Cracker“, bis er knallt.',
      fr: 'Les enfants accrochent une chaussette. Le matin du 25 décembre, elle est pleine de petits cadeaux. Au repas, deux personnes tirent sur un « cracker » jusqu’à ce qu’il éclate.',
    },
  },
  {
    code: 'ng',
    name: { en: 'Nigeria', de: 'Nigeria', fr: 'Nigeria' },
    emoji: 'party',
    text: {
      en: 'Many families travel to their home town to see their grandparents. There is jollof rice and chicken, and the weather is warm and dry: it is Harmattan time.',
      de: 'Viele Familien fahren in ihre Heimatstadt zu den Großeltern. Es gibt Jollof-Reis und Hähnchen, und es ist warm und trocken: Es ist Harmattan-Zeit.',
      fr: 'Beaucoup de familles rentrent dans leur ville d’origine voir les grands-parents. On mange du riz jollof et du poulet, et il fait chaud et sec : c’est la saison de l’harmattan.',
    },
  },
  {
    code: 'au',
    name: { en: 'Australia', de: 'Australien', fr: 'Australie' },
    emoji: 'beach',
    text: {
      en: 'In December it is summer there! Many people have Christmas outside, with a picnic or even on the beach.',
      de: 'Dort ist im Dezember Sommer! Viele feiern Weihnachten draußen, mit einem Picknick oder sogar am Strand.',
      fr: 'En décembre, c’est l’été là-bas ! Beaucoup de gens fêtent Noël dehors, avec un pique-nique ou même à la plage.',
    },
  },
  {
    code: 'us',
    name: { en: 'United States', de: 'USA', fr: 'États-Unis' },
    emoji: 'cookie',
    text: {
      en: 'Children leave out cookies and milk for Santa, and a carrot for the reindeer. Presents are under the tree on 25 December.',
      de: 'Die Kinder stellen Kekse und Milch für Santa Claus hin und eine Karotte für die Rentiere. Die Geschenke liegen am 25. Dezember unter dem Baum.',
      fr: 'Les enfants laissent des cookies et du lait pour le père Noël, et une carotte pour les rennes. Les cadeaux sont sous le sapin le 25 décembre.',
    },
  },
  {
    code: 'mx',
    name: { en: 'Mexico', de: 'Mexiko', fr: 'Mexique' },
    emoji: 'star',
    text: {
      en: 'At Christmas parties, children take turns to break open a colourful piñata full of sweets.',
      de: 'Auf Weihnachtsfesten schlagen die Kinder abwechselnd eine bunte Piñata voller Süßigkeiten auf.',
      fr: 'Aux fêtes de Noël, les enfants cassent à tour de rôle une piñata colorée pleine de bonbons.',
    },
  },
  {
    code: 'se',
    name: { en: 'Sweden', de: 'Schweden', fr: 'Suède' },
    emoji: 'light',
    text: {
      en: 'On 13 December, Lucia Day, children dress in white, carry candles and sing, bringing light into the darkest time of the year.',
      de: 'Am 13. Dezember, dem Lucia-Tag, ziehen Kinder weiße Kleider an, tragen Kerzen und singen. Sie bringen Licht in die dunkelste Zeit des Jahres.',
      fr: 'Le 13 décembre, jour de la Sainte-Lucie, les enfants s’habillent en blanc, portent des bougies et chantent : ils apportent de la lumière dans la période la plus sombre de l’année.',
    },
  },
  {
    code: 'is',
    name: { en: 'Iceland', de: 'Island', fr: 'Islande' },
    emoji: 'shoe',
    text: {
      en: 'There, 13 Yule Lads come, one each night. Children who have been good find a little gift in their shoe by the window in the morning.',
      de: 'Dort kommen 13 Weihnachtsgesellen, einer pro Nacht. Kinder, die lieb waren, finden morgens eine Kleinigkeit in ihrem Schuh am Fenster.',
      fr: 'Là-bas, 13 lutins de Noël viennent, un par nuit. Les enfants qui ont été sages trouvent le matin un petit cadeau dans leur chaussure, près de la fenêtre.',
    },
  },
]

// ---- Christmas words: picture → the right word ----

export interface WordRound {
  door: Door
  /** The language of the words to choose from. */
  ask: Lang
  /** Three words in a mixed-up order, the right one among them. */
  choices: string[]
}

/** At least this many words before the game starts (from 3 December). */
export const MIN_WORDS = 3

/** The door words to play with: the doors that can be opened so far. */
export const playableDoors = (now: Date) => DOORS.filter((door) => canOpen(door.day, now))

/** One round: a door and two other words of the same language (English, or the app language). Pure (tested). */
export function wordRound(doors: Door[], appLang: Lang, rnd: () => number = Math.random): WordRound | null {
  if (doors.length < MIN_WORDS) return null
  const door = doors[Math.floor(rnd() * doors.length)]
  const ask: Lang = appLang === 'en' || rnd() < 0.5 ? 'en' : appLang
  const rest = doors.filter((x) => x !== door)
  const wrong: string[] = []
  while (wrong.length < 2) wrong.push(rest.splice(Math.floor(rnd() * rest.length), 1)[0].word[ask])
  const choices = [door.word[ask], ...wrong]
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[choices[i], choices[j]] = [choices[j], choices[i]]
  }
  return { door, ask, choices }
}
