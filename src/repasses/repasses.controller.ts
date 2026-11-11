import { Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Query, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { RepassesService } from './repasses.service';

@ApiTags('repasses')
@ApiBearerAuth()
@Controller('repasses')
export class RepassesController {
    constructor(private readonly repassesService: RepassesService) { }

    // Só a exclusão DEFINITIVA é exclusiva do ADMIN — criar, editar e excluir (soft-delete) um
    // repasse são permitidos a USER e ADMIN (o corretor cuida dos próprios lançamentos).
    private exigirAdmin(req: any) {
        if (!req?.user || req.user.role !== 'ADMIN') {
            throw new ForbiddenException('Acesso negado. Apenas ADMIN pode excluir um repasse definitivamente.');
        }
    }

    @Get()
    @ApiOperation({ summary: 'Listar repasses (filtros opcionais: idLocador, idImovel, dataInicio, dataFim)' })
    listar(@Query() query: Record<string, string>, @Req() req: any) {
        return this.repassesService.listar(query, req.user);
    }

    // Rota literal antes de ':id', senão 'buscar' seria tratado como ID
    @Get('buscar')
    @ApiOperation({ summary: 'Buscar o repasse de um locador/imóvel/mês específico' })
    buscarPorChave(@Query() query: Record<string, string>, @Req() req: any) {
        return this.repassesService.buscarPorChave(query, req.user);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Buscar um repasse por ID' })
    buscarPorId(@Param('id') id: string, @Req() req: any) {
        return this.repassesService.buscarPorId(+id, req.user);
    }

    @Get(':id/comprovante')
    @ApiOperation({ summary: 'Baixar o comprovante anexado do repasse' })
    async baixarComprovante(@Param('id') id: string, @Res() res: Response, @Req() req: any) {
        const { buffer, contentType, contentDisposition } = await this.repassesService.baixarComprovante(+id, req.user);
        res.set({ 'Content-Type': contentType, 'Content-Disposition': contentDisposition });
        res.send(buffer);
    }

    @Post()
    @UseInterceptors(FileInterceptor('file'))
    @ApiConsumes('multipart/form-data')
    @ApiOperation({ summary: 'Registrar um novo repasse (USER ou ADMIN), com comprovante opcional' })
    criar(@Body() dto: Record<string, string>, @UploadedFile() file: Express.Multer.File | undefined, @Req() req: any) {
        return this.repassesService.criar(dto, file, req.user);
    }

    @Patch(':id')
    @UseInterceptors(FileInterceptor('file'))
    @ApiConsumes('multipart/form-data')
    @ApiOperation({ summary: 'Editar um repasse (USER ou ADMIN), com comprovante opcional' })
    atualizar(@Param('id') id: string, @Body() dto: Record<string, string>, @UploadedFile() file: Express.Multer.File | undefined, @Req() req: any) {
        return this.repassesService.atualizar(+id, dto, file, req.user);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Excluir um repasse (USER ou ADMIN — soft-delete, preserva o histórico)' })
    remover(@Param('id') id: string, @Req() req: any) {
        return this.repassesService.remover(+id, req.user);
    }

    @Delete(':id/hard')
    @ApiOperation({ summary: 'Excluir definitivamente um repasse (ADMIN)' })
    removerDefinitivo(@Param('id') id: string, @Req() req: any) {
        this.exigirAdmin(req);
        return this.repassesService.removerDefinitivo(+id, req.user);
    }
}
