#!/usr/bin/env bash

# 学生成绩管理系统 - Docker 启动脚本
# 兼容 Mac 和 Linux
# 用法: ./start.sh [start|stop|restart|status]

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# 检测操作系统
OS_TYPE="$(uname -s)"
case "$OS_TYPE" in
    Darwin*) OS="mac";;
    Linux*)  OS="linux";;
    *)       OS="unknown";;
esac

# 打印带颜色的消息
print_info() { echo -e "\033[36m[信息]\033[0m $1"; }
print_success() { echo -e "\033[32m[成功]\033[0m $1"; }
print_error() { echo -e "\033[31m[错误]\033[0m $1"; }
print_warning() { echo -e "\033[33m[警告]\033[0m $1"; }

# 显示标题
show_banner() {
    echo ""
    echo "========================================"
    echo "  学生成绩管理系统"
    echo "========================================"
    echo ""
}

# 检查 Docker 是否运行
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "未找到 Docker，请先安装 Docker Desktop"
        exit 1
    fi
    if ! docker info &> /dev/null; then
        print_error "Docker 未运行，请先启动 Docker Desktop"
        exit 1
    fi
}

# 检查服务状态
check_status() {
    docker compose ps --format json 2>/dev/null | grep -q "running"
    return $?
}

# 停止服务
stop_server() {
    print_info "正在停止服务..."
    docker compose down
    print_success "服务已停止"
}

# 启动服务
start_server() {
    check_docker
    
    if check_status; then
        print_warning "服务已在运行中"
        echo ""
        echo "  管理后台: http://localhost:8089"
        echo "  学生端:   http://localhost:8087"
        echo ""
        # 打开浏览器（管理后台和学生端）
        if [ "$OS" = "mac" ]; then
            open "http://localhost:8089"
            open "http://localhost:8087"
        elif command -v xdg-open &> /dev/null; then
            xdg-open "http://localhost:8089"
            xdg-open "http://localhost:8087"
        fi
        return 0
    fi

    print_info "启动 Docker 容器..."
    docker compose up -d --build

    # 等待服务启动
    print_info "等待服务就绪..."
    for i in {1..30}; do
        if curl -s http://localhost:8089 > /dev/null 2>&1; then
            break
        fi
        sleep 1
    done
    
    if check_status; then
        print_success "服务启动成功!"
        echo ""
        echo "========================================"
        echo "  管理后台: http://localhost:8089"
        echo "  学生端:   http://localhost:8087"
        echo "  API接口:  http://localhost:5001"
        echo "========================================"
        echo ""
        
        # 打开浏览器（管理后台和学生端）
        if [ "$OS" = "mac" ]; then
            open "http://localhost:8089"
            open "http://localhost:8087"
        elif command -v xdg-open &> /dev/null; then
            xdg-open "http://localhost:8089"
            xdg-open "http://localhost:8087"
        fi
    else
        print_error "服务启动失败，请检查日志"
        echo "  查看日志: docker compose logs"
        exit 1
    fi
}

# 显示状态
show_status() {
    if check_status; then
        print_success "服务运行中"
        echo ""
        docker compose ps
        echo ""
        echo "  管理后台: http://localhost:8089"
        echo "  学生端:   http://localhost:8087"
        echo ""
    else
        print_warning "服务未运行"
    fi
}

# 显示帮助
show_help() {
    echo "用法: $0 [命令]"
    echo ""
    echo "命令:"
    echo "  start    启动服务（默认）"
    echo "  stop     停止服务"
    echo "  restart  重启服务"
    echo "  status   查看状态"
    echo "  logs     查看日志"
    echo "  help     显示帮助"
    echo ""
}

# 查看日志
show_logs() {
    docker compose logs -f
}

# 主逻辑
show_banner

case "${1:-start}" in
    start)
        start_server
        ;;
    stop)
        stop_server
        ;;
    restart)
        stop_server
        sleep 1
        start_server
        ;;
    status)
        show_status
        ;;
    logs)
        show_logs
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        print_error "未知命令: $1"
        show_help
        exit 1
        ;;
esac
