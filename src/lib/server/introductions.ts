import type { Cat } from './catalogue'
import { selection } from './selection'

// Short details from ops/catalogue.json, matched to the published opening so
// a renamed cat, an edited introduction or a translation can take precedence.
const lines: Record<string, [string, string]> = {
  Aizac: [
    'Aizac ist einer von Doras Schützlingen mit einer',
    'Dora begleitet ihn schon lange durch seine Krankheit.',
  ],
  Alani: [
    'Die süsse Lady gehört zu Hadirs Kolonie. Sie ist eher',
    'Eine sanfte, eher zurückhaltende Katze.',
  ],
  Aliana: [
    'Dieses hübsche Lady gehört zu Hadirs Kolonie und',
    'Braucht noch Zeit, um Menschen zu vertrauen.',
  ],
  Amara: [
    'Amara ist Hadirs Mama und Rockys Weggefährtin. Die',
    'Fast immer mit Hadir und Rocky unterwegs.',
  ],
  Amber: [
    'Piroska pickte Amber auf, um sie kastrieren zu lassen',
    'Piroska suchte für sie einen sicheren Platz.',
  ],
  Anuk: [
    'Anuk ist eine echte Strassenkatze und den Menschen',
    'Kennt Piroska seit Jahren und hält lieber Abstand.',
  ],
  Aragorn: [
    'Wir freuen uns sehr, euch heute Aragorn vorstellen zu',
    'Stand eines Tages vor Doras Tür.',
  ],
  Aunty: [
    'Aunty erschien im Juni 2025 gleichzeitig mit',
    'Kam zusammen mit Moccachino in die Kolonie.',
  ],
  Ayla: [
    'Ayla gehört bereits seit längerer Zeit zu Hadirs',
    'Gehört schon lange zu Hadirs Kolonie.',
  ],
  Azjar: [
    'Azjar ist der dritte rote Kater im Bunde, der sich',
    'Der dritte rote Kater in Blackys Kolonie.',
  ],
  Bamboo: [
    'Bamboo gehört zu denjenigen, die wir dieses Jahr',
    'Schaut auch mal bei Piroska am Haus vorbei.',
  ],
  Bell: [
    'Bell gehört zu den Katzen, die Dora im vergangenen',
    'Dora rettete sie als kleines Kätzchen.',
  ],
  Biriba: [
    'Biriba lebt in Jackys Kolonie. Als Piroska sie fand',
    'Piroska pflegte sie und ihre Jungen.',
  ],
  Blacky: [
    'Als Piroska Blacky fand, war er gerade einmal drei',
    'War erst drei Monate alt, als Piroska ihn fand.',
  ],
  Bobas: [
    'Vor sechs Jahren entdeckte Dora beim Füttern ihrer',
    'Dora entdeckte ihn bei ihrer Futterrunde.',
  ],
  Bonita: [
    'Diese süsse rote Lady fand einmal mehr ihren Weg zu',
    'Liess sich gleich von Piroska streicheln.',
  ],
  Buzz: [
    'Dora war am Arbeiten, als sie eine Arbeitskollegin',
    'Dora hörte sein Miauen aus einem Busmotor.',
  ],
  Cali: [
    'Das ist Cali, die Schwester von Beauty – inzwischen',
    'Beautys Schwester ist schon eine ältere Dame.',
  ],
  Calimero: [
    'Calimero tauchte anfangs Jahr (2023) Piroska Haus auf',
    'Kam zu Piroskas Haus und blieb einfach da.',
  ],
  Cara: [
    'Cara gehört bereits seit langem zu einer von Piroskas',
    'Carlitos Mama lebt in einer von Piroskas Kolonien.',
  ],
  Chandani: [
    'Chandani gehört bereits seit langem zu Hadirs',
    'Lebt schon lange in Hadirs Kolonie.',
  ],
  Charlie: [
    'Seit Anfang September 2024 schlich sich dieser süsse',
    'Schlich sich immer wieder zu Blackys Kolonie.',
  ],
  Chocco: [
    'Zusammen mit seinem Bruder und seiner kranken Mutter',
    'Kroch mit seiner Familie aus einer Kiste.',
  ],
  Cloclo: [
    'Zusammen mit Tuli, der leider bereits verstorben ist,',
    'Kommt seit Jahren zu Piroskas Futterstelle am Haus.',
  ],
  Cocco: [
    'Cocco ist Channels, die leider mittlerweile verstorben ist,',
    'Klettert am liebsten hoch hinaus.',
  ],
  Cocoras: [
    'Cocoras tauchte im April erstmals humpelnd in einer',
    'Kam humpelnd an und wurde von Piroska gesund gepflegt.',
  ],
  'Coral & Rose': [
    'Diese beiden älteren Ladies gehören schon lange zu',
    'Zwei ältere Damen aus Matia Mous Kolonie.',
  ],
  'Cruella De Ville': [
    'Cruella ist leider ein ganz schwieriger Fall und',
    'Kümmerte sich liebevoll um ihre vielen Kitten.',
  ],
  Diana: [
    'Diana ist die Tochter unserer Lizzie und lebt',
    'Lebt mit ihrer Mama Lizzie in Charmys Kolonie.',
  ],
  'Die Lulis': [
    'Piroska fand Mama Merry in Matia Mous Kolonie',
    'Die drei kamen bei Piroska zur Welt.',
  ],
  Diemo: [
    'Diemo tauchte vor Kurzem (Sommer 2026) in Cocoras’',
    'Hat sich in Cocoras’ Kolonie gut eingelebt.',
  ],
  Dijaolaki: [
    'Dijaolaki hieß eigentlich vorher Fifika wie ihre Mutter,',
    'Hiess früher Fifika, genau wie ihre Mama.',
  ],
  Dilara: [
    'Die Geschichte dieses süßen Mädchens, das wir damals',
    'War bei KatzenHerz zuerst als „Kiosk-Girl“ bekannt.',
  ],
  Elodos: [
    'Vor einer Weile tauchte dieses hübsche Mädel (dachten',
    'War anfangs in Blackys Kolonie kaum zu erreichen.',
  ],
  Eros: [
    'Eros tauchte Ende 2024 in einer von Piroskas',
    'Tauchte Ende 2024 in einer von Piroskas Kolonien auf.',
  ],
  Esmeralda: [
    'Diese süße Mieze mit der speziellen Zeichnung und',
    'Trägt ein kleines Herz auf der Brust.',
  ],
  Fifika: [
    'Als Piroska Fifika fand, lebte sie an einem',
    'Piroska brachte sie mit zwei anderen Katzen in ihre Hauptkolonie.',
  ],
  Freddy: [
    'Dieses süsse und bescheidene Kerlchen ist ebenfalls ein',
    'Ein treues Mitglied von Selenas Kolonie.',
  ],
  Gandalf: [
    'Als Gandalf bei Piroska auftauchte, hinterliess er zunächst',
    'Hielt Piroska nachts mit seiner Stimme wach.',
  ],
  Garfield: [
    'Vor etwa neun Jahren beschloss Dora, sich endlich',
    'Dora hörte ihn nachts im Strassenlärm miauen.',
  ],
  Gloria: [
    'Eigentlich wollte Piroska für die hübsche Gloria ein',
    'Fühlt sich draussen bei Prince wohler als im Haus.',
  ],
  Hatty: [
    'Hatty kam zu uns, weil sie an einer',
    'Piroska half ihr durch eine schmerzhafte Entzündung.',
  ],
  Hou: [
    'Vor etwa acht Jahren war Dora gerade auf',
    'Sass als winziges Kätzchen mitten auf der Strasse.',
  ],
  Imani: ['Imani gehört zu Charmys Kolonie, die leider an', 'Gehört zu Charmys Kolonie.'],
  Jaro: ['Jaro wurde von uns kastriert und da er', 'Blieb eine Zeit lang zur Pflege bei Piroska.'],
  'John Ross': [
    'Dieses süsse Kerlchen, mit einer ganz speziellen Stimme,',
    'Hat eine ganz unverwechselbare Stimme.',
  ],
  Jolly: [
    'Jolly gehört noch nicht lange zu Blackys Kolonie,',
    'Fand sich in Blackys Kolonie erstaunlich schnell zurecht.',
  ],
  Kaia: [
    'Kaia ist Fifikas Tochter, lebt auch mit ihr',
    'Lebt mit ihrer Mama Fifika in derselben Kolonie.',
  ],
  Kongo: [
    'Dieser Kater stand bei Piroska seit ein paar',
    'Bekam seinen Namen von Piroska beim Tierarzt.',
  ],
  Kotopoulos: [
    'Einigen von euch kommt diese Geschichte wahrscheinlich bekannt',
    'War bei KatzenHerz früher als Hlios bekannt.',
  ],
  Larry: [
    'Larry fand den Weg in eine von Piroskas',
    'Piroska konnte seine offenen Wunden behandeln.',
  ],
  Leti: [
    'Leti ist, zusammen mit ihrer Schwester, regelmässig an',
    'Kommt mit ihrer Schwester zum Fressen. Beide sind sehr scheu.',
  ],
  Levin: [
    'Levin tauchte den Sommer durch immer wieder mal',
    'Ein älterer, liebenswerter Kater aus Hadirs Kolonie.',
  ],
  Lilly: [
    'Diese süße Mieze lebt in einer Kolonie, die',
    'Geniesst es, wenn man ihr Aufmerksamkeit schenkt.',
  ],
  Lillyfee: [
    'Lillyfee kam als kleines, verängstigtes Kitten zu Dora',
    'Kam als verängstigtes Kätzchen zu Dora.',
  ],
  Lina: [
    'Auch Lina gehört leider zu den Katzen, die',
    'Piroska nahm sie nach dem Aussetzen in ihre Obhut.',
  ],
  Lizzie: [
    'Lizzie lebt schon seit längerer Zeit in Charmys',
    'Lebt mit ihrer Tochter Diana in Charmys Kolonie.',
  ],
  'Luli 3': [
    'Luli 3 ist der Bruder unserer beiden „Luli-Geschwister“',
    'Hat das Herz einer älteren Dame erobert und lebt bei ihr.',
  ],
  Lulutziko: [
    'Lulutziko wusste ganz genau, wo er hingehört. Vor',
    'Besuchte Piroska immer wieder auf ihrem Fensterbrett.',
  ],
  Lumi: [
    'Lumi ist eine liebenswerte Streunerin, die regelmässig in',
    'Schaut regelmässig zum Fressen in Doras Hof vorbei.',
  ],
  Majesty: [
    'Majesty ist der Papa unserer Yara und gehört,',
    'Yaras Papa ist genauso scheu wie seine Tochter.',
  ],
  Malia: [
    'Als Piroska Malia fand, war sie ca. drei',
    'War etwa drei Monate alt, als Piroska sie fand.',
  ],
  Manolito: ['24 / 7 / 365… ist Piroska für', 'Kam mit seinem Bruder in Blackys Kolonie.'],
  Merlin: [
    'Als Piroska Merlin und seine Familie fand, war',
    'War noch ein Kitten, als Piroska seine Familie fand.',
  ],
  Mikesch: [
    'Der süsse Mikesch gehört seit März 2023 zu',
    'Fühlt sich seit 2023 in Princes Kolonie wohl.',
  ],
  Minerva: [
    'Minerva gehört zu derselben kleinen Kolonie wie unsere',
    'Eine Seniorin, die regelmässig zur Futterstelle kommt.',
  ],
  Minko: [
    'Als Minko zum ersten Mal auftauchte, erschreckte er',
    'Überraschte seine Betreuerin mit einem Sprung vom Vordach.',
  ],
  Minosh: [
    'Als Piroska Minosh zum ersten Mal begegnete, ging',
    'Brauchte Hilfe, als Piroska ihn zum ersten Mal traf.',
  ],
  Mirabelle: [
    'Diese hübsche Lady gehört zu einer kleineren Kolonie,',
    'Lebt in einer kleinen Kolonie, die Piroska betreut.',
  ],
  '': [
    'Dieser hübsche Tiger-Bub lebt bereits seit einer ganzen',
    'Hat sich in Blackys Kolonie in Piroskas Herz geschlichen.',
  ],
  Mookai: [
    'Diese kleine Schönheit hält sich immer irgendwo rund',
    'Weiss genau, wo es bei Charmys Kolonie Futter gibt.',
  ],
  Moritz: [
    'Moritz wurde vor einiger Zeit von uns kastriert',
    'Hat bei Mara und den anderen seinen Platz gefunden.',
  ],
  Mystico: [
    'Mystico tauchte im Sommer 2025 plötzlich in einer',
    'Ein verschmuster und zutraulicher Kater.',
  ],
  Pierina: [
    'Auch dieses Mädel wurde letzte Woche (September 2023)',
    'Tauchte im Herbst 2023 in Hadirs Kolonie auf.',
  ],
  Pippilotta: [
    'Pippilotta und ihr Bruder, Turbo, tauchten anfangs Jahr',
    'Kam zusammen mit ihrem Bruder Turbo zu Piroskas Kolonie.',
  ],
  Raya: [
    'Raya kam als kleines, verängstigtes Kitten zu Dora',
    'Brauchte als kleines Kätzchen Zeit, um bei Dora anzukommen.',
  ],
  RedBoy: ['RedBoy gehört zu Hadirs Kolonie und wurde dieses', 'Gehört zu Hadirs Kolonie.'],
  Rocky: [
    'Rocky sieht leider immer etwas „angeschlagen“ aus, ist',
    'Ein lieber Kater, der Ärger lieber aus dem Weg geht.',
  ],
  Sachiko: [
    'Sachiko tauchte im März in Blackys Kolonie auf',
    'Tauchte im März in Blackys Kolonie auf.',
  ],
  Saira: [
    'Auch unsere Saira reiht sich bei denjenigen ein,',
    'Piroska begegnete ihr im Spätsommer 2025 zum ersten Mal.',
  ],
  Sany: [
    'Sany gehört schon lange zu unseren Mitfutter-Katzen, sie',
    'Eine stille Begleiterin an der Futterstelle.',
  ],
  Schnucki: [
    'Schnucki ist Amelies Schwester und eigentlich immer die',
    'Ist beim Füttern fast immer die Erste.',
  ],
  Selena: [
    'Diese liebenswürdige und bescheidene Katze begleitet Piroska auch',
    'Lebt mit Matia Mou und Mandy-Malou zusammen.',
  ],
  Sharalanda: [
    'Sharalanda wurde vor kurzem von uns kastriert und',
    'Suchte sich selbst einen Platz in Maras Kolonie aus.',
  ],
  Sharky: [
    'Sharky lebte mit mehreren anderen Katzen an einem',
    'Ein zutraulicher kleiner Tigerkater.',
  ],
  Soley: [
    'Unsere Soley lebte zuerst in Mookais Kolonie, die',
    'Lebt heute mit Matia Mou und Mandy-Malou zusammen.',
  ],
  Solfari: [
    'Solfari gehört schon seit langer Zeit zu Piroskas',
    'Gehört schon lange zu Piroskas Nachtkolonie.',
  ],
  Sporos: [
    '2018 fand Dora ein winziges Fellknäuel bei einer',
    'Dora fand ihn als winziges Fellknäuel an einer Futterstelle.',
  ],
  Strolchi: ['Strolchi ist ein Sohn von Rockyna und der', 'Rockynas Sohn und der Bruder von Susi.'],
  Susi: [
    'Susi ist die Tochter von Rockyna und die',
    'Rockynas Tochter und die Schwester von Strolchi.',
  ],
  Tereza: [
    'Terezas Geschichte begann alles andere als schön. Sie',
    'Wurde mit drei Geschwistern viel zu früh von der Mama getrennt.',
  ],
  Tigrito: [
    'Tigrito fand den Weg zu uns, wie so',
    'Brauchte Hilfe, als er in einer von Piroskas Kolonien auftauchte.',
  ],
  Turbo: [
    'Turbo und seine Schwester, Pippilotta, tauchten anfangs Jahr',
    'Kam zusammen mit seiner Schwester Pippilotta zur Kolonie.',
  ],
  WhiteSocks: [
    'WhiteSocks ist der Bruder von RedBoy und ist',
    'RedBoys Bruder kommt in Hadirs Kolonie zum Fressen.',
  ],
  Yara: [
    'Dieses bildhübsche Mädchen zu sichern, war für Piroska',
    'Piroska half ihr mit viel Geduld an einem Sonntagnachmittag.',
  ],
  Yeti: [
    'Dieses süsse Kerlchen tauchte plötzlich bei Piroska Zuhause',
    'Stand eines Tages hungrig vor Piroskas Tür.',
  ],
}
export function introduction(cat: Cat) {
  const personality = cat.personality?.trim()
  const original = selection.find(
    (row) => row.id === cat.id && row.name === cat.name && row.personality === personality,
  )
  if (original && cat.language === 'de') {
    if (cat.name === 'Onkel') return 'Kümmert sich liebevoll um die Kleinen.'
    if (cat.name === 'Pirate') return 'Schmiegt seinen Kopf in eine Hand.'
    if (cat.name === 'Azhar') return 'Hat langsam Vertrauen zu den Menschen gefasst.'
  }
  if (personality) return personality
  const entry = Object.hasOwn(lines, cat.name ?? '') && lines[cat.name ?? '']
  if (entry && cat.language === 'de' && cat.story.startsWith(entry[0])) return entry[1]
  const first = cat.story.trim().match(/^.{12,92}?[.!?](?=\s|$)/u)?.[0]
  return first && !/ursprüngliche Beitrag|keine Geschichte|^Wir freuen uns/i.test(first)
    ? first
    : ''
}
