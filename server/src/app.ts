import { BadRequestException, INestApplication, ValidationPipe } from '@nestjs/common'
import { NestExpressApplication } from '@nestjs/platform-express'
import cookieParser from 'cookie-parser'
import type { ValidationError } from 'class-validator'

// The first problem found, looking inside nested objects and lists too.
function firstMessage(errors: ValidationError[]): string | undefined {
  for (const e of errors) {
    if (e.constraints) return Object.values(e.constraints)[0]
    const nested = firstMessage(e.children ?? [])
    if (nested) return nested
  }
}

// Shared by main.ts and the tests, so both run the app the same way.
export function configureApp(app: INestApplication) {
  app.setGlobalPrefix('api')
  app.use(cookieParser())
  // KudiSMS doesn't say how it labels its delivery reports, so take them as plain text
  // whatever the label, and read the JSON ourselves.
  ;(app as NestExpressApplication).useBodyParser('text', {
    type: (req) => !!req.url?.startsWith('/api/sms/webhook/'),
    limit: '20kb',
  })
  // Checks request bodies against their DTO classes (class-validator), dropping
  // unknown fields. Answers with the first problem as one readable message.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: (errors) => new BadRequestException(firstMessage(errors) ?? 'Invalid request.'),
    }),
  )
  // Every request comes through exactly one proxy, nginx. Trusting one hop makes
  // req.ip the address nginx saw (the last X-Forwarded-For entry, which nginx adds
  // itself) and req.secure reflect HTTPS. Earlier entries come from the visitor and
  // are ignored, so they can't fake their IP to dodge the login limit.
  ;(app as NestExpressApplication).set('trust proxy', 1)
  return app
}
