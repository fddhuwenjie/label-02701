@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

:: 学生成绩管理系统 - Docker 启动脚本
:: 兼容 Windows
:: 用法: start.bat [start|stop|restart|status]

:: 设置路径
set "SCRIPT_DIR=%~dp0"
set "SCRIPT_DIR=%SCRIPT_DIR:~0,-1%"

:: 显示标题
echo.
echo ========================================
echo   学生成绩管理系统
echo ========================================
echo.

:: 解析命令
if "%1"=="" goto :start
if /i "%1"=="start" goto :start
if /i "%1"=="stop" goto :stop
if /i "%1"=="restart" goto :restart
if /i "%1"=="status" goto :status
if /i "%1"=="logs" goto :logs
if /i "%1"=="help" goto :help
if /i "%1"=="--help" goto :help
if /i "%1"=="-h" goto :help
echo [错误] 未知命令: %1
goto :help

:: ========== 启动服务 ==========
:start
call :check_docker
if %errorlevel% neq 0 exit /b 1

call :check_status
if %errorlevel%==0 (
    echo [警告] 服务已在运行中
    echo.
    echo   管理后台: http://localhost:8089
    echo   学生端:   http://localhost:8087
    echo.
    start "" "http://localhost:8089"
    start "" "http://localhost:8087"
    goto :eof
)

echo [信息] 启动 Docker 容器...
cd /d "%SCRIPT_DIR%"
docker compose up -d --build

echo [信息] 等待服务就绪...
timeout /t 10 /nobreak >nul

call :check_status
if %errorlevel%==0 (
    echo [成功] 服务启动成功!
    echo.
    echo ========================================
    echo   管理后台: http://localhost:8089
    echo   学生端:   http://localhost:8087
    echo   API接口:  http://localhost:5001
    echo ========================================
    echo.
    start "" "http://localhost:8089"
    start "" "http://localhost:8087"
) else (
    echo [错误] 服务启动失败，请检查日志
    echo   查看日志: docker compose logs
)
goto :eof

:: ========== 停止服务 ==========
:stop
echo [信息] 正在停止服务...
cd /d "%SCRIPT_DIR%"
docker compose down
echo [成功] 服务已停止
goto :eof

:: ========== 重启服务 ==========
:restart
call :stop
timeout /t 1 /nobreak >nul
call :start
goto :eof

:: ========== 显示状态 ==========
:status
call :check_status
if %errorlevel%==0 (
    echo [成功] 服务运行中
    echo.
    docker compose ps
    echo.
    echo   管理后台: http://localhost:8089
    echo   学生端:   http://localhost:8087
    echo.
) else (
    echo [警告] 服务未运行
)
goto :eof

:: ========== 查看日志 ==========
:logs
cd /d "%SCRIPT_DIR%"
docker compose logs -f
goto :eof

:: ========== 检查 Docker ==========
:check_docker
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] Docker 未运行，请先启动 Docker Desktop
    exit /b 1
)
exit /b 0

:: ========== 检查服务状态 ==========
:check_status
cd /d "%SCRIPT_DIR%"
docker compose ps 2>nul | findstr "running" >nul
if %errorlevel%==0 exit /b 0
exit /b 1

:: ========== 显示帮助 ==========
:help
echo 用法: start.bat [命令]
echo.
echo 命令:
echo   start    启动服务（默认）
echo   stop     停止服务
echo   restart  重启服务
echo   status   查看状态
echo   logs     查看日志
echo   help     显示帮助
echo.
goto :eof
