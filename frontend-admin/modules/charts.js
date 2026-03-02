/**
 * 图表模块
 * 封装所有 Chart.js 图表操作
 */
const Charts = {
    // 存储图表实例
    instances: {},

    /**
     * 销毁指定图表
     * @param {string} name - 图表名称
     */
    destroy(name) {
        if (this.instances[name]) {
            this.instances[name].destroy();
            delete this.instances[name];
        }
    },

    /**
     * 销毁所有图表
     */
    destroyAll() {
        Object.keys(this.instances).forEach(name => this.destroy(name));
    },

    /**
     * 创建分布柱状图
     * @param {string} canvasId - Canvas 元素 ID
     * @param {Object} data - 分布数据
     */
    createDistributionChart(canvasId, data) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        this.destroy('distribution');

        this.instances.distribution = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.chinese.map(d => d.range),
                datasets: [
                    { 
                        label: '语文', 
                        data: data.chinese.map(d => d.count), 
                        backgroundColor: 'rgba(99,102,241,0.8)',
                        borderRadius: 4
                    },
                    { 
                        label: '数学', 
                        data: data.math.map(d => d.count), 
                        backgroundColor: 'rgba(16,185,129,0.8)',
                        borderRadius: 4
                    },
                    { 
                        label: '英语', 
                        data: data.english.map(d => d.count), 
                        backgroundColor: 'rgba(245,158,11,0.8)',
                        borderRadius: 4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 800, easing: 'easeOutQuart' },
                plugins: {
                    legend: { position: 'top' }
                },
                scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1 } }
                }
            }
        });

        return this.instances.distribution;
    },

    /**
     * 创建平均分环形图
     * @param {string} canvasId - Canvas 元素 ID
     * @param {Object} stats - 统计数据
     */
    createAvgChart(canvasId, stats) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        this.destroy('avg');

        this.instances.avg = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['语文', '数学', '英语'],
                datasets: [{
                    data: [stats.avg_chinese, stats.avg_math, stats.avg_english],
                    backgroundColor: [
                        'rgba(99,102,241,0.8)', 
                        'rgba(16,185,129,0.8)', 
                        'rgba(245,158,11,0.8)'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { animateRotate: true, duration: 1000 },
                plugins: {
                    legend: { position: 'bottom' }
                }
            }
        });

        return this.instances.avg;
    },

    /**
     * 创建最高最低分柱状图
     * @param {string} canvasId - Canvas 元素 ID
     * @param {Object} stats - 统计数据
     */
    createMinMaxChart(canvasId, stats) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        this.destroy('minMax');

        this.instances.minMax = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['语文', '数学', '英语'],
                datasets: [
                    { 
                        label: '最高分', 
                        data: [stats.max_chinese, stats.max_math, stats.max_english], 
                        backgroundColor: 'rgba(16,185,129,0.8)',
                        borderRadius: 4
                    },
                    { 
                        label: '最低分', 
                        data: [stats.min_chinese, stats.min_math, stats.min_english], 
                        backgroundColor: 'rgba(239,68,68,0.8)',
                        borderRadius: 4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top' }
                }
            }
        });

        return this.instances.minMax;
    },

    /**
     * 创建分数段折线图
     * @param {string} canvasId - Canvas 元素 ID
     * @param {Object} data - 分布数据
     */
    createSegmentChart(canvasId, data) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        this.destroy('segment');

        this.instances.segment = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.chinese.map(d => d.range),
                datasets: [
                    { 
                        label: '语文', 
                        data: data.chinese.map(d => d.count), 
                        borderColor: '#6366f1', 
                        backgroundColor: 'rgba(99,102,241,0.1)', 
                        tension: 0.4, 
                        fill: true,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    },
                    { 
                        label: '数学', 
                        data: data.math.map(d => d.count), 
                        borderColor: '#10b981', 
                        backgroundColor: 'rgba(16,185,129,0.1)', 
                        tension: 0.4, 
                        fill: true,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    },
                    { 
                        label: '英语', 
                        data: data.english.map(d => d.count), 
                        borderColor: '#f59e0b', 
                        backgroundColor: 'rgba(245,158,11,0.1)', 
                        tension: 0.4, 
                        fill: true,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top' }
                },
                scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1 } }
                }
            }
        });

        return this.instances.segment;
    }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Charts;
}
