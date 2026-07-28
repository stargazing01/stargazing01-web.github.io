/**
 * 情绪日记 - 数据存储模块
 * 使用 localStorage 持久化所有数据
 */

const Storage = (() => {
    const STORAGE_KEY = 'emotion-diary';

    /**
     * 基础情绪定义
     */
    const BASE_MOODS = [
        { id: 'happy',   name: '快乐', emoji: '😊', color: 'var(--mood-happy)', light: 'var(--mood-happy-light)' },
        { id: 'calm',    name: '平静', emoji: '😌', color: 'var(--mood-calm)',  light: 'var(--mood-calm-light)' },
        { id: 'anxious', name: '焦虑', emoji: '😰', color: 'var(--mood-anxious)', light: 'var(--mood-anxious-light)' },
        { id: 'sad',     name: '悲伤', emoji: '😢', color: 'var(--mood-sad)',   light: 'var(--mood-sad-light)' },
        { id: 'angry',   name: '愤怒', emoji: '😡', color: 'var(--mood-angry)', light: 'var(--mood-angry-light)' },
    ];

    /** 备用色盘（自定义情绪使用） */
    const CUSTOM_COLORS = [
        { color: '#BA68C8', light: '#E1BEE7' },
        { color: '#4DD0E1', light: '#B2EBF2' },
        { color: '#FFD54F', light: '#FFF9C4' },
        { color: '#A1887F', light: '#D7CCC8' },
        { color: '#90A4AE', light: '#CFD8DC' },
        { color: '#FFB74D', light: '#FFE0B2' },
        { color: '#AED581', light: '#DCEDC8' },
        { color: '#F06292', light: '#F8BBD0' },
    ];

    let customColorIndex = 0;

    /**
     * 获取所有数据
     */
    function getAll() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { moods: {}, settings: {}, activePet: 'cat' };
        } catch {
            return { moods: {}, settings: {}, activePet: 'cat' };
        }
    }

    /**
     * 保存所有数据
     */
    function saveAll(data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    /**
     * 获取指定日期的最新情绪记录
     */
    function getMood(dateStr) {
        const data = getAll();
        const entry = data.moods[dateStr];
        if (!entry) return null;
        // 兼容旧数据（单对象格式）
        if (Array.isArray(entry)) {
            return entry[entry.length - 1] || null;
        }
        return entry;
    }

    /**
     * 获取今日情绪记录
     */
    function getTodayMood() {
        return getMood(getDateString());
    }

    /**
     * 保存情绪记录（支持同一天多次记录）
     */
    function saveMood(moodData) {
        const data = getAll();
        const dateStr = getDateString();
        if (!data.moods[dateStr]) data.moods[dateStr] = [];
        // 兼容旧数据（单对象格式）
        if (!Array.isArray(data.moods[dateStr])) {
            data.moods[dateStr] = [data.moods[dateStr]];
        }
        data.moods[dateStr].push({
            ...moodData,
            savedAt: Date.now()
        });
        saveAll(data);
    }

    /**
     * 获取情绪历史（用于图表）
     * @param {number} days 天数
     * @returns {Array} 每日情绪数组（同一天多次记录取平均值）
     */
    function getMoodHistory(days = 7) {
        const data = getAll();
        const result = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = formatDate(d);
            const entries = data.moods[dateStr];

            if (entries) {
                // 兼容旧数据（单对象格式）
                const entryList = Array.isArray(entries) ? entries : [entries];
                const validEntries = entryList.filter(e => e && e.moods);

                if (validEntries.length > 0) {
                    // 基础情绪取平均值
                    const moods = {};
                    BASE_MOODS.forEach(m => {
                        const sum = validEntries.reduce((s, e) => s + (e.moods[m.id] || 0), 0);
                        moods[m.id] = Math.round(sum / validEntries.length);
                    });

                    // 自定义情绪：当天所有记录按名称聚合（求和），避免后一次记录覆盖前一次
                    const customAgg = {};
                    validEntries.forEach(e => {
                        (e.customMoods || []).forEach(cm => {
                            const name = (cm.name || '').trim();
                            if (!name) return;
                            if (!customAgg[name]) {
                                customAgg[name] = { ...cm, value: 0 };
                            }
                            customAgg[name].value += (cm.value || 0);
                        });
                    });
                    // 多日平均值：用出现该自定义情绪的记录数做除法
                    const customMoods = Object.values(customAgg).map(cm => {
                        const appearCount = validEntries.filter(e =>
                            (e.customMoods || []).some(c => (c.name || '').trim() === cm.name)
                        ).length;
                        return {
                            ...cm,
                            value: Math.round(cm.value / appearCount)
                        };
                    });

                    result.push({
                        date: dateStr,
                        displayDate: formatDisplayDate(d),
                        ...moods,
                        customMoods
                    });
                } else {
                    result.push(null);
                }
            } else {
                result.push(null);
            }
        }
        return result;
    }

    /**
     * 获取每次记录的详细列表（用于图表：按时间点展开）
     * @param {number} days 天数
     * @returns {Array} 每次记录对象（按时间排序）
     */
    function getMoodEntries(days = 7) {
        const data = getAll();
        const result = [];
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);
        cutoff.setHours(0, 0, 0, 0);

        Object.keys(data.moods || {}).forEach(dateStr => {
            const entries = data.moods[dateStr];
            if (!entries) return;
            // 兼容旧数据
            const entryList = Array.isArray(entries) ? entries : [entries];
            entryList.forEach(e => {
                if (!e || !e.moods) return;
                const ts = e.savedAt || Date.now();
                const d = new Date(ts);
                // 过滤超出范围的数据
                if (d < cutoff) return;

                const h = String(d.getHours()).padStart(2, '0');
                const min = String(d.getMinutes()).padStart(2, '0');
                const m = d.getMonth() + 1;
                const day = d.getDate();

                result.push({
                    date: dateStr,
                    displayDate: `${m}/${day}`,
                    timeLabel: `${h}:${min}`,
                    label: `${m}/${day} ${h}:${min}`,
                    timestamp: ts,
                    happy: e.moods.happy || 0,
                    calm: e.moods.calm || 0,
                    anxious: e.moods.anxious || 0,
                    sad: e.moods.sad || 0,
                    angry: e.moods.angry || 0,
                    customMoods: e.customMoods || []
                });
            });
        });

        // 按时间排序
        result.sort((a, b) => a.timestamp - b.timestamp);
        return result;
    }

    /**
     * 删除指定日期的某条情绪记录
     * @param {string} dateStr 日期 YYYY-MM-DD
     * @param {number} timestamp 记录时间戳
     * @returns {boolean} 是否删除成功
     */
    function deleteEntry(dateStr, timestamp) {
        const data = getAll();
        if (!data.moods[dateStr]) return false;
        const entries = Array.isArray(data.moods[dateStr]) ? [...data.moods[dateStr]] : [data.moods[dateStr]];
        const newEntries = entries.filter(e => e.savedAt !== timestamp);
        if (newEntries.length === entries.length) return false; // 未找到匹配项
        if (newEntries.length === 0) {
            delete data.moods[dateStr];
        } else {
            data.moods[dateStr] = newEntries;
        }
        saveAll(data);
        return true;
    }

    /**
     * 更新指定日期的某条情绪记录
     * @param {string} dateStr 日期 YYYY-MM-DD
     * @param {number} timestamp 记录时间戳
     * @param {object} newData 新的情绪数据
     * @returns {boolean} 是否更新成功
     */
    function updateEntry(dateStr, timestamp, newData) {
        const data = getAll();
        if (!data.moods[dateStr]) return false;
        const entries = Array.isArray(data.moods[dateStr]) ? [...data.moods[dateStr]] : [data.moods[dateStr]];
        const idx = entries.findIndex(e => e.savedAt === timestamp);
        if (idx === -1) return false;
        entries[idx] = { ...newData, savedAt: timestamp };
        data.moods[dateStr] = entries;
        saveAll(data);
        return true;
    }

    /**
     * 获取所有情绪记录（平铺列表，按时间倒序）
     * @param {number} days 获取最近多少天
     * @returns {Array} 记录数组
     */
    function getAllEntries(days = 90) {
        const data = getAll();
        const result = [];
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);
        cutoff.setHours(0, 0, 0, 0);

        Object.keys(data.moods || {}).forEach(dateStr => {
            const entries = data.moods[dateStr];
            if (!entries) return;
            const entryList = Array.isArray(entries) ? entries : [entries];
            entryList.forEach(e => {
                if (!e || !e.moods) return;
                const ts = e.savedAt || Date.now();
                if (ts < cutoff.getTime()) return;
                result.push({
                    date: dateStr,
                    timestamp: ts,
                    moods: { ...e.moods },
                    customMoods: (e.customMoods || []).map(cm => ({ ...cm }))
                });
            });
        });

        result.sort((a, b) => b.timestamp - a.timestamp);
        return result;
    }

    /**
     * 获取词云数据（情绪词出现频率）
     */
    function getWordCloudData(days = 7) {
        const history = getMoodHistory(days);
        const wordSum = {};
        const wordDays = {};
        const customColorMap = {}; // 记录自定义词对应的颜色

        history.forEach(entry => {
            if (!entry) return;
            // 基础情绪词：累加强度值和出现天数
            BASE_MOODS.forEach(mood => {
                const value = entry[mood.id] || 0;
                if (value > 0) {
                    wordSum[mood.name] = (wordSum[mood.name] || 0) + value;
                    wordDays[mood.name] = (wordDays[mood.name] || 0) + 1;
                }
            });
            // 自定义情绪词
            const customMoods = entry.customMoods || [];
            customMoods.forEach(cm => {
                const name = cm.name && cm.name.trim();
                const value = cm.value || 0;
                if (name && value > 0) {
                    wordSum[name] = (wordSum[name] || 0) + value;
                    wordDays[name] = (wordDays[name] || 0) + 1;
                    customColorMap[name] = cm.color || 'var(--color-accent)';
                }
            });
        });

        // 计算总分用于百分比
        const totalSum = Object.values(wordSum).reduce((a, b) => a + b, 0);

        return Object.entries(wordSum)
            .map(([word, sum]) => {
                const mood = BASE_MOODS.find(m => m.name === word);
                const percentage = totalSum > 0 ? (sum / totalSum * 100) : 0;
                const dayCount = wordDays[word] || 0;
                return {
                    word,
                    count: sum,          // 情绪强度总和
                    percentage,          // 百分比
                    dayCount,            // 出现天数
                    color: mood ? mood.color : (customColorMap[word] || 'var(--color-accent)')
                };
            })
            .sort((a, b) => b.count - a.count);
    }

    /**
     * 获取设置
     */
    function getSettings() {
        const data = getAll();
        return data.settings || {};
    }

    /**
     * 保存草稿（自动保存，不写入历史记录）
     */
    function saveDraft(moodData) {
        const data = getAll();
        const dateStr = getDateString();
        if (!data.drafts) data.drafts = {};
        data.drafts[dateStr] = {
            ...moodData,
            savedAt: Date.now()
        };
        saveAll(data);
    }

    /**
     * 获取指定日期的草稿
     */
    function getDraft(dateStr) {
        const data = getAll();
        return data.drafts?.[dateStr] || null;
    }

    /**
     * 清除指定日期的草稿
     */
    function clearDraft(dateStr) {
        const data = getAll();
        if (data.drafts) {
            delete data.drafts[dateStr];
            saveAll(data);
        }
    }

    /**
     * 保存设置
     */
    function saveSettings(settings) {
        const data = getAll();
        data.settings = { ...data.settings, ...settings };
        saveAll(data);
    }

    /**
     * 获取当前宠物
     */
    function getActivePet() {
        const data = getAll();
        return data.activePet || 'cat';
    }

    /**
     * 设置当前宠物
     */
    function setActivePet(petId) {
        const data = getAll();
        data.activePet = petId;
        saveAll(data);
    }

    /**
     * 获取下一次自定义情绪的颜色
     */
    function getNextCustomColor() {
        const color = CUSTOM_COLORS[customColorIndex % CUSTOM_COLORS.length];
        customColorIndex++;
        return color;
    }

    /**
     * 获取今日日期字符串 YYYY-MM-DD
     */
    function getDateString() {
        return formatDate(new Date());
    }

    function formatDate(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function formatDisplayDate(date) {
        const m = date.getMonth() + 1;
        const d = date.getDate();
        return `${m}/${d}`;
    }

    return {
        BASE_MOODS,
        CUSTOM_COLORS,
        getAll,
        getMood,
        getTodayMood,
        saveMood,
        saveDraft,
        getDraft,
        clearDraft,
        getMoodHistory,
        getMoodEntries,
        getWordCloudData,
        getAllEntries,
        deleteEntry,
        updateEntry,
        getSettings,
        saveSettings,
        getActivePet,
        setActivePet,
        getNextCustomColor,
        getDateString,
    };
})();

window.Storage = Storage;
