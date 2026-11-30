using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.Data.Configurations;

// Versoes anteriores das avaliacoes do coordenador (item 18 das pendencias,
// 30/11): cada edicao guarda aqui o conteudo que estava valendo.
public sealed class FeedbackCursoVersaoConfiguration : IEntityTypeConfiguration<FeedbackCursoVersao>
{
    public void Configure(EntityTypeBuilder<FeedbackCursoVersao> builder)
    {
        builder.ToTable("FeedbacksCursoVersoes");

        builder.Property(v => v.Nota).HasPrecision(4, 2);
        builder.Property(v => v.PontosPositivos).HasMaxLength(FeedbackCurso.TamanhoMaximoTexto);
        builder.Property(v => v.PontosMelhoria).HasMaxLength(FeedbackCurso.TamanhoMaximoTexto);
        builder.Property(v => v.Observacoes).HasMaxLength(FeedbackCurso.TamanhoMaximoTexto);
        builder.Property(v => v.MotivoDevolucao).HasMaxLength(FeedbackCurso.TamanhoMaximoTexto);

        builder
            .HasOne(v => v.FeedbackCurso)
            .WithMany(f => f.Versoes)
            .HasForeignKey(v => v.FeedbackCursoId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(v => v.FeedbackCursoId);
    }
}
