/**
 * 情绪日记 - 主应用控制器
 * 整合所有模块，处理用户交互
 */

(function () {
    'use strict';

    // ==================== 状态管理 ====================
    const state = {
        customMoods: [],           // 自定义情绪 [{name, value, color}]
        currentMoodValues: {},     // 当前滑块值
        currentTimeRange: 7,
        theme: 'light',
        editingEntry: null,        // 正在编辑的记录 {date, timestamp}，null 表示新建模式
    };

    // ==================== 初始化 ====================

    function init() {
        loadSettings();
        renderGreeting();
        renderEmotionSliders();
        renderTimeTabs();
        initPet();
        initSound();
        loadTodayData();
        renderCharts();
        renderHistory();
        bindEvents();
    }

    function loadSettings() {
        const settings = Storage.getSettings();
        state.theme = settings.theme || 'light';
        state.currentTimeRange = settings.timeRange || 7;
        document.documentElement.setAttribute('data-theme', state.theme);
        updateThemeButton();
    }

    // ==================== 问候区 ====================

    function renderGreeting() {
        const title = document.getElementById('greetingTitle');
        const sub = document.getElementById('greetingSub');
        if (!title) return;

        const hour = new Date().getHours();
        let greeting;
        if (hour < 6) greeting = '夜深了';
        else if (hour < 9) greeting = '早上好';
        else if (hour < 12) greeting = '上午好';
        else if (hour < 14) greeting = '中午好';
        else if (hour < 18) greeting = '下午好';
        else if (hour < 22) greeting = '晚上好';
        else greeting = '夜深了';

        title.textContent = greeting;
        sub.textContent = '记录一下此刻的心情吧';
    }

    // ==================== 情绪滑块 ====================

    function renderEmotionSliders() {
        const container = document.getElementById('slidersContainer');
        if (!container) return;

        const moods = Storage.BASE_MOODS;
        container.innerHTML = moods.map(mood => {
            const value = state.currentMoodValues[mood.id] || 0;
            return `
                <div class="mood-slider-item" data-mood="${mood.id}">
                    <span class="mood-emoji">${mood.emoji}</span>
                    <div class="mood-info">
                        <div class="mood-label">${mood.name}</div>
                        <div class="mood-value" id="val-${mood.id}">${value}/10</div>
                    </div>
                    <input type="range" class="mood-slider-input"
                           id="slider-${mood.id}"
                           min="0" max="10" value="${value}" step="1"
                           style="accent-color: ${mood.color}">
                </div>
            `;
        }).join('');

        // 绑定滑块事件
        moods.forEach(mood => {
            const slider = document.getElementById(`slider-${mood.id}`);
            const valDisplay = document.getElementById(`val-${mood.id}`);
            if (slider) {
                slider.addEventListener('input', () => {
                    const val = parseInt(slider.value);
                    state.currentMoodValues[mood.id] = val;
                    if (valDisplay) valDisplay.textContent = `${val}/10`;
                    updateSliderColor(slider, mood.id, val);
                    autoSaveDraft();
                });
                // 初始颜色
                updateSliderColor(slider, mood.id, state.currentMoodValues[mood.id] || 0);
            }
        });

        renderCustomMoods();
    }

    function updateSliderColor(slider, moodId, value) {
        const mood = Storage.BASE_MOODS.find(m => m.id === moodId);
        if (!mood) return;

        // 根据值调整颜色饱和度
        const alpha = value > 0 ? 0.5 + (value / 10) * 0.5 : 0.3;
        const colorKey = mood.id;
        const colors = {
            happy: `rgba(249,204,185,${alpha})`,
            calm: `rgba(130,159,191,${alpha})`,
            anxious: `rgba(118,178,188,${alpha})`,
            sad: `rgba(169,212,216,${alpha})`,
            angry: `rgba(219,185,176,${alpha})`,
        };
        slider.style.background = `
            linear-gradient(to right, ${colors[colorKey] || 'var(--color-accent)'} 0%,
            ${colors[colorKey] || 'var(--color-accent)'} ${(value / 10) * 100}%,
            var(--color-border) ${(value / 10) * 100}%,
            var(--color-border) 100%)
        `;
    }

    // ==================== 自定义情绪 ====================

    function renderCustomMoods() {
        const container = document.getElementById('customMoods');
        if (!container) return;

        if (state.customMoods.length === 0) {
            container.innerHTML = '';
            return;
        }

        container.innerHTML = state.customMoods.map((cm, i) => `
            <div class="custom-mood-item" data-index="${i}">
                <input type="text" value="${escapeHtml(cm.name)}" placeholder="情绪名称"
                       class="custom-mood-name" data-index="${i}" maxlength="6">
                <input type="range" class="mood-slider-input custom-mood-slider"
                       min="0" max="10" value="${cm.value}" step="1"
                       style="accent-color: ${cm.color}">
                <span class="mood-emoji" style="font-size:1rem">${cm.value}/10</span>
                <button class="btn-remove-mood" data-index="${i}">✕</button>
            </div>
        `).join('');

        // 绑定事件
        container.querySelectorAll('.custom-mood-name').forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                if (state.customMoods[idx]) {
                    state.customMoods[idx].name = e.target.value;
                }
            });
            input.addEventListener('blur', () => autoSaveDraft());
        });

        container.querySelectorAll('.custom-mood-slider').forEach(slider => {
            slider.addEventListener('input', (e) => {
                const idx = parseInt(e.target.closest('.custom-mood-item').dataset.index);
                if (state.customMoods[idx]) {
                    state.customMoods[idx].value = parseInt(e.target.value);
                    e.target.nextElementSibling.textContent = `${e.target.value}/10`;
                }
                autoSaveDraft();
            });
        });

        container.querySelectorAll('.btn-remove-mood').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.dataset.index);
                state.customMoods.splice(idx, 1);
                renderCustomMoods();
                autoSaveDraft();
            });
        });
    }

    function addCustomMood() {
        if (state.customMoods.length >= 6) {
            showToast('最多添加6个自定义情绪哦');
            return;
        }
        const colorInfo = Storage.getNextCustomColor();
        state.customMoods.push({
            name: `情绪${state.customMoods.length + 1}`,
            value: 0,
            color: colorInfo.color,
            light: colorInfo.light,
        });
        renderCustomMoods();
        // 聚焦新输入框
        const inputs = document.querySelectorAll('.custom-mood-name');
        if (inputs.length > 0) {
            inputs[inputs.length - 1].focus();
            inputs[inputs.length - 1].select();
        }
    }

    // ==================== 自动保存草稿 ====================

    let autoSaveTimeout = null;
    function autoSaveDraft() {
        if (autoSaveTimeout) clearTimeout(autoSaveTimeout);
        autoSaveTimeout = setTimeout(() => {
            Storage.saveDraft({
                moods: { ...state.currentMoodValues },
                customMoods: state.customMoods.map(cm => ({ name: cm.name, value: cm.value, color: cm.color }))
            });
            updatePetComment();
        }, 500);
    }

    // ==================== 保存操作 ====================

    function saveMood() {
        const moodData = {
            moods: { ...state.currentMoodValues },
            customMoods: state.customMoods.filter(cm => cm.name.trim()).map(cm => ({
                name: cm.name.trim(),
                value: cm.value,
                color: cm.color
            }))
        };

        const btn = document.getElementById('btnSave');
        const feedback = document.getElementById('saveFeedback');

        if (state.editingEntry) {
            // 编辑模式：更新已有记录
            const success = Storage.updateEntry(state.editingEntry.date, state.editingEntry.timestamp, moodData);
            if (!success) {
                showToast('更新失败，记录可能已被删除');
                cancelEdit();
                return;
            }
            if (btn) {
                btn.classList.add('saved');
                btn.textContent = '已更新 ✓';
                setTimeout(() => {
                    btn.classList.remove('saved');
                    btn.textContent = '保存今日心情';
                }, 1500);
            }
            if (feedback) {
                feedback.textContent = '记录已更新';
                feedback.classList.add('show');
                setTimeout(() => feedback.classList.remove('show'), 2500);
            }
            cancelEdit(); // 退出编辑模式，恢复 UI
        } else {
            // 新建模式
            Storage.saveMood(moodData);
            Storage.clearDraft(Storage.getDateString());

            const allData = Storage.getAll();
            const todayStr = Storage.getDateString();
            const todayEntries = allData.moods[todayStr];
            const count = Array.isArray(todayEntries) ? todayEntries.length : (todayEntries ? 1 : 0);

            if (btn) {
                btn.classList.add('saved');
                btn.textContent = '已保存 ✓';
                setTimeout(() => {
                    btn.classList.remove('saved');
                    btn.textContent = '保存今日心情';
                }, 1500);
            }
            if (feedback) {
                if (count <= 1) {
                    feedback.textContent = '今天第一次记录～已经帮你存好啦';
                } else {
                    feedback.textContent = `今天第 ${count} 次记录已保存`;
                }
                feedback.classList.add('show');
                setTimeout(() => feedback.classList.remove('show'), 2500);
            }

            // 触发宠物每日总结
            PetSystem.showDailySummary(moodData);
            PetSystem.checkMoodTrigger(moodData);
        }

        // 更新评论
        updatePetComment();

        // 更新图表和历史记录
        renderCharts();
        renderHistory();
    }

    /**
     * 取消编辑模式，恢复今日数据
     */
    function cancelEdit() {
        state.editingEntry = null;
        const btn = document.getElementById('btnSave');
        const cancelBtn = document.getElementById('btnCancelEdit');
        const feedback = document.getElementById('saveFeedback');
        if (btn) {
            btn.textContent = '保存今日心情';
            btn.classList.remove('saved');
        }
        if (cancelBtn) cancelBtn.style.display = 'none';
        if (feedback) feedback.classList.remove('show');
        // 重新加载今日数据恢复滑块
        loadTodayData();
        // 移除所有 editing 高亮
        document.querySelectorAll('.history-item.editing').forEach(el => el.classList.remove('editing'));
    }

    // ==================== 宠物评论 ====================

    function updatePetComment() {
        const todayMood = Storage.getTodayMood();
        const comment = PetSystem.getComment(todayMood);
        const commentText = document.getElementById('commentText');
        if (commentText) {
            commentText.textContent = comment;
        }
    }

    // ==================== 宠物系统 ====================

    function initPet() {
        PetSystem.init((petState, pet) => {
            // 状态变化回调（可用于扩展）
            if (petState === 'daily' || petState === 'deep') {
                updatePetComment();
            }
        });
        PetSystem.bindGlobalEvents();
    }

    // ==================== 音效 ====================

    function initSound() {
        AudioModule.init();

        const btnSound = document.getElementById('btnSound');
        if (btnSound) {
            btnSound.addEventListener('click', () => {
                const panel = document.getElementById('soundPanel');
                panel.classList.toggle('show');
            });
        }

        // 音效选项
        document.querySelectorAll('.sound-option').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.sound-option').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                AudioModule.playSound(btn.dataset.sound);
            });
        });

        // 音量滑块
        const volSlider = document.getElementById('soundVolume');
        const volValue = document.getElementById('volumeValue');
        if (volSlider) {
            volSlider.addEventListener('input', () => {
                const val = parseInt(volSlider.value);
                if (volValue) volValue.textContent = val;
                AudioModule.setVolume(val);
            });
        }

        // 恢复上次音效选项高亮
        const settings = Storage.getSettings();
        const lastSound = settings.sound || 'none';
        document.querySelectorAll('.sound-option').forEach(btn => {
            if (btn.dataset.sound === lastSound) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // 点击外部关闭面板
        document.addEventListener('click', (e) => {
            const panel = document.getElementById('soundPanel');
            const btnSound = document.getElementById('btnSound');
            if (panel && panel.classList.contains('show') &&
                !panel.contains(e.target) && !btnSound.contains(e.target)) {
                panel.classList.remove('show');
            }
        });
    }

    // ==================== 图表 ====================

    function renderCharts() {
        ChartModule.renderStackedChart(state.currentTimeRange);
        ChartModule.renderWordCloud(state.currentTimeRange);
    }

    function renderTimeTabs() {
        const tabs = document.querySelectorAll('.time-tabs .tab');
        tabs.forEach(tab => {
            tab.classList.toggle('active', parseInt(tab.dataset.range) === state.currentTimeRange);
        });
    }

    // ==================== 历史记录 ====================

    function renderHistory() {
        const list = document.getElementById('historyList');
        const empty = document.getElementById('historyEmpty');
        const countEl = document.getElementById('historyCount');
        if (!list) return;

        const entries = Storage.getAllEntries(90);
        if (countEl) countEl.textContent = `共 ${entries.length} 条`;

        if (entries.length === 0) {
            list.innerHTML = '<div class="history-empty">暂无记录</div>';
            return;
        }

        list.innerHTML = entries.map(entry => {
            const d = new Date(entry.timestamp);
            const dateStr = entry.date;
            const m = d.getMonth() + 1;
            const day = d.getDate();
            const h = String(d.getHours()).padStart(2, '0');
            const min = String(d.getMinutes()).padStart(2, '0');
            const isEditing = state.editingEntry &&
                state.editingEntry.date === entry.date &&
                state.editingEntry.timestamp === entry.timestamp;

            // 生成情绪标签 HTML
            const moodTags = Storage.BASE_MOODS
                .filter(m => (entry.moods[m.id] || 0) > 0)
                .map(m => {
                    const val = entry.moods[m.id];
                    return `<span class="history-mood-tag" style="background:${m.light};color:${m.color}">
                        <span class="tag-emoji">${m.emoji}</span>${m.name} <span class="tag-value">${val}</span>
                    </span>`;
                }).join('');

            const customTags = (entry.customMoods || [])
                .filter(cm => cm.name && cm.value > 0)
                .map(cm => {
                    return `<span class="history-mood-tag custom-tag" style="background:${cm.color}18;color:${cm.color};border-color:${cm.color}40">
                        ${escapeHtml(cm.name)} <span class="tag-value">${cm.value}</span>
                    </span>`;
                }).join('');

            return `
                <div class="history-item${isEditing ? ' editing' : ''}" data-date="${entry.date}" data-timestamp="${entry.timestamp}">
                    <div class="history-meta">
                        <span class="history-date">${m}/${day}</span>
                        <span class="history-time">${h}:${min}</span>
                    </div>
                    <div class="history-moods">
                        ${moodTags}
                        ${customTags}
                        ${!moodTags && !customTags ? '<span class="history-empty-inline">未记录情绪值</span>' : ''}
                    </div>
                    <div class="history-actions">
                        <button class="btn-edit" data-action="edit" data-date="${entry.date}" data-timestamp="${entry.timestamp}" title="编辑">✎</button>
                        <button class="btn-delete" data-action="delete" data-date="${entry.date}" data-timestamp="${entry.timestamp}" title="删除">✕</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function editEntry(date, timestamp) {
        const entries = Storage.getAllEntries(90);
        const entry = entries.find(e => e.date === date && e.timestamp === timestamp);
        if (!entry) {
            showToast('找不到该记录');
            return;
        }

        // 设置编辑状态
        state.editingEntry = { date, timestamp };

        // 加载该记录的情绪值到滑块
        state.currentMoodValues = { ...entry.moods };
        state.customMoods = (entry.customMoods || []).map((cm, i) => {
            const colorInfo = Storage.CUSTOM_COLORS[i % Storage.CUSTOM_COLORS.length];
            return {
                ...cm,
                color: cm.color || colorInfo.color,
                light: cm.light || colorInfo.light
            };
        });

        // 重新渲染滑块
        renderEmotionSliders();

        // 更新保存按钮
        const btn = document.getElementById('btnSave');
        const cancelBtn = document.getElementById('btnCancelEdit');
        if (btn) btn.textContent = '更新记录';
        if (cancelBtn) cancelBtn.style.display = 'inline-flex';

        // 重新渲染历史列表以高亮当前编辑项
        renderHistory();

        // 滚动到编辑区域
        document.getElementById('inputPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

        showToast('正在编辑记录，修改后点击"更新记录"保存', 2500);
    }

    function deleteEntry(date, timestamp) {
        // 显示确认对话框
        const overlay = document.createElement('div');
        overlay.className = 'confirm-overlay';
        overlay.innerHTML = `
            <div class="confirm-dialog">
                <p>确定要删除这条情绪记录吗？<br>删除后无法恢复。</p>
                <div class="confirm-actions">
                    <button class="btn-confirm-cancel" id="btnConfirmCancel">取消</button>
                    <button class="btn-confirm-delete" id="btnConfirmDelete">确认删除</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        const close = () => overlay.remove();

        overlay.querySelector('#btnConfirmCancel').addEventListener('click', close);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) close();
        });

        overlay.querySelector('#btnConfirmDelete').addEventListener('click', () => {
            const success = Storage.deleteEntry(date, timestamp);
            close();
            if (success) {
                // 如果删除的是正在编辑的条目，退出编辑模式
                if (state.editingEntry && state.editingEntry.date === date && state.editingEntry.timestamp === timestamp) {
                    cancelEdit();
                }
                showToast('记录已删除');
                renderHistory();
                renderCharts();
            } else {
                showToast('删除失败，请重试');
            }
        });
    }

    // ==================== 加载今日数据 ====================

    function loadTodayData() {
        const dateStr = Storage.getDateString();
        const draft = Storage.getDraft(dateStr);
        const todayMood = draft || Storage.getTodayMood();
        if (todayMood) {
            // 恢复基础情绪值
            if (todayMood.moods) {
                state.currentMoodValues = { ...todayMood.moods };
            }
            // 恢复自定义情绪
            if (todayMood.customMoods && Array.isArray(todayMood.customMoods)) {
                state.customMoods = todayMood.customMoods.map((cm, i) => {
                    // 优先使用已保存的颜色，否则按索引取预设色
                    const colorInfo = Storage.CUSTOM_COLORS[i % Storage.CUSTOM_COLORS.length];
                    return {
                        ...cm,
                        color: cm.color || colorInfo.color,
                        light: cm.light || colorInfo.light
                    };
                });
            }
            // 重新渲染滑块（显示已保存值）
            renderEmotionSliders();
        }
        updatePetComment();
    }

    // ==================== 主题切换 ====================

    function toggleTheme() {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', state.theme);
        Storage.saveSettings({ theme: state.theme });
        updateThemeButton();
        renderCharts();
    }

    function updateThemeButton() {
        const btn = document.getElementById('btnTheme');
        if (btn) {
            btn.textContent = state.theme === 'light' ? '🌓' : '☀️';
        }
    }

    // ==================== Toast 提示 ====================

    function showToast(message, duration = 2000) {
        const toast = document.getElementById('toast');
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), duration);
    }

    // ==================== 按钮涟漪 ====================

    function initRipple() {
        document.addEventListener('click', function (e) {
            const btn = e.target.closest('button, .pet-switch-item, .pet-select-card');
            if (!btn) return;

            // 跳过滑块、输入框等非按钮交互
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            const rect = btn.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height) * 2;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const ripple = document.createElement('span');
            ripple.className = 'ripple-wave';
            ripple.style.left = x + 'px';
            ripple.style.top = y + 'px';
            ripple.style.width = size + 'px';
            ripple.style.height = size + 'px';

            btn.appendChild(ripple);
            ripple.addEventListener('animationend', function () {
                ripple.remove();
            });
        });
    }

    // ==================== 事件绑定 ====================

    function bindEvents() {
        // 按钮涟漪
        initRipple();

        // 保存按钮
        const btnSave = document.getElementById('btnSave');
        if (btnSave) {
            btnSave.addEventListener('click', saveMood);
        }

        // 取消编辑按钮
        const btnCancelEdit = document.getElementById('btnCancelEdit');
        if (btnCancelEdit) {
            btnCancelEdit.addEventListener('click', cancelEdit);
        }

        // 添加自定义情绪
        const btnAddMood = document.getElementById('btnAddMood');
        if (btnAddMood) {
            btnAddMood.addEventListener('click', addCustomMood);
        }

        // 时间范围切换
        document.querySelectorAll('.time-tabs .tab').forEach(tab => {
            tab.addEventListener('click', () => {
                state.currentTimeRange = parseInt(tab.dataset.range);
                Storage.saveSettings({ timeRange: state.currentTimeRange });
                renderTimeTabs();
                renderCharts();
            });
        });

        // 历史记录操作（事件委托）
        const historyList = document.getElementById('historyList');
        if (historyList) {
            historyList.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-action]');
                if (!btn) return;
                const action = btn.dataset.action;
                const date = btn.dataset.date;
                const timestamp = parseInt(btn.dataset.timestamp);
                if (action === 'edit') {
                    editEntry(date, timestamp);
                } else if (action === 'delete') {
                    deleteEntry(date, timestamp);
                }
            });
        }

        // 主题切换
        const btnTheme = document.getElementById('btnTheme');
        if (btnTheme) {
            btnTheme.addEventListener('click', toggleTheme);
        }

        // 窗口大小变化时重新渲染图表
        let resizeTimer;
        window.addEventListener('resize', () => {
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => renderCharts(), 300);
        });

        // Ctrl+S 快捷键保存
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                saveMood();
            }
        });

        // 每日首次打开提示
        const today = Storage.getDateString();
        const todayMood = Storage.getMood(today);
        if (!todayMood || !todayMood.moods || Object.values(todayMood.moods || {}).every(v => v === 0)) {
            setTimeout(() => {
                showToast('今天第一次记录～调整滑块然后保存吧', 3000);
            }, 500);
        }
    }

    // ==================== 工具函数 ====================

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ==================== 启动应用 ====================

    document.addEventListener('DOMContentLoaded', init);
})();
