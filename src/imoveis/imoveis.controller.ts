import { Controller, Get, Post, Body, Delete, Param, Patch, Query, Req, UploadedFile, UseInterceptors, Res, UnauthorizedException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImoveisService } from './imoveis.service';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import type { Response } from 'express';

@ApiTags('imoveis')
@ApiBearerAuth()
@Controller('imoveis')
export class ImoveisController {
    constructor(private readonly imoveisService: ImoveisService) { }

    // --- IMÓVEIS ---
    @Post()
    @ApiOperation({ summary: 'Criar um imóvel' })
    create(@Body() createImovelDto: any, @Req() req: any) {
        return this.imoveisService.createImovel(createImovelDto, req.user);
    }
    
    @Get()
    @ApiOperation({ summary: 'Listar imóveis' })
    findAllImoveis(@Query('status') status: string, @Req() req: any) {
        return this.imoveisService.findAllImoveis(req.user, status);
    }

    // --- HEALTH ---
    @Get('health')
    @ApiOperation({ summary: 'Verificar status do microsserviço de imóveis' })
    checkHealth() {
        return this.imoveisService.checkHealth();
    }

    // Rotas literais (health, contratos, despesas, locador/:id) precisam ficar antes de @Get(':id'),
    // senão o Nest as trata como se fossem um ID.
    @Get('locador/:idLocador')
    @ApiOperation({ summary: 'Listar imóveis em que o locador é proprietário' })
    findImoveisByLocador(@Param('idLocador') idLocador: string, @Req() req: any) {
        return this.imoveisService.findImoveisByLocador(+idLocador, req.user);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar imóvel' })
    updateImovel(@Param('id') id: string, @Body() updateImovelDto: any, @Req() req: any) {
        return this.imoveisService.updateImovel(+id, updateImovelDto, req.user);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Remover imóvel' })
    removeImovel(@Param('id') id: string, @Req() req: any) {
        return this.imoveisService.removeImovel(+id, req.user);
    }

    @Delete(':id/hard')
    @ApiOperation({ summary: 'Remover imóvel definitivamente' })
    removeHardImovel(@Param('id') id: string, @Req() req: any) {
        if (!req?.user || req.user.role !== 'ADMIN') {
            throw new UnauthorizedException('Acesso negado. Apenas ADMIN pode realizar esta ação.');
        }

        return this.imoveisService.removeHardImovel(+id, req.user);
    }

    @Patch(':id/reativar')
    @ApiOperation({ summary: 'Reativar imóvel inativado' })
    reativarImovel(@Param('id') id: string, @Req() req: any) {
        if (!req?.user || req.user.role !== 'ADMIN') {
            throw new UnauthorizedException('Acesso negado. Apenas ADMIN pode realizar esta ação.');
        }

        return this.imoveisService.reativarImovel(+id, req.user);
    }

    // --- GRUPOS DE IMÓVEIS (Beta) ---
    @Get('grupos')
    @ApiOperation({ summary: 'Listar grupos de imóveis (com os IDs dos imóveis de cada um)' })
    findAllGrupos(@Req() req: any) {
        return this.imoveisService.findAllGrupos(req.user);
    }

    @Get('grupos/:id')
    @ApiOperation({ summary: 'Buscar um grupo com os dados completos dos seus imóveis' })
    findOneGrupo(@Param('id') id: string, @Req() req: any) {
        return this.imoveisService.findOneGrupo(+id, req.user);
    }

    @Post('grupos')
    @ApiOperation({ summary: 'Criar um grupo de imóveis' })
    createGrupo(@Body() body: any, @Req() req: any) {
        return this.imoveisService.createGrupo(body, req.user);
    }

    @Patch('grupos/:id')
    @ApiOperation({ summary: 'Alterar nome e/ou imóveis de um grupo' })
    updateGrupo(@Param('id') id: string, @Body() body: any, @Req() req: any) {
        return this.imoveisService.updateGrupo(+id, body, req.user);
    }

    @Delete('grupos/:id')
    @ApiOperation({ summary: 'Apagar um grupo (os imóveis não são apagados). ?encerrarContratos=true também encerra os contratos ativos deles' })
    removeGrupo(
        @Param('id') id: string,
        @Query('encerrarContratos') encerrarContratos: string,
        @Query('dataRescisao') dataRescisao: string,
        @Req() req: any,
    ) {
        return this.imoveisService.removeGrupo(+id, { encerrarContratos, dataRescisao }, req.user);
    }

    @Post('grupos/:id/unificar-contratos')
    @ApiOperation({ summary: 'Unificar contratos duplicados das lojas do grupo num só contrato compartilhado' })
    unificarContratosDoGrupo(@Param('id') id: string, @Body() body: any, @Req() req: any) {
        return this.imoveisService.unificarContratosDoGrupo(+id, body, req.user);
    }

    @Post('grupos/:id/encerrar-contratos')
    @ApiOperation({ summary: 'Encerrar de uma vez todos os contratos ativos dos imóveis do grupo' })
    encerrarContratosDoGrupo(@Param('id') id: string, @Body() body: any, @Req() req: any) {
        return this.imoveisService.encerrarContratosDoGrupo(+id, body, req.user);
    }

    // --- CONTRATOS ---
    @Post('contratos')
    @ApiOperation({ summary: 'Criar um contrato' })
    createContrato(@Body() createContratoDto: any, @Req() req: any) {
        return this.imoveisService.createContrato(createContratoDto, req.user);
    }

    @Get('contratos')
    @ApiOperation({ summary: 'Listar contratos (filtros opcionais: idImovel, idLocatario, idLocador; status=INATIVO lista os apagados)' })
    findAllContratos(
        @Query('idImovel') idImovel: string,
        @Query('idLocatario') idLocatario: string,
        @Query('idLocador') idLocador: string,
        @Query('status') status: string,
        @Req() req: any,
    ) {
        return this.imoveisService.findAllContratos({ idImovel, idLocatario, idLocador, status }, req.user);
    }

    @Get('contratos/:id')
    @ApiOperation({ summary: 'Buscar contrato por ID' })
    findOneContrato(@Param('id') id: string, @Req() req: any) {
        return this.imoveisService.findOneContrato(+id, req.user);
    }

    @Post('contratos/:id/locatarios')
    @ApiOperation({ summary: 'Vincular mais um locatário (co-locatário) a um contrato' })
    addLocatarioAoContrato(@Param('id') id: string, @Body() body: any, @Req() req: any) {
        return this.imoveisService.addLocatarioAoContrato(+id, body, req.user);
    }

    @Delete('contratos/:id/locatarios/:idLocatario')
    @ApiOperation({ summary: 'Desvincular um co-locatário do contrato' })
    removeLocatarioDoContrato(@Param('id') id: string, @Param('idLocatario') idLocatario: string, @Req() req: any) {
        return this.imoveisService.removeLocatarioDoContrato(+id, +idLocatario, req.user);
    }

    @Post('contratos/:id/imoveis')
    @ApiOperation({ summary: 'Incluir mais um imóvel num contrato ativo (contrato compartilhado)' })
    addImovelAoContrato(@Param('id') id: string, @Body() body: any, @Req() req: any) {
        return this.imoveisService.addImovelAoContrato(+id, body, req.user);
    }

    @Delete('contratos/:id/imoveis/:idImovel')
    @ApiOperation({ summary: 'Tirar um imóvel de um contrato compartilhado' })
    removeImovelDoContrato(@Param('id') id: string, @Param('idImovel') idImovel: string, @Req() req: any) {
        return this.imoveisService.removeImovelDoContrato(+id, +idImovel, req.user);
    }

    @Patch('contratos/:id/arquivo')
    @UseInterceptors(FileInterceptor('file'))
    @ApiOperation({ summary: 'Fazer upload de PDF de contratos' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
            },
        },
    })
    uploadContratoPdf(
        @Param('id') contratoId: string,
        @UploadedFile() file: Express.Multer.File,
        @Req() req: any
    ) {
        return this.imoveisService.uploadContratoPdf(contratoId, file, req.user);
    }

    @Post('contratos/:id/aditivos')
    @UseInterceptors(FileInterceptor('file'))
    @ApiOperation({ summary: 'Cadastrar um aditivo (PDF + vigência) num contrato' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: { type: 'string', format: 'binary' },
                dataInicio: { type: 'string', format: 'date' },
                dataFim: { type: 'string', format: 'date' },
                prorrogacao: { type: 'boolean' },
            },
        },
    })
    criarAditivo(
        @Param('id') contratoId: string,
        @Body() aditivoDto: { dataInicio: string; dataFim: string; prorrogacao?: string },
        @UploadedFile() file: Express.Multer.File,
        @Req() req: any
    ) {
        return this.imoveisService.criarAditivo(contratoId, aditivoDto, file, req.user);
    }

    @Patch('contratos/:id/aditivos/:idAditivo')
    @UseInterceptors(FileInterceptor('file'))
    @ApiOperation({ summary: 'Editar um aditivo (datas, prorrogação e/ou substituir o PDF)' })
    @ApiConsumes('multipart/form-data')
    atualizarAditivo(
        @Param('id') contratoId: string,
        @Param('idAditivo') idAditivo: string,
        @Body() aditivoDto: { dataInicio?: string; dataFim?: string; prorrogacao?: string },
        @UploadedFile() file: Express.Multer.File | undefined,
        @Req() req: any
    ) {
        return this.imoveisService.atualizarAditivo(contratoId, idAditivo, aditivoDto, file, req.user);
    }

    @Delete('contratos/:id/aditivos/:idAditivo')
    @ApiOperation({ summary: 'Excluir um aditivo (exclusão lógica)' })
    inativarAditivo(@Param('id') contratoId: string, @Param('idAditivo') idAditivo: string, @Req() req: any) {
        return this.imoveisService.inativarAditivo(contratoId, idAditivo, req.user);
    }

    @Delete('contratos/:id/aditivos/:idAditivo/hard')
    @ApiOperation({ summary: 'Excluir definitivamente um aditivo (ADMIN)' })
    removerAditivoDefinitivo(@Param('id') contratoId: string, @Param('idAditivo') idAditivo: string, @Req() req: any) {
        if (!req?.user || req.user.role !== 'ADMIN') {
            throw new UnauthorizedException('Acesso negado. Apenas ADMIN pode realizar esta ação.');
        }

        return this.imoveisService.removerAditivoDefinitivo(contratoId, idAditivo, req.user);
    }

    @Patch('contratos/:id/reativar')
    @ApiOperation({ summary: 'Reativar um contrato apagado (ADMIN)' })
    reativarContrato(@Param('id') id: string, @Req() req: any) {
        if (!req?.user || req.user.role !== 'ADMIN') {
            throw new UnauthorizedException('Acesso negado. Apenas ADMIN pode realizar esta ação.');
        }

        return this.imoveisService.reativarContrato(+id, req.user);
    }

    @Delete('contratos/:id')
    @ApiOperation({ summary: 'Excluir um contrato (exclusão lógica; libera o imóvel)' })
    removeContrato(@Param('id') id: string, @Req() req: any) {
        return this.imoveisService.removeContrato(+id, req.user);
    }

    @Get('contratos/:id/aditivos/:idAditivo/arquivo')
    @ApiOperation({ summary: 'Baixar o PDF de um aditivo do contrato' })
    async downloadArquivoAditivo(@Param('id') id: string, @Param('idAditivo') idAditivo: string, @Res() res: Response, @Req() req: any) {
        const { buffer, contentType, contentDisposition } = await this.imoveisService.downloadArquivoAditivo(+id, +idAditivo, req.user);
        res.set({ 'Content-Type': contentType, 'Content-Disposition': contentDisposition });
        res.send(buffer);
    }

    @Patch('contratos/:id/dados')
    @ApiOperation({ summary: 'Atualizar dados de um contrato' })
    updateContratoDados(@Param('id') id: string, @Body() atualizarContratoDto: any, @Req() req: any) {
        return this.imoveisService.updateContratoDados(+id, atualizarContratoDto, req.user);
    }

    @Patch('contratos/:id/nome')
    @ApiOperation({ summary: 'Renomear um contrato (disponível em qualquer status)' })
    renomearContrato(@Param('id') id: string, @Body() renomearContratoDto: any, @Req() req: any) {
        return this.imoveisService.renomearContrato(+id, renomearContratoDto, req.user);
    }

    @Patch('contratos/:id/rescisao')
    @ApiOperation({ summary: 'Rescindir um contrato' })
    rescindirContrato(@Param('id') id: string, @Req() req: any) {
        return this.imoveisService.rescindirContrato(+id, req.user);
    }

    @Delete('contratos/:id/hard')
    @ApiOperation({ summary: 'Remover contrato definitivamente' })
    removeHardContrato(@Param('id') id: string, @Req() req: any) {
        if (!req?.user || req.user.role !== 'ADMIN') {
            throw new UnauthorizedException('Acesso negado. Apenas ADMIN pode realizar esta ação.');
        }

        return this.imoveisService.removeHardContrato(+id, req.user);
    }

    @Patch('contratos/:id/reajuste')
    @ApiOperation({ summary: 'Aplicar um reajuste anual ao contrato (grava o histórico e atualiza o valorAluguel vigente)' })
    aplicarReajuste(@Param('id') id: string, @Body() aplicarReajusteDto: any, @Req() req: any) {
        return this.imoveisService.aplicarReajuste(+id, aplicarReajusteDto, req.user);
    }

    @Get('contratos/:id/reajustes')
    @ApiOperation({ summary: 'Listar o histórico de reajustes de um contrato' })
    listarReajustes(@Param('id') id: string, @Req() req: any) {
        return this.imoveisService.listarReajustes(+id, req.user);
    }

    @Get('contratos/:id/arquivo')
    @ApiOperation({ summary: 'Baixar o PDF digitalizado do contrato' })
    async downloadArquivoContrato(@Param('id') id: string, @Res() res: Response, @Req() req: any) {
        const { buffer, contentType, contentDisposition } = await this.imoveisService.downloadArquivoContrato(+id, req.user);
        res.set({ 'Content-Type': contentType, 'Content-Disposition': contentDisposition });
        res.send(buffer);
    }


    // --- DESPESAS ---
    @Post('despesas')
    @ApiOperation({ summary: 'Lançar de despesas' })
    createDespesa(@Body() createDespesaDto: any, @Req() req: any) {
        return this.imoveisService.createDespesa(createDespesaDto, req.user);
    }

    @Post('despesas/grupo')
    @ApiOperation({ summary: 'Lançar uma despesa comum a vários imóveis de um grupo (uma por imóvel, mesmo valor)' })
    createDespesaGrupo(@Body() body: any, @Req() req: any) {
        return this.imoveisService.createDespesaGrupo(body, req.user);
    }

    @Post('despesas/parceladas')
    @ApiOperation({ summary: 'Lançar um valor total já dividido em várias parcelas (ex.: IPTU em 10x)' })
    createDespesaParcelada(@Body() criarDespesaParceladaDto: any, @Req() req: any) {
        return this.imoveisService.createDespesaParcelada(criarDespesaParceladaDto, req.user);
    }

    @Get('despesas')
    @ApiOperation({ summary: 'Listar despesas' })
    findAllDespesas(@Query('idContrato') idContrato: string, @Req() req: any) {
        return this.imoveisService.findAllDespesas(idContrato, req.user);
    }

    @Get('despesas/imovel/:idImovel')
    @ApiOperation({ summary: 'Listar despesas de um imóvel (todos os contratos). ?emAberto=true filtra as em aberto' })
    findDespesasPorImovel(@Param('idImovel') idImovel: string, @Query('emAberto') emAberto: string, @Req() req: any) {
        return this.imoveisService.findDespesasPorImovel(+idImovel, emAberto, req.user);
    }

    @Patch('despesas/:id')
    @ApiOperation({ summary: 'Corrigir os dados (descrição, valor, tipo, vencimento, competência) de uma despesa já lançada' })
    atualizarDespesa(@Param('id') id: string, @Body() dto: any, @Req() req: any) {
        return this.imoveisService.atualizarDespesa(+id, dto, req.user);
    }

    @Patch('despesas/:id/competencia')
    @ApiOperation({ summary: 'Corrigir o mês de referência (competência) de uma despesa já lançada' })
    atualizarCompetenciaDespesa(@Param('id') id: string, @Body() dto: any, @Req() req: any) {
        return this.imoveisService.atualizarCompetenciaDespesa(+id, dto, req.user);
    }

    @Patch('despesas/:id/pagamento')
    @UseInterceptors(FileInterceptor('file'))
    @ApiOperation({ summary: 'Liquidar despesa e fazer upload de comprovante' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                    description: 'Arquivo do comprovante (opcional)'
                },
                dataPagamento: {
                    type: 'string',
                    format: 'date'
                }
            },
            required: ['dataPagamento']
        },
    })
    uploadDespesaPdf(
        @Param('id') despesaId: string,
        @UploadedFile() file: Express.Multer.File | undefined,
        @Body('dataPagamento') dataPagamento: string,
        @Req() req: any
    ) {
        return this.imoveisService.uploadDespesaPdf(despesaId, file, dataPagamento, req.user);
    }

    @Get('despesas/:id/comprovante')
    @ApiOperation({ summary: 'Baixar comprovante de despesa' })
    async downloadComprovante(@Param('id') id: string, @Res() res: Response, @Req() req: any) {
        const { buffer, contentType, contentDisposition } = await this.imoveisService.downloadComprovante(+id, req.user);
        res.set({ 'Content-Type': contentType, 'Content-Disposition': contentDisposition });
        res.send(buffer);
    }

    @Delete('despesas/:id')
    @ApiOperation({ summary: 'Deletar despesa' })
    removeDespesa(@Param('id') id: string, @Req() req: any) {
        return this.imoveisService.removeDespesa(+id, req.user);
    }

    @Delete('despesas/:id/hard')
    @ApiOperation({ summary: 'Remover despesa definitivamente' })
    removeHardDespesa(@Param('id') id: string, @Req() req: any) {
        if (!req?.user || req.user.role !== 'ADMIN') {
            throw new UnauthorizedException('Acesso negado. Apenas ADMIN pode realizar esta ação.');
        }

        return this.imoveisService.removeHardDespesa(+id, req.user);
    }

    // --- MEMÓRIA DE CÁLCULO ---
    @Get('memoria-calculo/imovel/:idImovel/preparacao')
    @ApiOperation({ summary: 'Dados para montar a tela de geração da memória de cálculo' })
    prepararMemoriaCalculo(@Param('idImovel') idImovel: string, @Query('competencia') competencia: string, @Req() req: any) {
        return this.imoveisService.prepararMemoriaCalculo(+idImovel, competencia, req.user);
    }

    @Get('memoria-calculo/imovel/:idImovel/historico')
    @ApiOperation({ summary: 'Listar as memórias de cálculo já geradas para um imóvel' })
    listarMemoriasCalculo(@Param('idImovel') idImovel: string, @Req() req: any) {
        return this.imoveisService.listarMemoriasCalculo(+idImovel, req.user);
    }

    @Get('memoria-calculo')
    @ApiOperation({ summary: 'Listar as memórias de cálculo já geradas, de todos os imóveis (filtros opcionais: competencia, idImovel)' })
    listarTodasMemoriasCalculo(@Query('competencia') competencia: string, @Query('idImovel') idImovel: string, @Req() req: any) {
        return this.imoveisService.listarTodasMemoriasCalculo({ competencia, idImovel }, req.user);
    }

    @Post('memoria-calculo')
    @ApiOperation({ summary: 'Gerar (ou reutilizar) a memória de cálculo de um mês' })
    gerarMemoriaCalculo(@Body() dto: any, @Req() req: any) {
        return this.imoveisService.gerarMemoriaCalculo(dto, req.user);
    }

    // Memória de cálculo do GRUPO: rotas com mais segmentos, declaradas antes de 'memoria-calculo/:id'
    @Get('memoria-calculo/grupo/:idGrupo/preparacao')
    @ApiOperation({ summary: 'Dados para montar a tela de geração da memória de cálculo de um grupo' })
    prepararMemoriaGrupo(@Param('idGrupo') idGrupo: string, @Query('competencia') competencia: string, @Req() req: any) {
        return this.imoveisService.prepararMemoriaGrupo(+idGrupo, competencia, req.user);
    }

    @Get('memoria-calculo/grupo/:idGrupo/historico')
    @ApiOperation({ summary: 'Listar as memórias de cálculo já geradas para um grupo' })
    listarMemoriasGrupo(@Param('idGrupo') idGrupo: string, @Req() req: any) {
        return this.imoveisService.listarMemoriasGrupo(+idGrupo, req.user);
    }

    @Post('memoria-calculo/grupo')
    @ApiOperation({ summary: 'Gerar (ou reutilizar) a memória de cálculo de um grupo num mês' })
    gerarMemoriaGrupo(@Body() dto: any, @Req() req: any) {
        return this.imoveisService.gerarMemoriaGrupo(dto, req.user);
    }

    @Get('memoria-calculo/grupo/documento/:id/excel')
    @ApiOperation({ summary: 'Baixar a memória de cálculo do grupo em Excel (.xlsx)' })
    async baixarMemoriaGrupoExcel(@Param('id') id: string, @Res() res: Response, @Req() req: any) {
        const { buffer, nomeArquivo } = await this.imoveisService.baixarMemoriaGrupoExcel(+id, req.user);

        const nomeArquivoAscii = nomeArquivo.normalize('NFD').replace(/[̀-ͯ]/g, '');
        res.set({
            'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition': `attachment; filename="${nomeArquivoAscii}"; filename*=UTF-8''${encodeURIComponent(nomeArquivo)}`,
        });
        res.send(buffer);
    }

    @Get('memoria-calculo/:id')
    @ApiOperation({ summary: 'Buscar uma memória de cálculo já gerada' })
    buscarMemoriaCalculo(@Param('id') id: string, @Req() req: any) {
        return this.imoveisService.buscarMemoriaCalculo(+id, req.user);
    }

    @Get('memoria-calculo/:id/excel')
    @ApiOperation({ summary: 'Baixar a memória de cálculo em Excel (.xlsx)' })
    async baixarMemoriaCalculoExcel(@Param('id') id: string, @Res() res: Response, @Req() req: any) {
        const { buffer, nomeArquivo } = await this.imoveisService.baixarMemoriaCalculoExcel(+id, req.user);

        //Repassa o nome com acentos preservados (RFC 5987), com fallback ASCII no "filename" plain.
        const nomeArquivoAscii = nomeArquivo.normalize('NFD').replace(/[̀-ͯ]/g, '');
        res.set({
            'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition': `attachment; filename="${nomeArquivoAscii}"; filename*=UTF-8''${encodeURIComponent(nomeArquivo)}`,
        });
        res.send(buffer);
    }

    // --- INFORME DE RENDIMENTOS ---
    // Rotas literais, declaradas antes de ':id' — "informe-rendimentos" sozinho bateria com :id, já que
    // ambos têm só 1 segmento (ver o mesmo cuidado em 'despesas', 'contratos' etc. acima).
    @Get('informe-rendimentos')
    @ApiOperation({ summary: 'Prévia (JSON) do Informe de Rendimentos de um locador, num imóvel, num ano' })
    montarInformeRendimentos(@Query() query: Record<string, string>, @Req() req: any) {
        return this.imoveisService.montarInformeRendimentos(query, req.user);
    }

    @Get('informe-rendimentos/grupo')
    @ApiOperation({ summary: 'Prévia (JSON) do Informe de Rendimentos de um locador, num grupo de imóveis, num ano' })
    montarInformeRendimentosGrupo(@Query() query: Record<string, string>, @Req() req: any) {
        return this.imoveisService.montarInformeRendimentos(query, req.user, '/grupo');
    }

    @Get('informe-rendimentos/grupo/pdf')
    @ApiOperation({ summary: 'Baixar o Informe de Rendimentos do grupo em PDF' })
    async baixarInformeRendimentosGrupoPdf(@Query() query: Record<string, string>, @Res() res: Response, @Req() req: any) {
        const { buffer, nomeArquivo } = await this.imoveisService.baixarInformeRendimentosPdf(query, req.user, '/grupo');

        const nomeArquivoAscii = nomeArquivo.normalize('NFD').replace(/[̀-ͯ]/g, '');
        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${nomeArquivoAscii}"; filename*=UTF-8''${encodeURIComponent(nomeArquivo)}`,
        });
        res.send(buffer);
    }

    @Get('informe-rendimentos/pdf')
    @ApiOperation({ summary: 'Baixar o Informe de Rendimentos em PDF' })
    async baixarInformeRendimentosPdf(@Query() query: Record<string, string>, @Res() res: Response, @Req() req: any) {
        const { buffer, nomeArquivo } = await this.imoveisService.baixarInformeRendimentosPdf(query, req.user);

        const nomeArquivoAscii = nomeArquivo.normalize('NFD').replace(/[̀-ͯ]/g, '');
        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${nomeArquivoAscii}"; filename*=UTF-8''${encodeURIComponent(nomeArquivo)}`,
        });
        res.send(buffer);
    }

    // --- IMÓVEL POR ID (deve ser a última rota GET com um único segmento dinâmico) ---
    @Get(':id')
    @ApiOperation({ summary: 'Buscar imóvel por ID' })
    findOneImovel(@Param('id') id: string, @Req() req: any) {
        return this.imoveisService.findOneImovel(+id, req.user);
    }

}
