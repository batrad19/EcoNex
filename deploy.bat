@echo off
echo ============================================
echo  EcoNex — Docker Deployment
echo ============================================

REM Build and start all containers
docker-compose down --remove-orphans
docker-compose build --no-cache
docker-compose up -d

echo.
echo Waiting for services to start...
timeout /t 10 /nobreak >nul

echo.
echo ============================================
echo  EcoNex is running!
echo  Frontend : http://localhost
echo  Backend  : http://localhost:8000
echo  API Docs : http://localhost:8000/docs
echo ============================================
echo.
echo To view logs: docker-compose logs -f
echo To stop:      docker-compose down
