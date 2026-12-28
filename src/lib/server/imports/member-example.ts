import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'
import type { Sql } from 'postgres'
import type { storage } from '../media/storage'
import { z } from 'zod'

async function examplePdf(year: number, total: number) {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([595, 842])
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  page.drawText('KatzenHerz', { x: 55, y: 754, size: 28, color: rgb(0.65, 0.18, 0.3), font: bold })
  page.drawText('Spendenbescheinigung ' + year, { x: 55, y: 680, size: 23 })
  page.drawText('MUSTER  /  STAGING  /  NICHT STEUERLICH VERWENDBAR', {
    x: 55,
    y: 618,
    size: 14,
    font: bold,
  })
  page.drawText('Simulierte Beiträge im Kalenderjahr ' + year, { x: 55, y: 544, size: 16 })
  page.drawText('CHF ' + (total / 100).toFixed(2), { x: 55, y: 501, size: 22, font: bold })
  page.drawText('Danke für deine Hilfe für die Katzen in Griechenland!', {
    x: 55,
    y: 421,
    size: 16,
  })
  return Buffer.from(await pdf.save())
}

// Called only by the isolated content preparation CLI. Never run on application startup.
export async function exampleMember(sql: Sql, media: ReturnType<typeof storage>, address: string) {
  const email = z.email().parse(address).toLowerCase()
  const assets: string[] = []
  try {
    await sql.begin(async (tx) => {
      const [staff] = await tx`select "userId" id from staff where active for share`
      const campaigns =
        await tx`select id,revision from campaigns order by released desc nulls last,id limit 3`
      const cats =
        await tx`select a.id,a.name,p.id photo,p.alt,coalesce(jsonb_array_length(r.content->'gallery'),0) extras
 from animals a join profiles p on p."animalId"=a.id and p.current and p.rights and p."publishedAt" is not null
 join profile_publications r on r.revision=p.id
 where a.listed and a.available and not a.memorial and a.name is not null order by extras desc,a.id limit 3`
      if (!staff || cats.length !== 3 || campaigns.length !== 3)
        throw Error('Missing fixture prerequisites')
      const [user] =
        await tx`insert into users(name,email,"emailVerified","websiteLocale") values('Joshua',${email},true,'de') on conflict(email) do nothing returning id`
      if (!user) throw Error('Refusing to overwrite an existing account')
      const owner = user.id
      const [clock] =
        await tx`select extract(year from now() at time zone 'Europe/Zurich')::int as "year"`
      const year = clock.year
      const ago = (days: number) => new Date(Date.now() - days * 86400000).toISOString()
      const id = () => crypto.randomUUID()
      const order = async (
        amount: number,
        created: string,
        animal: string | null = null,
        campaign: number | null = null,
      ) => {
        const target = campaign === null ? null : campaigns[campaign]
        const contract = id()
        await tx`insert into payment_orders(id,request,payer,animal,campaign,"campaignVersion",method,rappen,status,locale,created)
 values(${contract},gen_random_uuid(),${owner},${animal},${target?.id ?? null},${target?.revision ?? null},'PayPal',${amount},'paid','de',${created})`
        return async (date: string, period = 0, end?: string, failed = false) => {
          const event = id(),
            reference = 'demo-' + event,
            kind = failed ? 'failed' : 'paid'
          await tx`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred,processed,result,received)
 values(${event},${reference},${contract},'PayPal','kh-local','CHF',${amount},${kind},${period},${date},${date},${kind},${date})`
          if (!failed) {
            const [entry] =
              await tx`insert into ledger(event,reference,intent,period,amount,currency,booked,accepted) values(${event},${reference},${contract},${period},${amount},'CHF',${date},true) returning id`
            if (end)
              await tx`insert into coverage(contract,period,entry,starts,ends) values(${contract},${period},${entry.id},${date},${end})`
          }
          return contract
        }
      }
      async function question(
        animal: string | null,
        body: string,
        answer?: string,
        topic: number | null = null,
      ) {
        const thread = id()
        await tx`insert into questions(id,animal,asker,"contactTopic",locale) values(${thread},${animal},${owner},${topic},'de')`
        await tx`insert into question_messages(id,question,author,answer,body) values(${thread},${thread},${owner},false,${body})`
        if (answer)
          await tx`insert into question_messages(id,question,author,answer,body) values(gen_random_uuid(),${thread},${staff.id},true,${answer})`
      }
      for (const [i, cat] of cats.entries()) {
        const ended = i === 2,
          late = i === 1
        const due = ago([-19, 1, 80][i])
        const dates =
          await tx`select ${due}::timestamptz-make_interval(months=>n) d from generate_series(3,0,-1)n order by n desc`
        const anchor = dates[0].d
        const pay = await order([2500, 1500, 5000][i], anchor, cat.id)
        for (let n = 0; n < 3; n++) await pay(dates[n].d, n, dates[n + 1].d)
        const [o] =
          await tx`select id from payment_orders where payer=${owner} and animal=${cat.id}`
        await tx`insert into mandates(contract,state,anchor,due,period,failure,cancelled,confirmed,"stopKind") values(${o.id},${ended ? 'cancelled' : 'active'},${anchor},${due},2,${late ? due : null},${ended ? due : null},${ended ? due : null},${ended ? 'cancel' : null})`
        if (late) await pay(due, 3, undefined, true)
        if (!ended) await tx`insert into favourites("userId","animalId") values(${owner},${cat.id})`
        const stories = [
          [
            'Heute war der beste Platz auf der Mauer schon früh besetzt. Von dort aus lässt sich prima beobachten, wer zum Frühstück kommt.',
            'Nach dem Fressen war Zeit für eine lange Streicheleinheit. Danke, dass du diese kleinen Momente möglich machst!',
          ],
          [
            'Beim Rascheln der Futtertüte ging es heute im Galopp zum Napf. Danach wurde erst einmal ausgiebig das Gesicht geputzt.',
            'Unter dem Olivenbaum haben wir heute ein neues Lieblingsplätzchen entdeckt. Wir schicken dir ein Foto und liebe Grüsse!',
          ],
          [
            'Heute hat eine Feder im Wind für viel Aufregung gesorgt. Zum Glück war genug Platz zum Springen und Toben.',
            'Ein letzter Gruss aus deiner Patenzeit. Danke, dass du uns so lange beim Füttern und Versorgen unterstützt hast!',
          ],
        ][i]
        for (const [index, story] of stories.entries()) {
          const photo = await media.copyPublic(cat.photo + (index && cat.extras ? '/1' : ''))
          assets.push(photo)
          const at = ago((ended ? 80 : 0) + (index ? 4 : 38))
          const content = {
            story,
            caption: cat.name,
            alt: cat.alt || cat.name,
            translations: {},
            rights: true,
            transcript: '',
          }
          await tx`insert into supporter_updates(author,animal,recipient,content,photo,published,created) values(${staff.id},${cat.id},${owner},${JSON.stringify(content)}::jsonb,${photo},${at},${at})`
        }
        await question(
          cat.id,
          [
            'Was mag ' + cat.name + ' am liebsten?',
            'Wie geht es ' + cat.name + ' nach der Kontrolle?',
            'Wo schläft ' + cat.name + ' am liebsten?',
          ][i],
          [
            'Am liebsten ein ruhiges Plätzchen in der Sonne und ein paar Streicheleinheiten hinter den Ohren.',
            'Die Kontrolle ist gut verlaufen. Heute war der Appetit schon wieder richtig gut.',
            'Auf einer weichen Decke in einer geschützten Ecke der Terrasse.',
          ][i],
        )
      }
      await question(
        cats[0].id,
        'Hat ' + cats[0].name + ' inzwischen Freundschaft mit den anderen Katzen geschlossen?',
      )
      await question(
        null,
        'Wo finde ich meine jährliche Spendenbescheinigung?',
        'Unter Spendenübersicht und Spendenbescheinigungen kannst du jedes abgeschlossene Jahr als PDF herunterladen.',
        5,
      )
      await question(null, 'Kann ich euch beim nächsten Flohmarkt helfen?', undefined, 3)
      for (const [i, amount] of [3500, 7500, 4200].entries()) {
        const date = i === 2 ? ago(5) : new Date(Date.UTC(year - 2 + i, 6, 12, 10)).toISOString()
        const pay = await order(amount, date, null, i)
        await pay(date)
      }
      const general = await order(2000, ago(3))
      await general(ago(3))
      for (const y of [year - 2, year - 1]) {
        const [sum] =
          await tx`select sum(l."reportingChf")::int amount from ledger l join payment_orders o on o.id=l.intent where o.payer=${owner} and extract(year from l.booked at time zone 'Europe/Zurich')=${y}`
        const bytes = await examplePdf(y, sum.amount)
        await tx`insert into certificate_uploads(member,year,pdf,actor) values(${owner},${y},${bytes},${staff.id})`
      }
    })
  } catch (e) {
    await Promise.allSettled(assets.map((key) => media.erasePhoto('asset:' + key)))
    throw e
  }
}
