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
  const entry = cat.name && Object.hasOwn(lines, cat.name) && lines[cat.name]
  if (entry && cat.language === 'de' && cat.story.startsWith(entry[0])) return entry[1]
  const first = cat.story.trim().match(/^.{12,92}?[.!?](?=\s|$)/u)?.[0]
  return first && !/ursprüngliche Beitrag|keine Geschichte|^Wir freuen uns/i.test(first)
    ? first
    : ''
}
