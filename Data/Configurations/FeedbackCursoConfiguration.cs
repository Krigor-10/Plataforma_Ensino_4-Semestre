using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.Data.Configurations;

// Item 1 da auditoria de 28/11: avaliacao do curso pelo coordenador (ver
// Models/FeedbackCurso.cs). Varias por curso - uma por encerramento ou
// devolucao -, listadas da mais nova para a mais antiga.
public sealed class FeedbackCursoConfiguration : IEntityTypeConfiguration<FeedbackCurso>
{
    public void Configure(EntityTypeBuilder<FeedbackCurso> builder)
    {
        builder
            .ToTable("FeedbacksCurso", tabela => tabela.HasCheckConstraint(
                "CK_FeedbacksCurso_Nota",
                "[Nota] IS NULL OR ([Nota] >= 0 AND [Nota] <= 10)"));

        builder
            .Property(f => f.Nota)
            .HasPrecision(4, 2);

        builder
            .Property(f => f.Momento)
            .HasConversion<int>();

        builder.Property(f => f.PontosPositivos).HasMaxLength(FeedbackCurso.TamanhoMaximoTexto);
        builder.Property(f => f.PontosMelhoria).HasMaxLength(FeedbackCurso.TamanhoMaximoTexto);
        builder.Property(f => f.Observacoes).HasMaxLength(FeedbackCurso.TamanhoMaximoTexto);
        builder.Property(f => f.MotivoDevolucao).HasMaxLength(FeedbackCurso.TamanhoMaximoTexto);

        builder
            .HasOne(f => f.Curso)
            .WithMany()
            .HasForeignKey(f => f.CursoId)
            .OnDelete(DeleteBehavior.Cascade);

        builder
            .HasOne(f => f.Autor)
            .WithMany()
            .HasForeignKey(f => f.AutorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder
            .HasIndex(f => f.CursoId);

        builder.Ignore(f => f.TemAvaliacao);
    }
}
