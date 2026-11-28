# Stage 1: Build React (Vite) frontend into /src/backend/wwwroot
FROM node:22-alpine AS frontend-build
WORKDIR /src/frontend

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./
RUN npm run build

# Stage 2: Build and publish .NET 10 Web API with embedded SPA assets
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend-build
WORKDIR /src/backend

COPY backend/CS2DemoPulse.Api.csproj ./
RUN dotnet restore

COPY backend/ ./
COPY --from=frontend-build /src/backend/wwwroot ./wwwroot

RUN dotnet publish CS2DemoPulse.Api.csproj -c Release -o /app/publish --no-restore

# Stage 3: Lightweight ASP.NET Core runtime image
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

ENV ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_URLS=http://+:5055 \
    DOTNET_RUNNING_IN_CONTAINER=true

EXPOSE 5055

COPY --from=backend-build /app/publish ./

ENTRYPOINT ["dotnet", "CS2DemoPulse.Api.dll"]
