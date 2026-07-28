/**
 * 情绪日记 - 环境音效模块
 * 使用 Web Audio API 生成白噪声和环境音效
 */

const AudioModule = (() => {
    let audioContext = null;
    let isPlaying = false;
    let currentSound = 'none';
    let masterVolume = 0.25;
    let gainNode = null;
    let noiseNode = null;
    let activeNodes = [];

    // 预加载的音频元素（用于雨声、篝火等复杂音效）
    let audioElement = null;

    /**
     * 初始化 AudioContext
     */
    function getContext() {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            gainNode = audioContext.createGain();
            gainNode.connect(audioContext.destination);
            gainNode.gain.value = masterVolume;
        }
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        return audioContext;
    }

    /**
     * 生成白噪声
     */
    function createWhiteNoise() {
        const ctx = getContext();
        const bufferSize = 2 * ctx.sampleRate;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        // 低通滤波让白噪声更柔和
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 2000;
        filter.Q.value = 0.5;

        source.connect(filter);
        filter.connect(gainNode);

        return { source, filter };
    }

    /**
     * 生成雨声（白噪声 + 带通滤波 + 振幅调制）
     */
    function createRain() {
        const ctx = getContext();
        const bufferSize = ctx.sampleRate;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            // 模拟雨滴的随机脉冲
            const t = i / ctx.sampleRate;
            const rainDensity = 0.3;
            data[i] = (Math.random() * 2 - 1) * rainDensity;
            // 添加低频隆隆声
            data[i] += Math.sin(t * 80) * 0.1 * Math.random();
        }

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        // 带通滤波模拟雨声频率
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1500;
        filter.Q.value = 0.8;

        // 增益调制模拟雨滴时大时小
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.5;
        lfoGain.gain.value = 5;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        source.connect(filter);
        filter.connect(gainNode);

        return { source, filter, lfo };
    }

    /**
     * 生成篝火声（白噪声 + 带通 + 噼啪爆裂）
     */
    function createFire() {
        const ctx = getContext();
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            const t = i / ctx.sampleRate;
            // 基础白噪声（火焰低频）
            let sample = (Math.random() * 2 - 1) * 0.4;
            // 随机噼啪声
            if (Math.random() < 0.001) {
                sample += (Math.random() * 2 - 1) * 0.8 * Math.exp(-((i % 200) / 50));
            }
            // 火焰低频振荡
            sample += Math.sin(t * 40 + Math.sin(t * 3) * 10) * 0.15;
            data[i] = sample;
        }

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 800;
        filter.Q.value = 0.5;

        // 火焰摇曳效果
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 1.5;
        lfoGain.gain.value = 300;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        source.connect(filter);
        filter.connect(gainNode);

        return { source, filter, lfo };
    }

    /**
     * 生成风扇声（白噪声 + 低通 + 旋转节奏）
     */
    function createFan() {
        const ctx = getContext();
        const bufferSize = ctx.sampleRate;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            const t = i / ctx.sampleRate;
            // 基础白噪声
            let sample = (Math.random() * 2 - 1) * 0.3;
            // 风扇旋转的周期性"嗡嗡"声
            sample += Math.sin(t * 120 + Math.sin(t * 5) * 3) * 0.15;
            data[i] = sample;
        }

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 500;
        filter.Q.value = 0.3;

        // 轻微的音量调制模拟风扇旋转
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 3;
        lfoGain.gain.value = 0.15;
        lfo.connect(lfoGain);
        lfoGain.connect(gainNode.gain);
        lfo.start();

        source.connect(filter);
        filter.connect(gainNode);

        return { source, filter, lfo };
    }

    /**
     * 停止所有活跃节点
     */
    function stopAllNodes() {
        activeNodes.forEach(node => {
            try {
                if (node.source) node.source.stop();
                if (node.filter) node.filter.disconnect();
                if (node.lfo) {
                    node.lfo.stop();
                    node.lfo.disconnect();
                }
            } catch (e) {
                // 忽略已经停止的节点
            }
        });
        activeNodes = [];

        if (audioElement) {
            audioElement.pause();
            audioElement.src = '';
            audioElement = null;
        }
    }

    /**
     * 播放指定音效
     */
    function playSound(soundType) {
        if (soundType === 'none') {
            stop();
            return;
        }

        const ctx = getContext();
        stopAllNodes();

        let nodes;
        switch (soundType) {
            case 'whitenoise': nodes = createWhiteNoise(); break;
            case 'rain': nodes = createRain(); break;
            case 'fire': nodes = createFire(); break;
            case 'fan': nodes = createFan(); break;
            default: return;
        }

        if (nodes) {
            activeNodes = [nodes];
            nodes.source.start();
            isPlaying = true;
            currentSound = soundType;
            updateButtonIcon();
            Storage.saveSettings({ sound: soundType });
        }
    }

    /**
     * 停止播放
     */
    function stop() {
        stopAllNodes();
        isPlaying = false;
        currentSound = 'none';
        updateButtonIcon();
        Storage.saveSettings({ sound: 'none' });
    }

    /**
     * 设置音量
     */
    function setVolume(value) {
        masterVolume = value / 100;
        if (gainNode) {
            gainNode.gain.value = masterVolume;
        }
        Storage.saveSettings({ volume: value });
    }

    /**
     * 切换播放/停止
     */
    function toggle() {
        if (isPlaying) {
            stop();
        } else {
            // 恢复上次音效
            const settings = Storage.getSettings();
            const lastSound = settings.sound || 'whitenoise';
            playSound(lastSound === 'none' ? 'whitenoise' : lastSound);
        }
    }

    /**
     * 更新按钮图标
     */
    function updateButtonIcon() {
        const btn = document.getElementById('btnSound');
        if (btn) {
            btn.textContent = isPlaying ? '🔊' : '🔇';
        }
    }

    /**
     * 从存储恢复设置
     */
    function restoreSettings() {
        const settings = Storage.getSettings();
        const volume = settings.volume !== undefined ? settings.volume : 25;
        setVolume(volume);
        const volSlider = document.getElementById('soundVolume');
        const volValue = document.getElementById('volumeValue');
        if (volSlider) volSlider.value = volume;
        if (volValue) volValue.textContent = volume;
        updateButtonIcon();
    }

    function getIsPlaying() {
        return isPlaying;
    }

    function getCurrentSound() {
        return currentSound;
    }

    return {
        init: restoreSettings,
        playSound,
        stop,
        setVolume,
        toggle,
        getIsPlaying,
        getCurrentSound,
        restoreSettings,
    };
})();

window.AudioModule = AudioModule;
