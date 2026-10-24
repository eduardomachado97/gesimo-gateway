import { Injectable, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { catchError, firstValueFrom, throwError } from 'rxjs';

//Proxy da API de Repasses — microsserviço genuinamente separado (própria URL, próprio banco
//db_repasses), ao contrário de irrf/indices/recibos que reproxyam para o microsservico-imoveis.
@Injectable()
export class RepassesService {
    private baseUrl: string;

    constructor(private readonly httpService: HttpService, private configService: ConfigService) {
        let url = this.configService.get('REPASSES_MICROSERVICE_URL') || 'http://localhost:3005';
        if (url.endsWith('/')) {
            url = url.slice(0, -1);
        }
        this.baseUrl = `${url}/repasses`;
    }

    private handleError(e: any) {
        console.error('\n🚨 ERRO DE COMUNICAÇÃO NO GATEWAY (Repasses) 🚨');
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

    async listar(params: Record<string, string>, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(this.baseUrl, { headers: this.getHeaders(user), params }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async buscarPorChave(params: Record<string, string>, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/buscar`, { headers: this.getHeaders(user), params }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async buscarPorId(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/${id}`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async criar(criarRepasseDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.post(this.baseUrl, criarRepasseDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async atualizar(id: number, atualizarRepasseDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/${id}`, atualizarRepasseDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async remover(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.delete(`${this.baseUrl}/${id}`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }
}
