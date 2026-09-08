import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { EncryptIdInterceptor } from '@common/interceptors/ecnrypt-id.interceptor';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  // Enable shutdown hooks so Prisma's onModuleDestroy gets triggered when app shuts down
  app.enableShutdownHooks();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  app.useGlobalInterceptors(new EncryptIdInterceptor());

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  logger.log(`Server is running on port ${port}`);
}
bootstrap();
