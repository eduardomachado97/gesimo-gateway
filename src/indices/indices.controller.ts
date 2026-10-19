import { Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IndicesService } from './indices.service';

@ApiTags('indices')
@ApiBearerAuth()
@Controller('indices')
export class IndicesController {
    constructor(private readonly indicesService: IndicesService) { }

    // Editar/excluir um índice já cadastrado é exclusivo do ADMIN (só faz sentido pela tela de
    // gerenciamento). Cadastrar um NOVO índice é permitido também a USER (decisão do usuário: o
    // corretor pode registrar um índice atualizado no próprio ato de aplicar um reajuste). A checagem
    // confiável fica no microsserviço (@Roles(...)); aqui só se evita uma chamada de rede que seria recusada.
    private exigirAdmin(req: any) {
        if (!req?.user || req.user.role !== 'ADMIN') {
            throw new ForbiddenException('Acesso negado. Apenas ADMIN pode editar ou excluir índices econômicos.');
        }
    }

    @Get()
    @ApiOperation({ summary: 'Listar os índices econômicos cadastrados (?tipo=IGPM|IPCA opcional)' })
    listar(@Query('tipo') tipo: string, @Req() req: any) {
        return this.indicesService.listar(tipo, req.user);
    }

    // Rotas literais antes de ':id', senão 'IGPM'/'IPCA' seriam tratados como ID
    @Get(':tipo/ultimo')
    @ApiOperation({ summary: 'Buscar o último índice salvo (IGPM ou IPCA)' })
    buscarUltimo(@Param('tipo') tipo: string, @Req() req: any) {
        return this.indicesService.buscarUltimo(tipo, req.user);
    }

    @Get(':tipo/externo')
    @ApiOperation({ summary: 'Buscar o valor mais recente na API do Banco Central (não persiste)' })
    buscarExterno(@Param('tipo') tipo: string, @Req() req: any) {
        return this.indicesService.buscarExterno(tipo, req.user);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Buscar um índice econômico por ID' })
    buscarPorId(@Param('id') id: string, @Req() req: any) {
        return this.indicesService.buscarPorId(+id, req.user);
    }

    @Post()
    @ApiOperation({ summary: 'Cadastrar um novo índice econômico (USER ou ADMIN)' })
    criar(@Body() criarIndiceDto: any, @Req() req: any) {
        return this.indicesService.criar(criarIndiceDto, req.user);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Editar um índice econômico (ADMIN)' })
    atualizar(@Param('id') id: string, @Body() atualizarIndiceDto: any, @Req() req: any) {
        this.exigirAdmin(req);
        return this.indicesService.atualizar(+id, atualizarIndiceDto, req.user);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Excluir um índice econômico (ADMIN)' })
    remover(@Param('id') id: string, @Req() req: any) {
        this.exigirAdmin(req);
        return this.indicesService.remover(+id, req.user);
    }
}
