import { Injectable, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { catchError, firstValueFrom, throwError } from 'rxjs';

//Proxy dos índices econômicos (IGP-M/IPCA), que vivem no microsserviço de imóveis (mesma URL do módulo imoveis/irrf)
@Injectable()
export class IndicesService {
    private baseUrl: string;

    constructor(private readonly httpService: HttpService, private configService: ConfigService) {
        let url = this.configService.get('IMOVEIS_MICROSERVICE_URL') || 'http://localhost:3003';
        if (url.endsWith('/')) {
            url = url.slice(0, -1);
        }
        this.baseUrl = `${url}/indices`;
    }

    private handleError(e: any) {
        console.error('\n🚨 ERRO DE COMUNICAÇÃO NO GATEWAY (Índices) 🚨');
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

    async listar(tipo: string | undefined, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(this.baseUrl, { headers: this.getHeaders(user), params: tipo ? { tipo } : {} }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async buscarUltimo(tipo: string, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/${tipo}/ultimo`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async buscarExterno(tipo: string, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/${tipo}/externo`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async buscarPorId(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/${id}`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async criar(criarIndiceDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.post(this.baseUrl, criarIndiceDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async atualizar(id: number, atualizarIndiceDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/${id}`, atualizarIndiceDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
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
