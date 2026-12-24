import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
  type RegistrationResponseJSON,
  type AuthenticationResponseJSON,
} from '@simplewebauthn/server'
import { createAuthEndpoint, sessionMiddleware } from 'better-auth/api'
import { setSessionCookie } from 'better-auth/cookies'
import { z } from 'zod'
import type { Sql } from 'postgres'
import { error } from '@sveltejs/kit'

export async function options(locals: App.Locals, registration: boolean) {
  const { sid, user, origin } = locals
  const sql = locals.db.$client
  const rpID = new URL(origin).hostname
  const keys = await sql<
    { id: string }[]
  >`select id from passkeys where "userId"=${user} and revoked is null`
  if (registration) {
    const [permit] = await sql`select from enrolments where session=${sid} and expires>now()`
    if (!permit || keys.length >= 2) error(403)
  } else if (!keys.length) error(403)
  const result = registration
    ? await generateRegistrationOptions({
        rpID,
        rpName: 'KatzenHerz',
        userName: 'KatzenHerz Redaktion',
        userID: new TextEncoder().encode(user),
        excludeCredentials: keys,
        authenticatorSelection: { userVerification: 'required', residentKey: 'preferred' },
      })
    : await generateAuthenticationOptions({
        rpID,
        userVerification: 'required',
        allowCredentials: keys,
      })
  await sql`insert into challenges values(${sid},${result.challenge},${registration},now()+interval '2 minutes')
 on conflict(session) do update set challenge=excluded.challenge,registration=excluded.registration,expires=excluded.expires`
  return result
}

// Invoked only by the internal server API. Better Auth signs the rotated cookie.
export function passkeyPlugin(sql: Sql, origin: string) {
  return {
    id: 'editor-passkey',
    endpoints: {
      finishPasskey: createAuthEndpoint(
        '/editor/finish',
        {
          method: 'POST',
          use: [sessionMiddleware],
          body: z.object({
            response: z.custom<AuthenticationResponseJSON | RegistrationResponseJSON>(
              (v) => !!v && typeof v === 'object',
            ),
          }),
        },
        async (ctx) => {
          const { session, user } = ctx.context.session
          const response = ctx.body.response
          const [challenge] =
            await sql`delete from challenges where session=${session.id} and expires>now() returning *`
          if (!challenge || !user.emailVerified) error(403)
          const expected = {
            expectedOrigin: origin,
            expectedRPID: new URL(origin).hostname,
            expectedChallenge: challenge.challenge,
            requireUserVerification: true,
          }
          const registration = challenge.registration
          const [key] =
            await sql`select * from passkeys where "userId"=${user.id} and id=${response.id} and revoked is null`
          if (!registration && !key) error(403)
          const result = registration
            ? await verifyRegistrationResponse({
                ...expected,
                response: response as RegistrationResponseJSON,
              })
            : await verifyAuthenticationResponse({
                ...expected,
                response: response as AuthenticationResponseJSON,
                credential: {
                  id: key.id,
                  publicKey: Buffer.from(key.publicKey, 'base64url'),
                  counter: key.counter,
                },
              })
          if (!result.verified) error(403)
          const next = registration
            ? null
            : await ctx.context.internalAdapter.createSession(user.id)
          await sql.begin(async (tx) => {
            const [active] = await tx`select from staff g join sessions s on s."userId"=g."userId"
 where g.active and g."userId"=${user.id} and s.id=${session.id} and s."expiresAt">now()
 and s."createdAt">now()-interval '15 minutes' for update`
            if (!active) error(403)
            if ('registrationInfo' in result) {
              const [grant] =
                await tx`delete from enrolments where session=${session.id} and expires>now() returning *`
              const keys =
                await tx`select id from passkeys where "userId"=${user.id} and revoked is null`
              if (
                !grant ||
                keys.length >= 2 ||
                (keys.length && !keys.some((k) => k.id === grant.approvedBy))
              )
                error(403)
              const cred = result.registrationInfo.credential
              await tx`insert into passkeys(id,"userId","publicKey",counter) values(${cred.id},${user.id},${Buffer.from(cred.publicKey).toString('base64url')},${cred.counter})`
            } else {
              if (!next) error(403)
              const [updated] =
                await tx`update passkeys set counter=${result.authenticationInfo.newCounter}
 where id=${key.id} and counter=${key.counter} and revoked is null returning id`
              if (!updated) error(403)
              await tx`delete from sessions where id=${session.id}`
              await tx`insert into elevated(session,credential) values(${next.id},${key.id})`
            }
            await tx`insert into audit(actor,action,target,request) values(${user.id},${registration ? 'key-added' : 'editor-verified'},${response.id},gen_random_uuid())`
          })
          if (next) await setSessionCookie(ctx, { session: next, user })
          return { verified: !!next }
        },
      ),
    },
  }
}
