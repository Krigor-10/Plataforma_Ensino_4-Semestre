/****** Objeto:  Database [PlataformaEnsinoDB]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE DATABASE [PlataformaEnsinoDB]  (EDITION = 'Basic', SERVICE_OBJECTIVE = 'Basic', MAXSIZE = 2 GB) WITH CATALOG_COLLATION = SQL_Latin1_General_CP1_CI_AS, LEDGER = OFF;
GO
ALTER DATABASE [PlataformaEnsinoDB] SET COMPATIBILITY_LEVEL = 170
GO
ALTER DATABASE [PlataformaEnsinoDB] SET ANSI_NULL_DEFAULT OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET ANSI_NULLS OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET ANSI_PADDING OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET ANSI_WARNINGS OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET ARITHABORT OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET AUTO_SHRINK OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET AUTO_UPDATE_STATISTICS ON 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET CURSOR_CLOSE_ON_COMMIT OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET CONCAT_NULL_YIELDS_NULL OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET NUMERIC_ROUNDABORT OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET QUOTED_IDENTIFIER OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET RECURSIVE_TRIGGERS OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET AUTO_UPDATE_STATISTICS_ASYNC OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET ALLOW_SNAPSHOT_ISOLATION ON 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET PARAMETERIZATION SIMPLE 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET READ_COMMITTED_SNAPSHOT ON 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET  MULTI_USER 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET AUTOMATIC_INDEX_COMPACTION = OFF 
GO
ALTER DATABASE [PlataformaEnsinoDB] SET ENCRYPTION ON
GO
ALTER DATABASE [PlataformaEnsinoDB] SET QUERY_STORE = ON
GO
ALTER DATABASE [PlataformaEnsinoDB] SET QUERY_STORE (OPERATION_MODE = READ_WRITE, CLEANUP_POLICY = (STALE_QUERY_THRESHOLD_DAYS = 7), DATA_FLUSH_INTERVAL_SECONDS = 900, INTERVAL_LENGTH_MINUTES = 60, MAX_STORAGE_SIZE_MB = 10, QUERY_CAPTURE_MODE = AUTO, SIZE_BASED_CLEANUP_MODE = AUTO, MAX_PLANS_PER_QUERY = 200, WAIT_STATS_CAPTURE_MODE = ON)
GO
/*** Os scripts das configurações no escopo do banco de dados no Azure devem ser executados dentro da conexão de banco de dados de destino. ***/
GO
-- ALTER DATABASE SCOPED CONFIGURATION SET MAXDOP = 8;
GO
/****** Objeto:  Table [dbo].[__EFMigrationsHistory]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[__EFMigrationsHistory](
	[MigrationId] [nvarchar](150) NOT NULL,
	[ProductVersion] [nvarchar](32) NOT NULL,
 CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY CLUSTERED 
(
	[MigrationId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Admins]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Admins](
	[Id] [int] NOT NULL,
 CONSTRAINT [PK_Admins] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[AfirmativasQuestoesBanco]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[AfirmativasQuestoesBanco](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[QuestaoBancoId] [int] NOT NULL,
	[Numero] [nvarchar](10) NOT NULL,
	[Texto] [nvarchar](max) NOT NULL,
	[EhCorreta] [bit] NOT NULL,
	[Justificativa] [nvarchar](max) NOT NULL,
	[Ordem] [int] NOT NULL,
 CONSTRAINT [PK_AfirmativasQuestoesBanco] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[AfirmativasQuestoesPublicadas]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[AfirmativasQuestoesPublicadas](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[QuestaoPublicadaId] [int] NOT NULL,
	[Numero] [nvarchar](10) NOT NULL,
	[Texto] [nvarchar](max) NOT NULL,
	[EhCorreta] [bit] NOT NULL,
	[JustificativaSnapshot] [nvarchar](max) NOT NULL,
	[Ordem] [int] NOT NULL,
 CONSTRAINT [PK_AfirmativasQuestoesPublicadas] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[AlternativasQuestoesBanco]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[AlternativasQuestoesBanco](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[QuestaoBancoId] [int] NOT NULL,
	[Letra] [nvarchar](1) NOT NULL,
	[Texto] [nvarchar](max) NOT NULL,
	[EhCorreta] [bit] NOT NULL,
	[Justificativa] [nvarchar](max) NOT NULL,
	[Ordem] [int] NOT NULL,
 CONSTRAINT [PK_AlternativasQuestoesBanco] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[AlternativasQuestoesPublicadas]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[AlternativasQuestoesPublicadas](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[QuestaoPublicadaId] [int] NOT NULL,
	[Letra] [nvarchar](1) NOT NULL,
	[Texto] [nvarchar](max) NOT NULL,
	[EhCorreta] [bit] NOT NULL,
	[JustificativaSnapshot] [nvarchar](max) NOT NULL,
	[Ordem] [int] NOT NULL,
 CONSTRAINT [PK_AlternativasQuestoesPublicadas] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Alunos]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Alunos](
	[Id] [int] NOT NULL,
	[Matricula] [nvarchar](max) NOT NULL,
 CONSTRAINT [PK_Alunos] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[AnexosQuestoesBanco]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[AnexosQuestoesBanco](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[QuestaoBancoId] [int] NOT NULL,
	[Titulo] [nvarchar](160) NOT NULL,
	[TipoAnexo] [nvarchar](40) NOT NULL,
	[ArquivoUrl] [nvarchar](500) NOT NULL,
	[Ordem] [int] NOT NULL,
 CONSTRAINT [PK_AnexosQuestoesBanco] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Avaliacoes]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Avaliacoes](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Titulo] [nvarchar](180) NOT NULL,
	[Descricao] [nvarchar](500) NOT NULL,
	[ProfessorAutorId] [int] NOT NULL,
	[TurmaId] [int] NULL,
	[ModuloId] [int] NULL,
	[TipoAvaliacao] [int] NOT NULL,
	[StatusPublicacao] [int] NOT NULL,
	[DataAbertura] [datetime2](7) NULL,
	[DataFechamento] [datetime2](7) NULL,
	[TentativasPermitidas] [int] NOT NULL,
	[TempoLimiteMinutos] [int] NULL,
	[NotaMaxima] [decimal](6, 2) NOT NULL,
	[PesoNota] [decimal](6, 2) NOT NULL,
	[PesoProgresso] [decimal](6, 2) NOT NULL,
	[PublicadoEm] [datetime2](7) NULL,
	[CriadoEm] [datetime2](7) NOT NULL,
	[AtualizadoEm] [datetime2](7) NULL,
	[ConteudoDidaticoId] [int] NULL,
	[CursoId] [int] NOT NULL,
 CONSTRAINT [PK_Avaliacoes] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[ChamadosSuporte]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[ChamadosSuporte](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[AlunoId] [int] NOT NULL,
	[CursoId] [int] NULL,
	[CoordenadorDestinoId] [int] NULL,
	[ConversaId] [int] NULL,
	[Status] [int] NOT NULL,
	[Resumo] [nvarchar](1000) NOT NULL,
	[CriadoEm] [datetime2](7) NOT NULL,
	[AtualizadoEm] [datetime2](7) NOT NULL,
	[ResolvidoEm] [datetime2](7) NULL,
 CONSTRAINT [PK_ChamadosSuporte] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[ConfiguracaoChatbot]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[ConfiguracaoChatbot](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Ativo] [bit] NOT NULL,
	[TetoMensalUsd] [decimal](10, 2) NOT NULL,
	[UltimoAvisoTetoEm] [datetime2](7) NULL,
 CONSTRAINT [PK_ConfiguracaoChatbot] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[ConteudosDidaticos]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[ConteudosDidaticos](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Titulo] [nvarchar](180) NOT NULL,
	[Descricao] [nvarchar](500) NOT NULL,
	[TipoConteudo] [int] NOT NULL,
	[CorpoTexto] [nvarchar](max) NOT NULL,
	[ArquivoUrl] [nvarchar](500) NOT NULL,
	[LinkUrl] [nvarchar](500) NOT NULL,
	[ProfessorAutorId] [int] NOT NULL,
	[TurmaId] [int] NULL,
	[ModuloId] [int] NOT NULL,
	[StatusPublicacao] [int] NOT NULL,
	[OrdemExibicao] [int] NOT NULL,
	[PesoProgresso] [decimal](6, 2) NOT NULL,
	[PublicadoEm] [datetime2](7) NULL,
	[CriadoEm] [datetime2](7) NOT NULL,
	[AtualizadoEm] [datetime2](7) NULL,
	[CursoId] [int] NOT NULL,
	[ExcluidoEm] [datetime2](7) NULL,
 CONSTRAINT [PK_ConteudosDidaticos] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[ConversasChatbot]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[ConversasChatbot](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[AlunoId] [int] NOT NULL,
	[CriadaEm] [datetime2](7) NOT NULL,
	[AtualizadaEm] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_ConversasChatbot] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Coordenadores]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Coordenadores](
	[Id] [int] NOT NULL,
	[CodigoRegistro] [nvarchar](16) NOT NULL,
 CONSTRAINT [PK_Coordenadores] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Cursos]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Cursos](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Titulo] [nvarchar](150) NOT NULL,
	[Descricao] [nvarchar](1000) NOT NULL,
	[Preco] [decimal](10, 2) NOT NULL,
	[CoordenadorId] [int] NULL,
	[CriadoPor] [int] NOT NULL,
	[CodigoRegistro] [nvarchar](16) NOT NULL,
	[ImagemUrl] [nvarchar](500) NULL,
	[ConcluidoPeloProfessorEm] [datetime2](7) NULL,
	[ConcluidoPeloProfessorId] [int] NULL,
	[EncerradoEm] [datetime2](7) NULL,
	[EncerradoPorId] [int] NULL,
	[ModeloCurso] [int] NOT NULL,
	[PublicadoParaVendaEm] [datetime2](7) NULL,
 CONSTRAINT [PK_Cursos] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[LancamentosNotasAlunos]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[LancamentosNotasAlunos](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatriculaId] [int] NOT NULL,
	[AvaliacaoId] [int] NOT NULL,
	[ModuloId] [int] NULL,
	[TentativaAvaliacaoId] [int] NULL,
	[ProfessorResponsavelId] [int] NULL,
	[NotaOficial] [decimal](6, 2) NOT NULL,
	[PesoNota] [decimal](6, 2) NOT NULL,
	[OrigemCorrecao] [int] NOT NULL,
	[LiberadaAoAlunoEm] [datetime2](7) NULL,
	[FeedbackProfessor] [nvarchar](max) NOT NULL,
	[CriadoEm] [datetime2](7) NOT NULL,
	[AtualizadoEm] [datetime2](7) NULL,
 CONSTRAINT [PK_LancamentosNotasAlunos] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Matriculas]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Matriculas](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[DataSolicitacao] [datetime2](7) NOT NULL,
	[NotaFinal] [decimal](4, 2) NOT NULL,
	[Status] [int] NOT NULL,
	[AlunoId] [int] NOT NULL,
	[TurmaId] [int] NULL,
	[CursoId] [int] NOT NULL,
	[CodigoRegistro] [nvarchar](16) NOT NULL,
	[CertificadoEmitidoEm] [datetime2](7) NULL,
	[NomeTurmaSnapshot] [nvarchar](120) NULL,
	[ValorNaMatricula] [decimal](10, 2) NOT NULL,
 CONSTRAINT [PK_Matriculas] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[MensagensChamado]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[MensagensChamado](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[ChamadoId] [int] NOT NULL,
	[AutorId] [int] NOT NULL,
	[Texto] [nvarchar](2000) NOT NULL,
	[CriadoEm] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_MensagensChamado] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[MensagensChatbot]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[MensagensChatbot](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[ConversaId] [int] NOT NULL,
	[Papel] [int] NOT NULL,
	[Texto] [nvarchar](4000) NOT NULL,
	[AcoesJson] [nvarchar](1000) NULL,
	[FerramentasUsadasJson] [nvarchar](500) NULL,
	[SemResposta] [bit] NOT NULL,
	[TokensEntrada] [int] NOT NULL,
	[TokensSaida] [int] NOT NULL,
	[TokensCacheLeitura] [int] NOT NULL,
	[TokensCacheEscrita] [int] NOT NULL,
	[CustoUsd] [decimal](10, 6) NOT NULL,
	[Util] [bit] NULL,
	[CriadoEm] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_MensagensChatbot] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Modulos]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Modulos](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Titulo] [nvarchar](150) NOT NULL,
	[DataCriacao] [datetime2](7) NOT NULL,
	[CursoId] [int] NOT NULL,
	[CodigoRegistro] [nvarchar](16) NOT NULL,
 CONSTRAINT [PK_Modulos] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Notificacoes]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Notificacoes](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[UsuarioId] [int] NOT NULL,
	[Titulo] [nvarchar](150) NOT NULL,
	[Mensagem] [nvarchar](500) NOT NULL,
	[Tipo] [int] NOT NULL,
	[Link] [nvarchar](300) NULL,
	[Lida] [bit] NOT NULL,
	[CriadoEm] [datetime2](7) NOT NULL,
	[LidaEm] [datetime2](7) NULL,
 CONSTRAINT [PK_Notificacoes] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Pagamentos]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Pagamentos](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatriculaId] [int] NOT NULL,
	[Valor] [decimal](10, 2) NOT NULL,
	[Status] [int] NOT NULL,
	[CriadoEm] [datetime2](7) NOT NULL,
	[PagoEm] [datetime2](7) NULL,
 CONSTRAINT [PK_Pagamentos] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Professores]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Professores](
	[Id] [int] NOT NULL,
	[CodigoRegistro] [nvarchar](16) NOT NULL,
	[Especialidade] [nvarchar](120) NOT NULL,
 CONSTRAINT [PK_Professores] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[ProfessoresCursos]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[ProfessoresCursos](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[ProfessorId] [int] NOT NULL,
	[CursoId] [int] NOT NULL,
	[VinculadoEm] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_ProfessoresCursos] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[ProgressosConteudosAlunos]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[ProgressosConteudosAlunos](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatriculaId] [int] NOT NULL,
	[ConteudoDidaticoId] [int] NOT NULL,
	[ModuloId] [int] NOT NULL,
	[StatusProgresso] [int] NOT NULL,
	[PercentualConclusao] [decimal](5, 2) NOT NULL,
	[PrimeiroAcessoEm] [datetime2](7) NULL,
	[UltimoAcessoEm] [datetime2](7) NULL,
	[ConcluidoEm] [datetime2](7) NULL,
 CONSTRAINT [PK_ProgressosConteudosAlunos] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[ProgressosCursosAlunos]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[ProgressosCursosAlunos](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatriculaId] [int] NOT NULL,
	[CursoId] [int] NOT NULL,
	[StatusProgresso] [int] NOT NULL,
	[PercentualConclusao] [decimal](5, 2) NOT NULL,
	[PesoConcluido] [decimal](8, 2) NOT NULL,
	[PesoTotal] [decimal](8, 2) NOT NULL,
	[ModulosConcluidos] [int] NOT NULL,
	[TotalModulos] [int] NOT NULL,
	[MediaCurso] [decimal](6, 2) NOT NULL,
	[AtualizadoEm] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_ProgressosCursosAlunos] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[ProgressosModulosAlunos]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[ProgressosModulosAlunos](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatriculaId] [int] NOT NULL,
	[ModuloId] [int] NOT NULL,
	[StatusProgresso] [int] NOT NULL,
	[PercentualConclusao] [decimal](5, 2) NOT NULL,
	[PesoConcluido] [decimal](8, 2) NOT NULL,
	[PesoTotal] [decimal](8, 2) NOT NULL,
	[ConteudosConcluidos] [int] NOT NULL,
	[TotalConteudos] [int] NOT NULL,
	[AvaliacoesConcluidas] [int] NOT NULL,
	[TotalAvaliacoes] [int] NOT NULL,
	[MediaModulo] [decimal](6, 2) NOT NULL,
	[AtualizadoEm] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_ProgressosModulosAlunos] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[QuestoesBanco]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[QuestoesBanco](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[ProfessorAutorId] [int] NOT NULL,
	[TituloInterno] [nvarchar](180) NOT NULL,
	[Contexto] [nvarchar](max) NOT NULL,
	[Enunciado] [nvarchar](max) NOT NULL,
	[TipoQuestao] [int] NOT NULL,
	[Tema] [nvarchar](120) NOT NULL,
	[Subtema] [nvarchar](120) NOT NULL,
	[Dificuldade] [tinyint] NOT NULL,
	[ExplicacaoPosResposta] [nvarchar](max) NOT NULL,
	[Ativa] [bit] NOT NULL,
	[CriadoEm] [datetime2](7) NOT NULL,
	[AtualizadoEm] [datetime2](7) NULL,
	[ReferenciasBibliograficas] [nvarchar](max) NOT NULL,
 CONSTRAINT [PK_QuestoesBanco] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[QuestoesPublicadas]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[QuestoesPublicadas](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[AvaliacaoId] [int] NOT NULL,
	[QuestaoBancoId] [int] NOT NULL,
	[Ordem] [int] NOT NULL,
	[ContextoSnapshot] [nvarchar](max) NOT NULL,
	[EnunciadoSnapshot] [nvarchar](max) NOT NULL,
	[TipoQuestao] [int] NOT NULL,
	[ExplicacaoSnapshot] [nvarchar](max) NOT NULL,
	[Pontos] [decimal](6, 2) NOT NULL,
	[ReferenciasBibliograficasSnapshot] [nvarchar](max) NOT NULL,
 CONSTRAINT [PK_QuestoesPublicadas] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[RefreshTokens]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[RefreshTokens](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[TokenHash] [nvarchar](200) NOT NULL,
	[UsuarioId] [int] NOT NULL,
	[CriadoEm] [datetime2](7) NOT NULL,
	[ExpiraEm] [datetime2](7) NOT NULL,
	[RevogadoEm] [datetime2](7) NULL,
 CONSTRAINT [PK_RefreshTokens] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[RespostasAlunos]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[RespostasAlunos](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[TentativaAvaliacaoId] [int] NOT NULL,
	[QuestaoPublicadaId] [int] NOT NULL,
	[AlternativaQuestaoPublicadaId] [int] NULL,
	[RespostaTexto] [nvarchar](max) NOT NULL,
	[Correta] [bit] NULL,
	[PontosObtidos] [decimal](6, 2) NOT NULL,
	[RespondidaEm] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_RespostasAlunos] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[TentativasAvaliacao]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[TentativasAvaliacao](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[AvaliacaoId] [int] NOT NULL,
	[MatriculaId] [int] NOT NULL,
	[NumeroTentativa] [int] NOT NULL,
	[StatusTentativa] [int] NOT NULL,
	[IniciadaEm] [datetime2](7) NOT NULL,
	[EnviadaEm] [datetime2](7) NULL,
	[CorrigidaEm] [datetime2](7) NULL,
	[NotaBruta] [decimal](6, 2) NOT NULL,
 CONSTRAINT [PK_TentativasAvaliacao] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Turmas]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Turmas](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[NomeTurma] [nvarchar](120) NOT NULL,
	[DataCriacao] [datetime2](7) NOT NULL,
	[CursoId] [int] NOT NULL,
	[ProfessorId] [int] NOT NULL,
	[CodigoRegistro] [nvarchar](16) NOT NULL,
 CONSTRAINT [PK_Turmas] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Objeto:  Table [dbo].[Usuarios]    Data do Script: 25/11/2026 19:59:13 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Usuarios](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Nome] [nvarchar](150) NOT NULL,
	[Email] [nvarchar](180) NOT NULL,
	[Cpf] [nvarchar](11) NOT NULL,
	[Telefone] [nvarchar](20) NOT NULL,
	[Cep] [nvarchar](9) NOT NULL,
	[Rua] [nvarchar](200) NOT NULL,
	[Numero] [nvarchar](20) NOT NULL,
	[Bairro] [nvarchar](120) NOT NULL,
	[Cidade] [nvarchar](120) NOT NULL,
	[Estado] [nvarchar](2) NOT NULL,
	[DataCadastro] [datetime2](7) NOT NULL,
	[Ativo] [bit] NOT NULL,
	[TipoUsuario] [nvarchar](40) NOT NULL,
	[SenhaHash] [nvarchar](max) NOT NULL,
	[TokenRecuperacaoSenhaExpiraEm] [datetime2](7) NULL,
	[TokenRecuperacaoSenhaHash] [nvarchar](max) NULL,
 CONSTRAINT [PK_Usuarios] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_AfirmativasQuestoesBanco_QuestaoBancoId_Numero]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_AfirmativasQuestoesBanco_QuestaoBancoId_Numero] ON [dbo].[AfirmativasQuestoesBanco]
(
	[QuestaoBancoId] ASC,
	[Numero] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_AfirmativasQuestoesPublicadas_QuestaoPublicadaId_Numero]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_AfirmativasQuestoesPublicadas_QuestaoPublicadaId_Numero] ON [dbo].[AfirmativasQuestoesPublicadas]
(
	[QuestaoPublicadaId] ASC,
	[Numero] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_AlternativasQuestoesBanco_QuestaoBancoId_Letra]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_AlternativasQuestoesBanco_QuestaoBancoId_Letra] ON [dbo].[AlternativasQuestoesBanco]
(
	[QuestaoBancoId] ASC,
	[Letra] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_AlternativasQuestoesPublicadas_QuestaoPublicadaId_Letra]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_AlternativasQuestoesPublicadas_QuestaoPublicadaId_Letra] ON [dbo].[AlternativasQuestoesPublicadas]
(
	[QuestaoPublicadaId] ASC,
	[Letra] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_AnexosQuestoesBanco_QuestaoBancoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_AnexosQuestoesBanco_QuestaoBancoId] ON [dbo].[AnexosQuestoesBanco]
(
	[QuestaoBancoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Avaliacoes_ConteudoDidaticoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Avaliacoes_ConteudoDidaticoId] ON [dbo].[Avaliacoes]
(
	[ConteudoDidaticoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Avaliacoes_CursoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Avaliacoes_CursoId] ON [dbo].[Avaliacoes]
(
	[CursoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Avaliacoes_ModuloId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Avaliacoes_ModuloId] ON [dbo].[Avaliacoes]
(
	[ModuloId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Avaliacoes_ProfessorAutorId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Avaliacoes_ProfessorAutorId] ON [dbo].[Avaliacoes]
(
	[ProfessorAutorId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Avaliacoes_TurmaId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Avaliacoes_TurmaId] ON [dbo].[Avaliacoes]
(
	[TurmaId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ChamadosSuporte_AlunoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ChamadosSuporte_AlunoId] ON [dbo].[ChamadosSuporte]
(
	[AlunoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ChamadosSuporte_ConversaId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ChamadosSuporte_ConversaId] ON [dbo].[ChamadosSuporte]
(
	[ConversaId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ChamadosSuporte_CoordenadorDestinoId_Status]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ChamadosSuporte_CoordenadorDestinoId_Status] ON [dbo].[ChamadosSuporte]
(
	[CoordenadorDestinoId] ASC,
	[Status] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ChamadosSuporte_CursoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ChamadosSuporte_CursoId] ON [dbo].[ChamadosSuporte]
(
	[CursoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ChamadosSuporte_ResolvidoEm]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ChamadosSuporte_ResolvidoEm] ON [dbo].[ChamadosSuporte]
(
	[ResolvidoEm] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ConteudosDidaticos_CursoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ConteudosDidaticos_CursoId] ON [dbo].[ConteudosDidaticos]
(
	[CursoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ConteudosDidaticos_ModuloId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ConteudosDidaticos_ModuloId] ON [dbo].[ConteudosDidaticos]
(
	[ModuloId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ConteudosDidaticos_ProfessorAutorId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ConteudosDidaticos_ProfessorAutorId] ON [dbo].[ConteudosDidaticos]
(
	[ProfessorAutorId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ConteudosDidaticos_TurmaId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ConteudosDidaticos_TurmaId] ON [dbo].[ConteudosDidaticos]
(
	[TurmaId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ConversasChatbot_AlunoId_AtualizadaEm]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ConversasChatbot_AlunoId_AtualizadaEm] ON [dbo].[ConversasChatbot]
(
	[AlunoId] ASC,
	[AtualizadaEm] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_Coordenadores_CodigoRegistro]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Coordenadores_CodigoRegistro] ON [dbo].[Coordenadores]
(
	[CodigoRegistro] ASC
)
WHERE ([CodigoRegistro] IS NOT NULL)
WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_Cursos_CodigoRegistro]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Cursos_CodigoRegistro] ON [dbo].[Cursos]
(
	[CodigoRegistro] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Cursos_ConcluidoPeloProfessorId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Cursos_ConcluidoPeloProfessorId] ON [dbo].[Cursos]
(
	[ConcluidoPeloProfessorId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Cursos_CoordenadorId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Cursos_CoordenadorId] ON [dbo].[Cursos]
(
	[CoordenadorId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Cursos_CriadoPor]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Cursos_CriadoPor] ON [dbo].[Cursos]
(
	[CriadoPor] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Cursos_EncerradoPorId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Cursos_EncerradoPorId] ON [dbo].[Cursos]
(
	[EncerradoPorId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_LancamentosNotasAlunos_AvaliacaoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_LancamentosNotasAlunos_AvaliacaoId] ON [dbo].[LancamentosNotasAlunos]
(
	[AvaliacaoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_LancamentosNotasAlunos_MatriculaId_AvaliacaoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_LancamentosNotasAlunos_MatriculaId_AvaliacaoId] ON [dbo].[LancamentosNotasAlunos]
(
	[MatriculaId] ASC,
	[AvaliacaoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_LancamentosNotasAlunos_ModuloId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_LancamentosNotasAlunos_ModuloId] ON [dbo].[LancamentosNotasAlunos]
(
	[ModuloId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_LancamentosNotasAlunos_ProfessorResponsavelId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_LancamentosNotasAlunos_ProfessorResponsavelId] ON [dbo].[LancamentosNotasAlunos]
(
	[ProfessorResponsavelId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_LancamentosNotasAlunos_TentativaAvaliacaoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_LancamentosNotasAlunos_TentativaAvaliacaoId] ON [dbo].[LancamentosNotasAlunos]
(
	[TentativaAvaliacaoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Matriculas_AlunoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Matriculas_AlunoId] ON [dbo].[Matriculas]
(
	[AlunoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Matriculas_AlunoId_CursoId_Aprovada]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Matriculas_AlunoId_CursoId_Aprovada] ON [dbo].[Matriculas]
(
	[AlunoId] ASC,
	[CursoId] ASC
)
WHERE ([Status]=(1))
WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_Matriculas_CodigoRegistro]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Matriculas_CodigoRegistro] ON [dbo].[Matriculas]
(
	[CodigoRegistro] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Matriculas_CursoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Matriculas_CursoId] ON [dbo].[Matriculas]
(
	[CursoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Matriculas_TurmaId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Matriculas_TurmaId] ON [dbo].[Matriculas]
(
	[TurmaId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_MensagensChamado_AutorId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_MensagensChamado_AutorId] ON [dbo].[MensagensChamado]
(
	[AutorId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_MensagensChamado_ChamadoId_CriadoEm]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_MensagensChamado_ChamadoId_CriadoEm] ON [dbo].[MensagensChamado]
(
	[ChamadoId] ASC,
	[CriadoEm] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_MensagensChatbot_ConversaId_CriadoEm]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_MensagensChatbot_ConversaId_CriadoEm] ON [dbo].[MensagensChatbot]
(
	[ConversaId] ASC,
	[CriadoEm] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_MensagensChatbot_CriadoEm]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_MensagensChatbot_CriadoEm] ON [dbo].[MensagensChatbot]
(
	[CriadoEm] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_Modulos_CodigoRegistro]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Modulos_CodigoRegistro] ON [dbo].[Modulos]
(
	[CodigoRegistro] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_Modulos_CursoId_Titulo]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Modulos_CursoId_Titulo] ON [dbo].[Modulos]
(
	[CursoId] ASC,
	[Titulo] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Notificacoes_UsuarioId_Lida_CriadoEm]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Notificacoes_UsuarioId_Lida_CriadoEm] ON [dbo].[Notificacoes]
(
	[UsuarioId] ASC,
	[Lida] ASC,
	[CriadoEm] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Pagamentos_MatriculaId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Pagamentos_MatriculaId] ON [dbo].[Pagamentos]
(
	[MatriculaId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_Professores_CodigoRegistro]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Professores_CodigoRegistro] ON [dbo].[Professores]
(
	[CodigoRegistro] ASC
)
WHERE ([CodigoRegistro] IS NOT NULL)
WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ProfessoresCursos_CursoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ProfessoresCursos_CursoId] ON [dbo].[ProfessoresCursos]
(
	[CursoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ProfessoresCursos_ProfessorId_CursoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_ProfessoresCursos_ProfessorId_CursoId] ON [dbo].[ProfessoresCursos]
(
	[ProfessorId] ASC,
	[CursoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ProgressosConteudosAlunos_ConteudoDidaticoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ProgressosConteudosAlunos_ConteudoDidaticoId] ON [dbo].[ProgressosConteudosAlunos]
(
	[ConteudoDidaticoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ProgressosConteudosAlunos_MatriculaId_ConteudoDidaticoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_ProgressosConteudosAlunos_MatriculaId_ConteudoDidaticoId] ON [dbo].[ProgressosConteudosAlunos]
(
	[MatriculaId] ASC,
	[ConteudoDidaticoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ProgressosConteudosAlunos_ModuloId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ProgressosConteudosAlunos_ModuloId] ON [dbo].[ProgressosConteudosAlunos]
(
	[ModuloId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ProgressosCursosAlunos_CursoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ProgressosCursosAlunos_CursoId] ON [dbo].[ProgressosCursosAlunos]
(
	[CursoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ProgressosCursosAlunos_MatriculaId_CursoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_ProgressosCursosAlunos_MatriculaId_CursoId] ON [dbo].[ProgressosCursosAlunos]
(
	[MatriculaId] ASC,
	[CursoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ProgressosModulosAlunos_MatriculaId_ModuloId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_ProgressosModulosAlunos_MatriculaId_ModuloId] ON [dbo].[ProgressosModulosAlunos]
(
	[MatriculaId] ASC,
	[ModuloId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_ProgressosModulosAlunos_ModuloId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_ProgressosModulosAlunos_ModuloId] ON [dbo].[ProgressosModulosAlunos]
(
	[ModuloId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_QuestoesBanco_ProfessorAutorId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_QuestoesBanco_ProfessorAutorId] ON [dbo].[QuestoesBanco]
(
	[ProfessorAutorId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_QuestoesPublicadas_AvaliacaoId_Ordem]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_QuestoesPublicadas_AvaliacaoId_Ordem] ON [dbo].[QuestoesPublicadas]
(
	[AvaliacaoId] ASC,
	[Ordem] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_QuestoesPublicadas_QuestaoBancoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_QuestoesPublicadas_QuestaoBancoId] ON [dbo].[QuestoesPublicadas]
(
	[QuestaoBancoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_RefreshTokens_TokenHash]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_RefreshTokens_TokenHash] ON [dbo].[RefreshTokens]
(
	[TokenHash] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_RefreshTokens_UsuarioId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_RefreshTokens_UsuarioId] ON [dbo].[RefreshTokens]
(
	[UsuarioId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_RespostasAlunos_AlternativaQuestaoPublicadaId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_RespostasAlunos_AlternativaQuestaoPublicadaId] ON [dbo].[RespostasAlunos]
(
	[AlternativaQuestaoPublicadaId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_RespostasAlunos_QuestaoPublicadaId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_RespostasAlunos_QuestaoPublicadaId] ON [dbo].[RespostasAlunos]
(
	[QuestaoPublicadaId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_RespostasAlunos_TentativaAvaliacaoId_QuestaoPublicadaId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_RespostasAlunos_TentativaAvaliacaoId_QuestaoPublicadaId] ON [dbo].[RespostasAlunos]
(
	[TentativaAvaliacaoId] ASC,
	[QuestaoPublicadaId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_TentativasAvaliacao_AvaliacaoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_TentativasAvaliacao_AvaliacaoId] ON [dbo].[TentativasAvaliacao]
(
	[AvaliacaoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_TentativasAvaliacao_MatriculaId_AvaliacaoId_NumeroTentativa]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_TentativasAvaliacao_MatriculaId_AvaliacaoId_NumeroTentativa] ON [dbo].[TentativasAvaliacao]
(
	[MatriculaId] ASC,
	[AvaliacaoId] ASC,
	[NumeroTentativa] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_Turmas_CodigoRegistro]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Turmas_CodigoRegistro] ON [dbo].[Turmas]
(
	[CodigoRegistro] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Turmas_CursoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Turmas_CursoId] ON [dbo].[Turmas]
(
	[CursoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_Turmas_NomeTurma_CursoId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Turmas_NomeTurma_CursoId] ON [dbo].[Turmas]
(
	[NomeTurma] ASC,
	[CursoId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Objeto:  Index [IX_Turmas_ProfessorId]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE NONCLUSTERED INDEX [IX_Turmas_ProfessorId] ON [dbo].[Turmas]
(
	[ProfessorId] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_Usuarios_Cpf]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Usuarios_Cpf] ON [dbo].[Usuarios]
(
	[Cpf] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Objeto:  Index [IX_Usuarios_Email]    Data do Script: 25/11/2026 19:59:13 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_Usuarios_Email] ON [dbo].[Usuarios]
(
	[Email] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
ALTER TABLE [dbo].[Matriculas] ADD  CONSTRAINT [DF__Matricula__Curso__7F2BE32F]  DEFAULT ((0)) FOR [CursoId]
GO
ALTER TABLE [dbo].[Matriculas] ADD  CONSTRAINT [DF__Matricula__Valor__0697FACD]  DEFAULT ((0.0)) FOR [ValorNaMatricula]
GO
ALTER TABLE [dbo].[QuestoesBanco] ADD  CONSTRAINT [DF__QuestoesB__Refer__6442E2C9]  DEFAULT (N'') FOR [ReferenciasBibliograficas]
GO
ALTER TABLE [dbo].[QuestoesPublicadas] ADD  CONSTRAINT [DF__QuestoesP__Refer__634EBE90]  DEFAULT (N'') FOR [ReferenciasBibliograficasSnapshot]
GO
ALTER TABLE [dbo].[Usuarios] ADD  CONSTRAINT [DF__Usuarios__SenhaH__01142BA1]  DEFAULT (N'') FOR [SenhaHash]
GO
ALTER TABLE [dbo].[Admins]  WITH CHECK ADD  CONSTRAINT [FK_Admins_Usuarios_Id] FOREIGN KEY([Id])
REFERENCES [dbo].[Usuarios] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Admins] CHECK CONSTRAINT [FK_Admins_Usuarios_Id]
GO
ALTER TABLE [dbo].[AfirmativasQuestoesBanco]  WITH CHECK ADD  CONSTRAINT [FK_AfirmativasQuestoesBanco_QuestoesBanco_QuestaoBancoId] FOREIGN KEY([QuestaoBancoId])
REFERENCES [dbo].[QuestoesBanco] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[AfirmativasQuestoesBanco] CHECK CONSTRAINT [FK_AfirmativasQuestoesBanco_QuestoesBanco_QuestaoBancoId]
GO
ALTER TABLE [dbo].[AfirmativasQuestoesPublicadas]  WITH CHECK ADD  CONSTRAINT [FK_AfirmativasQuestoesPublicadas_QuestoesPublicadas_QuestaoPublicadaId] FOREIGN KEY([QuestaoPublicadaId])
REFERENCES [dbo].[QuestoesPublicadas] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[AfirmativasQuestoesPublicadas] CHECK CONSTRAINT [FK_AfirmativasQuestoesPublicadas_QuestoesPublicadas_QuestaoPublicadaId]
GO
ALTER TABLE [dbo].[AlternativasQuestoesBanco]  WITH CHECK ADD  CONSTRAINT [FK_AlternativasQuestoesBanco_QuestoesBanco_QuestaoBancoId] FOREIGN KEY([QuestaoBancoId])
REFERENCES [dbo].[QuestoesBanco] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[AlternativasQuestoesBanco] CHECK CONSTRAINT [FK_AlternativasQuestoesBanco_QuestoesBanco_QuestaoBancoId]
GO
ALTER TABLE [dbo].[AlternativasQuestoesPublicadas]  WITH CHECK ADD  CONSTRAINT [FK_AlternativasQuestoesPublicadas_QuestoesPublicadas_QuestaoPublicadaId] FOREIGN KEY([QuestaoPublicadaId])
REFERENCES [dbo].[QuestoesPublicadas] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[AlternativasQuestoesPublicadas] CHECK CONSTRAINT [FK_AlternativasQuestoesPublicadas_QuestoesPublicadas_QuestaoPublicadaId]
GO
ALTER TABLE [dbo].[Alunos]  WITH CHECK ADD  CONSTRAINT [FK_Alunos_Usuarios_Id] FOREIGN KEY([Id])
REFERENCES [dbo].[Usuarios] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Alunos] CHECK CONSTRAINT [FK_Alunos_Usuarios_Id]
GO
ALTER TABLE [dbo].[AnexosQuestoesBanco]  WITH CHECK ADD  CONSTRAINT [FK_AnexosQuestoesBanco_QuestoesBanco_QuestaoBancoId] FOREIGN KEY([QuestaoBancoId])
REFERENCES [dbo].[QuestoesBanco] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[AnexosQuestoesBanco] CHECK CONSTRAINT [FK_AnexosQuestoesBanco_QuestoesBanco_QuestaoBancoId]
GO
ALTER TABLE [dbo].[Avaliacoes]  WITH CHECK ADD  CONSTRAINT [FK_Avaliacoes_ConteudosDidaticos_ConteudoDidaticoId] FOREIGN KEY([ConteudoDidaticoId])
REFERENCES [dbo].[ConteudosDidaticos] ([Id])
GO
ALTER TABLE [dbo].[Avaliacoes] CHECK CONSTRAINT [FK_Avaliacoes_ConteudosDidaticos_ConteudoDidaticoId]
GO
ALTER TABLE [dbo].[Avaliacoes]  WITH CHECK ADD  CONSTRAINT [FK_Avaliacoes_Cursos_CursoId] FOREIGN KEY([CursoId])
REFERENCES [dbo].[Cursos] ([Id])
GO
ALTER TABLE [dbo].[Avaliacoes] CHECK CONSTRAINT [FK_Avaliacoes_Cursos_CursoId]
GO
ALTER TABLE [dbo].[Avaliacoes]  WITH CHECK ADD  CONSTRAINT [FK_Avaliacoes_Modulos_ModuloId] FOREIGN KEY([ModuloId])
REFERENCES [dbo].[Modulos] ([Id])
GO
ALTER TABLE [dbo].[Avaliacoes] CHECK CONSTRAINT [FK_Avaliacoes_Modulos_ModuloId]
GO
ALTER TABLE [dbo].[Avaliacoes]  WITH CHECK ADD  CONSTRAINT [FK_Avaliacoes_Professores_ProfessorAutorId] FOREIGN KEY([ProfessorAutorId])
REFERENCES [dbo].[Professores] ([Id])
GO
ALTER TABLE [dbo].[Avaliacoes] CHECK CONSTRAINT [FK_Avaliacoes_Professores_ProfessorAutorId]
GO
ALTER TABLE [dbo].[Avaliacoes]  WITH CHECK ADD  CONSTRAINT [FK_Avaliacoes_Turmas_TurmaId] FOREIGN KEY([TurmaId])
REFERENCES [dbo].[Turmas] ([Id])
GO
ALTER TABLE [dbo].[Avaliacoes] CHECK CONSTRAINT [FK_Avaliacoes_Turmas_TurmaId]
GO
ALTER TABLE [dbo].[ChamadosSuporte]  WITH CHECK ADD  CONSTRAINT [FK_ChamadosSuporte_Alunos_AlunoId] FOREIGN KEY([AlunoId])
REFERENCES [dbo].[Alunos] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[ChamadosSuporte] CHECK CONSTRAINT [FK_ChamadosSuporte_Alunos_AlunoId]
GO
ALTER TABLE [dbo].[ChamadosSuporte]  WITH CHECK ADD  CONSTRAINT [FK_ChamadosSuporte_ConversasChatbot_ConversaId] FOREIGN KEY([ConversaId])
REFERENCES [dbo].[ConversasChatbot] ([Id])
GO
ALTER TABLE [dbo].[ChamadosSuporte] CHECK CONSTRAINT [FK_ChamadosSuporte_ConversasChatbot_ConversaId]
GO
ALTER TABLE [dbo].[ChamadosSuporte]  WITH CHECK ADD  CONSTRAINT [FK_ChamadosSuporte_Coordenadores_CoordenadorDestinoId] FOREIGN KEY([CoordenadorDestinoId])
REFERENCES [dbo].[Coordenadores] ([Id])
GO
ALTER TABLE [dbo].[ChamadosSuporte] CHECK CONSTRAINT [FK_ChamadosSuporte_Coordenadores_CoordenadorDestinoId]
GO
ALTER TABLE [dbo].[ChamadosSuporte]  WITH CHECK ADD  CONSTRAINT [FK_ChamadosSuporte_Cursos_CursoId] FOREIGN KEY([CursoId])
REFERENCES [dbo].[Cursos] ([Id])
GO
ALTER TABLE [dbo].[ChamadosSuporte] CHECK CONSTRAINT [FK_ChamadosSuporte_Cursos_CursoId]
GO
ALTER TABLE [dbo].[ConteudosDidaticos]  WITH CHECK ADD  CONSTRAINT [FK_ConteudosDidaticos_Cursos_CursoId] FOREIGN KEY([CursoId])
REFERENCES [dbo].[Cursos] ([Id])
GO
ALTER TABLE [dbo].[ConteudosDidaticos] CHECK CONSTRAINT [FK_ConteudosDidaticos_Cursos_CursoId]
GO
ALTER TABLE [dbo].[ConteudosDidaticos]  WITH CHECK ADD  CONSTRAINT [FK_ConteudosDidaticos_Modulos_ModuloId] FOREIGN KEY([ModuloId])
REFERENCES [dbo].[Modulos] ([Id])
GO
ALTER TABLE [dbo].[ConteudosDidaticos] CHECK CONSTRAINT [FK_ConteudosDidaticos_Modulos_ModuloId]
GO
ALTER TABLE [dbo].[ConteudosDidaticos]  WITH CHECK ADD  CONSTRAINT [FK_ConteudosDidaticos_Professores_ProfessorAutorId] FOREIGN KEY([ProfessorAutorId])
REFERENCES [dbo].[Professores] ([Id])
GO
ALTER TABLE [dbo].[ConteudosDidaticos] CHECK CONSTRAINT [FK_ConteudosDidaticos_Professores_ProfessorAutorId]
GO
ALTER TABLE [dbo].[ConteudosDidaticos]  WITH CHECK ADD  CONSTRAINT [FK_ConteudosDidaticos_Turmas_TurmaId] FOREIGN KEY([TurmaId])
REFERENCES [dbo].[Turmas] ([Id])
GO
ALTER TABLE [dbo].[ConteudosDidaticos] CHECK CONSTRAINT [FK_ConteudosDidaticos_Turmas_TurmaId]
GO
ALTER TABLE [dbo].[ConversasChatbot]  WITH CHECK ADD  CONSTRAINT [FK_ConversasChatbot_Alunos_AlunoId] FOREIGN KEY([AlunoId])
REFERENCES [dbo].[Alunos] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[ConversasChatbot] CHECK CONSTRAINT [FK_ConversasChatbot_Alunos_AlunoId]
GO
ALTER TABLE [dbo].[Coordenadores]  WITH CHECK ADD  CONSTRAINT [FK_Coordenadores_Usuarios_Id] FOREIGN KEY([Id])
REFERENCES [dbo].[Usuarios] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Coordenadores] CHECK CONSTRAINT [FK_Coordenadores_Usuarios_Id]
GO
ALTER TABLE [dbo].[Cursos]  WITH CHECK ADD  CONSTRAINT [FK_Cursos_Admins_CriadoPor] FOREIGN KEY([CriadoPor])
REFERENCES [dbo].[Admins] ([Id])
GO
ALTER TABLE [dbo].[Cursos] CHECK CONSTRAINT [FK_Cursos_Admins_CriadoPor]
GO
ALTER TABLE [dbo].[Cursos]  WITH CHECK ADD  CONSTRAINT [FK_Cursos_Coordenadores_CoordenadorId] FOREIGN KEY([CoordenadorId])
REFERENCES [dbo].[Coordenadores] ([Id])
GO
ALTER TABLE [dbo].[Cursos] CHECK CONSTRAINT [FK_Cursos_Coordenadores_CoordenadorId]
GO
ALTER TABLE [dbo].[Cursos]  WITH CHECK ADD  CONSTRAINT [FK_Cursos_Coordenadores_EncerradoPorId] FOREIGN KEY([EncerradoPorId])
REFERENCES [dbo].[Coordenadores] ([Id])
GO
ALTER TABLE [dbo].[Cursos] CHECK CONSTRAINT [FK_Cursos_Coordenadores_EncerradoPorId]
GO
ALTER TABLE [dbo].[Cursos]  WITH CHECK ADD  CONSTRAINT [FK_Cursos_Professores_ConcluidoPeloProfessorId] FOREIGN KEY([ConcluidoPeloProfessorId])
REFERENCES [dbo].[Professores] ([Id])
GO
ALTER TABLE [dbo].[Cursos] CHECK CONSTRAINT [FK_Cursos_Professores_ConcluidoPeloProfessorId]
GO
ALTER TABLE [dbo].[LancamentosNotasAlunos]  WITH CHECK ADD  CONSTRAINT [FK_LancamentosNotasAlunos_Avaliacoes_AvaliacaoId] FOREIGN KEY([AvaliacaoId])
REFERENCES [dbo].[Avaliacoes] ([Id])
GO
ALTER TABLE [dbo].[LancamentosNotasAlunos] CHECK CONSTRAINT [FK_LancamentosNotasAlunos_Avaliacoes_AvaliacaoId]
GO
ALTER TABLE [dbo].[LancamentosNotasAlunos]  WITH CHECK ADD  CONSTRAINT [FK_LancamentosNotasAlunos_Matriculas_MatriculaId] FOREIGN KEY([MatriculaId])
REFERENCES [dbo].[Matriculas] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[LancamentosNotasAlunos] CHECK CONSTRAINT [FK_LancamentosNotasAlunos_Matriculas_MatriculaId]
GO
ALTER TABLE [dbo].[LancamentosNotasAlunos]  WITH CHECK ADD  CONSTRAINT [FK_LancamentosNotasAlunos_Modulos_ModuloId] FOREIGN KEY([ModuloId])
REFERENCES [dbo].[Modulos] ([Id])
GO
ALTER TABLE [dbo].[LancamentosNotasAlunos] CHECK CONSTRAINT [FK_LancamentosNotasAlunos_Modulos_ModuloId]
GO
ALTER TABLE [dbo].[LancamentosNotasAlunos]  WITH CHECK ADD  CONSTRAINT [FK_LancamentosNotasAlunos_Professores_ProfessorResponsavelId] FOREIGN KEY([ProfessorResponsavelId])
REFERENCES [dbo].[Professores] ([Id])
GO
ALTER TABLE [dbo].[LancamentosNotasAlunos] CHECK CONSTRAINT [FK_LancamentosNotasAlunos_Professores_ProfessorResponsavelId]
GO
ALTER TABLE [dbo].[LancamentosNotasAlunos]  WITH CHECK ADD  CONSTRAINT [FK_LancamentosNotasAlunos_TentativasAvaliacao_TentativaAvaliacaoId] FOREIGN KEY([TentativaAvaliacaoId])
REFERENCES [dbo].[TentativasAvaliacao] ([Id])
GO
ALTER TABLE [dbo].[LancamentosNotasAlunos] CHECK CONSTRAINT [FK_LancamentosNotasAlunos_TentativasAvaliacao_TentativaAvaliacaoId]
GO
ALTER TABLE [dbo].[Matriculas]  WITH CHECK ADD  CONSTRAINT [FK_Matriculas_Alunos_AlunoId] FOREIGN KEY([AlunoId])
REFERENCES [dbo].[Alunos] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Matriculas] CHECK CONSTRAINT [FK_Matriculas_Alunos_AlunoId]
GO
ALTER TABLE [dbo].[Matriculas]  WITH CHECK ADD  CONSTRAINT [FK_Matriculas_Cursos_CursoId] FOREIGN KEY([CursoId])
REFERENCES [dbo].[Cursos] ([Id])
GO
ALTER TABLE [dbo].[Matriculas] CHECK CONSTRAINT [FK_Matriculas_Cursos_CursoId]
GO
ALTER TABLE [dbo].[Matriculas]  WITH CHECK ADD  CONSTRAINT [FK_Matriculas_Turmas_TurmaId] FOREIGN KEY([TurmaId])
REFERENCES [dbo].[Turmas] ([Id])
GO
ALTER TABLE [dbo].[Matriculas] CHECK CONSTRAINT [FK_Matriculas_Turmas_TurmaId]
GO
ALTER TABLE [dbo].[MensagensChamado]  WITH CHECK ADD  CONSTRAINT [FK_MensagensChamado_ChamadosSuporte_ChamadoId] FOREIGN KEY([ChamadoId])
REFERENCES [dbo].[ChamadosSuporte] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[MensagensChamado] CHECK CONSTRAINT [FK_MensagensChamado_ChamadosSuporte_ChamadoId]
GO
ALTER TABLE [dbo].[MensagensChamado]  WITH CHECK ADD  CONSTRAINT [FK_MensagensChamado_Usuarios_AutorId] FOREIGN KEY([AutorId])
REFERENCES [dbo].[Usuarios] ([Id])
GO
ALTER TABLE [dbo].[MensagensChamado] CHECK CONSTRAINT [FK_MensagensChamado_Usuarios_AutorId]
GO
ALTER TABLE [dbo].[MensagensChatbot]  WITH CHECK ADD  CONSTRAINT [FK_MensagensChatbot_ConversasChatbot_ConversaId] FOREIGN KEY([ConversaId])
REFERENCES [dbo].[ConversasChatbot] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[MensagensChatbot] CHECK CONSTRAINT [FK_MensagensChatbot_ConversasChatbot_ConversaId]
GO
ALTER TABLE [dbo].[Modulos]  WITH CHECK ADD  CONSTRAINT [FK_Modulos_Cursos_CursoId] FOREIGN KEY([CursoId])
REFERENCES [dbo].[Cursos] ([Id])
GO
ALTER TABLE [dbo].[Modulos] CHECK CONSTRAINT [FK_Modulos_Cursos_CursoId]
GO
ALTER TABLE [dbo].[Notificacoes]  WITH CHECK ADD  CONSTRAINT [FK_Notificacoes_Usuarios_UsuarioId] FOREIGN KEY([UsuarioId])
REFERENCES [dbo].[Usuarios] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Notificacoes] CHECK CONSTRAINT [FK_Notificacoes_Usuarios_UsuarioId]
GO
ALTER TABLE [dbo].[Pagamentos]  WITH CHECK ADD  CONSTRAINT [FK_Pagamentos_Matriculas_MatriculaId] FOREIGN KEY([MatriculaId])
REFERENCES [dbo].[Matriculas] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Pagamentos] CHECK CONSTRAINT [FK_Pagamentos_Matriculas_MatriculaId]
GO
ALTER TABLE [dbo].[Professores]  WITH CHECK ADD  CONSTRAINT [FK_Professores_Usuarios_Id] FOREIGN KEY([Id])
REFERENCES [dbo].[Usuarios] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Professores] CHECK CONSTRAINT [FK_Professores_Usuarios_Id]
GO
ALTER TABLE [dbo].[ProfessoresCursos]  WITH CHECK ADD  CONSTRAINT [FK_ProfessoresCursos_Cursos_CursoId] FOREIGN KEY([CursoId])
REFERENCES [dbo].[Cursos] ([Id])
GO
ALTER TABLE [dbo].[ProfessoresCursos] CHECK CONSTRAINT [FK_ProfessoresCursos_Cursos_CursoId]
GO
ALTER TABLE [dbo].[ProfessoresCursos]  WITH CHECK ADD  CONSTRAINT [FK_ProfessoresCursos_Professores_ProfessorId] FOREIGN KEY([ProfessorId])
REFERENCES [dbo].[Professores] ([Id])
GO
ALTER TABLE [dbo].[ProfessoresCursos] CHECK CONSTRAINT [FK_ProfessoresCursos_Professores_ProfessorId]
GO
ALTER TABLE [dbo].[ProgressosConteudosAlunos]  WITH CHECK ADD  CONSTRAINT [FK_ProgressosConteudosAlunos_ConteudosDidaticos_ConteudoDidaticoId] FOREIGN KEY([ConteudoDidaticoId])
REFERENCES [dbo].[ConteudosDidaticos] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[ProgressosConteudosAlunos] CHECK CONSTRAINT [FK_ProgressosConteudosAlunos_ConteudosDidaticos_ConteudoDidaticoId]
GO
ALTER TABLE [dbo].[ProgressosConteudosAlunos]  WITH CHECK ADD  CONSTRAINT [FK_ProgressosConteudosAlunos_Matriculas_MatriculaId] FOREIGN KEY([MatriculaId])
REFERENCES [dbo].[Matriculas] ([Id])
GO
ALTER TABLE [dbo].[ProgressosConteudosAlunos] CHECK CONSTRAINT [FK_ProgressosConteudosAlunos_Matriculas_MatriculaId]
GO
ALTER TABLE [dbo].[ProgressosConteudosAlunos]  WITH CHECK ADD  CONSTRAINT [FK_ProgressosConteudosAlunos_Modulos_ModuloId] FOREIGN KEY([ModuloId])
REFERENCES [dbo].[Modulos] ([Id])
GO
ALTER TABLE [dbo].[ProgressosConteudosAlunos] CHECK CONSTRAINT [FK_ProgressosConteudosAlunos_Modulos_ModuloId]
GO
ALTER TABLE [dbo].[ProgressosCursosAlunos]  WITH CHECK ADD  CONSTRAINT [FK_ProgressosCursosAlunos_Cursos_CursoId] FOREIGN KEY([CursoId])
REFERENCES [dbo].[Cursos] ([Id])
GO
ALTER TABLE [dbo].[ProgressosCursosAlunos] CHECK CONSTRAINT [FK_ProgressosCursosAlunos_Cursos_CursoId]
GO
ALTER TABLE [dbo].[ProgressosCursosAlunos]  WITH CHECK ADD  CONSTRAINT [FK_ProgressosCursosAlunos_Matriculas_MatriculaId] FOREIGN KEY([MatriculaId])
REFERENCES [dbo].[Matriculas] ([Id])
GO
ALTER TABLE [dbo].[ProgressosCursosAlunos] CHECK CONSTRAINT [FK_ProgressosCursosAlunos_Matriculas_MatriculaId]
GO
ALTER TABLE [dbo].[ProgressosModulosAlunos]  WITH CHECK ADD  CONSTRAINT [FK_ProgressosModulosAlunos_Matriculas_MatriculaId] FOREIGN KEY([MatriculaId])
REFERENCES [dbo].[Matriculas] ([Id])
GO
ALTER TABLE [dbo].[ProgressosModulosAlunos] CHECK CONSTRAINT [FK_ProgressosModulosAlunos_Matriculas_MatriculaId]
GO
ALTER TABLE [dbo].[ProgressosModulosAlunos]  WITH CHECK ADD  CONSTRAINT [FK_ProgressosModulosAlunos_Modulos_ModuloId] FOREIGN KEY([ModuloId])
REFERENCES [dbo].[Modulos] ([Id])
GO
ALTER TABLE [dbo].[ProgressosModulosAlunos] CHECK CONSTRAINT [FK_ProgressosModulosAlunos_Modulos_ModuloId]
GO
ALTER TABLE [dbo].[QuestoesBanco]  WITH CHECK ADD  CONSTRAINT [FK_QuestoesBanco_Professores_ProfessorAutorId] FOREIGN KEY([ProfessorAutorId])
REFERENCES [dbo].[Professores] ([Id])
GO
ALTER TABLE [dbo].[QuestoesBanco] CHECK CONSTRAINT [FK_QuestoesBanco_Professores_ProfessorAutorId]
GO
ALTER TABLE [dbo].[QuestoesPublicadas]  WITH CHECK ADD  CONSTRAINT [FK_QuestoesPublicadas_Avaliacoes_AvaliacaoId] FOREIGN KEY([AvaliacaoId])
REFERENCES [dbo].[Avaliacoes] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[QuestoesPublicadas] CHECK CONSTRAINT [FK_QuestoesPublicadas_Avaliacoes_AvaliacaoId]
GO
ALTER TABLE [dbo].[QuestoesPublicadas]  WITH CHECK ADD  CONSTRAINT [FK_QuestoesPublicadas_QuestoesBanco_QuestaoBancoId] FOREIGN KEY([QuestaoBancoId])
REFERENCES [dbo].[QuestoesBanco] ([Id])
GO
ALTER TABLE [dbo].[QuestoesPublicadas] CHECK CONSTRAINT [FK_QuestoesPublicadas_QuestoesBanco_QuestaoBancoId]
GO
ALTER TABLE [dbo].[RefreshTokens]  WITH CHECK ADD  CONSTRAINT [FK_RefreshTokens_Usuarios_UsuarioId] FOREIGN KEY([UsuarioId])
REFERENCES [dbo].[Usuarios] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[RefreshTokens] CHECK CONSTRAINT [FK_RefreshTokens_Usuarios_UsuarioId]
GO
ALTER TABLE [dbo].[RespostasAlunos]  WITH CHECK ADD  CONSTRAINT [FK_RespostasAlunos_AlternativasQuestoesPublicadas_AlternativaQuestaoPublicadaId] FOREIGN KEY([AlternativaQuestaoPublicadaId])
REFERENCES [dbo].[AlternativasQuestoesPublicadas] ([Id])
GO
ALTER TABLE [dbo].[RespostasAlunos] CHECK CONSTRAINT [FK_RespostasAlunos_AlternativasQuestoesPublicadas_AlternativaQuestaoPublicadaId]
GO
ALTER TABLE [dbo].[RespostasAlunos]  WITH CHECK ADD  CONSTRAINT [FK_RespostasAlunos_QuestoesPublicadas_QuestaoPublicadaId] FOREIGN KEY([QuestaoPublicadaId])
REFERENCES [dbo].[QuestoesPublicadas] ([Id])
GO
ALTER TABLE [dbo].[RespostasAlunos] CHECK CONSTRAINT [FK_RespostasAlunos_QuestoesPublicadas_QuestaoPublicadaId]
GO
ALTER TABLE [dbo].[RespostasAlunos]  WITH CHECK ADD  CONSTRAINT [FK_RespostasAlunos_TentativasAvaliacao_TentativaAvaliacaoId] FOREIGN KEY([TentativaAvaliacaoId])
REFERENCES [dbo].[TentativasAvaliacao] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[RespostasAlunos] CHECK CONSTRAINT [FK_RespostasAlunos_TentativasAvaliacao_TentativaAvaliacaoId]
GO
ALTER TABLE [dbo].[TentativasAvaliacao]  WITH CHECK ADD  CONSTRAINT [FK_TentativasAvaliacao_Avaliacoes_AvaliacaoId] FOREIGN KEY([AvaliacaoId])
REFERENCES [dbo].[Avaliacoes] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[TentativasAvaliacao] CHECK CONSTRAINT [FK_TentativasAvaliacao_Avaliacoes_AvaliacaoId]
GO
ALTER TABLE [dbo].[TentativasAvaliacao]  WITH CHECK ADD  CONSTRAINT [FK_TentativasAvaliacao_Matriculas_MatriculaId] FOREIGN KEY([MatriculaId])
REFERENCES [dbo].[Matriculas] ([Id])
GO
ALTER TABLE [dbo].[TentativasAvaliacao] CHECK CONSTRAINT [FK_TentativasAvaliacao_Matriculas_MatriculaId]
GO
ALTER TABLE [dbo].[Turmas]  WITH CHECK ADD  CONSTRAINT [FK_Turmas_Cursos_CursoId] FOREIGN KEY([CursoId])
REFERENCES [dbo].[Cursos] ([Id])
GO
ALTER TABLE [dbo].[Turmas] CHECK CONSTRAINT [FK_Turmas_Cursos_CursoId]
GO
ALTER TABLE [dbo].[Turmas]  WITH CHECK ADD  CONSTRAINT [FK_Turmas_Professores_ProfessorId] FOREIGN KEY([ProfessorId])
REFERENCES [dbo].[Professores] ([Id])
GO
ALTER TABLE [dbo].[Turmas] CHECK CONSTRAINT [FK_Turmas_Professores_ProfessorId]
GO
ALTER DATABASE [PlataformaEnsinoDB] SET  READ_WRITE 
GO
