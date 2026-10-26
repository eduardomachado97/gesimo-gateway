import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Request, Response, NextFunction } from 'express';

//Dá a toda requisição um "código de rastreio" (reaproveita o que o front já mandou em X-Request-Id, ou
//gera um novo) e loga qualquer resposta de erro (status >= 400) com ele — cobre tanto falha de
//autenticação (JwtMiddleware) quanto falha de qualquer rota de proxy, sem precisar alterar nenhum
//controller/service existente. O front lê esse mesmo id de volta pelo header de resposta e o mostra
//na mensagem de erro (ver mensagemDeErro em gesimo-front), fechando o ciclo de rastreio.
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const idRastreio = (req.headers['x-request-id'] as string) || randomUUID();
    req.headers['x-request-id'] = idRastreio;
    res.setHeader('X-Request-Id', idRastreio);

    res.on('finish', () => {
      if (res.statusCode >= 400) {
        console.error(`[${idRastreio}] ${req.method} ${req.originalUrl} -> ${res.statusCode}`);
      }
    });

    next();
  }
}
