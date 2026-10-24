import { Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RepassesService } from './repasses.service';

@ApiTags('repasses')
@ApiBearerAuth()
@Controller('repasses')
export class RepassesController {
    constructor(private readonly repassesService: RepassesService) { }

    // Editar/excluir um repasse já registrado é exclusivo do ADMIN (correção administrativa).
    // Registrar um NOVO repasse é permitido também a USER (o corretor registra o próprio repasse).
    private exigirAdmin(req: any) {
        if (!req?.user || req.user.role !== 'ADMIN') {
            throw new ForbiddenException('Acesso negado. Apenas ADMIN pode editar ou excluir repasses.');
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

    @Post()
    @ApiOperation({ summary: 'Registrar um novo repasse (USER ou ADMIN)' })
    criar(@Body() criarRepasseDto: any, @Req() req: any) {
        return this.repassesService.criar(criarRepasseDto, req.user);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Editar um repasse (ADMIN)' })
    atualizar(@Param('id') id: string, @Body() atualizarRepasseDto: any, @Req() req: any) {
        this.exigirAdmin(req);
        return this.repassesService.atualizar(+id, atualizarRepasseDto, req.user);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Excluir um repasse (ADMIN)' })
    remover(@Param('id') id: string, @Req() req: any) {
        this.exigirAdmin(req);
        return this.repassesService.remover(+id, req.user);
    }
}
