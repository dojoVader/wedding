import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { ConfigService } from '@nestjs/config'
import { AppModule } from './app.module.js'
import { configureApp } from './app.js'

async function bootstrap() {
  const app = configureApp(await NestFactory.create(AppModule))
  app.enableShutdownHooks()
  await app.listen(Number(app.get(ConfigService).get('PORT')) || 8080)
}
bootstrap()
