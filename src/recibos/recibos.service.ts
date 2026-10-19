import { Injectable, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { catchError, firstValueFrom, throwError } from 'rxjs';

//Proxy do Recibo de Aluguel, que vive no microsserviço de imóveis (mesma URL do módulo imoveis/irrf/indices)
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

    async montarRecibo(params: { idImovel: string; idLocador: string; competencia: string }, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/aluguel`, { headers: this.getHeaders(user), params }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async baixarPdf(params: Record<string, string>, user: any): Promise<{ buffer: Buffer; nomeArquivo: string }> {
        const response = await firstValueFrom(
            this.httpService
                .get(`${this.baseUrl}/aluguel/pdf`, { headers: this.getHeaders(user), params, responseType: 'arraybuffer' })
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
