import { Module, MiddlewareConsumer, NestModule, RequestMethod } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { RolesModule } from './roles/roles.module';
import { LocadorModule } from './locador/locador.module';
import { ImoveisModule } from './imoveis/imoveis.module';
import { IrrfModule } from './irrf/irrf.module';
import { IndicesModule } from './indices/indices.module';
import { RecibosModule } from './recibos/recibos.module';
import { RepassesModule } from './repasses/repasses.module';
import { LocatariosModule } from './locatarios/locatarios.module';
import { ContasBancariasModule } from './contas-bancarias/contas-bancarias.module';
import { AgendamentosModule } from './agendamentos/agendamentos.module';
import { JwtMiddleware } from './auth/jwt.middleware';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    //timeout por chamada a um microsserviço — o retry automático (configurado em main.ts, na mesma
    //instância Axios compartilhada) cobre tanto esta chamada quanto a do JwtMiddleware ao auth-api
    HttpModule.register({ global: true, timeout: 10000 }),
    AuthModule,
    UsuariosModule,
    RolesModule,
    LocadorModule,
    ImoveisModule,
    IrrfModule,
    IndicesModule,
    RecibosModule,
    RepassesModule,
    LocatariosModule,
    ContasBancariasModule,
    AgendamentosModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    //Roda em TODA rota (inclusive as públicas e as que falham no JwtMiddleware) — só assim cobre
    //qualquer erro do gateway com um código de rastreio, não só os das rotas autenticadas.
    consumer.apply(RequestIdMiddleware).forRoutes('*');

    consumer
      .apply(JwtMiddleware)
      .exclude(
        { path: 'usuarios', method: RequestMethod.POST },
        { path: 'locadores/health', method: RequestMethod.GET },
        { path: 'locatarios/health', method: RequestMethod.GET },
        { path: 'imoveis/health', method: RequestMethod.GET }
      )
      .forRoutes(
        'agendamentos',
        'contas-bancarias',
        'imoveis',
        'indices',
        'irrf',
        'locadores',
        'locatarios',
        'recibos',
        'repasses',
        'roles',
        'usuarios'
      );
  }
}
