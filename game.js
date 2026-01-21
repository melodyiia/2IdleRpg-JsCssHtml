// ============================================
// 放置RPG战斗游戏 - 核心逻辑
// ============================================

/**
 * 游戏状态管理器
 * 存储所有游戏数据和状态
 */
class GameState {
    constructor() {
        // 玩家基础属性
        this.player = {
            name: "勇者",
            level: 1,
            exp: 0,
            expToNextLevel: 100,
            gold: 100,

            // 战斗属性
            maxHealth: 100,
            currentHealth: 100,
            baseAttack: 10,
            baseDefense: 5,
            attackSpeed: 1.0, // 攻击次数/秒

            // 进阶属性
            criticalChance: 0.10, // 10%
            criticalMultiplier: 2.0,

            // 计算后的总属性
            get totalAttack() {
                return this.baseAttack + (this.level * 2);
            },
            get totalDefense() {
                return this.baseDefense + (this.level * 1);
            }
        };

        // 当前敌人状态
        this.enemy = {
            name: "地精",
            level: 1,
            maxHealth: 50,
            currentHealth: 50,
            attack: 8,
            defense: 3,
            goldReward: 10,
            expReward: 15
        };

        // 关卡系统
        this.stage = {
            current: 1,
            enemyDefeated: 0,
            enemiesPerStage: 5,
            stageNames: [
                "新手森林", "幽暗洞穴", "迷雾沼泽",
                "火山地带", "冰封山脉", "恶魔城堡"
            ],

            // 获取当前关卡名称
            get currentStageName() {
                const index = Math.min(this.current - 1, this.stageNames.length - 1);
                return this.stageNames[index];
            },

            // 检查是否需要进入下一关
            shouldAdvanceStage() {
                return this.enemyDefeated >= this.enemiesPerStage;
            }
        };

        // 技能系统
        this.skills = {
            powerStrike: {
                name: "强力打击",
                description: "造成150%攻击力的伤害",
                damageMultiplier: 1.5,
                cooldown: 3000, // 3秒
                lastUsed: 0,
                cost: 0,
                unlocked: true
            },
            heal: {
                name: "治疗术",
                description: "恢复30%最大生命值",
                healMultiplier: 0.3,
                cooldown: 8000, // 8秒
                lastUsed: 0,
                cost: 0,
                unlocked: true
            },
            fireball: {
                name: "火球术",
                description: "造成200%攻击力的魔法伤害",
                damageMultiplier: 2.0,
                cooldown: 10000, // 10秒
                lastUsed: 0,
                cost: 500,
                unlocked: false
            }
        };

        // 升级系统
        this.upgrades = [
            {
                id: "attack_upgrade",
                name: "攻击力提升",
                description: "永久增加5点基础攻击力",
                baseCost: 100,
                cost: 100,
                owned: 0,
                value: 5,
                type: "attack"
            },
            {
                id: "defense_upgrade",
                name: "防御力提升",
                description: "永久增加3点基础防御力",
                baseCost: 80,
                cost: 80,
                owned: 0,
                value: 3,
                type: "defense"
            },
            {
                id: "health_upgrade",
                name: "生命值提升",
                description: "永久增加20点最大生命值",
                baseCost: 120,
                cost: 120,
                owned: 0,
                value: 20,
                type: "health"
            },
            {
                id: "crit_upgrade",
                name: "暴击提升",
                description: "增加5%暴击率",
                baseCost: 300,
                cost: 300,
                owned: 0,
                value: 0.05,
                type: "critical"
            },
            {
                id: "speed_upgrade",
                name: "攻速提升",
                description: "增加0.2攻击速度",
                baseCost: 200,
                cost: 200,
                owned: 0,
                value: 0.2,
                type: "speed"
            }
        ];

        // 游戏设置
        this.settings = {
            autoBattle: true,
            battleInterval: 1000, // 战斗间隔(毫秒)
            lastSaveTime: 0
        };

        // 游戏统计
        this.stats = {
            totalDamageDealt: 0,
            totalGoldEarned: 100,
            totalEnemiesDefeated: 0,
            totalPlayTime: 0,
            totalClicks: 0,
            dps: 0,
            lastDpsUpdate: Date.now()
        };

        // 游戏循环引用
        this.gameLoopInterval = null;
    }

    /**
     * 计算伤害
     * @param {number} baseDamage - 基础伤害
     * @param {number} enemyDefense - 敌人防御
     * @returns {number} 最终伤害值
     */
    calculateDamage(baseDamage, enemyDefense) {
        // 基础伤害计算
        let damage = baseDamage - (enemyDefense * 0.5);
        damage = Math.max(damage, 1); // 确保至少造成1点伤害

        // 暴击判定
        if (Math.random() < this.player.criticalChance) {
            damage *= this.player.criticalMultiplier;
            damage = Math.floor(damage);
            return { damage, isCritical: true };
        }

        damage = Math.floor(damage);
        return { damage, isCritical: false };
    }

    /**
     * 生成新敌人
     */
    generateNewEnemy() {
        const stageMultiplier = 1 + (this.stage.current - 1) * 0.5;

        // 敌人类型数组
        const enemyTypes = [
            { name: "地精", icon: "goblin" },
            { name: "巨魔", icon: "troll" },
            { name: "骷髅", icon: "skull" },
            { name: "巫师", icon: "hat-wizard" },
            { name: "巨龙", icon: "dragon" },
            { name: "恶魔", icon: "fire" }
        ];

        const typeIndex = Math.min(Math.floor(this.stage.current / 2), enemyTypes.length - 1);
        const enemyType = enemyTypes[typeIndex];

        this.enemy = {
            name: enemyType.name,
            level: this.stage.current,
            maxHealth: Math.floor(50 * stageMultiplier),
            currentHealth: Math.floor(50 * stageMultiplier),
            attack: Math.floor(8 * stageMultiplier),
            defense: Math.floor(3 * stageMultiplier),
            goldReward: Math.floor(10 * stageMultiplier),
            expReward: Math.floor(15 * stageMultiplier),
            icon: enemyType.icon
        };
    }

    /**
     * 检查玩家是否升级
     */
    checkLevelUp() {
        if (this.player.exp >= this.player.expToNextLevel) {
            this.player.level++;
            this.player.exp -= this.player.expToNextLevel;
            this.player.expToNextLevel = Math.floor(this.player.expToNextLevel * 1.5);

            // 升级奖励
            this.player.maxHealth += 20;
            this.player.currentHealth = this.player.maxHealth; // 恢复满血
            this.player.baseAttack += 2;
            this.player.baseDefense += 1;

            return true;
        }
        return false;
    }
}

/**
 * 游戏UI管理器
 * 处理所有UI更新和交互
 */
class UIManager {
    constructor(gameState) {
        this.gameState = gameState;
        this.cacheElements();
        this.bindEvents();
    }

    /**
     * 缓存DOM元素引用
     */
    cacheElements() {
        // 玩家状态元素
        this.playerHealthBar = document.getElementById('player-health-bar');
        this.playerHealthText = document.getElementById('player-health-text');
        this.playerLevelElement = document.getElementById('player-level');
        this.playerLevelDisplay = document.getElementById('player-level-display');

        // 敌人状态元素
        this.enemyHealthBar = document.getElementById('enemy-health-bar');
        this.enemyHealthText = document.getElementById('enemy-health-text');
        this.enemyLevelElement = document.getElementById('enemy-level');
        this.enemyNameElement = document.getElementById('enemy-name');
        this.enemyIconElement = document.getElementById('enemy-icon');

        // 资源元素
        this.goldElement = document.getElementById('gold');
        this.attackElement = document.getElementById('attack');
        this.defenseElement = document.getElementById('defense');
        this.healthElement = document.getElementById('health');
        this.attackSpeedElement = document.getElementById('attack-speed');
        this.critChanceElement = document.getElementById('crit-chance');

        // 经验元素
        this.currentExpElement = document.getElementById('current-exp');
        this.maxExpElement = document.getElementById('max-exp');
        this.expFillElement = document.getElementById('exp-fill');

        // 关卡元素
        this.stageElement = document.getElementById('stage');
        this.stageNameElement = document.getElementById('stage-name');
        this.enemyDefeatedElement = document.getElementById('enemy-defeated');
        this.enemyTotalElement = document.getElementById('enemy-total');
        this.stageProgressBar = document.getElementById('stage-progress-bar');

        // 技能容器
        this.skillsContainer = document.getElementById('skills-container');

        // 升级列表
        this.upgradesList = document.getElementById('upgrades-list');

        // 统计元素
        this.totalDefeatedElement = document.getElementById('total-defeated');
        this.totalGoldElement = document.getElementById('total-gold');
        this.playTimeElement = document.getElementById('play-time');
        this.currentDpsElement = document.getElementById('current-dps');

        // 战斗日志
        this.battleLogElement = document.getElementById('battle-log');

        // 控制按钮
        this.autoBattleToggle = document.getElementById('auto-battle-toggle');
        this.autoStatusElement = document.getElementById('auto-status');
        this.manualAttackButton = document.getElementById('manual-attack');
        this.saveButton = document.getElementById('save-game');
        this.resetButton = document.getElementById('reset-game');
        this.exportButton = document.getElementById('export-save');

        // 通知元素
        this.notificationElement = document.getElementById('notification');
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 自动战斗切换
        this.autoBattleToggle.addEventListener('click', () => this.toggleAutoBattle());

        // 手动攻击
        this.manualAttackButton.addEventListener('click', () => this.manualAttack());

        // 游戏控制
        this.saveButton.addEventListener('click', () => this.saveGame());
        this.resetButton.addEventListener('click', () => this.resetGame());
        this.exportButton.addEventListener('click', () => this.exportSave());
    }

    /**
     * 更新所有UI
     */
    updateUI() {
        this.updatePlayerUI();
        this.updateEnemyUI();
        this.updateResourceUI();
        this.updateStageUI();
        this.updateStatsUI();
        this.updateSkillUI();
        this.updateUpgradeUI();
    }

    /**
     * 更新玩家UI
     */
    updatePlayerUI() {
        const player = this.gameState.player;

        // 更新血条
        const playerHealthPercent = (player.currentHealth / player.maxHealth) * 100;
        this.playerHealthBar.style.width = `${playerHealthPercent}%`;
        this.playerHealthText.textContent = `${player.currentHealth}/${player.maxHealth}`;

        // 更新等级
        this.playerLevelElement.textContent = player.level;
        this.playerLevelDisplay.textContent = player.level;

        // 更新经验条
        const expPercent = (player.exp / player.expToNextLevel) * 100;
        this.expFillElement.style.width = `${expPercent}%`;
        this.currentExpElement.textContent = player.exp;
        this.maxExpElement.textContent = player.expToNextLevel;
    }

    /**
     * 更新敌人UI
     */
    updateEnemyUI() {
        const enemy = this.gameState.enemy;

        // 更新血条
        const enemyHealthPercent = (enemy.currentHealth / enemy.maxHealth) * 100;
        this.enemyHealthBar.style.width = `${enemyHealthPercent}%`;
        this.enemyHealthText.textContent = `${enemy.currentHealth}/${enemy.maxHealth}`;

        // 更新敌人信息
        this.enemyNameElement.textContent = enemy.name;
        this.enemyLevelElement.textContent = enemy.level;

        // 更新敌人图标
        const iconClass = this.getEnemyIconClass(enemy.icon);
        this.enemyIconElement.className = iconClass;
    }

    /**
     * 获取敌人图标类名
     */
    getEnemyIconClass(iconType) {
        const iconMap = {
            'goblin': 'fas fa-goblin',
            'troll': 'fas fa-troll',
            'skull': 'fas fa-skull',
            'hat-wizard': 'fas fa-hat-wizard',
            'dragon': 'fas fa-dragon',
            'fire': 'fas fa-fire'
        };
        return iconMap[iconType] || 'fas fa-question';
    }

    /**
     * 更新资源UI
     */
    updateResourceUI() {
        const player = this.gameState.player;

        this.goldElement.textContent = player.gold;
        this.attackElement.textContent = player.totalAttack;
        this.defenseElement.textContent = player.totalDefense;
        this.healthElement.textContent = player.maxHealth;
        this.attackSpeedElement.textContent = `${player.attackSpeed.toFixed(1)}/秒`;
        this.critChanceElement.textContent = `${(player.criticalChance * 100).toFixed(0)}%`;
    }

    /**
     * 更新关卡UI
     */
    updateStageUI() {
        const stage = this.gameState.stage;

        this.stageElement.textContent = stage.current;
        this.stageNameElement.textContent = stage.currentStageName;
        this.enemyDefeatedElement.textContent = stage.enemyDefeated;
        this.enemyTotalElement.textContent = stage.enemiesPerStage;

        // 更新进度条
        const progressPercent = (stage.enemyDefeated / stage.enemiesPerStage) * 100;
        this.stageProgressBar.style.width = `${progressPercent}%`;
    }

    /**
     * 更新统计UI
     */
    updateStatsUI() {
        const stats = this.gameState.stats;

        this.totalDefeatedElement.textContent = stats.totalEnemiesDefeated;
        this.totalGoldElement.textContent = stats.totalGoldEarned;

        // 格式化游戏时间
        const minutes = Math.floor(stats.totalPlayTime / 60);
        const seconds = stats.totalPlayTime % 60;
        this.playTimeElement.textContent = `${minutes}分${seconds}秒`;

        // 更新DPS
        this.currentDpsElement.textContent = Math.floor(stats.dps);
    }

    /**
     * 更新技能UI
     */
    updateSkillUI() {
        this.skillsContainer.innerHTML = '';
        const skills = this.gameState.skills;
        const now = Date.now();

        Object.keys(skills).forEach(skillKey => {
            const skill = skills[skillKey];
            if (!skill.unlocked) return;

            const skillElement = document.createElement('button');
            skillElement.className = 'skill-btn';
            skillElement.dataset.skill = skillKey;

            // 检查冷却时间
            const timeSinceLastUse = now - skill.lastUsed;
            const cooldownRemaining = Math.max(0, skill.cooldown - timeSinceLastUse);
            const isOnCooldown = cooldownRemaining > 0;

            skillElement.disabled = isOnCooldown;

            // 格式化冷却时间
            let cooldownText = "准备就绪";
            if (isOnCooldown) {
                const secondsRemaining = Math.ceil(cooldownRemaining / 1000);
                cooldownText = `${secondsRemaining}秒`;
            }

            skillElement.innerHTML = `
                <div class="skill-name">${skill.name}</div>
                <div class="skill-desc">${skill.description}</div>
                <div class="skill-cooldown">${cooldownText}</div>
            `;

            skillElement.addEventListener('click', () => this.useSkill(skillKey));
            this.skillsContainer.appendChild(skillElement);
        });
    }

    /**
     * 更新升级UI
     */
    updateUpgradeUI() {
        this.upgradesList.innerHTML = '';
        const upgrades = this.gameState.upgrades;

        upgrades.forEach(upgrade => {
            const upgradeElement = document.createElement('div');
            upgradeElement.className = 'upgrade-item';

            // 检查是否可以购买
            const canAfford = this.gameState.player.gold >= upgrade.cost;

            upgradeElement.innerHTML = `
                <div class="upgrade-info">
                    <div class="upgrade-name">${upgrade.name}</div>
                    <div class="upgrade-desc">${upgrade.description}</div>
                    <div class="upgrade-cost">${upgrade.cost} 金币</div>
                </div>
                <div>
                    <span class="upgrade-count">${upgrade.owned}</span>
                    <button class="upgrade-btn" data-upgrade="${upgrade.id}" 
                            ${!canAfford ? 'disabled' : ''}>
                        购买
                    </button>
                </div>
            `;

            const buyButton = upgradeElement.querySelector('.upgrade-btn');
            buyButton.addEventListener('click', () => this.buyUpgrade(upgrade.id));

            this.upgradesList.appendChild(upgradeElement);
        });
    }

    /**
     * 使用技能
     */
    useSkill(skillKey) {
        const skill = this.gameState.skills[skillKey];
        const now = Date.now();

        // 检查冷却
        if (now - skill.lastUsed < skill.cooldown) {
            this.showNotification("技能还在冷却中！");
            return;
        }

        skill.lastUsed = now;

        // 执行技能效果
        switch (skillKey) {
            case 'powerStrike':
                this.performPowerStrike();
                break;
            case 'heal':
                this.performHeal();
                break;
            case 'fireball':
                this.performFireball();
                break;
        }

        // 更新UI
        this.updateSkillUI();
    }

    /**
     * 执行强力打击
     */
    performPowerStrike() {
        const gameState = this.gameState;
        const player = gameState.player;
        const enemy = gameState.enemy;

        // 计算伤害
        const baseDamage = player.totalAttack * 1.5;
        const { damage, isCritical } = gameState.calculateDamage(baseDamage, enemy.defense);

        // 应用伤害
        enemy.currentHealth -= damage;
        if (enemy.currentHealth < 0) enemy.currentHealth = 0;

        // 更新统计
        gameState.stats.totalDamageDealt += damage;

        // 添加到战斗日志
        let logMessage = `你使用了<strong>强力打击</strong>，对${enemy.name}造成`;
        if (isCritical) {
            logMessage += `<strong style="color:#ff0000"> ${damage} (暴击!)</strong>`;
        } else {
            logMessage += `<strong> ${damage}</strong>`;
        }
        logMessage += "点伤害！";
        this.addBattleLog(logMessage);

        // 检查敌人是否被击败
        if (enemy.currentHealth <= 0) {
            this.defeatEnemy();
        }

        this.updateEnemyUI();
    }

    /**
     * 执行治疗
     */
    performHeal() {
        const player = this.gameState.player;

        // 计算治疗量
        const healAmount = Math.floor(player.maxHealth * 0.3);
        player.currentHealth += healAmount;

        // 确保不超过最大生命值
        if (player.currentHealth > player.maxHealth) {
            player.currentHealth = player.maxHealth;
        }

        // 添加到战斗日志
        this.addBattleLog(`你使用了<strong>治疗术</strong>，恢复了<strong style="color:#00ff00">${healAmount}</strong>点生命值！`);

        this.updatePlayerUI();
    }

    /**
     * 执行火球术
     */
    performFireball() {
        // 类似强力打击但伤害更高
        const gameState = this.gameState;
        const player = gameState.player;
        const enemy = gameState.enemy;

        const baseDamage = player.totalAttack * 2.0;
        const { damage, isCritical } = gameState.calculateDamage(baseDamage, enemy.defense * 0.7); // 无视30%防御

        enemy.currentHealth -= damage;
        if (enemy.currentHealth < 0) enemy.currentHealth = 0;

        gameState.stats.totalDamageDealt += damage;

        let logMessage = `你使用了<strong>火球术</strong>，对${enemy.name}造成`;
        if (isCritical) {
            logMessage += `<strong style="color:#ff0000"> ${damage} (暴击!)</strong>`;
        } else {
            logMessage += `<strong> ${damage}</strong>`;
        }
        logMessage += "点伤害！";
        this.addBattleLog(logMessage);

        if (enemy.currentHealth <= 0) {
            this.defeatEnemy();
        }

        this.updateEnemyUI();
    }

    /**
     * 购买升级
     */
    buyUpgrade(upgradeId) {
        const gameState = this.gameState;
        const upgrade = gameState.upgrades.find(u => u.id === upgradeId);
        const player = gameState.player;

        if (!upgrade || player.gold < upgrade.cost) {
            this.showNotification("金币不足！");
            return;
        }

        // 扣除金币
        player.gold -= upgrade.cost;

        // 应用升级效果
        switch (upgrade.type) {
            case 'attack':
                player.baseAttack += upgrade.value;
                break;
            case 'defense':
                player.baseDefense += upgrade.value;
                break;
            case 'health':
                player.maxHealth += upgrade.value;
                player.currentHealth += upgrade.value;
                break;
            case 'critical':
                player.criticalChance += upgrade.value;
                break;
            case 'speed':
                player.attackSpeed += upgrade.value;
                break;
        }

        // 更新升级数据
        upgrade.owned++;
        upgrade.cost = Math.floor(upgrade.baseCost * Math.pow(1.5, upgrade.owned));

        // 显示通知
        this.showNotification(`已购买: ${upgrade.name}`);

        // 更新UI
        this.updateResourceUI();
        this.updateUpgradeUI();
    }

    /**
     * 击败敌人
     */
    defeatEnemy() {
        const gameState = this.gameState;
        const player = gameState.player;
        const enemy = gameState.enemy;
        const stage = gameState.stage;
        const stats = gameState.stats;

        // 奖励
        player.gold += enemy.goldReward;
        player.exp += enemy.expReward;

        // 更新统计
        stats.totalGoldEarned += enemy.goldReward;
        stats.totalEnemiesDefeated++;
        stage.enemyDefeated++;

        // 添加到战斗日志
        this.addBattleLog(
            `击败了${enemy.name}！获得<strong style="color:#ffd700">${enemy.goldReward}金币</strong>和<strong style="color:#00ccff">${enemy.expReward}经验</strong>！`,
            "gold"
        );

        // 检查升级
        if (gameState.checkLevelUp()) {
            this.addBattleLog(
                `<strong style="color:#00ff00">恭喜升级到 ${player.level} 级！</strong>`,
                "level"
            );
        }

        // 检查是否进入下一关
        if (stage.shouldAdvanceStage()) {
            stage.current++;
            stage.enemyDefeated = 0;

            this.addBattleLog(
                `<strong style="color:#ff9900">进入第 ${stage.current} 关: ${stage.currentStageName}！</strong>`,
                "stage"
            );
        }

        // 生成新敌人
        gameState.generateNewEnemy();

        // 更新UI
        this.updateUI();
    }

    /**
     * 自动战斗循环
     */
    autoBattle() {
        const gameState = this.gameState;
        const player = gameState.player;
        const enemy = gameState.enemy;

        if (!gameState.settings.autoBattle || enemy.currentHealth <= 0) return;

        // 计算伤害
        const baseDamage = player.totalAttack;
        const { damage, isCritical } = gameState.calculateDamage(baseDamage, enemy.defense);

        // 应用伤害
        enemy.currentHealth -= damage;
        if (enemy.currentHealth < 0) enemy.currentHealth = 0;

        // 更新统计
        gameState.stats.totalDamageDealt += damage;

        // 添加到战斗日志（限速显示）
        const now = Date.now();
        if (now - gameState.stats.lastDpsUpdate > 5000) { // 每5秒显示一次
            this.addBattleLog(`你对${enemy.name}造成<strong>${damage}</strong>点伤害${isCritical ? ' (暴击!)' : ''}。`);
            gameState.stats.lastDpsUpdate = now;
        }

        // 更新DPS统计
        const timeDiff = (now - gameState.stats.lastDpsUpdate) / 1000;
        if (timeDiff > 0) {
            gameState.stats.dps = gameState.stats.totalDamageDealt / gameState.stats.totalPlayTime;
        }

        // 检查敌人是否被击败
        if (enemy.currentHealth <= 0) {
            this.defeatEnemy();
        }

        // 更新UI
        this.updateEnemyUI();
        this.updateStatsUI();

        // 敌人反击
        this.enemyCounterAttack();
    }

    /**
     * 敌人反击
     */
    enemyCounterAttack() {
        const gameState = this.gameState;
        const player = gameState.player;
        const enemy = gameState.enemy;

        // 计算伤害
        const { damage } = gameState.calculateDamage(enemy.attack, player.totalDefense);

        // 应用伤害
        player.currentHealth -= damage;
        if (player.currentHealth < 0) player.currentHealth = 0;

        // 检查玩家是否死亡
        if (player.currentHealth <= 0) {
            this.playerDeath();
        }

        this.updatePlayerUI();
    }

    /**
     * 玩家死亡处理
     */
    playerDeath() {
        const player = this.gameState.player;

        this.addBattleLog("<strong style='color:#ff0000'>你被击败了！损失了部分金币。</strong>", "death");

        // 死亡惩罚
        const goldLoss = Math.floor(player.gold * 0.1); // 损失10%金币
        player.gold = Math.max(0, player.gold - goldLoss);

        // 复活并恢复部分生命值
        player.currentHealth = Math.floor(player.maxHealth * 0.5);

        this.updatePlayerUI();
        this.updateResourceUI();
    }

    /**
     * 切换自动战斗
     */
    toggleAutoBattle() {
        this.gameState.settings.autoBattle = !this.gameState.settings.autoBattle;
        this.autoBattleToggle.classList.toggle('active', this.gameState.settings.autoBattle);
        this.autoStatusElement.textContent = this.gameState.settings.autoBattle ? "开启" : "关闭";

        this.showNotification(`自动战斗 ${this.gameState.settings.autoBattle ? '开启' : '关闭'}`);
    }

    /**
     * 手动攻击
     */
    manualAttack() {
        this.gameState.stats.totalClicks++;
        this.autoBattle();
    }

    /**
     * 添加战斗日志
     */
    addBattleLog(message, type = "normal") {
        const logEntry = document.createElement('div');
        logEntry.className = 'log-entry';
        logEntry.innerHTML = message;

        // 根据类型添加样式
        if (type === "gold") logEntry.style.color = "#ffd700";
        else if (type === "level") logEntry.style.color = "#00ff00";
        else if (type === "stage") logEntry.style.color = "#ff9900";
        else if (type === "death") logEntry.style.color = "#ff0000";

        this.battleLogElement.appendChild(logEntry);

        // 滚动到底部
        this.battleLogElement.scrollTop = this.battleLogElement.scrollHeight;

        // 限制日志数量
        const maxLogs = 20;
        while (this.battleLogElement.children.length > maxLogs) {
            this.battleLogElement.removeChild(this.battleLogElement.firstChild);
        }
    }

    /**
     * 显示通知
     */
    showNotification(message, duration = 3000) {
        this.notificationElement.textContent = message;
        this.notificationElement.classList.add('show');

        setTimeout(() => {
            this.notificationElement.classList.remove('show');
        }, duration);
    }

    /**
     * 保存游戏
     */
    saveGame() {
        try {
            const saveData = {
                player: this.gameState.player,
                stage: this.gameState.stage,
                upgrades: this.gameState.upgrades,
                skills: this.gameState.skills,
                stats: this.gameState.stats,
                settings: this.gameState.settings,
                version: "1.0",
                saveTime: Date.now()
            };

            localStorage.setItem('idleRpgSave', JSON.stringify(saveData));
            this.showNotification("游戏已保存！");
        } catch (error) {
            console.error("保存游戏失败:", error);
            this.showNotification("保存失败！");
        }
    }

    /**
     * 加载游戏
     */
    loadGame() {
        try {
            const savedData = localStorage.getItem('idleRpgSave');
            if (!savedData) {
                this.showNotification("没有找到存档，开始新游戏");
                return;
            }

            const saveData = JSON.parse(savedData);

            // 验证保存数据版本
            if (!saveData.version || saveData.version !== "1.0") {
                this.showNotification("存档版本不兼容，开始新游戏");
                return;
            }

            // 加载数据
            Object.assign(this.gameState.player, saveData.player || {});
            Object.assign(this.gameState.stage, saveData.stage || {});
            Object.assign(this.gameState.upgrades, saveData.upgrades || {});
            Object.assign(this.gameState.skills, saveData.skills || {});
            Object.assign(this.gameState.stats, saveData.stats || {});
            Object.assign(this.gameState.settings, saveData.settings || {});

            // 确保当前敌人存在
            if (!this.gameState.enemy || this.gameState.enemy.currentHealth <= 0) {
                this.gameState.generateNewEnemy();
            }

            this.showNotification("游戏已加载！");
        } catch (error) {
            console.error("加载游戏失败:", error);
            this.showNotification("加载存档失败，开始新游戏");
        }
    }

    /**
     * 重置游戏
     */
    resetGame() {
        if (confirm("确定要重置游戏吗？所有进度都将丢失！")) {
            localStorage.removeItem('idleRpgSave');

            // 重新初始化游戏状态
            const newGameState = new GameState();
            Object.assign(this.gameState, newGameState);

            this.showNotification("游戏已重置！");
            this.updateUI();
        }
    }

    /**
     * 导出存档
     */
    exportSave() {
        const saveData = {
            player: this.gameState.player,
            stage: this.gameState.stage,
            upgrades: this.gameState.upgrades,
            skills: this.gameState.skills,
            stats: this.gameState.stats,
            settings: this.gameState.settings,
            version: "1.0",
            saveTime: Date.now()
        };

        const dataStr = JSON.stringify(saveData, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

        const exportFileDefaultName = `idle_rpg_save_${Date.now()}.json`;

        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();

        this.showNotification("存档已导出！");
    }
}

/**
 * 游戏主类
 * 初始化并启动游戏
 */
class IdleRPGGame {
    constructor() {
        this.gameState = new GameState();
        this.uiManager = new UIManager(this.gameState);
        this.isRunning = false;
    }

    /**
     * 初始化游戏
     */
    init() {
        console.log("初始化放置RPG游戏...");

        // 加载存档
        this.uiManager.loadGame();

        // 初始化UI
        this.uiManager.updateUI();

        // 开始游戏循环
        this.startGameLoop();

        // 启动自动保存
        setInterval(() => this.uiManager.saveGame(), 30000); // 每30秒自动保存

        // 启动游戏时间统计
        setInterval(() => {
            this.gameState.stats.totalPlayTime++;
            this.uiManager.updateStatsUI();
        }, 1000);

        console.log("游戏初始化完成！");
    }

    /**
     * 开始游戏循环
     */
    startGameLoop() {
        if (this.isRunning) return;

        this.isRunning = true;

        // 设置战斗间隔
        const battleInterval = this.gameState.settings.battleInterval / this.gameState.player.attackSpeed;

        this.gameState.gameLoopInterval = setInterval(() => {
            if (this.gameState.settings.autoBattle) {
                this.uiManager.autoBattle();
            }
        }, battleInterval);

        console.log("游戏循环已启动");
    }

    /**
     * 停止游戏循环
     */
    stopGameLoop() {
        if (!this.isRunning) return;

        clearInterval(this.gameState.gameLoopInterval);
        this.isRunning = false;

        console.log("游戏循环已停止");
    }
}

// ============================================
// 游戏启动
// ============================================

// 当页面加载完成后启动游戏
document.addEventListener('DOMContentLoaded', () => {
    const game = new IdleRPGGame();
    game.init();

    // 将游戏实例附加到window对象以便调试
    window.game = game;

    console.log("放置RPG战斗游戏已启动！");
    console.log("游戏调试: 在控制台中使用 'game' 对象访问游戏实例");
});


// ============================================
// 简单BGM播放系统
// ============================================
// 在game.js文件末尾添加简单音乐控制代码
// ============================================
// 简单BGM播放系统
// ============================================

class SimpleBGM {
    constructor() {
        this.audio = document.getElementById('bgm');
        this.toggleBtn = document.getElementById('bgm-toggle');
        this.volumeSlider = document.getElementById('bgm-volume');

        // 播放状态
        this.isUserInteracted = false;
        this.waitingForInteraction = false;

        // 设置默认BGM
        this.setupDefaultAudio();

        // 绑定事件
        this.bindEvents();

        // 加载保存的音量设置
        this.loadVolume();
    }

    setupDefaultAudio() {
        // 创建一个简单的占位音频（如果没有本地文件）
        if (!this.audio.src && this.audio.children.length === 0) {
            // 使用一个公开可用的RPG风格BGM
            const source = document.createElement('source');
            source.src = 'https://assets.mixkit.co/music/preview/mixkit-epic-adventure-4-995.mp3';
            source.type = 'audio/mpeg';
            this.audio.appendChild(source);
        }
    }

    bindEvents() {
        // 切换播放/暂停
        this.toggleBtn.addEventListener('click', () => {
            this.handleToggleClick();
        });

        // 音量控制
        this.volumeSlider.addEventListener('input', (e) => {
            this.audio.volume = e.target.value / 100;
            this.saveVolume();
        });

        // 音频播放状态变化
        this.audio.addEventListener('play', () => {
            this.updateButtonState(true);
        });

        this.audio.addEventListener('pause', () => {
            this.updateButtonState(false);
        });

        // 监听页面点击（用于解锁音频自动播放）
        document.addEventListener('click', () => {
            if (!this.isUserInteracted) {
                this.isUserInteracted = true;
                console.log('用户已与页面交互，现在可以播放音频');
            }
        });
    }

    handleToggleClick() {
        // 如果用户还没有与页面交互
        if (!this.isUserInteracted) {
            this.showInteractionAlert();
            return;
        }

        // 正常切换播放状态
        if (this.audio.paused) {
            this.play();
        } else {
            this.pause();
        }
    }

    play() {
        this.audio.play().catch(e => {
            console.log('播放失败，可能是浏览器策略限制:', e);
            // 如果播放失败，可能是需要用户再次交互
            this.isUserInteracted = false;
            this.showInteractionAlert();
        });
    }

    pause() {
        this.audio.pause();
    }

    showInteractionAlert() {
        // 显示提示信息
        alert('请点击页面任意位置后再次点击播放按钮');

        // 也可以使用自定义的提示框（更美观）
        // this.showCustomAlert();
    }

    // 可选：自定义提示框（更美观）
    showCustomAlert() {
        // 创建自定义提示框
        const alertBox = document.createElement('div');
        alertBox.id = 'bgm-alert';
        alertBox.innerHTML = `
            <div class="alert-content">
                <h3><i class="fas fa-info-circle"></i> 提示</h3>
                <p>请先点击页面任意位置，然后再次点击播放按钮</p>
                <button id="close-alert">确定</button>
            </div>
        `;

        // 添加样式
        alertBox.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.7);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
        `;

        const contentStyle = `
            background: linear-gradient(135deg, #1a1a2e, #16213e);
            padding: 30px;
            border-radius: 15px;
            border: 2px solid #00ccff;
            box-shadow: 0 0 30px rgba(0,204,255,0.3);
            max-width: 400px;
            text-align: center;
        `;

        alertBox.querySelector('.alert-content').style.cssText = contentStyle;
        alertBox.querySelector('h3').style.cssText = 'color: #00ccff; margin-bottom: 20px;';
        alertBox.querySelector('p').style.cssText = 'color: white; font-size: 16px; margin-bottom: 25px;';

        const buttonStyle = `
            background: linear-gradient(to right, #00cc66, #00994d);
            color: white;
            border: none;
            border-radius: 8px;
            padding: 12px 30px;
            font-size: 16px;
            cursor: pointer;
            font-weight: bold;
            transition: all 0.3s;
        `;

        const closeBtn = alertBox.querySelector('#close-alert');
        closeBtn.style.cssText = buttonStyle;
        closeBtn.addEventListener('mouseover', () => {
            closeBtn.style.transform = 'translateY(-2px)';
            closeBtn.style.boxShadow = '0 5px 15px rgba(0,204,102,0.4)';
        });
        closeBtn.addEventListener('mouseout', () => {
            closeBtn.style.transform = 'translateY(0)';
            closeBtn.style.boxShadow = 'none';
        });

        closeBtn.addEventListener('click', () => {
            document.body.removeChild(alertBox);
        });

        document.body.appendChild(alertBox);
    }

    updateButtonState(isPlaying) {
        if (isPlaying) {
            this.toggleBtn.innerHTML = '<i class="fas fa-pause"></i> 暂停BGM';
            this.toggleBtn.classList.add('playing');
        } else {
            this.toggleBtn.innerHTML = '<i class="fas fa-play"></i> 播放BGM';
            this.toggleBtn.classList.remove('playing');
        }
    }

    saveVolume() {
        localStorage.setItem('bgm-volume', this.audio.volume * 100);
    }

    loadVolume() {
        const savedVolume = localStorage.getItem('bgm-volume');
        if (savedVolume) {
            const volume = parseInt(savedVolume) / 100;
            this.audio.volume = volume;
            this.volumeSlider.value = savedVolume;
        }
    }
}

// 页面加载完成后初始化音乐
document.addEventListener('DOMContentLoaded', () => {
    window.bgmPlayer = new SimpleBGM();
    console.log('BGM播放器已初始化');

    // 添加一些调试信息
    console.log('音频播放器状态:', window.bgmPlayer.audio);
    console.log('音频是否可以播放:', window.bgmPlayer.audio.readyState);
});