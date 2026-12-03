using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.IdentityModel.Tokens;
using Microsoft.Net.Http.Headers;
using Microsoft.OpenApi;
using System.Text.Json;
using System.Threading.RateLimiting;
using PlataformaEnsino.API.Common;
using PlataformaEnsino.API.Data;
using PlataformaEnsino.API.Interfaces;
using PlataformaEnsino.API.Repositories;
using PlataformaEnsino.API.Services;
using System.Text;
using Scalar.AspNetCore;
using Microsoft.AspNetCore.OpenApi;



var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<PlataformaContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")
        ?? @"Server=(localdb)\mssqllocaldb;Database=PlataformaEnsinoDB;Trusted_Connection=True;TrustServerCertificate=True;"));

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddOpenApi("v1", options =>
{
    options.AddDocumentTransformer((document, context, cancellationToken) =>
    {
        document.Info = new OpenApiInfo
        {
            Title = "API V1",
            Version = "v1"
        };

        document.Components ??= new OpenApiComponents();
        document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();

        document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme
        {
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            In = ParameterLocation.Header,
            Name = "Authorization",
            Description = "Cole apenas o token JWT"
        };

        return Task.CompletedTask;
    });
});


builder.Services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));
builder.Services.AddScoped<IConteudoDidaticoRepository, ConteudoDidaticoRepository>();
builder.Services.AddScoped<IMatriculaRepository, MatriculaRepository>();
builder.Services.AddScoped<IModuloRepository, ModuloRepository>();
builder.Services.AddScoped<IConteudoDidaticoService, ConteudoDidaticoService>();
builder.Services.AddScoped<IProgressoAlunoService, ProgressoAlunoService>();
builder.Services.AddScoped<IUsuarioService, UsuarioService>();
builder.Services.AddScoped<IAlunoService, AlunoService>();
builder.Services.AddScoped<IProfessorService, ProfessorService>();
builder.Services.AddScoped<ICoordenadorService, CoordenadorService>();
builder.Services.AddScoped<ICursoService, CursoService>();
builder.Services.AddScoped<ICursoAutorizacaoService, CursoAutorizacaoService>();
builder.Services.AddScoped<IMatriculaService, MatriculaService>();
builder.Services.AddScoped<IPagamentoService, PagamentoService>();
builder.Services.AddScoped<IAcessoAcademicoService, AcessoAcademicoService>();
builder.Services.AddScoped<IUploadAutorizacaoService, UploadAutorizacaoService>();
builder.Services.AddScoped<IModuloService, ModuloService>();
builder.Services.AddScoped<ITurmaService, TurmaService>();
builder.Services.AddScoped<ITurmaRepository, TurmaRepository>();
builder.Services.AddScoped<ICursoDesempenhoService, CursoDesempenhoService>();
builder.Services.AddScoped<ICursoInscricoesService, CursoInscricoesService>();
builder.Services.AddScoped<ITentativaExtraService, TentativaExtraService>();
builder.Services.AddScoped<ICursoRevisaoConteudoService, CursoRevisaoConteudoService>();
builder.Services.AddScoped<IFeedbackCursoService, FeedbackCursoService>();
builder.Services.AddScoped<IChatbotFerramentasService, ChatbotFerramentasService>();
builder.Services.AddScoped<IChatbotIAService, ChatbotIAService>();
builder.Services.AddScoped<IChatbotService, ChatbotService>();
builder.Services.AddScoped<IChamadoSuporteService, ChamadoSuporteService>();
builder.Services.AddScoped<ITaxaAdesaoService, TaxaAdesaoService>();
builder.Services.AddScoped<IAvaliacaoService, AvaliacaoService>();
builder.Services.AddScoped<IExtratorTextoMaterialService, ExtratorTextoMaterialService>();
builder.Services.AddScoped<IValidadorQuestaoIaService, ValidadorQuestaoIaService>();
// Provedor de IA trocavel por configuracao ("IA:Provedor" = "Anthropic" | "Gemini",
// padrao Anthropic) - os dois implementam a mesma interface e compartilham prompt
// (PromptGeracaoQuestoesIa) e validacao (RespostaIaUtil), so a chamada HTTP muda.
// Permite testar/trocar de provedor sem mexer no resto do pipeline de geracao.
var provedorIa = builder.Configuration["IA:Provedor"] ?? "Anthropic";
if (string.Equals(provedorIa, "Gemini", StringComparison.OrdinalIgnoreCase))
{
    builder.Services.AddScoped<IAvaliacaoIAService, GeminiAvaliacaoIAService>();
}
else
{
    builder.Services.AddScoped<IAvaliacaoIAService, AvaliacaoIAService>();
}
// Primeiro uso de IHttpClientFactory no projeto - molde do BlobServiceClient singleton
// (Program.cs, registro condicional de storage acima) para uma integracao externa
// nova, so que via HTTP simples em vez de SDK (ver proposta aprovada, decisao 3).
builder.Services.AddHttpClient(AvaliacaoIAService.NomeHttpClient, cliente =>
{
    cliente.BaseAddress = new Uri("https://api.anthropic.com/");
    // Esforco "high" (IA:Esforco) demora mais que o padrao anterior - 90s nao sobrava
    // margem o suficiente pra geracoes maiores.
    cliente.Timeout = TimeSpan.FromSeconds(180);
});
builder.Services.AddHttpClient(GeminiAvaliacaoIAService.NomeHttpClient, cliente =>
{
    cliente.BaseAddress = new Uri("https://generativelanguage.googleapis.com/");
    cliente.Timeout = TimeSpan.FromSeconds(90);
});
// Fluxo-chatbot Fase 1: cliente proprio (nao reaproveita o de AvaliacaoIAService)
// porque o chat usa esforco "medium"/max_tokens baixo (~1024) com streaming -
// nao precisa dos 180s que a geracao de quiz (esforco "high", nao-streaming)
// exige. Mesmo host (api.anthropic.com).
builder.Services.AddHttpClient(ChatbotIAService.NomeHttpClient, cliente =>
{
    cliente.BaseAddress = new Uri("https://api.anthropic.com/");
    cliente.Timeout = TimeSpan.FromSeconds(60);
});
// Azure App Service/Container Apps tem disco efemero e nao compartilhado entre
// instancias - fora de Development, upload so e confiavel em Blob Storage.
// AzureStorage:ConnectionString ausente mantem o backend local (docker-compose,
// que resolve isso com um volume nomeado em um unico host).
var azureStorageConnectionString = builder.Configuration["AzureStorage:ConnectionString"];
if (!string.IsNullOrWhiteSpace(azureStorageConnectionString))
{
    var blobServiceClient = new Azure.Storage.Blobs.BlobServiceClient(azureStorageConnectionString);
    builder.Services.AddSingleton(blobServiceClient);
    builder.Services.AddScoped<IArmazenamentoArquivoService, ArmazenamentoArquivoBlobService>();

    // Sem isso, cada instancia/reinicio gera um chaveiro de Data Protection
    // novo (fica so em /root/.aspnet/DataProtection-Keys, efemero no
    // container) - qualquer coisa protegida por ele (hoje nada critico,
    // mas antiforgery/cookies usariam) para de validar ao reiniciar ou ao
    // escalar pra mais de uma instancia.
    // A extensao exige que o container ja exista - diferente do backend de
    // upload (ArmazenamentoArquivoBlobService), que cria o proprio.
    blobServiceClient.GetBlobContainerClient("dataprotection-keys")
        .CreateIfNotExists(Azure.Storage.Blobs.Models.PublicAccessType.None);

    builder.Services.AddDataProtection()
        .PersistKeysToAzureBlobStorage(azureStorageConnectionString, "dataprotection-keys", "chaves.xml");
}
else
{
    builder.Services.AddScoped<IArmazenamentoArquivoService, ArmazenamentoArquivoLocalService>();
}
builder.Services.AddScoped<ICertificadoService, CertificadoService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<INotificacaoService, NotificacaoService>();
builder.Services.AddHostedService<RefreshTokenCleanupService>();
builder.Services.AddHostedService<ChatbotExpurgoService>();
builder.Services.AddHostedService<PagamentoVencimentoService>();

builder.Services.AddHealthChecks()
    .AddCheck<DatabaseHealthCheck>("banco-de-dados");

// Corte "na hora" de usuario inativado (docs/historico/alunos-admin/PROMPT-agente-
// editar-e-inativar-aluno.md, item A4): cache curto (30s) por usuario pra
// JwtBearerEvents.OnTokenValidated abaixo nao bater no banco em toda
// requisicao autenticada. Invalidado ao inativar/reativar (AlunoService,
// Common/CacheChaves.cs).
builder.Services.AddMemoryCache();

var jwtKey = builder.Configuration["Jwt:Key"];
var jwtIssuer = builder.Configuration["Jwt:Issuer"];
var jwtAudience = builder.Configuration["Jwt:Audience"];

// Fora de Development, o placeholder versionado em appsettings.json ("SET_VIA_...")
// e um texto publico e conhecido: usa-lo como chave de assinatura permitiria a
// qualquer pessoa forjar tokens validos. Falha rapido e com mensagem clara em vez
// de subir "funcionando" com uma chave insegura.
if (!builder.Environment.IsDevelopment() &&
    (string.IsNullOrWhiteSpace(jwtKey) ||
     jwtKey == "SET_VIA_DOTNET_USER-SECRETS_OU_VARIAVEL_DE_AMBIENTE" ||
     jwtKey.Length < 32))
{
    throw new InvalidOperationException(
        "Jwt:Key nao foi configurada com uma chave real (minimo 32 caracteres) para o ambiente '" +
        builder.Environment.EnvironmentName + "'. Configure via variavel de ambiente Jwt__Key ou " +
        "'dotnet user-secrets set \"Jwt:Key\" \"<chave>\"'. Veja appsettings.example.json.");
}

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,

            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtKey!)
            ),

            ClockSkew = TimeSpan.Zero
        };

        const string CodigoUsuarioInativo = "USUARIO_INATIVO";

        options.Events = new JwtBearerEvents
        {
            // <img>/<a> pro /uploads nao enviam o header Authorization, entao
            // esse path aceita o token via query string como alternativa.
            OnMessageReceived = context =>
            {
                if (context.Request.Path.StartsWithSegments("/uploads") &&
                    context.Request.Query.TryGetValue("access_token", out var token))
                {
                    context.Token = token;
                }

                return Task.CompletedTask;
            },
            // Corte "na hora" (item A4): token assinado e dentro da validade
            // continua sendo aceito ate expirar por padrao no JWT - sem isso,
            // um aluno inativado so perderia o acesso quando o access token
            // (20 min) vencesse. So confere a coluna Ativo (AsNoTracking,
            // Select), com um cache de 30s por usuario pra nao bater no banco
            // em toda requisicao autenticada - invalidado ao inativar/
            // reativar (AlunoService, Common/CacheChaves.cs).
            OnTokenValidated = async context =>
            {
                var usuarioId = context.Principal?.ObterUsuarioId();
                if (usuarioId is null)
                {
                    context.Fail(CodigoUsuarioInativo);
                    return;
                }

                var cache = context.HttpContext.RequestServices.GetRequiredService<IMemoryCache>();
                var chaveCache = CacheChaves.UsuarioAtivo(usuarioId.Value);

                if (!cache.TryGetValue(chaveCache, out bool ativo))
                {
                    var dbContext = context.HttpContext.RequestServices.GetRequiredService<PlataformaContext>();
                    ativo = await dbContext.Usuarios
                        .AsNoTracking()
                        .Where(usuario => usuario.Id == usuarioId.Value)
                        .Select(usuario => usuario.Ativo)
                        .FirstOrDefaultAsync();

                    cache.Set(chaveCache, ativo, TimeSpan.FromSeconds(30));
                }

                if (!ativo)
                {
                    context.Fail(CodigoUsuarioInativo);
                }
            },
            // Resposta 401 customizada so pro corte de inativo - qualquer
            // outra falha de autenticacao (token ausente/expirado/invalido)
            // continua com o 401 padrao do JwtBearer, sem corpo especial.
            OnChallenge = async context =>
            {
                if (context.AuthenticateFailure?.Message != CodigoUsuarioInativo)
                {
                    return;
                }

                context.HandleResponse();
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                context.Response.ContentType = "application/json";
                context.Response.Headers["codigo"] = CodigoUsuarioInativo;

                var corpo = JsonSerializer.Serialize(new
                {
                    erro = "Seu acesso foi inativado. Entre em contato com a administração.",
                    codigo = CodigoUsuarioInativo
                });

                await context.Response.WriteAsync(corpo);
            }
        };
    });

builder.Services.AddAuthorization();

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy("auth", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "desconhecido",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));

    // Policy dedicada (nao a de "auth") para o endpoint de geracao por IA - cada
    // chamada custa dinheiro de verdade no provedor, entao o limite e por professor
    // autenticado (nao por IP) e bem mais apertado que qualquer outra rota hoje.
    // 10/hora cobre uso legitimo (testar, regenerar questao individual na revisao)
    // sem abrir espaco pra loop acidental ou abuso (decisao 9 da proposta aprovada).
    options.AddPolicy("ia-geracao", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.User.FindFirst("usuarioId")?.Value ?? context.Connection.RemoteIpAddress?.ToString() ?? "desconhecido",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromHours(1),
                QueueLimit = 0
            }));

    // Assistente CodeRyse (fluxo-chatbot Fase 1): 30 perguntas/hora por aluno
    // autenticado. O limite de 100/dia e checado a parte, dentro de
    // ChatbotService (janela de 24h por aluno via banco, sem equivalente
    // pronto no RateLimiter).
    // Assistente do visitante (Home, Entrar e Cadastro, sem login; decisao de
    // 30/11): 10 perguntas por hora por IP. O limite de 30/dia por IP e o de
    // 300/dia para todos os visitantes ficam em ChatbotService.
    options.AddPolicy("chatbot-visitante", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "desconhecido",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromHours(1),
                QueueLimit = 0
            }));

    options.AddPolicy("chatbot", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.User.FindFirst("usuarioId")?.Value ?? context.Connection.RemoteIpAddress?.ToString() ?? "desconhecido",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 30,
                Window = TimeSpan.FromHours(1),
                QueueLimit = 0
            }));
});

var corsAllowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();

// appsettings.Production.json deixa Cors:AllowedOrigins vazio de proposito
// (nunca hardcode dominio de producao no codigo) - mas se ninguem preencher
// Cors__AllowedOrigins__N via variavel de ambiente antes do deploy, a API
// sobe normalmente e o navegador bloqueia toda chamada do frontend por CORS,
// uma falha silenciosa que so aparece em uso real. Falha o boot em vez disso,
// no mesmo espirito do guard ja existente pra Jwt:Key.
if (!builder.Environment.IsDevelopment() && (corsAllowedOrigins is null || corsAllowedOrigins.Length == 0))
{
    throw new InvalidOperationException(
        "Cors:AllowedOrigins nao foi configurado para o ambiente '" + builder.Environment.EnvironmentName +
        "'. Configure via variavel de ambiente Cors__AllowedOrigins__0 (e __1, __2... se houver mais de uma " +
        "origem) com a URL real do frontend/app. Veja appsettings.example.json.");
}

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins(corsAllowedOrigins ?? ["http://localhost:5000", "https://localhost:5001"])
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

// Fora de Development (ex.: docker-compose, que sobe a API em Production contra um
// SQL Server vazio), nao ha outro jeito de aplicar as migrations antes do primeiro
// boot a nao ser essa flag explicita. Em um deploy real (Azure etc.) prefira rodar
// 'dotnet ef database update' manualmente/via pipeline de CI e deixar a flag em false.
var executarMigrationsNoStartup = app.Environment.IsDevelopment() ||
    app.Configuration.GetValue<bool>("RunMigrationsOnStartup");

await using (var scope = app.Services.CreateAsyncScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<PlataformaContext>();

    if (executarMigrationsNoStartup)
    {
        await dbContext.Database.MigrateAsync();
    }

    if (app.Environment.IsDevelopment())
    {
        await DevelopmentDataSeeder.SeedAsync(dbContext);
    }

    // Correcao de dados reais (nao gated por ambiente nem por
    // RunMigrationsOnStartup - ver ProgressoDataFixMigration): precisa rodar
    // em producao, onde o bug de progresso desatualizado foi encontrado.
    await ProgressoDataFixMigration.AplicarAsync(
        scope.ServiceProvider.GetRequiredService<IAvaliacaoService>(),
        scope.ServiceProvider.GetRequiredService<IProgressoAlunoService>(),
        scope.ServiceProvider.GetRequiredService<ILogger<Program>>());
}

if (string.IsNullOrWhiteSpace(azureStorageConnectionString))
{
    var pastaUploads = Path.Combine(app.Environment.ContentRootPath, "Storage", "Uploads");
    Directory.CreateDirectory(Path.Combine(pastaUploads, "conteudos"));
    Directory.CreateDirectory(Path.Combine(pastaUploads, "cursos"));
}

// Fora de Development a API normalmente fica atras de um proxy que termina
// TLS (App Service, Application Gateway, Front Door) - sem isso,
// Request.Scheme nunca chega como "https" e HSTS/redirect/geracao de URL
// absoluta ficam errados. KnownNetworks/KnownProxies ficam vazios de
// proposito: e a configuracao documentada da Microsoft pra App Service, que
// ja garante (na borda) que X-Forwarded-* so chega do proprio proxy, nunca
// direto do cliente.
if (!app.Environment.IsDevelopment())
{
    var forwardedHeadersOptions = new ForwardedHeadersOptions
    {
        ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
    };
    forwardedHeadersOptions.KnownIPNetworks.Clear();
    forwardedHeadersOptions.KnownProxies.Clear();
    app.UseForwardedHeaders(forwardedHeadersOptions);
    app.UseHsts();
}

app.UseRequestLoggingMiddleware();
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseApiExceptionMiddleware();

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.Use(async (context, next) =>
{
    // "/uploads/cursos" sao fotos de capa de curso - material de marketing
    // publico (precisa aparecer na Home sem sessao), nao material pago.
    // "/uploads/conteudos" e "/uploads/questoes" continuam exigindo login -
    // e, pra esses dois, o endpoint abaixo ainda checa se o aluno de fato
    // pagou por aquele curso especifico (ver IUploadAutorizacaoService).
    var ehSubpastaPublica = context.Request.Path.StartsWithSegments("/uploads/cursos");

    if (!ehSubpastaPublica && context.Request.Path.StartsWithSegments("/uploads") &&
        context.User.Identity?.IsAuthenticated != true)
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return;
    }

    await next();
});

// Le do backend configurado (disco local ou Azure Blob Storage) em vez de
// StaticFileOptions contra um caminho fisico fixo - o gate de autenticacao
// pro path "/uploads" continua sendo o middleware acima, inalterado.
app.MapGet("/uploads/{subpasta}/{nomeArquivo}", async (
    string subpasta,
    string nomeArquivo,
    HttpContext http,
    IArmazenamentoArquivoService armazenamento,
    IUploadAutorizacaoService uploadAutorizacao) =>
{
    // So checa posse de pagamento pra Aluno baixando material pago. Admin e
    // Professor continuam so precisando estar autenticados (comportamento
    // anterior, pra nao travar edicao/preview - Professor acessa arquivo de
    // qualquer curso, fora do escopo desta checagem). Coordenador (Parte 3/3
    // do fluxo-coordenador: "Ver conteudo") passa a ficar restrito ao curso
    // que ele proprio coordena, nunca aos demais.
    if ((subpasta == "conteudos" || subpasta == "questoes") && http.User.IsInRole("Aluno"))
    {
        var alunoId = http.User.ObterUsuarioId();
        if (alunoId is null || !await uploadAutorizacao.AlunoPodeAcessarArquivoAsync(subpasta, nomeArquivo, alunoId.Value))
        {
            return Results.Forbid();
        }
    }

    if ((subpasta == "conteudos" || subpasta == "questoes") && http.User.IsInRole("Coordenador"))
    {
        var coordenadorId = http.User.ObterUsuarioId();
        if (coordenadorId is null || !await uploadAutorizacao.CoordenadorPodeAcessarArquivoAsync(subpasta, nomeArquivo, coordenadorId.Value))
        {
            return Results.Forbid();
        }
    }

    var arquivo = await armazenamento.AbrirArquivoAsync(subpasta, nomeArquivo);
    if (arquivo is null)
    {
        return Results.NotFound();
    }

    // enableRangeProcessing: sem isso o player de video (web e expo-video)
    // fica parado em 0:00 - ele depende de Range/206 pra ler os metadados do
    // MP4 (moov costuma ficar no fim do arquivo) e pra avancar/voltar (ver
    // docs/historico/bugs/PROMPT-agente-video-nao-carrega-producao.md). So funciona de
    // fato quando o stream devolvido por IArmazenamentoArquivoService e
    // navegavel (CanSeek) e o Tamanho vem preenchido.
    var etag = arquivo.ETag is { Length: > 0 } valor ? new EntityTagHeaderValue($"\"{valor.Trim('"')}\"") : null;

    return Results.Stream(
        arquivo.Conteudo,
        arquivo.ContentType,
        lastModified: arquivo.UltimaModificacao,
        entityTag: etag,
        enableRangeProcessing: true);
});

app.MapControllers();
app.MapHealthChecks("/health").AllowAnonymous();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    app.MapScalarApiReference(options =>
    {
        options.Title = "PlataformaEnsino API";
    });
}

app.MapFallbackToFile("index.html");

app.Run();

// Expoe o Program gerado pelas top-level statements pra PlataformaEnsino.Tests
// poder usar WebApplicationFactory<Program> em testes de integracao HTTP.
public partial class Program { }
