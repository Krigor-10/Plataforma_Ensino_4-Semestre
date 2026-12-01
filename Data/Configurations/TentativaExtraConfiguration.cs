using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.Data.Configurations;

// Tentativa extra paga (30/11): mesmas regras de exclusao da TentativaAvaliacao
// (some junto com a avaliacao; matricula nao apaga em cascata).
public sealed class TentativaExtraCompradaConfiguration : IEntityTypeConfiguration<TentativaExtraComprada>
{
    public void Configure(EntityTypeBuilder<TentativaExtraComprada> builder)
    {
        builder.ToTable("TentativasExtrasCompradas");

        builder.Property(t => t.Valor).HasPrecision(10, 2);

        builder
            .HasOne(t => t.Avaliacao)
            .WithMany()
            .HasForeignKey(t => t.AvaliacaoId)
            .OnDelete(DeleteBehavior.Cascade);

        builder
            .HasOne(t => t.Matricula)
            .WithMany()
            .HasForeignKey(t => t.MatriculaId)
            .OnDelete(DeleteBehavior.Restrict);

        builder
            .HasIndex(t => new { t.MatriculaId, t.AvaliacaoId, t.Numero })
            .IsUnique();

        builder.HasIndex(t => t.CompradaEm);
    }
}

public sealed class ConfiguracaoComercialConfiguration : IEntityTypeConfiguration<ConfiguracaoComercial>
{
    public void Configure(EntityTypeBuilder<ConfiguracaoComercial> builder)
    {
        builder.ToTable("ConfiguracaoComercial");

        builder.Property(c => c.PrecoTentativaExtra).HasPrecision(10, 2);
    }
}
