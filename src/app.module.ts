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

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    HttpModule.register({ global: true }),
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
