# 学生成绩管理系统

## How to Run

### 方式一：Docker 运行（推荐）

```bash
# 构建并启动所有服务
docker-compose up --build -d

# 查看运行状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down

# 验证ARM架构支持
docker pull --platform linux/arm64 python:3.11-slim
docker pull --platform linux/arm64 nginx:1.25-alpine
```

### 方式二：一键启动脚本（本地开发）

Windows:
```bash
双击 start.bat
```

Linux/Mac:
```bash
chmod +x start.sh
./start.sh
```

## 访问地址

### Docker 部署

| 页面 | 地址 |
|------|------|
| 管理后台 | http://localhost:8089 |
| 学生查询端 | http://localhost:8087 |
| 后端 API | http://localhost:5001/api/ |
| API 文档 | http://localhost:5001/api/docs/ |

### 本地运行（PyCharm / 脚本启动）

| 页面 | 地址 |
|------|------|
| 管理后台 | http://127.0.0.1:5050/ |
| 学生查询端 | http://127.0.0.1:5050/user |
| API 文档 | http://127.0.0.1:5050/api/docs/ |

---

### 方式三：PyCharm 运行（推荐开发使用）

#### 环境配置步骤

1. **打开项目**：用 PyCharm 打开项目根目录

2. **配置 Python 解释器**：
   - 打开 `File > Settings > Project > Python Interpreter`
   - 点击齿轮图标 > Add > Virtualenv Environment
   - 选择 `New environment`，Location 设为 `项目目录/backend/venv`
   - 点击 OK 创建虚拟环境

3. **安装依赖**：
   - 在右上角运行配置下拉菜单中选择 `Install Dependencies`
   - 点击运行按钮

4. **启动服务**：
   - 选择 `Backend Server` 运行配置
   - 点击运行按钮（或按 Shift+F10）
   - 启动后访问地址见上方「访问地址 > 本地运行」

#### PyCharm 运行配置说明

| 配置名称 | 说明 |
|---------|------|
| Install Dependencies | 安装 Python 依赖包 |
| Backend Server | 启动后端服务 |
| Run Tests | 运行单元测试 |
| DB Migrate | 执行数据库迁移 |
| Flake8 Check | 代码质量检查 |

#### 前端开发配置（PyCharm）

前端代码通过 Flask 后端统一提供服务，无需单独启动前端服务器。

1. **前端文件位置**：
   - 管理后台：`frontend-admin/` 目录
   - 学生端：`frontend-user/` 目录

2. **前端模块结构**（frontend-admin/modules/）：
   | 模块文件 | 功能说明 |
   |---------|---------|
   | api.js | API 请求封装，含超时重试机制 |
   | ui.js | UI 工具函数，Toast、加载状态、动画等 |
   | validators.js | 表单验证，输入校验逻辑 |
   | errors.js | 错误处理，统一错误消息管理 |
   | auth.js | 认证管理，登录登出、会话管理 |
   | students.js | 学生数据管理，CRUD 操作 |
   | charts.js | 图表管理，Chart.js 封装 |

3. **前端调试方法**：
   - 启动 Backend Server 后，直接访问 http://127.0.0.1:5050/
   - 使用浏览器开发者工具（F12）调试前端代码
   - 修改前端文件后刷新浏览器即可看到效果

4. **前端代码修改**：
   - 在 PyCharm 中直接编辑 `frontend-admin/` 或 `frontend-user/` 下的文件
   - 保存后刷新浏览器页面即可生效
   - 无需重启后端服务

5. **关于 package.json**：
   - 前端目录下的 `package.json` 仅供前端开发者独立调试使用
   - 普通用户无需安装 Node.js，也无需运行 `npm install`
   - 项目使用预置的 `chart.min.js` 和原生 ES Modules，可直接运行
   - 如需独立运行前端（`npm start`），API 会自动指向 `http://localhost:5050`

5. **JavaScript 调试**：
   - 在 PyCharm 中安装 JavaScript Debugger 插件
   - 在 Chrome 中打开开发者工具 > Sources 面板
   - 可在 JS 文件中设置断点进行调试

## Services

| 服务 | 本地端口 | Docker端口 | 说明 |
|------|----------|------------|------|
| backend | 5050 | 5001 | Flask 后端 API |
| frontend-admin | 8082* | 8089 | 管理后台前端 |
| frontend-user | 8083* | 8087 | 学生查询端前端 |

> *npm start 独立运行时的端口，普通用户无需使用

> 注意：本地 PyCharm 运行时后端使用 5050 端口，Docker 部署时映射为 5001 端口

### API 路径说明

前端调用 API 时会自动检测运行环境：
- **Flask 托管模式**（推荐）：使用相对路径，无需配置
- **npm start 独立运行**：自动指向 `http://localhost:5050`
- **Docker 部署**：通过 Nginx 反向代理到后端服务

### API 文档

- 本地运行：http://127.0.0.1:5050/api/docs/
- Docker 运行：http://127.0.0.1:5001/api/docs/

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| GET | /api/health | 健康检查 | 否 |
| POST | /api/login | 用户登录 | 否 |
| GET | /api/students | 获取学生列表 | 是 |
| GET | /api/students/:id | 获取单个学生 | 是 |
| POST | /api/students | 添加学生 | 是 |
| PUT | /api/students/:id | 更新学生 | 是 |
| DELETE | /api/students/:id | 删除学生 | 是 |
| GET | /api/statistics | 获取统计信息 | 是 |
| GET | /api/statistics/distribution | 分数段分布 | 是 |
| GET | /api/statistics/ranking | 成绩排行榜 | 是 |
| GET | /api/export | 导出CSV | 是 |
| POST | /api/import | 导入CSV | 是 |

### CSV 导入规则

导入 CSV 文件时需遵循以下规则：

**文件要求：**
| 规则 | 说明 |
|------|------|
| 文件格式 | 必须是 `.csv` 文件 |
| 文件大小 | 不超过 5MB |
| 数据行数 | 单次导入不超过 1000 条 |
| 文件编码 | 支持 UTF-8、GBK、GB2312 等常见编码 |

**表头格式（二选一）：**

中文表头：
```csv
学号,姓名,语文,数学,英语
2024001,张三,85,90,88
2024002,李四,78,82,75
```

英文表头：
```csv
student_id,name,chinese,math,english
2024001,Zhang San,85,90,88
2024002,Li Si,78,82,75
```

**字段说明：**
| 字段 | 必填 | 格式要求 |
|------|------|----------|
| 学号/student_id | 是 | 4-20位字母数字 |
| 姓名/name | 是 | 不超过50字符 |
| 语文/chinese | 否 | 0-100，支持0.5倍数（如88.5） |
| 数学/math | 否 | 0-100，支持0.5倍数 |
| 英语/english | 否 | 0-100，支持0.5倍数 |

> 注意：如果学号已存在，将更新该学生的信息；否则新增学生记录。

### API 使用示例

#### 登录获取 Token
```bash
curl -X POST http://127.0.0.1:5050/api/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'

# 响应
{
  "success": true,
  "token": "admin:1234567890:abc123...",
  "user": {"name": "管理员", "role": "admin"}
}
```

#### 获取学生列表
```bash
curl http://127.0.0.1:5050/api/students \
  -H "Authorization: Bearer <token>"

# 响应
[
  {
    "id": 1,
    "student_id": "2024001",
    "name": "李同学",
    "chinese": 85,
    "math": 90,
    "english": 88,
    "total": 263,
    "average": 87.67
  }
]
```

#### 添加学生
```bash
curl -X POST http://127.0.0.1:5050/api/students \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"student_id": "2024010", "name": "新同学", "chinese": 80, "math": 85, "english": 90}'

# 响应
{"success": true, "message": "添加成功", "id": 6}
```

### 错误码说明

| 状态码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 400 | 请求参数错误（如学号格式不正确、成绩超出范围） |
| 401 | 未授权（Token 无效或过期） |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

## 测试账号

| 角色 | 用户名 | 密码 | 权限 |
|------|--------|------|------|
| 管理员 | admin | admin123 | 全部功能 |
| 教师 | teacher | teacher123 | 学生管理、统计报表、导入导出 |
| 学生 | student | student123 | 查看个人成绩、统计报表 |

### 测试数据

系统启动后会自动创建以下测试学生数据：

| 学号 | 姓名 | 语文 | 数学 | 英语 |
|------|------|------|------|------|
| 2024001 | 李同学 | 85 | 90 | 88 |
| 2024002 | 王小明 | 78 | 82 | 75 |
| 2024003 | 张小红 | 92 | 88 | 95 |
| 2024004 | 刘小华 | 65 | 70 | 68 |
| 2024005 | 陈小强 | 88 | 95 | 82 |

## 题目内容

给我生成一个学生成绩管理系统的项目，我要用PyCharm运行，尽量用PyCharm本地环境，给我配置好所有的环境，包括前端，后端，数据库等等，让我能够直接运行。

---

## 项目介绍

这是一个基于 Flask + SQLAlchemy + 原生 HTML/CSS/JS 的学生成绩管理系统。

### 功能特性

- ✅ 多角色登录（管理员/教师/学生）
- ✅ 学生信息增删改查
- ✅ 成绩录入与修改（语文、数学、英语）
- ✅ 自动计算总分和平均分
- ✅ 成绩统计报表（平均分、最高最低分、分数段分布图表）
- ✅ 数据看板首页
- ✅ CSV 导入导出
- ✅ Swagger API 文档
- ✅ API Token 认证
- ✅ 密码哈希存储
- ✅ 输入验证与错误处理
- ✅ 日志记录
- ✅ 单元测试
- ✅ 代码质量检查（Flake8）
- ✅ 数据库迁移（Flask-Migrate）
- ✅ 多数据库支持（SQLite/MySQL/PostgreSQL）
- ✅ Docker 跨平台部署（支持 AMD64/ARM64）

### 技术栈

- 后端：Python Flask + SQLAlchemy + Gunicorn
- 数据库：SQLite（默认）/ MySQL / PostgreSQL
- 前端：HTML5 + CSS3 + JavaScript + Chart.js
- API 文档：Swagger (Flasgger)
- 测试：Pytest
- 代码质量：Flake8
- 部署：Docker + Nginx

### 项目结构

```
├── backend/                 # 后端服务
│   ├── app.py              # Flask 主应用入口
│   ├── config.py           # 配置管理（多数据库支持）
│   ├── database.py         # 数据库初始化
│   ├── models.py           # SQLAlchemy 数据模型
│   ├── routes.py           # API 路由（含 Swagger 注解）
│   ├── utils.py            # 工具函数（认证、验证）
│   ├── requirements.txt    # Python 依赖（版本锁定）
│   ├── pytest.ini          # Pytest 配置
│   ├── .flake8             # Flake8 配置
│   ├── .env.example        # 环境变量示例
│   ├── tests/              # 单元测试
│   │   ├── test_utils.py   # 工具函数测试
│   │   └── test_api.py     # API 接口测试
│   └── Dockerfile          # 后端容器配置
├── frontend-admin/         # 管理后台前端
│   ├── index.html          # 主页面
│   ├── style.css           # 样式文件（含响应式设计）
│   ├── script.js           # 主应用入口
│   ├── modules/            # 模块化 JS
│   │   ├── api.js          # API 请求模块（含重试机制）
│   │   ├── ui.js           # UI 工具模块（Toast、加载状态）
│   │   ├── validators.js   # 表单验证模块
│   │   ├── errors.js       # 错误处理模块
│   │   ├── auth.js         # 认证管理模块
│   │   ├── students.js     # 学生数据管理模块
│   │   └── charts.js       # 图表管理模块
│   ├── package.json        # 前端配置
│   ├── nginx.conf          # Nginx 配置
│   └── Dockerfile          # 前端容器配置
├── frontend-user/          # 学生查询端前端
│   ├── index.html          # 查询页面
│   ├── style.css           # 样式文件
│   ├── script.js           # 交互逻辑
│   ├── package.json        # 前端配置
│   ├── nginx.conf          # Nginx 配置
│   └── Dockerfile          # 前端容器配置
├── .idea/                  # PyCharm 配置
│   └── runConfigurations/  # 运行配置
├── docker-compose.yml      # Docker 编排配置
├── start.bat               # Windows 一键启动
├── start.sh                # Linux/Mac 一键启动
├── .gitignore              # Git 忽略文件
└── README.md               # 项目说明
```

### 数据库配置

默认使用 SQLite，可通过环境变量切换到 MySQL 或 PostgreSQL：

```bash
# 复制环境变量示例文件
cp backend/.env.example backend/.env

# 编辑 .env 文件，修改 DB_TYPE 为 mysql 或 postgresql
# 并配置相应的数据库连接信息
```

### 运行测试

```bash
cd backend
# 激活虚拟环境后
pytest tests/ -v              # 运行所有测试
pytest tests/ -v --cov=.      # 运行测试并生成覆盖率报告
flake8 .                      # 代码质量检查
```

### 安全特性

- 密码使用 PBKDF2-SHA256 哈希存储（260,000 次迭代）
- API 使用 HMAC-SHA256 签名的 Token 认证（24小时过期）
- 输入验证防止恶意数据（学号、姓名、成绩范围校验）
- XSS 防护（HTML 转义）
- CORS 跨域保护
- 全局错误处理与日志记录
- 密码强度要求：最少6位字符

### 跨平台环境配置

#### Windows
```bash
# 安装 Python 3.11+
# 下载地址：https://www.python.org/downloads/

# 创建虚拟环境
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

#### macOS
```bash
# 使用 Homebrew 安装 Python
brew install python@3.11

# 创建虚拟环境
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

#### Linux (Ubuntu/Debian)
```bash
# 安装 Python
sudo apt update
sudo apt install python3.11 python3.11-venv python3-pip

# 创建虚拟环境
cd backend
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

### 常见问题排查

| 问题 | 解决方案 |
|------|---------|
| 端口被占用 | 修改 app.py 中的端口号，或关闭占用端口的程序 |
| 模块导入失败 | 确保已激活虚拟环境并安装依赖 |
| 数据库错误 | 删除 students.db 文件重新启动 |
| 前端样式错乱 | 清除浏览器缓存（Ctrl+Shift+R） |
| Docker 构建失败 | 检查 Docker 是否正常运行，尝试 `docker system prune` |

### Docker 镜像说明

本项目使用的基础镜像均支持多架构（AMD64/ARM64）：

- `python:3.11-slim` - Python 运行环境
- `nginx:1.25-alpine` - Nginx Web 服务器

可通过以下命令验证 ARM 架构支持：
```bash
docker pull --platform linux/arm64 python:3.11-slim
docker pull --platform linux/arm64 nginx:1.25-alpine
```
