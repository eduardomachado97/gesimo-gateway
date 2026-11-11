import { Injectable, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { catchError, firstValueFrom, throwError } from 'rxjs';
//"import * as X from 'form-data'" com esModuleInterop embrulha o módulo CJS num objeto cujo construtor
//real fica em ".default" — "new X()" falhava com "FormData is not a constructor". O import default
//resolve o interop corretamente.
import FormData from 'form-data';

@Injectable()
export class ImoveisService {
    private baseUrl: string;

    constructor(private readonly httpService: HttpService, private configService: ConfigService) {
        let url = this.configService.get('IMOVEIS_MICROSERVICE_URL') || 'http://localhost:3003';
        if (url.endsWith('/')) {
            url = url.slice(0, -1);
        }
        this.baseUrl = url;
    }

    private handleError(e: any) {
        console.error('\n🚨 ERRO DE COMUNICAÇÃO NO GATEWAY 🚨');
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
            ...additionalHeaders
        };
    }

    // --- IMÓVEIS ---
    async createImovel(createImovelDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.post(`${this.baseUrl}/imoveis`, createImovelDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }
    
    async findAllImoveis(user: any, status?: string) {
        const { data } = await firstValueFrom(
            this.httpService
                .get(`${this.baseUrl}/imoveis`, { headers: this.getHeaders(user), params: status ? { status } : undefined })
                .pipe(catchError(this.handleError))
        );
        return data;
    }
    
    async findImoveisByLocador(idLocador: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/imoveis/locador/${idLocador}`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async findOneImovel(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/imoveis/${id}`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }
    
    async updateImovel(id: number, updateImovelDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/imoveis/${id}`, updateImovelDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }
    
    async removeImovel(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.delete(`${this.baseUrl}/imoveis/${id}`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async removeHardImovel(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.delete(`${this.baseUrl}/imoveis/${id}/hard`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async reativarImovel(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/imoveis/${id}/reativar`, {}, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    // --- CONTRATOS ---
    async createContrato(createContratoDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.post(`${this.baseUrl}/contratos`, createContratoDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async findAllContratos(filtros: { idImovel?: string; idLocatario?: string; idLocador?: string }, user: any) {
        // Só repassa os filtros que vieram preenchidos
        const params = Object.fromEntries(Object.entries(filtros).filter(([, valor]) => valor !== undefined && valor !== ''));
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/contratos`, { headers: this.getHeaders(user), params }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async findOneContrato(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/contratos/${id}`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async uploadContratoPdf(contratoId: string, file: Express.Multer.File, user: any) {
        const formData = new FormData();
        formData.append('file', file.buffer, { filename: file.originalname || 'contrato.pdf', contentType: file.mimetype });

        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/contratos/${contratoId}/arquivo`, formData, { 
                headers: this.getHeaders(user, formData.getHeaders()) 
            }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async updateContratoDados(id: number, atualizarContratoDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/contratos/${id}/dados`, atualizarContratoDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async renomearContrato(id: number, renomearContratoDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/contratos/${id}/nome`, renomearContratoDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async rescindirContrato(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/contratos/${id}/rescisao`, {}, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async removeHardContrato(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.delete(`${this.baseUrl}/contratos/${id}/hard`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async aplicarReajuste(id: number, aplicarReajusteDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/contratos/${id}/reajuste`, aplicarReajusteDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async listarReajustes(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/contratos/${id}/reajustes`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async downloadArquivoContrato(id: number, user: any): Promise<{ buffer: Buffer; contentType: string; contentDisposition: string }> {
        const response = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/contratos/${id}/arquivo`, {
                headers: this.getHeaders(user),
                responseType: 'arraybuffer',
            }).pipe(catchError(this.handleError))
        );
        return {
            buffer: Buffer.from(response.data),
            contentType: String(response.headers['content-type'] || 'application/pdf'),
            contentDisposition: String(response.headers['content-disposition'] || `attachment; filename="contrato-${id}.pdf"`),
        };
    }

    // --- DESPESAS ---
    async createDespesa(createDespesaDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.post(`${this.baseUrl}/despesas`, createDespesaDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async createDespesaParcelada(criarDespesaParceladaDto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.post(`${this.baseUrl}/despesas/parceladas`, criarDespesaParceladaDto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async findAllDespesas(idContrato: string | undefined, user: any) {
        const url = idContrato ? `${this.baseUrl}/despesas?idContrato=${idContrato}` : `${this.baseUrl}/despesas`;
        const { data } = await firstValueFrom(
            this.httpService.get(url, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async findDespesasPorImovel(idImovel: number, emAberto: string | undefined, user: any) {
        const params = emAberto ? { emAberto } : {};
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/despesas/imovel/${idImovel}`, { headers: this.getHeaders(user), params }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async atualizarCompetenciaDespesa(id: number, dto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/despesas/${id}/competencia`, dto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async uploadDespesaPdf(despesaId: string, file: Express.Multer.File | undefined, dataPagamentoStr: string, user: any) {
        const formData = new FormData();
        //O comprovante é opcional na baixa financeira (decisão do usuário) — "file" chega undefined
        //quando nenhum arquivo foi enviado, e não pode ser acessado incondicionalmente.
        if (file) {
            formData.append('file', file.buffer, { filename: file.originalname || 'comprovante.pdf', contentType: file.mimetype });
        }
        if (dataPagamentoStr) {
            formData.append('dataPagamento', dataPagamentoStr);
        }

        const { data } = await firstValueFrom(
            this.httpService.patch(`${this.baseUrl}/despesas/${despesaId}/pagamento`, formData, { 
                headers: this.getHeaders(user, formData.getHeaders()) 
            }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async downloadComprovante(id: number, user: any): Promise<{ buffer: Buffer; contentType: string; contentDisposition: string }> {
        const response = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/despesas/${id}/comprovante`, {
                headers: this.getHeaders(user),
                responseType: 'arraybuffer' // para baixar arquivo PDF/Buffer
            }).pipe(catchError(this.handleError))
        );
        //Repassa o Content-Type/Content-Disposition decididos pelo microsserviço (que detecta o tipo
        //real do arquivo pelos bytes — ver detectarTipoArquivo) em vez de fixar aqui no gateway, que
        //não tem como saber se o comprovante é um PDF ou uma foto.
        return {
            buffer: Buffer.from(response.data),
            contentType: String(response.headers['content-type'] || 'application/octet-stream'),
            contentDisposition: String(response.headers['content-disposition'] || `attachment; filename="comprovante-despesa-${id}.pdf"`),
        };
    }

    async removeDespesa(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.delete(`${this.baseUrl}/despesas/${id}`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async removeHardDespesa(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.delete(`${this.baseUrl}/despesas/${id}/hard`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    // --- MEMÓRIA DE CÁLCULO ---
    async prepararMemoriaCalculo(idImovel: number, competencia: string, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/memoria-calculo/imovel/${idImovel}/preparacao`, {
                headers: this.getHeaders(user), params: { competencia },
            }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async listarMemoriasCalculo(idImovel: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/memoria-calculo/imovel/${idImovel}/historico`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async listarTodasMemoriasCalculo(filtros: { competencia?: string; idImovel?: string }, user: any) {
        const params: Record<string, string> = {};
        if (filtros.competencia) params.competencia = filtros.competencia;
        if (filtros.idImovel) params.idImovel = filtros.idImovel;

        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/memoria-calculo`, { headers: this.getHeaders(user), params }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async gerarMemoriaCalculo(dto: any, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.post(`${this.baseUrl}/memoria-calculo`, dto, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async buscarMemoriaCalculo(id: number, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/memoria-calculo/${id}`, { headers: this.getHeaders(user) }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async baixarMemoriaCalculoExcel(id: number, user: any): Promise<{ buffer: Buffer; nomeArquivo: string }> {
        const response = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/memoria-calculo/${id}/excel`, {
                headers: this.getHeaders(user), responseType: 'arraybuffer',
            }).pipe(catchError(this.handleError))
        );

        //Prioriza o "filename*" (RFC 5987, UTF-8) para preservar acentos; cai para o "filename" plain se não houver.
        const disposicao: string = response.headers['content-disposition'] || '';
        const nomeArquivoUtf8 = disposicao.match(/filename\*=UTF-8''([^;]+)/)?.[1];
        const nomeArquivo = nomeArquivoUtf8
            ? decodeURIComponent(nomeArquivoUtf8)
            : disposicao.match(/filename="(.+)"/)?.[1] || `memoria-calculo-${id}.xlsx`;

        return { buffer: Buffer.from(response.data), nomeArquivo };
    }

    // --- INFORME DE RENDIMENTOS ---
    async montarInformeRendimentos(params: Record<string, string>, user: any) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/informe-rendimentos`, { headers: this.getHeaders(user), params }).pipe(catchError(this.handleError))
        );
        return data;
    }

    async baixarInformeRendimentosPdf(params: Record<string, string>, user: any): Promise<{ buffer: Buffer; nomeArquivo: string }> {
        const response = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/informe-rendimentos/pdf`, {
                headers: this.getHeaders(user), params, responseType: 'arraybuffer',
            }).pipe(catchError(this.handleError))
        );

        const disposicao: string = response.headers['content-disposition'] || '';
        const nomeArquivoUtf8 = disposicao.match(/filename\*=UTF-8''([^;]+)/)?.[1];
        const nomeArquivo = nomeArquivoUtf8
            ? decodeURIComponent(nomeArquivoUtf8)
            : disposicao.match(/filename="(.+)"/)?.[1] || 'informe-de-rendimentos.pdf';

        return { buffer: Buffer.from(response.data), nomeArquivo };
    }

    // --- HEALTH ---
    async checkHealth() {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/health`).pipe(catchError(this.handleError))
        );
        return data;
    }
}
