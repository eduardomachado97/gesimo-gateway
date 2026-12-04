import { Controller, Get, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { RecibosService } from './recibos.service';

function definirHeaderDownload(res: Response, nomeArquivo: string) {
    //Mesma estratégia de nome de arquivo com acento da Memória de Cálculo (RFC 5987): "filename"
    //plain vira um fallback ASCII, "filename*" carrega o nome real em UTF-8.
    const nomeArquivoAscii = nomeArquivo.normalize('NFD').replace(/[̀-ͯ]/g, '');
    res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${nomeArquivoAscii}"; filename*=UTF-8''${encodeURIComponent(nomeArquivo)}`,
    });
}

@ApiTags('recibos')
@ApiBearerAuth()
@Controller('recibos')
export class RecibosController {
    constructor(private readonly recibosService: RecibosService) { }

    @Get('locador/aluguel')
    @ApiOperation({ summary: 'Prévia (JSON) do Recibo de Aluguel de um locador, num imóvel, num mês' })
    montarReciboLocador(@Query() query: Record<string, string>, @Req() req: any) {
        return this.recibosService.montarRecibo('locador', query, req.user);
    }

    @Get('locador/aluguel/pdf')
    @ApiOperation({ summary: 'Baixar o Recibo de Aluguel (locador) em PDF' })
    async baixarPdfLocador(@Query() query: Record<string, string>, @Res() res: Response, @Req() req: any) {
        const { buffer, nomeArquivo } = await this.recibosService.baixarPdf('locador', query, req.user);
        definirHeaderDownload(res, nomeArquivo);
        res.send(buffer);
    }

    @Get('locador/grupo/aluguel')
    @ApiOperation({ summary: 'Prévia (JSON) da Prestação de Contas de um locador, num grupo, num mês (soma das lojas)' })
    montarReciboGrupoLocador(@Query() query: Record<string, string>, @Req() req: any) {
        return this.recibosService.montarRecibo('locador/grupo', query, req.user);
    }

    @Get('locador/grupo/aluguel/pdf')
    @ApiOperation({ summary: 'Baixar a Prestação de Contas do grupo (locador) em PDF' })
    async baixarPdfGrupoLocador(@Query() query: Record<string, string>, @Res() res: Response, @Req() req: any) {
        const { buffer, nomeArquivo } = await this.recibosService.baixarPdf('locador/grupo', query, req.user);
        definirHeaderDownload(res, nomeArquivo);
        res.send(buffer);
    }

    @Get('locatario/aluguel')
    @ApiOperation({ summary: 'Prévia (JSON) do Recibo de Aluguel de um locatário, num imóvel, num mês' })
    montarReciboLocatario(@Query() query: Record<string, string>, @Req() req: any) {
        return this.recibosService.montarRecibo('locatario', query, req.user);
    }

    @Get('locatario/aluguel/pdf')
    @ApiOperation({ summary: 'Baixar o Recibo de Aluguel (locatário) em PDF' })
    async baixarPdfLocatario(@Query() query: Record<string, string>, @Res() res: Response, @Req() req: any) {
        const { buffer, nomeArquivo } = await this.recibosService.baixarPdf('locatario', query, req.user);
        definirHeaderDownload(res, nomeArquivo);
        res.send(buffer);
    }
}
