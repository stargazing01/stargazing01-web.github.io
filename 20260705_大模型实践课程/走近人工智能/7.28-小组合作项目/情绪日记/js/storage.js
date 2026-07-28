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
     * 获取指定日期的情绪记录
     */
    function getMood(dateStr) {
        const data = getAll();
        return data.moods[dateStr] || null;
    }

    /**
     * 获取今日情绪记录
     */
    function getTodayMood() {
        return getMood(getDateString());
    }

    /**
     * 保存情绪记录
     */
    function saveMood(moodData) {
        const data = getAll();
        const dateStr = getDateString();
        if (!data.moods[dateStr]) data.moods[dateStr] = {};
        data.moods[dateStr] = {
            ...data.moods[dateStr],
            ...moodData,
            savedAt: Date.now()
        };
        saveAll(data);
    }

    /**
     * 获取情绪历史（用于图表）
     * @param {number} days 天数
     * @returns {Array} 每日情绪数组
     */
    function getMoodHistory(days = 7) {
        const data = getAll();
        const result = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = formatDate(d);
            const entry = data.moods[dateStr];
            if (entry && entry.moods) {
                result.push({
                    date: dateStr,
                    displayDate: formatDisplayDate(d),
                    ...entry.moods,
                    customMoods: entry.customMoods || []
                });
            } else {
                result.push(null);
            }
        }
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
        getMoodHistory,
        getWordCloudData,
        getSettings,
        saveSettings,
        getActivePet,
        setActivePet,
        getNextCustomColor,
        getDateString,
    };
})();

window.Storage = Storage;
