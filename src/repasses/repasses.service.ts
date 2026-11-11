import { Injectable, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { catchError, firstValueFrom, throwError } from 'rxjs';
//"import * as X from 'form-data'" com esModuleInterop embrulha o módulo CJS num objeto cujo construtor
//real fica em ".default" — mesmo cuidado já tomado em imoveis.service.ts.
import FormData from 'form-data';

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

    private getHeaders(user: any, additionalHeaders: any = {}) {
        return {
            Authorization: `Bearer ${user?.rawToken}`,
            'x-user-id': user?.sub || user?.id,
            'x-user-role': user?.role,
            'x-user-email': user?.email,
            ...additionalHeaders,
        };
    }

    //Reconstrói o multipart recebido (campos + arquivo opcional) e repassa pro microsserviço — mesmo
    //padrão de uploadDespesaPdf/uploadContratoPdf em imoveis.service.ts.
    private montarFormData(dto: Record<string, string>, file?: Express.Multer.File) {
        const formData = new FormData();
        Object.entries(dto || {}).forEach(([chave, valor]) => {
            if (valor !== undefined && valor !== null && valor !== '') formData.append(chave, valor);
        });
        if (file) {
            formData.append('file', file.buffer, { filename: file.originalname || 'comprovante-repasse', contentType: file.mimetype });
        }
        return formData;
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

    async criar(dto: Record<string, string>, file: Express.Multer.File | undefined, user: any) {
        const formData = this.montarFormData(dto, file);
        const { data } = await firstValueFrom(
            this.httpService.post(this.baseUrl, formData, { headers: this.getHeaders(user, formData.getHeaders()) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async atualizar(id: number, dto: Record<string, string>, file: Express.Multer.File | undefined, user: any) {
        const formData = this.montarFormData(dto, file);
        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/${id}`, formData, { headers: this.getHeaders(user, formData.getHeaders()) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    //Soft-delete — aberto a USER e ADMIN (ver controller).
    async remover(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.delete(`${this.baseUrl}/${id}`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    //Exclusão definitiva — ADMIN-only (ver controller).
    async removerDefinitivo(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.delete(`${this.baseUrl}/${id}/hard`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async baixarComprovante(id: number, user: any): Promise<{ buffer: Buffer; contentType: string; contentDisposition: string }> {
        const response = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/${id}/comprovante`, {
                headers: this.getHeaders(user),
                responseType: 'arraybuffer',
            }).pipe(catchError(this.handleError))
        );
        return {
            buffer: Buffer.from(response.data),
            contentType: String(response.headers['content-type'] || 'application/octet-stream'),
            contentDisposition: String(response.headers['content-disposition'] || `attachment; filename="comprovante-repasse-${id}.pdf"`),
        };
    }
}
