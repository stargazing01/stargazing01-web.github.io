/**
 * 情绪日记 - D3.js 可视化模块
 * 百分比堆叠面积图 + 词云
 */

const ChartModule = (() => {
    const MOOD_KEYS = ['happy', 'calm', 'anxious', 'sad', 'angry'];
    const MOOD_COLORS = {
        happy: '#F9CCB9',
        calm: '#829FBF',
        anxious: '#76B2BC',
        sad: '#A9D4D8',
        angry: '#DBB9B0'
    };
    const MOOD_NAMES = {
        happy: '快乐', calm: '平静', anxious: '焦虑', sad: '悲伤', angry: '愤怒'
    };

    let currentRange = 7;
    let hiddenMoods = new Set();

    /**
     * 渲染堆叠面积图（按每次记录时间点展开）
     */
    function renderStackedChart(range = 7) {
        currentRange = range;
        const entries = Storage.getMoodEntries(range);
        const container = document.getElementById('stackedChart');
        const svg = d3.select('#chartSvg');
        const empty = document.getElementById('chartEmpty');
        const legendContainer = document.getElementById('chartLegend');

        if (!container || svg.empty()) return;

        // 无数据
        if (entries.length === 0) {
            svg.html('');
            if (empty) empty.style.display = 'block';
            if (legendContainer) legendContainer.innerHTML = '';
            return;
        }
        if (empty) empty.style.display = 'none';

        // 计算百分比（每行总和为100%）
        const percentData = entries.map(d => {
            const total = MOOD_KEYS.reduce((sum, k) => sum + (d[k] || 0), 0);
            const pct = {};
            if (total === 0) {
                MOOD_KEYS.forEach(k => pct[k] = 0);
            } else {
                MOOD_KEYS.forEach(k => pct[k] = ((d[k] || 0) / total) * 100);
            }
            return { ...d, ...pct };
        });

        // 生成堆叠数据
        const stack = d3.stack()
            .keys(MOOD_KEYS.filter(k => !hiddenMoods.has(k)))
            .order(d3.stackOrderNone)
            .offset(d3.stackOffsetExpand);

        const stackedData = stack(percentData);

        // SVG 尺寸
        const width = container.clientWidth - 40;
        const height = 300;
        const margin = { top: 10, right: 45, bottom: 38, left: 45 };
        const innerW = width - margin.left - margin.right;
        const innerH = height - margin.top - margin.bottom;

        svg.attr('viewBox', `0 0 ${width} ${height}`)
           .attr('width', width)
           .attr('height', height);
        svg.html('');

        const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

        // 比例尺：每个记录一个等距点
        const x = d3.scalePoint()
            .domain(percentData.map((_, i) => i))
            .range([0, innerW])
            .padding(0.15);

        const y = d3.scaleLinear()
            .domain([0, 1])
            .range([innerH, 0]);

        // 面积生成器
        const area = d3.area()
            .x((d, i) => x(i))
            .y0(d => y(d[0]))
            .y1(d => y(d[1]))
            .curve(d3.curveMonotoneX);

        // 绘制堆叠区域
        const layers = g.selectAll('.layer')
            .data(stackedData)
            .enter()
            .append('g')
            .attr('class', 'layer');

        layers.append('path')
            .attr('d', d => area(d))
            .attr('fill', d => MOOD_COLORS[d.key])
            .attr('opacity', 0.85)
            .attr('stroke', 'none')
            .attr('d', d => {
                // 初始从底部生长动画
                const flatData = d.map(point => [point[0], point[0]]);
                return area(flatData);
            })
            .transition()
            .duration(800)
            .ease(d3.easeCubicOut)
            .attr('d', d => area(d));

        // Y轴
        const yAxis = d3.axisLeft(y)
            .ticks(5)
            .tickFormat(d => Math.round(d * 100) + '%');

        g.append('g')
            .call(yAxis)
            .call(g => g.select('.domain').attr('stroke', '#E8E0D8'))
            .call(g => g.selectAll('.tick line').attr('stroke', '#E8E0D8'))
            .call(g => g.selectAll('.tick text').attr('fill', '#8B7E8A').attr('font-size', '11px'));

        // X轴：显示日期+时间，记录多时只显示部分避免重叠
        const total = percentData.length;
        const maxTicks = Math.max(2, Math.floor(innerW / 55));
        const step = total <= maxTicks ? 1 : Math.ceil(total / maxTicks);
        const tickIndices = [];
        for (let i = 0; i < total; i += step) {
            tickIndices.push(i);
        }
        if (total > 1 && !tickIndices.includes(total - 1)) {
            tickIndices.push(total - 1);
        }

        const xAxis = d3.axisBottom(x)
            .tickFormat(i => {
                const d = percentData[i];
                if (!d) return '';
                return total <= 4 ? d.label : d.timeLabel;
            })
            .tickValues(tickIndices);

        const xAxisG = g.append('g')
            .attr('transform', `translate(0,${innerH})`)
            .call(xAxis)
            .call(g => g.select('.domain').attr('stroke', '#E8E0D8'))
            .call(g => g.selectAll('.tick line').attr('stroke', '#E8E0D8'))
            .call(g => g.selectAll('.tick text').attr('fill', '#8B7E8A').attr('font-size', '10px'));

        // 记录多时文字斜放避免重叠
        if (total > 4) {
            xAxisG.selectAll('.tick text')
                .attr('transform', 'rotate(-30)')
                .attr('text-anchor', 'end')
                .attr('dx', '-0.3em')
                .attr('dy', '0.3em');
        }

        // 网格线
        g.append('g')
            .attr('class', 'grid')
            .call(d3.axisLeft(y)
                .ticks(5)
                .tickSize(-innerW)
                .tickFormat('')
            )
            .call(g => g.select('.domain').remove())
            .call(g => g.selectAll('.tick line').attr('stroke', '#F0EBE5').attr('stroke-dasharray', '4,4'));

        // 清除旧 tooltip
        d3.selectAll('.chart-tooltip').remove();

        // Tooltip
        const tooltip = d3.select('body').append('div')
            .attr('class', 'chart-tooltip')
            .style('position', 'absolute')
            .style('background', 'var(--color-bg-elevated)')
            .style('padding', '10px 14px')
            .style('border-radius', '8px')
            .style('font-size', '12px')
            .style('box-shadow', '0 4px 16px rgba(0,0,0,0.12)')
            .style('pointer-events', 'none')
            .style('opacity', 0)
            .style('z-index', '1000')
            .style('transition', 'opacity 0.15s');

        // 交互层（透明覆盖层用于鼠标检测）
        const overlay = g.append('rect')
            .attr('width', innerW)
            .attr('height', innerH)
            .attr('fill', 'none')
            .attr('pointer-events', 'all');

        overlay.on('mousemove', function(event) {
            const [mx] = d3.pointer(event);
            const idx = Math.round(x.invert(mx));
            if (idx < 0 || idx >= percentData.length) {
                tooltip.style('opacity', 0);
                return;
            }
            const d = entries[idx];
            const pd = percentData[idx];
            if (!d) {
                tooltip.style('opacity', 0);
                return;
            }

            const items = MOOD_KEYS.map(k =>
                `<div style="display:flex;align-items:center;gap:6px;margin:2px 0">
                    <span style="width:8px;height:8px;border-radius:50%;background:${MOOD_COLORS[k]}"></span>
                    ${MOOD_NAMES[k]}: ${d[k] || 0} (${Math.round(pd[k])}%)
                </div>`
            ).join('');

            tooltip
                .html(`<div style="font-weight:600;margin-bottom:4px">${d.label}</div>${items}`)
                .style('left', (event.pageX + 12) + 'px')
                .style('top', (event.pageY - 40) + 'px')
                .style('opacity', 1);
        });

        overlay.on('mouseleave', () => tooltip.style('opacity', 0));

        // 渲染图例
        renderLegend();
    }

    /**
     * 渲染图例
     */
    function renderLegend() {
        const container = document.getElementById('chartLegend');
        if (!container) return;

        container.innerHTML = MOOD_KEYS.map(k => `
            <div class="legend-item ${hiddenMoods.has(k) ? 'hidden' : ''}" data-mood="${k}">
                <span class="legend-dot" style="background:${MOOD_COLORS[k]}"></span>
                ${MOOD_NAMES[k]}
            </div>
        `).join('');

        // 图例点击切换
        container.querySelectorAll('.legend-item').forEach(item => {
            item.addEventListener('click', () => {
                const mood = item.dataset.mood;
                if (hiddenMoods.has(mood)) {
                    hiddenMoods.delete(mood);
                } else {
                    // 至少保留一个可见
                    if (hiddenMoods.size < MOOD_KEYS.length - 1) {
                        hiddenMoods.add(mood);
                    }
                }
                renderStackedChart(currentRange);
            });
        });
    }

    /**
     * 渲染词云
     */
    /**
     * 简单哈希函数：根据字符串返回 0~1 的确定性伪随机数
     */
    function hashWord(str) {
        let h = 0;
        for (let i = 0; i < str.length; i++) {
            h = ((h << 5) - h) + str.charCodeAt(i);
            h |= 0;
        }
        return (Math.abs(h) % 1000) / 1000;
    }

    function renderWordCloud(range = 7) {
        currentRange = range;
        const container = document.getElementById('wordcloud');
        const empty = document.getElementById('wordcloudEmpty');
        if (!container) return;

        const words = Storage.getWordCloudData(range);

        if (words.length === 0) {
            container.innerHTML = '';
            container.appendChild(empty || document.createElement('div'));
            if (empty) empty.style.display = 'block';
            return;
        }
        if (empty) empty.style.display = 'none';

        // 清除旧内容
        container.innerHTML = '';

        // === 字体大小映射 ===
        const maxCount = Math.max(...words.map(w => w.count));
        const maxPercent = Math.max(...words.map(w => w.percentage));
        const minSize = 14;
        const maxSize = 80;

        // 排序：频率高的优先
        words.sort((a, b) => b.count - a.count);

        // 按百分比分权重层级，让差异更明显
        words.forEach((word, i) => {
            const span = document.createElement('span');
            span.className = 'wordcloud-word';
            span.textContent = word.word;

            // 字体大小——幂函数非线性映射
            let fontSize;
            if (maxCount <= 0 || word.count <= 0) {
                fontSize = minSize;
            } else {
                const ratio = word.count / maxCount;
                const stretched = Math.pow(ratio, 0.5);
                fontSize = minSize + stretched * (maxSize - minSize);
                fontSize = Math.round(fontSize);
            }

            span.style.fontSize = fontSize + 'px';
            span.style.color = word.color;
            span.style.lineHeight = '1.1';

            // 根据百分比分层：字体粗细
            const pct = word.percentage;
            if (pct >= 35) {
                span.style.fontWeight = '900';
                span.style.textShadow = '0 2px 8px rgba(0,0,0,0.08)';
                span.style.zIndex = '3';
            } else if (pct >= 25) {
                span.style.fontWeight = '700';
                span.style.zIndex = '2';
            } else if (pct >= 12) {
                span.style.fontWeight = '500';
                span.style.zIndex = '1';
            } else {
                span.style.fontWeight = '300';
                span.style.zIndex = '0';
            }

            // 透明度随百分比线性变化
            span.style.opacity = 0.55 + (pct / maxPercent) * 0.45;

            // === 不规则偏移：基于词名哈希，确定性伪随机 ===
            const hash = hashWord(word.word + '_' + i);
            const hash2 = hashWord(word.word + '_y_' + i);

            // 旋转角度：±10° 范围，占比越大的词越稳（旋转越小）
            const stability = Math.min(pct / 100, 1);       // 0~1，越大越稳
            const maxRotate = 10 * (1 - stability * 0.8);   // 大词最多 2°，小词最多 10°
            const rotateDeg = (hash - 0.5) * 2 * maxRotate;

            // 垂直微调：±10px，大词稍微稳
            const maxShiftY = 10 * (1 - stability * 0.5);
            const shiftY = (hash2 - 0.5) * 2 * maxShiftY;

            // 水平微调：±6px
            const shiftX = ((hash * 1.7) % 1 - 0.5) * 2 * 6;

            // 组合变换样式（base 变换直接写进 style）
            span.dataset.baseTransform = `rotate(${rotateDeg.toFixed(1)}deg) translate(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px)`;
            span.style.transform = span.dataset.baseTransform;

            // 排名第一的词加额外视觉强调
            if (i === 0 && maxCount > 0) {
                span.style.letterSpacing = '1px';
                span.setAttribute('data-rank', '0');
            }

            span.title = `${word.word}: 强度${word.count} | 占比${Math.round(word.percentage)}% | ${word.dayCount}天`;

            // 点击动画
            span.addEventListener('click', () => {
                span.style.transform = span.dataset.baseTransform + ' scale(1.15)';
                span.style.filter = 'brightness(1.1) drop-shadow(0 4px 12px rgba(0,0,0,0.15))';
                setTimeout(() => {
                    span.style.transform = span.dataset.baseTransform;
                    span.style.filter = '';
                }, 300);
            });

            // 根据百分比动态设置视觉顺序
            span.style.order = String(-Math.round(word.percentage * 10));
            container.appendChild(span);
        });
    }

    return {
        MOOD_KEYS,
        MOOD_COLORS,
        MOOD_NAMES,
        renderStackedChart,
        renderWordCloud,
        renderLegend,
    };
})();

window.ChartModule = ChartModule;
