import { Injectable, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { catchError, firstValueFrom, throwError } from 'rxjs';

//Proxy dos dois Recibos de Aluguel (locador e locatário), que vivem no microsserviço de imóveis como
//dois módulos distintos — RecibosLocadorModule e RecibosLocatarioModule — sob "recibos/locador" e
//"recibos/locatario" (mesma URL base do módulo imoveis/irrf/indices). O gateway em si não precisa
//dessa separação (é só um proxy fino, sem lógica de negócio), por isso continua num único módulo aqui.
@Injectable()
export class RecibosService {
    private baseUrl: string;

    constructor(private readonly httpService: HttpService, private configService: ConfigService) {
        let url = this.configService.get('IMOVEIS_MICROSERVICE_URL') || 'http://localhost:3003';
        if (url.endsWith('/')) {
            url = url.slice(0, -1);
        }
        this.baseUrl = `${url}/recibos`;
    }

    private handleError(e: any) {
        console.error('\n🚨 ERRO DE COMUNICAÇÃO NO GATEWAY (Recibos) 🚨');
        console.error('Motivo exato:', e.message);
        console.error('Destino tentado:', e.config?.url);
        console.error('------------------------------------\n');

        return throwError(() => new HttpException(e.response?.data || 'Erro Interno', e.response?.status || 500));
    }

    private getHeaders(user: any) {
        return {
            Authorization: `Bearer ${user?.rawToken}`,
            'x-user-id': user?.sub || user?.id,
            'x-user-role': user?.role,
            'x-user-email': user?.email,
        };
    }

    async montarRecibo(publico: 'locador' | 'locatario' | 'locador/grupo', params: Record<string, string>, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/${publico}/aluguel`, { headers: this.getHeaders(user), params }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async baixarPdf(publico: 'locador' | 'locatario' | 'locador/grupo', params: Record<string, string>, user: any): Promise<{ buffer: Buffer; nomeArquivo: string }> {
        const response = await firstValueFrom(
            this.httpService
                .get(`${this.baseUrl}/${publico}/aluguel/pdf`, { headers: this.getHeaders(user), params, responseType: 'arraybuffer' })
                .pipe(catchError(this.handleError))
        );

        const disposicao: string = response.headers['content-disposition'] || '';
        const nomeArquivoUtf8 = disposicao.match(/filename\*=UTF-8''([^;]+)/)?.[1];
        const nomeArquivo = nomeArquivoUtf8
            ? decodeURIComponent(nomeArquivoUtf8)
            : disposicao.match(/filename="(.+)"/)?.[1] || 'recibo-de-aluguel.pdf';

        return { buffer: Buffer.from(response.data), nomeArquivo };
    }
}
