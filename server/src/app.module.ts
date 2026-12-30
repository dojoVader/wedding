import { Module } from '@nestjs/common'
import { ThrottlerModule } from '@nestjs/throttler'
import { TypeOrmModule } from '@nestjs/typeorm'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { validateEnv } from './config.js'
import { dataSourceOptions } from './db/data-source.js'
import { Session } from './admin/entities/session.entity.js'
import { Family } from './tickets/entities/family.entity.js'
import { Ticket } from './tickets/entities/ticket.entity.js'
import { Rsvp } from './tickets/entities/rsvp.entity.js'
import { TicketsService } from './tickets/tickets.service.js'
import { RsvpService } from './tickets/rsvp.service.js'
import { AdminTicketsController, RsvpController } from './tickets/tickets.controller.js'
import { HelloController } from './hello.controller.js'
import { AdminController } from './admin/admin.controller.js'
import { AuthService } from './admin/auth.service.js'
import { AsoebiOrder } from './asoebi/entities/asoebi-order.entity.js'
import { AsoebiAccessService } from './asoebi/asoebi-access.service.js'
import { AsoebiService } from './asoebi/asoebi.service.js'
import { AdminAsoebiController, AsoebiController } from './asoebi/asoebi.controller.js'
import { GuestPhoto } from './photos/entities/guest-photo.entity.js'
import { PhotosService } from './photos/photos.service.js'
import { AdminPhotosController, PhotosController } from './photos/photos.controller.js'
import { SmsMessage } from './sms/entities/sms-message.entity.js'
import { SmsSettings } from './sms/entities/sms-settings.entity.js'
import { SmsService } from './sms/sms.service.js'
import { AdminSmsController, SmsWebhookController } from './sms/sms.controller.js'

@Module({
  imports: [
    // Reads ../.env when run from server/ (npm run dev). In Docker there is no file
    // and docker-compose passes the variables in. Real environment variables win.
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '../.env', validate: validateEnv }),
    // Pending migrations are applied when the server starts.
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...dataSourceOptions((key) => config.get<string>(key)),
        migrationsRun: true,
      }),
    }),
    TypeOrmModule.forFeature([Session, Family, Ticket, Rsvp, AsoebiOrder, GuestPhoto, SmsSettings, SmsMessage]),
    // Applied where ThrottlerGuard is used: 5 per minute per IP by default
    // (admin login); the RSVP form overrides it with @Throttle.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 5 }],
      errorMessage: 'Too many attempts. Please wait a moment and try again.',
    }),
  ],
  controllers: [
    HelloController,
    AdminController,
    RsvpController,
    AdminTicketsController,
    AsoebiController,
    AdminAsoebiController,
    PhotosController,
    AdminPhotosController,
    SmsWebhookController,
    AdminSmsController,
  ],
  providers: [AuthService, TicketsService, RsvpService, AsoebiService, AsoebiAccessService, PhotosService, SmsService],
})
export class AppModule {}
