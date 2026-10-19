import { Controller, Get, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { RecibosService } from './recibos.service';

@ApiTags('recibos')
@ApiBearerAuth()
@Controller('recibos')
export class RecibosController {
    constructor(private readonly recibosService: RecibosService) { }

    @Get('aluguel')
    @ApiOperation({ summary: 'Prévia (JSON) do Recibo de Aluguel de um locador, num imóvel, num mês' })
    montarRecibo(@Query() query: Record<string, string>, @Req() req: any) {
        return this.recibosService.montarRecibo(query as any, req.user);
    }

    @Get('aluguel/pdf')
    @ApiOperation({ summary: 'Baixar o Recibo de Aluguel em PDF' })
    async baixarPdf(@Query() query: Record<string, string>, @Res() res: Response, @Req() req: any) {
        const { buffer, nomeArquivo } = await this.recibosService.baixarPdf(query, req.user);

        const nomeArquivoAscii = nomeArquivo.normalize('NFD').replace(/[̀-ͯ]/g, '');
        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${nomeArquivoAscii}"; filename*=UTF-8''${encodeURIComponent(nomeArquivo)}`,
        });
        res.send(buffer);
    }
}
