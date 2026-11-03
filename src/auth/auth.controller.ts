import { Controller, HttpCode, HttpStatus, Post, Body, Get, Req, Res, UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

// Nome do cookie httpOnly que guarda o refresh token no navegador. Isolado nesta constante porque é
// lido/escrito/limpo em três métodos diferentes abaixo.
const NOME_DO_COOKIE_DE_REFRESH = 'gesimo_refresh_token';
const DIAS_DE_VALIDADE_DO_REFRESH_TOKEN = 15;

// Achado real: dentro do executável Electron o front carrega via file://, que o Chromium trata como
// uma origem sempre "cross-site" em relação a qualquer http(s)://, em qualquer host — com isso,
// sameSite "strict" (ou mesmo "lax") nunca manda o cookie de volta, e "manter conectado" nunca
// funciona de verdade. Resolver isso direito exigiria HTTPS real na conexão com o gateway (hoje é
// HTTP puro via Tailscale) só pra poder usar sameSite "none" — peso de infraestrutura (certificado,
// renovação a cada 90 dias) desproporcional pro tamanho do app. Em vez disso: o cliente desktop se
// identifica com este header, e só ELE recebe o refresh token no corpo da resposta (não só no
// cookie) — o próprio Electron (não o localStorage do navegador) guarda esse valor criptografado via
// safeStorage (DPAPI no Windows) e o reenvia manualmente a cada renovação. Web/Docker continuam
// exatamente como antes (cookie httpOnly, nunca veem o valor do token).
const NOME_DO_HEADER_CLIENTE_DESKTOP = 'x-gesimo-client';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Post('login')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Autenticar usuário', description: 'Encaminha o login ao auth-api; se vier refresh token, guarda num cookie httpOnly (e também no corpo, só para o cliente desktop)' })
    async login(@Body() loginDto: any, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
        const { refresh_token, ...respostaParaOFront } = await this.authService.login(loginDto);
        this.definirCookieDeRefresh(res, refresh_token);
        return this.ehClienteDesktop(req) && refresh_token ? { ...respostaParaOFront, refresh_token } : respostaParaOFront;
    }

    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Renovar sessão', description: 'Usa o refresh token do cookie httpOnly (web) ou do corpo (desktop) para obter um novo access token (com rotação)' })
    async refresh(@Body() corpo: any, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
        const refreshTokenAtual = req.cookies?.[NOME_DO_COOKIE_DE_REFRESH] || (this.ehClienteDesktop(req) ? corpo?.refresh_token : undefined);
        if (!refreshTokenAtual) {
            throw new UnauthorizedException('Nenhuma sessão de longa duração para renovar.');
        }

        const { refresh_token, ...respostaParaOFront } = await this.authService.refresh(refreshTokenAtual);
        this.definirCookieDeRefresh(res, refresh_token);
        return this.ehClienteDesktop(req) && refresh_token ? { ...respostaParaOFront, refresh_token } : respostaParaOFront;
    }

    @Post('logout')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Encerrar sessão', description: 'Revoga o refresh token no auth-api e limpa o cookie' })
    async logout(@Body() corpo: any, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
        const refreshTokenAtual = req.cookies?.[NOME_DO_COOKIE_DE_REFRESH] || (this.ehClienteDesktop(req) ? corpo?.refresh_token : undefined);

        // O logout nunca pode falhar por conta do auth-api estar fora do ar: o cookie local sempre é
        // limpo, mesmo que a revogação do lado do servidor não tenha sido confirmada.
        if (refreshTokenAtual) {
            try {
                await this.authService.logout(refreshTokenAtual);
            } catch (erro) {
                console.error('Falha ao revogar refresh token no auth-api durante logout:', erro?.message);
            }
        }

        res.clearCookie(NOME_DO_COOKIE_DE_REFRESH, { path: '/auth' });
        return { message: 'Logout realizado com sucesso.' };
    }

    private ehClienteDesktop(req: Request): boolean {
        return req.headers[NOME_DO_HEADER_CLIENTE_DESKTOP] === 'desktop';
    }

    @Get('health')
    healthCheck() {
        return this.authService.healthCheck();
    }

    // httpOnly: o JS do front nunca consegue ler esse valor, mesmo via XSS — só o navegador o envia de
    // volta automaticamente. secure: só viaja em HTTPS (fica desligado fora de produção, já que o
    // ambiente de desenvolvimento é http://localhost sem TLS). sameSite=strict: o navegador nunca
    // manda esse cookie numa requisição iniciada por outro site (mitiga CSRF). path=/auth: o cookie só
    // é enviado para as próprias rotas de autenticação, nunca para o restante da API.
    private definirCookieDeRefresh(res: Response, refreshToken: string | undefined) {
        if (!refreshToken) return;

        res.cookie(NOME_DO_COOKIE_DE_REFRESH, refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: DIAS_DE_VALIDADE_DO_REFRESH_TOKEN * 24 * 60 * 60 * 1000,
            path: '/auth',
        });
    }
}
