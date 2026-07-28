/**
 * 情绪日记 - 宠物吉祥物系统 v3
 * 图片形象 + 选择页面 + 增强真实感动画
 */

const PetSystem = (() => {
    const IMG_PATH = 'images/';

    const PETS = {
        cat: {
            id: 'cat',
            name: '团子',
            emoji: '🐱',
            type: '橘猫',
            personality: '懒散治愈系',
            moodMatch: '疲惫、低落、想躺平',
            img: 'cat.png',
            quotes: {
                daily: [
                    '今天也是平平淡淡的一天呢',
                    '呼噜呼噜～休息好了明天继续',
                    '躺平也是一种生活态度呀',
                    '不管怎样，今天的你都值得一个抱抱',
                    '又坚持了一天，很了不起呢'
                ],
                deepComfort: [
                    '累了就歇着，不用硬撑，我陪着你发呆就好',
                    '不着急，慢慢来，我一直在',
                    '躺着不丢人，休息最重要'
                ],
                refuse: [
                    '让我再睡一小会儿哦～',
                    'zzZ...有什么事等会儿说...',
                    '好困好困，喵～'
                ],
                light: ['喵？', '嗯？你找我？', '抬眼看了一下又趴下…'],
                idle: []
            }
        },
        dog: {
            id: 'dog',
            name: '豆皮',
            emoji: '🐕',
            type: '柴犬',
            personality: '元气回应系',
            moodMatch: '平淡、小开心、内心空虚',
            img: 'dog.png',
            quotes: {
                daily: [
                    '今天也是超棒的一天！汪！',
                    '不管怎样，开心最重要～',
                    '你今天笑的样子很好看！',
                    '明天继续一起加油吧！',
                    '好耶！又完成了一天的记录！'
                ],
                deepComfort: [
                    '要不要丢球一起玩一会儿？',
                    '来和我一起跑跑跳跳吧！',
                    '开心的时候就要大声笑出来！'
                ],
                refuse: [
                    '汪！等一下下就好！',
                    '我先追完自己的尾巴～',
                    '马上回来！汪！'
                ],
                light: ['汪汪！', '嘿嘿～', '你好呀！'],
                idle: []
            }
        },
        jellyfish: {
            id: 'jellyfish',
            name: '泱泱',
            emoji: '🪼',
            type: '水母',
            personality: '疏离漂浮系',
            moodMatch: '焦虑、情绪过载、放空',
            img: 'jellyfish.png',
            quotes: {
                daily: [
                    '情绪就像潮汐，涨了也会退',
                    '今天的水温刚刚好呢',
                    '漂浮了一天，该休息了',
                    '有些事，慢慢就会想通的',
                    '你做得够多了，停下来也没关系'
                ],
                deepComfort: [
                    '感到焦虑的时候，就和我一起漂浮一会儿吧',
                    '过载的情绪需要慢慢释放',
                    '退一步，世界会安静下来'
                ],
                refuse: [
                    '……我先飘远一点',
                    '空气有点稀薄了呢',
                    '（缓缓漂离视线）'
                ],
                light: ['触手微动了一下…', '……？', '随波逐流中…'],
                idle: []
            }
        },
        hedgehog: {
            id: 'hedgehog',
            name: '栗栗',
            emoji: '🦔',
            type: '刺猬',
            personality: '敏感防御系',
            moodMatch: '被否定、受委屈、需要边界感',
            img: 'hedgehog.png',
            quotes: {
                daily: [
                    '今天有好好保护自己，很棒了',
                    '有些刺收起来了，今天你做得很好',
                    '不用每天都坚强，偶尔躲一下也没关系',
                    '今天也是勇敢的一天',
                    '能走到这里，已经很厉害了'
                ],
                deepComfort: [
                    '你可以躲在我后面，我帮你挡着',
                    '不是你的问题，是他们没看到你的好',
                    '我…我其实没有那么凶的'
                ],
                refuse: [
                    '……现在不想说话',
                    '先让我一个人待会儿',
                    '（缩成小球）'
                ],
                light: ['鼻子动了一下…', '…？', '（小眼睛观察中）'],
                idle: []
            }
        },
        penguin: {
            id: 'penguin',
            name: '墩墩',
            emoji: '🐧',
            type: '企鹅',
            personality: '憨厚陪伴系',
            moodMatch: '无聊、孤独、需要温暖',
            img: 'penguin.png',
            quotes: {
                daily: [
                    '今天也有人陪你了，真好',
                    '我哪也不去，就在这等你',
                    '温暖是会传递的，你今天一定传递了很多',
                    '和你在一起的每一天都值得记录',
                    '明天见，我会一直在这里'
                ],
                deepComfort: [
                    '就算全世界都忙，我也会在这里等你',
                    '你手冷的话可以放我肚子上',
                    '要抱抱吗？我身上很暖和的'
                ],
                refuse: [
                    '哎呀！（脚下一滑）…咳咳，我故意的！',
                    '等我去滑个冰就回来～',
                    '（摇摇晃晃走了几步）'
                ],
                light: ['嘿～你终于来啦', '嘎！', '（挥了挥翅膀）'],
                idle: []
            }
        }
    };

    const STATE = {
        IDLE: 'idle',
        LIGHT: 'light',
        DEEP: 'deep',
        REFUSE: 'refuse',
        DAILY: 'daily',
        WEEKLY: 'weekly'
    };

    let currentPet = null;
    let currentState = STATE.IDLE;
    let clickCount = 0;
    let clickTimer = null;
    let idleTimer = null;
    let lastInteraction = Date.now();
    let onStateChange = null;
    let pendingPetId = null;

    // ==================== 渲染函数 ====================

    function getImgTag(petId, className, state) {
        const pet = PETS[petId];
        if (!pet) return '';
        return `<img src="${IMG_PATH}${pet.img}" alt="${pet.name}" class="pet-img ${className} ${state || STATE.IDLE}" draggable="false">`;
    }

    function renderPetArt(containerId, petId, keepState) {
        const container = document.getElementById(containerId);
        if (!container) return;
        const state = keepState ? currentState : STATE.IDLE;
        container.innerHTML = getImgTag(petId, container.dataset.class || 'pet-img-mascot', state);
    }

    function updatePetState(state) {
        ['petArt', 'greetingPetArt', 'commentPetArt'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                const img = el.querySelector('.pet-img');
                if (img) {
                    Object.values(STATE).forEach(s => img.classList.remove(s));
                    img.classList.add(state);
                }
            }
        });
    }

    function renderAllPetLocations(petId) {
        renderPetArt('petArt', petId, true);
        renderPetArt('greetingPetArt', petId, true);
        renderPetArt('commentPetArt', petId, true);
    }

    // ==================== 选择页面 ====================

    function renderSelectOverlay() {
        const grid = document.getElementById('petSelectGrid');
        if (!grid) return;

        const activePetId = Storage.getActivePet();
        pendingPetId = activePetId;

        grid.innerHTML = Object.values(PETS).map(pet => `
            <div class="pet-select-card ${pet.id === activePetId ? 'selected' : ''}"
                 data-pet-id="${pet.id}">
                <div class="pet-select-avatar">
                    <img src="${IMG_PATH}${pet.img}" alt="${pet.name}" draggable="false">
                </div>
                <div class="pet-select-name">${pet.emoji} ${pet.name}</div>
                <div class="pet-select-type">${pet.type}</div>
                <div class="pet-select-personality">${pet.personality}</div>
            </div>
        `).join('');

        grid.querySelectorAll('.pet-select-card').forEach(card => {
            card.addEventListener('click', () => {
                grid.querySelectorAll('.pet-select-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                pendingPetId = card.dataset.petId;
            });
        });

        const overlay = document.getElementById('petSelectOverlay');
        if (overlay) overlay.classList.add('show');
    }

    function hideSelectOverlay() {
        const overlay = document.getElementById('petSelectOverlay');
        if (overlay) overlay.classList.remove('show');
    }

    function confirmSelect() {
        if (pendingPetId && pendingPetId !== currentPet?.id) {
            setPet(pendingPetId);
        }
        hideSelectOverlay();
    }

    // ==================== 核心宠物逻辑 ====================

    function init(callback) {
        onStateChange = callback;
        const activePetId = Storage.getActivePet();
        const hasVisited = Storage.getSettings().hasVisited;
        if (!hasVisited) {
            Storage.saveSettings({ hasVisited: true });
            setPetSilent(activePetId);
            setTimeout(() => renderSelectOverlay(), 500);
        } else {
            setPetSilent(activePetId);
        }
    }

    function setPetSilent(petId) {
        if (!PETS[petId]) return;
        currentPet = PETS[petId];
        clickCount = 0;
        currentState = STATE.IDLE;
        Storage.setActivePet(petId);
        renderAllPetLocations(petId);
        updatePetName();
        updateSwitchPanel();
        resetIdleTimer();
    }

    function setPet(petId) {
        if (!PETS[petId]) return;
        currentPet = PETS[petId];
        clickCount = 0;
        Storage.setActivePet(petId);
        renderAllPetLocations(petId);
        setStateInternal(STATE.LIGHT);
        setTimeout(() => {
            if (currentState === STATE.LIGHT) setStateInternal(STATE.IDLE);
        }, 1500);
        updatePetName();
        updateSwitchPanel();
        resetIdleTimer();
        showToast(`你好！我是${currentPet.name}，以后请多关照～`);
    }

    function getAllPets() { return Object.values(PETS); }
    function getCurrentPet() { return currentPet; }

    function handleClick() {
        const now = Date.now();
        lastInteraction = now;
        resetIdleTimer();

        if (now - (clickTimer || 0) < 60000) {
            clickCount++;
        } else {
            clickCount = 1;
            clickTimer = now;
        }

        if (clickCount > 5) {
            setStateInternal(STATE.REFUSE);
            clickCount = 0;
            setTimeout(() => {
                if (currentState === STATE.REFUSE) setStateInternal(STATE.IDLE);
            }, 2500);
            return;
        }

        setStateInternal(STATE.LIGHT);
        showBubble(getQuote(STATE.LIGHT));
        setTimeout(() => {
            if (Date.now() - lastInteraction > 2000 && currentState === STATE.LIGHT) {
                setStateInternal(STATE.IDLE);
                hideBubble();
            }
        }, 2500);
    }

    function showDailySummary(moodData) {
        setStateInternal(STATE.DAILY);
        showBubble(getQuote(STATE.DAILY));
        setTimeout(() => {
            if (currentState === STATE.DAILY) {
                setStateInternal(STATE.IDLE);
                hideBubble();
            }
        }, 5000);
    }

    function checkMoodTrigger(moodData) {
        if (!moodData || !currentPet) return;
        const pid = currentPet.id;
        const moods = moodData.moods || {};
        let triggered = false;

        if (pid === 'cat' && ((moods.sad || 0) + (moods.anxious || 0)) > 12) triggered = true;
        if (pid === 'dog' && (moods.happy || 0) > 7) triggered = true;
        if (pid === 'jellyfish' && ((moods.anxious || 0) + (moods.angry || 0)) > 15) triggered = true;
        if (pid === 'hedgehog' && ((moods.angry || 0) > 8 || (moods.sad || 0) > 8)) triggered = true;
        if (pid === 'penguin' && (moods.sad || 0) > 7) triggered = true;

        if (triggered) {
            setStateInternal(STATE.DEEP);
            showBubble(getQuote(STATE.DEEP));
            setTimeout(() => {
                if (currentState === STATE.DEEP) {
                    setStateInternal(STATE.IDLE);
                    hideBubble();
                }
            }, 4000);
        }
    }

    function setStateInternal(state) {
        currentState = state;
        updatePetState(state);
        if (onStateChange) onStateChange(state, currentPet);
    }

    function getQuote(state) {
        if (!currentPet) return '';
        const quotes = currentPet.quotes;
        let pool;
        switch (state) {
            case STATE.DAILY: pool = quotes.daily; break;
            case STATE.DEEP: pool = quotes.deepComfort; break;
            case STATE.REFUSE: pool = quotes.refuse; break;
            case STATE.LIGHT: pool = quotes.light; break;
            default: return '';
        }
        if (!pool || pool.length === 0) return '';
        return pool[Math.floor(Math.random() * pool.length)];
    }

    // ==================== 气泡 ====================

    function showBubble(text) {
        const bubble = document.getElementById('petBubble');
        if (!bubble || !text) return;
        bubble.textContent = text;
        bubble.classList.add('show');
    }

    function hideBubble() {
        const bubble = document.getElementById('petBubble');
        if (bubble) bubble.classList.remove('show');
    }

    // ==================== 名称和管理 ====================

    function updatePetName() {
        const el = document.getElementById('petName');
        if (el && currentPet) el.textContent = currentPet.name;
    }

    function updateSwitchPanel() {
        const list = document.getElementById('petSwitchList');
        if (!list) return;
        const activePetId = Storage.getActivePet();
        list.innerHTML = Object.values(PETS).map(p => `
            <div class="pet-switch-item ${p.id === activePetId ? 'active' : ''}"
                 data-pet="${p.id}" title="${p.name} · ${p.type}">
                <img src="${IMG_PATH}${p.img}" alt="${p.name}" draggable="false">
            </div>
        `).join('');

        list.querySelectorAll('.pet-switch-item').forEach(item => {
            item.addEventListener('click', () => {
                setPet(item.dataset.pet);
                closeSwitchPanel();
            });
        });
    }

    let switchPanelVisible = false;

    function toggleSwitchPanel() {
        const panel = document.getElementById('petSwitchPanel');
        if (!panel) return;
        switchPanelVisible = !switchPanelVisible;
        panel.classList.toggle('show', switchPanelVisible);
        updateSwitchPanel();
    }

    function closeSwitchPanel() {
        const panel = document.getElementById('petSwitchPanel');
        if (!panel) return;
        switchPanelVisible = false;
        panel.classList.remove('show');
    }

    // ==================== 评论 ====================

    function getComment(moodData) {
        if (!currentPet) return '记录一下心情吧，我在听～';
        if (!moodData || !moodData.moods) return '记录一下心情吧，我在听～';

        const moods = moodData.moods;
        const maxMood = Object.entries(moods).reduce((max, [k, v]) =>
            (v || 0) > (max.v || 0) ? { k, v } : max, { k: '', v: 0 });

        if (maxMood.v === 0) {
            return '今天好像没什么特别的感觉？没关系，平淡也是好日子～';
        }

        const moodNames = { happy: '快乐', calm: '平静', anxious: '焦虑', sad: '悲伤', angry: '愤怒' };
        const comments = {
            happy: ['感受到满满的开心能量！继续保持好心情～', '今天的快乐也感染到我啦！', '笑起来的你最好看了！'],
            calm: ['平平淡淡才是真，这种状态很舒服呢', '内心平静的时候，做什么都刚刚好', '岁月静好，就是这种感觉吧'],
            anxious: ['不用太担心，一切都会好起来的', '焦虑的时候来做几次深呼吸吧', '我在这陪你，没什么大不了的'],
            sad: ['难过的时候不用假装坚强', '有些情绪需要时间，我会陪着你', '哭出来也没关系，释放也是一种力量'],
            angry: ['生气也是正常的，深呼吸放松一下', '把气撒出来就好了，别憋着', '我理解你的感受，慢慢来']
        };

        const pool = comments[maxMood.k] || comments.calm;
        return pool[Math.floor(Math.random() * pool.length)];
    }

    // ==================== 空闲计时 ====================

    function resetIdleTimer() {
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
            if (Date.now() - lastInteraction >= 10000 && currentState !== STATE.IDLE) {
                setStateInternal(STATE.IDLE);
                hideBubble();
            }
        }, 10000);
    }

    // ==================== Toast ====================

    function showToast(msg) {
        const toast = document.getElementById('toast');
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2500);
    }

    // ==================== 全局事件 ====================

    function bindGlobalEvents() {
        const btnChange = document.getElementById('btnChangePet');
        if (btnChange) btnChange.addEventListener('click', () => renderSelectOverlay());

        const btnConfirm = document.getElementById('btnSelectConfirm');
        const btnCancel = document.getElementById('btnSelectCancel');
        if (btnConfirm) btnConfirm.addEventListener('click', confirmSelect);
        if (btnCancel) btnCancel.addEventListener('click', hideSelectOverlay);

        const overlay = document.getElementById('petSelectOverlay');
        if (overlay) {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) hideSelectOverlay();
            });
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                hideSelectOverlay();
                closeSwitchPanel();
                const soundPanel = document.getElementById('soundPanel');
                if (soundPanel) soundPanel.classList.remove('show');
            }
        });

        const mascot = document.getElementById('petMascot');
        if (mascot) {
            mascot.addEventListener('click', (e) => {
                e.stopPropagation();
                handleClick();
            });

            let longPressTimer;
            mascot.addEventListener('mousedown', () => {
                longPressTimer = setTimeout(() => toggleSwitchPanel(), 600);
            });
            mascot.addEventListener('mouseup', () => clearTimeout(longPressTimer));
            mascot.addEventListener('mouseleave', () => clearTimeout(longPressTimer));

            mascot.addEventListener('touchstart', (e) => {
                e.stopPropagation();
                longPressTimer = setTimeout(() => toggleSwitchPanel(), 600);
            }, { passive: true });
            mascot.addEventListener('touchend', () => clearTimeout(longPressTimer));
        }

        document.addEventListener('click', (e) => {
            if (switchPanelVisible) {
                const m = document.getElementById('petMascot');
                const p = document.getElementById('petSwitchPanel');
                if (m && p && !m.contains(e.target) && !p.contains(e.target)) closeSwitchPanel();
            }
        });
    }

    return {
        PETS, STATE, init, setPet, getAllPets, getCurrentPet,
        handleClick, showDailySummary, checkMoodTrigger,
        toggleSwitchPanel, closeSwitchPanel, getComment,
        renderSelectOverlay, hideSelectOverlay, bindGlobalEvents
    };
})();

window.PetSystem = PetSystem;
