import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { HttpService } from '@nestjs/axios';
import axiosRetry, { exponentialDelay, isNetworkOrIdempotentRequestError } from 'axios-retry';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // "Content-Disposition" e "X-Request-Id" precisam ser expostos explicitamente: por padrão o CORS não
  // deixa o JS do front (origem diferente, :5173 x :4000) ler esses cabeçalhos, só o navegador os usa
  // internamente — sem isso, o nome do arquivo de downloads (ex.: a Memória de Cálculo) e o código de
  // rastreio de erro nunca chegam ao front.
  app.enableCors({ exposedHeaders: ['Content-Disposition', 'X-Request-Id'] });

  // HttpModule está registrado como global (app.module.ts) — existe UMA instância de HttpService em
  // todo o gateway, então configurar o retry aqui cobre automaticamente as 12 rotas de proxy E a
  // chamada do JwtMiddleware ao auth-api, sem precisar tocar em nenhuma delas. Backoff exponencial com
  // jitter (padrão de mercado) e só reforça erro de rede ou 5xx em métodos idempotentes — nunca reenvia
  // um POST que já pode ter mutado dado no microsserviço de destino.
  axiosRetry(app.get(HttpService).axiosRef, {
    retries: 3,
    retryDelay: exponentialDelay,
    retryCondition: isNetworkOrIdempotentRequestError,
    shouldResetTimeout: true,
  });

  // Configuração do Swagger
  const config = new DocumentBuilder()
    .setTitle('GesImo Gateway API')
    .setDescription('API Gateway para o sistema GesImo')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.PORT ?? 4000);
}
bootstrap();
