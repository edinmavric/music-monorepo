# --- Build stage -------------------------------------------------------------
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Restore first for layer caching.
COPY ["src/Resono.Domain/Resono.Domain.csproj", "src/Resono.Domain/"]
COPY ["src/Resono.Application/Resono.Application.csproj", "src/Resono.Application/"]
COPY ["src/Resono.Infrastructure/Resono.Infrastructure.csproj", "src/Resono.Infrastructure/"]
COPY ["src/Resono.Api/Resono.Api.csproj", "src/Resono.Api/"]
RUN dotnet restore "src/Resono.Api/Resono.Api.csproj"

COPY src/ src/
RUN dotnet publish "src/Resono.Api/Resono.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

# --- Runtime stage ------------------------------------------------------------
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080 \
    DOTNET_EnableDiagnostics=0

COPY --from=build /app/publish .

# Run as the non-root user provided by the base image.
USER $APP_UID
EXPOSE 8080

ENTRYPOINT ["dotnet", "Resono.Api.dll"]
