/* ========================================
   e ソードアート・オンライン
   ファントム・バレット
======================================== */


/* ========================================
   基本設定
======================================== */

const $ = id => document.getElementById(id);

const CONFIG = {
    launchInterval: 500,
    fairStartInterval: 5,
    fairStartChance: 1 / 3,
    maxHold: 4
};


/* ========================================
   設定データ
======================================== */

const SETTINGS = [
    {
        id: 1,
        probability: 1 / 229.9,
        ltEntry: 0.500,
        distribution: [1, 9, 40, 50]
    },
    {
        id: 2,
        probability: 1 / 225.2,
        ltEntry: 0.508,
        distribution: [1.5, 10, 39.3, 49.2]
    },
    {
        id: 4,
        probability: 1 / 219.1,
        ltEntry: 0.522,
        distribution: [2, 12, 38.2, 47.8]
    },
    {
        id: 5,
        probability: 1 / 208.0,
        ltEntry: 0.544,
        distribution: [3, 15, 36.4, 45.6]
    },
    {
        id: 6,
        probability: 1 / 189.8,
        ltEntry: 0.575,
        distribution: [5, 18.5, 34, 42.5]
    }
];


/* ========================================
   ゲームデータ
======================================== */

const game = {
    pendingPhantom: false,
    
    holdResults: [],
    isLaunching: false,
    launchTimer: null,

    shotCount: 0,
    winCount: 0,
    rotationCount: 0,

    hold: 0,
    isRotating: false,

    isRound: false,
    isRight: false,
    rightMode: null,

    isBobDrawing: false,
    bobShotCount: 0,
    bobDrawIndex: 0,

    isBonusDrawing: false,

    isSpecialZone: false,
isPhantom: false,
pendingPhantom: false,
pendingPhantom: false,
    investment: 0,
    payoutBalls: 0,
    // リザルト記録
    rushStartedAt: null,

    rushStats: {
        preliminary: {
            count: 0,
            balls: 0
        },

        finals: {
            count: 0,
            balls: 0
        },

        kirito: {
            count: 0,
            balls: 0
        },

        deathGun: {
            count: 0,
            balls: 0
        },

        theEnd: {
            count: 0,
            balls: 0
        }
    },
    setting: null,
    lastResult: null,
    // 大当り履歴
    bonusHistory: JSON.parse(
        localStorage.getItem("saoBonusHistory") || "[]"
    ),

    // 現在進行中の大当り記録
    currentBonus: null,
    speed: 1,
   
    autoLaunch: false,
    autoLaunchCheckTimer: null
};
/* ========================================
   リザルト記録処理
======================================== */

// ラッシュ開始を記録
function recordRushStart(mode) {

    // 最初のラッシュ開始時刻を記録
    if (game.rushStartedAt === null) {
        game.rushStartedAt = Date.now();
    }

    // 該当ラッシュの回数を加算
    game.rushStats[mode].count++;
}


// ラッシュ中の出玉を記録
function recordRushPayout(mode, balls) {

    game.rushStats[mode].balls += balls;
}
/* ========================================
   大当り履歴
======================================== */

// 大当り開始時に記録
function startBonusRecord() {

    game.currentBonus = {
        rotation: game.rotationCount,
        startBalls: game.payoutBalls,
        date: new Date().toLocaleString("ja-JP")
    };
}


// 大当り終了時に履歴へ保存
function finishBonusRecord() {

    if (!game.currentBonus) return;

    const balls =
        game.payoutBalls - game.currentBonus.startBalls;

    game.bonusHistory.unshift({
        rotation: game.currentBonus.rotation,
        balls: balls,
        date: game.currentBonus.date
    });

    // 直近100件を保存
    game.bonusHistory = game.bonusHistory.slice(0, 100);

    localStorage.setItem(
        "saoBonusHistory",
        JSON.stringify(game.bonusHistory)
    );

    game.currentBonus = null;

    renderBonusHistory();
}


// 履歴表示
function renderBonusHistory() {

    const histories = game.bonusHistory;
    const tbody = $("historyTableBody");

    $("historyTotalCount").textContent = histories.length;

    tbody.innerHTML = "";

    if (histories.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="history-empty">
                    まだ大当り記録がありません
                </td>
            </tr>
        `;

        return;
    }

    histories.forEach((record, index) => {

        const row = document.createElement("tr");

        const number = document.createElement("td");
        number.textContent = index + 1;

        const rotation = document.createElement("td");
        rotation.textContent =
            record.rotation.toLocaleString() + " 回転";

        const balls = document.createElement("td");
        balls.textContent =
            record.balls.toLocaleString() + " 玉";

        const date = document.createElement("td");
        date.textContent = record.date;

        row.appendChild(number);
        row.appendChild(rotation);
        row.appendChild(balls);
        row.appendChild(date);

        tbody.appendChild(row);

    });
}
/* ========================================
   PHANTOMモード
======================================== */

function enterPhantomMode() {

    game.isPhantom = true;
    game.speed = 1;
disableAutoLaunch();
    $("rotationCount").style.color = "#c45cff";

    $("speedButton").textContent = "通常時のみ変更可能";
    $("speedButton").classList.remove("speed-active");

    if (game.isLaunching) {

        clearInterval(game.launchTimer);

        game.launchTimer = setInterval(
            launchBall,
            CONFIG.launchInterval
        );
    }

    $("gameStatus").textContent = "PHANTOM MODE";

    showEffect("");
}

// PHANTOMモード終了
function exitPhantomMode() {

    game.isPhantom = false;

    $("rotationCount").style.color = "";
}

/* ========================================
   リザルト画面
======================================== */

// 継続時間を HH:MM:SS に変換
function formatRushDuration(milliseconds) {

    const totalSeconds = Math.floor(milliseconds / 1000);

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [
        hours,
        minutes,
        seconds
    ].map(value => String(value).padStart(2, "0")).join(":");
}


// リザルト画面を表示
function showResultScreen() {

    const duration = game.rushStartedAt
        ? Date.now() - game.rushStartedAt
        : 0;

    $("resultSetting").textContent =
        `設定${game.setting.id}`;

    $("resultDuration").textContent =
        formatRushDuration(duration);

    $("resultPreliminaryCount").textContent =
        game.rushStats.preliminary.count;

    $("resultPreliminaryBalls").textContent =
        game.rushStats.preliminary.balls.toLocaleString();

    $("resultFinalsCount").textContent =
        game.rushStats.finals.count;

    $("resultFinalsBalls").textContent =
        game.rushStats.finals.balls.toLocaleString();

    $("resultKiritoCount").textContent =
        game.rushStats.kirito.count;

    $("resultKiritoBalls").textContent =
        game.rushStats.kirito.balls.toLocaleString();

    $("resultDeathGunCount").textContent =
        game.rushStats.deathGun.count;

    $("resultDeathGunBalls").textContent =
        game.rushStats.deathGun.balls.toLocaleString();

    $("resultTheEndCount").textContent =
        game.rushStats.theEnd.count;

    $("resultTheEndBalls").textContent =
        game.rushStats.theEnd.balls.toLocaleString();

    $("resultTotalBalls").textContent =
        game.payoutBalls.toLocaleString();

    $("gameScreen").hidden = true;
    $("resultScreen").hidden = false;
}


/* ========================================
   速度調整
======================================== */

function gameTimeout(callback, ms) {
    return setTimeout(callback, ms / game.speed);
}

function toggleSpeed() {

    // 右打ち中のみ1倍速固定
    if (game.isRight || game.isSpecialZone) {

        game.speed = 1;

        const button = $("speedButton");
        button.textContent = "右打ち中は変更不可";
        button.classList.remove("speed-active");

        return;
    }

    game.speed = game.speed === 1 ? 2 : 1;

    const button = $("speedButton");

    button.textContent =
        game.speed === 2 ? "2倍速：ON" : "2倍速：OFF";

    button.classList.toggle(
        "speed-active",
        game.speed === 2
    );

    if (game.isLaunching) {

        clearInterval(game.launchTimer);

        game.launchTimer = setInterval(
            launchBall,
            CONFIG.launchInterval / game.speed
        );
    }
}

/* ========================================
   情報更新
======================================== */

function updateInformation() {
    $("shotCount").textContent = game.shotCount;
    $("rotationCount").textContent = game.rotationCount;

    const investment = game.investment;
    const payout = game.payoutBalls * 4;
    const balance = payout - investment;

    $("launchCost").textContent =
        `−${investment.toLocaleString()}円`;

    $("payoutMoney").textContent =
        `＋${payout.toLocaleString()}円`;

    $("balance").textContent =
        `${balance > 0 ? "+" : ""}${balance.toLocaleString()}円`;

    $("balance").style.color =
        balance > 0 ? "#ffdf55" :
        balance < 0 ? "#ff6666" : "#ffffff";
}

function updateHoldDisplay() {

    document.querySelectorAll(".hold-lamp").forEach((lamp, index) => {
        lamp.classList.toggle("active", index < game.hold);
    });

    const count = $("holdCount");

    if (count) {
        count.textContent = `${game.hold} / ${CONFIG.maxHold}`;
    }
}


function checkFairStart() {
    if (Math.random() >= CONFIG.fairStartChance) return;

    // 保留が満タンなら抽選・入賞を受け付けない
    if (game.hold >= CONFIG.maxHold) return;

    // 入賞した瞬間に大当り抽選
    const result = lotteryNormal();

    // 抽選結果を保留に保存
    game.holdResults.push(result);
    game.hold++;

    game.winCount++;

    updateInformation();
    updateHoldDisplay();

    // 変動していなければ、保留を消化
    if (!game.isRotating) {
        startRotation();
    }
}

/* ========================================
   通常時 大当り抽選
======================================== */

function lotteryNormal() {

    const setting = game.setting;

    if (Math.random() >= setting.probability) {
        return {
            hit: false,
            type: "MISS"
        };
    }

    return {
        hit: true,
        type: "HIT"
    };
}

/* ========================================
   液晶演出
======================================== */

let effectSequenceTimer = null;

function showEffect(message) {

    const effect = $("effectDisplay");

    effect.textContent = message;

    effect.classList.remove(
        "effect-active",
        "phantom-effect",
        "effect-long"
    );

    if (message.includes("PHANTOM MODE HIT")) {
        effect.classList.add("phantom-effect");
    }

    void effect.offsetWidth;

    effect.classList.add("effect-active");
}


// 長めの連続演出
function showSequenceEffect(messages, callback) {

    const effect = $("effectDisplay");

    clearTimeout(effectSequenceTimer);

    let index = 0;

    function next() {

        effect.textContent = messages[index];

        effect.classList.remove(
            "effect-active",
            "phantom-effect"
        );

        effect.classList.add("effect-long");

        if (messages[index].includes("PHANTOM")) {
            effect.classList.add("phantom-effect");
        }

        void effect.offsetWidth;

        effect.classList.add("effect-active");

        index++;

        if (index < messages.length) {

            effectSequenceTimer = setTimeout(next, 1100);

        } else {

            effectSequenceTimer = setTimeout(() => {

                effect.classList.remove(
                    "effect-active",
                    "effect-long",
                    "phantom-effect"
                );

                if (callback) callback();

            }, 1300);
        }
    }

    next();
}

/* ========================================
   Phantom BREAK VSデス・ガン
======================================== */

function startDeathGun() {
// 右打ち中は1倍速に固定
    game.speed = 1;
disableAutoLaunch();
    $("speedButton").textContent = "右打ち中は変更不可";
    $("speedButton").classList.remove("speed-active");
    // 自動発射を強制OFF
    game.autoLaunch = false;

    clearInterval(game.autoLaunchCheckTimer);
    game.autoLaunchCheckTimer = null;

    $("autoLaunchButton").textContent = "自動発射：OFF";
    $("autoLaunchButton").classList.remove("auto-active");

    stopLaunching();

    game.isSpecialZone = true;
    game.isRight = false;
    game.isRound = false;

    game.rightMode = "deathgun";
    recordRushStart("deathGun");
    game.isBonusDrawing = false;

    updateBonusBallDisplay();

    $("gameStatus").textContent =
        "Phantom BREAK VSデス・ガン";

    showSequenceEffect([
    "PHANTOM BREAK",
    "DEATH GUN",
    "VSデス・ガン",
    "BATTLE START！！"
]);
}
/* ========================================
   BoB FINALS開始
======================================== */

function startBobFinals() {
    // 右打ち中は1倍速に固定
    game.speed = 1;
disableAutoLaunch();
    $("speedButton").textContent = "右打ち中は変更不可";
    $("speedButton").classList.remove("speed-active");

    game.isSpecialZone = false;
    game.isRight = true;
    game.isRound = false;
    game.rightMode = "finals";
    recordRushStart("finals");
    game.bobShotCount = 0;
    game.bobDrawIndex = 0;
    game.isBobDrawing = false;
    game.isBonusDrawing = false;

    updateBonusBallDisplay();

    $("gameStatus").textContent = "BoB FINALS・右打ち";
    showSequenceEffect([
    "BULLET OF BULLETS",
    "FINAL BATTLE",
    "BoB FINALS",
    "RIGHT START！！"
]);
}
function startTheEnd() {
    game.speed = 1;
disableAutoLaunch();
    $("speedButton").textContent = "右打ち中は変更不可";
    $("speedButton").classList.remove("speed-active");
    game.autoLaunch = false;
    clearInterval(game.autoLaunchCheckTimer);
    game.autoLaunchCheckTimer = null;

    $("autoLaunchButton").textContent = "自動発射：OFF";
    $("autoLaunchButton").classList.remove("auto-active");

    stopLaunching();

    game.isSpecialZone = true;
    game.isRight = false;
    game.isRound = false;
    game.rightMode = "theend";
    recordRushStart("theEnd");
    game.isBonusDrawing = false;

    updateBonusBallDisplay();

    $("gameStatus").textContent = "Phantom BREAK ジ・エンド";
    showSequenceEffect([
    "PHANTOM BREAK",
    "THE END",
    "最終局面",
    "BATTLE START！！"
]);
}
/* ========================================
   Phantom BREAK ジ・エンド・抽選
======================================== */

function runTheEndLottery() {

    if (!game.isSpecialZone || game.isBonusDrawing) return;

    game.isBonusDrawing = true;

    const result = Math.random();

    playRightSlot(result < 0.61, () => {

        // 60%：1500玉＋継続
        if (result < 0.60) {

            game.payoutBalls += 1500;
            recordRushPayout("theEnd", 1500);

            showEffect("＋1500玉！");

            $("gameStatus").textContent =
                "Phantom BREAK ジ・エンド継続";

        }

        // 1%：300玉＋継続
        else if (result < 0.61) {

            game.payoutBalls += 300;
            recordRushPayout("theEnd", 300);

            showEffect("＋300玉！");

            $("gameStatus").textContent =
                "Phantom BREAK ジ・エンド継続";

        }

        // 39%：300玉＋VSデス・ガン
        else {

            game.payoutBalls += 300;
            recordRushPayout("theEnd", 300);

            showEffect("＋300玉！");

            $("gameStatus").textContent =
                "Phantom BREAK VSデス・ガン復帰！";
        }

        updateInformation();
        updateBonusBallDisplay();

        gameTimeout(() => {

            game.isBonusDrawing = false;

            if (result >= 0.61) {
                startDeathGun();
            } else {
                $("gameStatus").textContent =
                    "Phantom BREAK ジ・エンド";
            }

        }, 1000);

    });
}

/* ========================================
   右打ち終了
======================================== */

function resetRightMode() {

    game.isRight = false;
    game.isRound = false;
    game.isSpecialZone = false;
    game.rightMode = null;

    // 発射と自動発射を停止
    disableAutoLaunch();

    // 大当り履歴を保存
    finishBonusRecord();

    // 回転数リセット
    game.rotationCount = 0;
    updateInformation();

    // PHANTOM MODE裏抽選（12.5%）
    game.pendingPhantom = Math.random() < 0.125;

    // 必ずリザルト画面へ
    showResultScreen();
}




/* ========================================
   BoB予選開始
======================================== */

function startBobPreliminary() {

    game.isRight = true;
        // 右打ち中は1倍速に固定
    game.speed = 1;
disableAutoLaunch();
    $("speedButton").textContent = "右打ち中は変更不可";
    $("speedButton").classList.remove("speed-active");
    game.isRound = false;
    game.rightMode = "preliminary";
recordRushStart("preliminary");
    game.bobShotCount = 0;
    game.bobDrawIndex = 0;
    game.isBobDrawing = false;

    game.payoutBalls += 300;

    updateInformation();

    $("gameStatus").textContent = "BoB予選突入！";
    showSequenceEffect([
    "BULLET OF BULLETS",
    "PRELIMINARY",
    "BoB予選",
    "RIGHT START！！"
]);
}
/* ========================================
   右打ち抽選・スロット演出
======================================== */

function playRightSlot(hit, callback) {

    const reels = [...document.querySelectorAll(".reel")];

    // スロット回転開始
    reels.forEach(reel => {
        reel.classList.remove("stopped");
        reel.classList.add("spinning");
    });

    // 停止図柄
    let numbers;

    if (hit) {
        numbers = [7, 7, 7];
    } else {
        numbers = [
            Math.floor(Math.random() * 9) + 1,
            Math.floor(Math.random() * 9) + 1,
            Math.floor(Math.random() * 9) + 1
        ];

        // ハズレ時は3つ揃わないようにする
        while (
            numbers[0] === numbers[1] &&
            numbers[1] === numbers[2]
        ) {
            numbers[2] = Math.floor(Math.random() * 9) + 1;
        }
    }

    // 左停止
    gameTimeout(() => {
        reels[0].classList.remove("spinning");
        reels[0].textContent = numbers[0];
        reels[0].classList.add("stopped");
    }, 500);

    // 右停止
    gameTimeout(() => {
        reels[2].classList.remove("spinning");
        reels[2].textContent = numbers[2];
        reels[2].classList.add("stopped");
    }, 1000);

    // 中央停止
    gameTimeout(() => {
        reels[1].classList.remove("spinning");
        reels[1].textContent = numbers[1];
        reels[1].classList.add("stopped");

        if (callback) callback();

    }, 1500);
}
/* ========================================
   右打ち抽選
======================================== */

function runRightLottery() {

    if (!game.isRight || game.isBobDrawing) return;

    // 右打ちの発射数を加算
    game.bobShotCount++;

    $("gameStatus").textContent =
        `${game.rightMode === "finals" ? "BoB FINALS" : "BoB予選"} ${game.bobShotCount} / 3発`;

    showEffect(`右打ち ${game.bobShotCount}発目！`);

    // 3発発射するまでは抽選しない
    if (game.bobShotCount < 3) return;

    // 3発発射したので抽選開始
    game.bobShotCount = 0;
    game.isBobDrawing = true;
    game.bobDrawIndex = 0;

    const isFinals = game.rightMode === "finals";

    const probabilities = isFinals
        ? [1 / 1.9, 1 / 1.9, 1 / 6.0]
        : [1 / 2.5, 1 / 2.5, 1 / 6.0];

    function nextDraw() {

        game.bobDrawIndex++;

        const index = game.bobDrawIndex - 1;
        const chance = probabilities[index];

        const oddsText = isFinals
            ? (index === 2 ? "6.0" : "1.9")
            : (index === 2 ? "6.0" : "2.5");

        const modeText = isFinals ? "BoB FINALS" : "BoB予選";

        $("gameStatus").textContent =
            `${modeText} ${game.bobDrawIndex}回目の抽選 / 1/${oddsText}`;

        showEffect(
            `${game.bobDrawIndex}回目の抽選！ 1/${oddsText}`
        );

        const hit = Math.random() < chance;

playRightSlot(hit, () => {

    if (hit) {

        if (isFinals) {
            bobFinalsHit();
        } else {
            bobLotteryHit();
        }

        return;
    }

    if (game.bobDrawIndex < 3) {

        gameTimeout(nextDraw, 1000);

    } else {

        // 3回すべてハズレ
        resetRightMode();

        $("gameStatus").textContent =
            `${modeText}終了・通常時`;

        showEffect(`${modeText}終了`);

    }

});
    }

    nextDraw();
}


/* ========================================
   BoB予選・当選時の振り分け
======================================== */

function bobLotteryHit() {

    game.isBobDrawing = false;

    const result = Math.random();

    // 30%：1500玉＋Phantom BREAK VSキリト
    if (result < 0.30) {

        game.payoutBalls += 1500;
        recordRushPayout("preliminary", 1500);
        updateInformation();

        showEffect("1500 BONUS!");

        $("gameStatus").textContent =
            "Phantom BREAK VSキリト突入！";

        gameTimeout(() => {
            startSpecialZone();
        }, 1000);

    }

    // 30%：1500玉＋BoB予選再挑戦
    else if (result < 0.60) {

        game.payoutBalls += 1500;
　　　 　recordRushPayout("preliminary", 1500);
        updateInformation();

        showEffect("＋1500玉！");

        game.bobShotCount = 0;
        game.bobDrawIndex = 0;

        $("gameStatus").textContent =
            "BoB予選再挑戦";

    }

    // 40%：300玉＋BoB予選再挑戦
    else {

        game.payoutBalls += 300;
recordRushPayout("preliminary", 300);
        updateInformation();

        showEffect("＋300玉！");

        game.bobShotCount = 0;
        game.bobDrawIndex = 0;

        $("gameStatus").textContent =
            "BoB予選再挑戦";
    }
}


/* ========================================
   Phantom BREAK VSキリト
======================================== */

function updateBonusBallDisplay() {

    let display = $("bonusBallDisplay");

    if (!display) {

        display = document.createElement("div");
        display.id = "bonusBallDisplay";
        document.body.appendChild(display);

    }

    display.textContent =
        `現在の出玉 ${game.payoutBalls.toLocaleString()}玉`;

    display.style.display =
        game.isSpecialZone ? "block" : "none";
}


function startSpecialZone() {
game.speed = 1;
disableAutoLaunch();
    $("speedButton").textContent = "右打ち中は変更不可";
    $("speedButton").classList.remove("speed-active");
    game.isSpecialZone = true;
    game.isBonusDrawing = false;

    game.isRight = true;
    game.isRound = false;
    game.rightMode = "special";
recordRushStart("kirito");
    // 自動発射を強制OFF
    if (game.autoLaunch) {

        game.autoLaunch = false;

        clearInterval(game.autoLaunchCheckTimer);
        game.autoLaunchCheckTimer = null;

        $("autoLaunchButton").textContent = "自動発射：OFF";
        $("autoLaunchButton").classList.remove("auto-active");
    }

    stopLaunching();

    updateBonusBallDisplay();

    $("gameStatus").textContent =
        "Phantom BREAK VSキリト";

    showSequenceEffect([
    "PHANTOM BREAK",
    "VS KIRITO",
    "キリトとの対決",
    "BATTLE START！！"
]);
}


/* ========================================
   Phantom BREAK VSキリト・抽選
======================================== */

function runBonusLottery() {

    if (!game.isSpecialZone || game.isBonusDrawing) return;

    game.isBonusDrawing = true;

    const result = Math.random();
    const hit = result < 0.61;

    playRightSlot(hit, () => {

        if (result < 0.60) {

            game.payoutBalls += 1500;
            recordRushPayout("kirito", 1500);

            showEffect("＋1500玉！");
            $("gameStatus").textContent =
                "Phantom BREAK VSキリト継続";

        } else if (result < 0.61) {

            game.payoutBalls += 300;
            recordRushPayout("kirito", 300);

            showEffect("＋300玉！");
            $("gameStatus").textContent =
                "Phantom BREAK VSキリト継続";

        } else {

            game.payoutBalls += 300;
            recordRushPayout("kirito", 300);

            showEffect("＋300玉！");
            $("gameStatus").textContent =
                "BoB FINALS突入！";
        }

        updateInformation();
        updateBonusBallDisplay();

        gameTimeout(() => {

            if (result >= 0.61) {
                startBobFinals();
            } else {
                game.isBonusDrawing = false;
                $("gameStatus").textContent =
                    "Phantom BREAK VSキリト";
            }

        }, 1000);

    });
}


/* ========================================
   Phantom BREAK VSデス・ガン・抽選
======================================== */

function runDeathGunLottery() {

    if (!game.isSpecialZone || game.isBonusDrawing) return;

    game.isBonusDrawing = true;

    const result = Math.random();

    playRightSlot(result < 0.61, () => {

        // 60%：1500玉＋追加1/6抽選
        if (result < 0.60) {

            game.payoutBalls += 1500;
            recordRushPayout("deathGun", 1500);

            updateInformation();
            updateBonusBallDisplay();

            showEffect("＋1500玉！");

            // 追加1/6抽選
            gameTimeout(() => {

                const endHit = Math.random() < 1 / 6;

                playRightSlot(endHit, () => {

                    if (endHit) {
                        game.isBonusDrawing = false;
                        startTheEnd();
                        return;
                    }

                    game.isBonusDrawing = false;

                    $("gameStatus").textContent =
                        "Phantom BREAK VSデス・ガン";

                });

            }, 1000);

            return;
        }

        // 1%：300玉＋継続
        if (result < 0.61) {

            game.payoutBalls += 300;
            recordRushPayout("deathGun", 300);

            updateInformation();
            updateBonusBallDisplay();

            showEffect("＋300玉！");

            game.isBonusDrawing = false;

            $("gameStatus").textContent =
                "Phantom BREAK VSデス・ガン";

            return;
        }

        // 39%：300玉＋BoB FINALS
        game.payoutBalls += 300;
        recordRushPayout("deathGun", 300);

        updateInformation();
        updateBonusBallDisplay();

        showEffect("＋300玉！");

        gameTimeout(() => {
            startBobFinals();
        }, 1000);

    });
}

/* ========================================
   BoB FINALS・当選時の振り分け
======================================== */

function bobFinalsHit() {

    game.isBobDrawing = false;

    const result = Math.random();

    // 30%：1500玉＋VSデス・ガン
    if (result < 0.30) {

        game.payoutBalls += 1500;
recordRushPayout("finals", 1500);
        updateInformation();

        showEffect("＋1500玉！");

        setTimeout(() => {
            startDeathGun();
        }, 1500);

        return;
    }

    // 30%：1500玉＋BoB FINALS再挑戦
    if (result < 0.60) {

        game.payoutBalls += 1500;
recordRushPayout("finals", 1500);
        updateInformation();

        showEffect("＋1500玉！");

        game.bobShotCount = 0;
        game.bobDrawIndex = 0;

        $("gameStatus").textContent =
            "BoB FINALS再挑戦";

        return;
    }

    // 40%：300玉＋BoB FINALS再挑戦
    game.payoutBalls += 300;
recordRushPayout("finals", 300);
    updateInformation();

    showEffect("＋300玉！");

    game.bobShotCount = 0;
    game.bobDrawIndex = 0;

    $("gameStatus").textContent =
        "BoB FINALS再挑戦";
}



/* ========================================
   図柄変動
======================================== */

function startRotation() {

    if (game.isRotating || game.hold <= 0) return;

    game.isRotating = true;
    game.rotationCount++;

    // 保留はまだ消さない
    // 入賞時に抽選した結果を先頭から参照する
    game.lastResult = game.holdResults[0];

    updateInformation();

    const reels = [...document.querySelectorAll(".reel")];
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];

    let left;
    let center;
    let right;

    const isHit = game.lastResult.hit;

    // 図柄決定
    if (isHit) {
// 大当り時は2倍速を解除

if (game.speed === 2) {
    game.speed = 1;

    const speedButton = $("speedButton");
    speedButton.textContent = "2倍速：OFF";
    speedButton.classList.remove("speed-active");
}
        left = 7;
        center = 7;
        right = 7;

    } else {

        const isReach = Math.random() < 0.30;

        left = numbers[Math.floor(Math.random() * 9)];

        if (isReach) {

            right = left;

            center = numbers[Math.floor(Math.random() * 9)];

            while (center === left) {
                center = numbers[Math.floor(Math.random() * 9)];
            }

        } else {

            center = numbers[Math.floor(Math.random() * 9)];
            right = numbers[Math.floor(Math.random() * 9)];

            while (left === center && center === right) {
                right = numbers[Math.floor(Math.random() * 9)];
            }
        }

        game.currentReach = isReach;
    }

    const isReach = !isHit && game.currentReach;

    // 図柄回転開始
    reels.forEach(reel => {
        reel.classList.remove("stopped");
        reel.classList.add("spinning");
    });

    $("gameStatus").textContent = "変動中";

    // ① 左停止
    gameTimeout(() => {

        reels[0].classList.remove("spinning");
        reels[0].textContent = left;
        reels[0].classList.add("stopped");

    }, 2200);

    // ② 右停止
    gameTimeout(() => {

        reels[2].classList.remove("spinning");
        reels[2].textContent = right;
        reels[2].classList.add("stopped");

        if (isReach) {

            $("gameStatus").textContent = "リーチ！";

            showEffect("リーチ！");

            $("lcdScreen").classList.add("reach-active");
        }

    }, 2700);

    // ③ 真ん中停止
    gameTimeout(() => {

        reels[1].classList.remove("spinning");
        reels[1].textContent = center;
        reels[1].classList.add("stopped");

        $("lcdScreen").classList.remove("reach-active");



if (isHit) {

    // 大当り時は1倍速固定
    game.speed = 1;

   $("speedButton").textContent = "2倍速：OFF";
$("speedButton").classList.remove("speed-active");

    // 図柄揃い時点で発射を停止
    game.isRound = true;
    // 大当り履歴の記録開始
    startBonusRecord();
    // PHANTOM MODE中の大当り
    if (game.isPhantom) {

        exitPhantomMode();

        game.payoutBalls += 450;
        recordRushPayout("finals", 450);

        updateInformation();

        showSequenceEffect([
            "SYSTEM ALERT",
            "PHANTOM MODE HIT",
            "SPECIAL BONUS",
            "＋450玉 獲得！",
            "BoB FINALS 突入！！"
        ], () => {
            startBobFinals();
        });

        $("gameStatus").textContent =
            "PHANTOM BONUS！";

        return;
    }

    // 通常大当り演出
    showSequenceEffect([
        "CONGRATULATIONS",
        "大当り！！",
        "BONUS START",
        "＋300玉以上 獲得！"
    ], () => {

        // 設定に応じてBoB予選突入抽選
        const rushChance = game.setting.ltEntry;
        const rushHit = Math.random() < rushChance;

        if (rushHit) {

            startBobPreliminary();

        } else {

            game.payoutBalls += 300;

            game.isRight = false;
            game.isRound = false;

            updateInformation();

            // PHANTOM MODE突入抽選（40%）
            if (Math.random() < 0.40) {

    // PHANTOM MODEへ移行するので記録は継続
    enterPhantomMode();

} else {

    $("gameStatus").textContent = "大当り終了";
    showEffect("300玉獲得！");

    // ラッシュ非突入のため記録確定
    finishBonusRecord();
}
        }

    });

    updateInformation();

} else {

    $("gameStatus").textContent = "通常時";

}

    }, isReach ? 5000 : 3200);

    // ④ 変動終了後に保留を消化
    gameTimeout(() => {

        game.isRotating = false;

        // 今回消化した保留を削除
        game.holdResults.shift();
        game.hold--;

        // 保留表示を更新
        updateHoldDisplay();

        // 次の回転に備える
        if (game.hold > 0) {

            gameTimeout(startRotation, 500);

        }

    }, isReach ? 5400 : 3600);
}

/* ========================================
   発射カウント
======================================== */

function launchBall() {

    // ジ・エンド
    if (game.rightMode === "theend") {
        runTheEndLottery();
        return;
    }

    // VSデス・ガン
    if (game.rightMode === "deathgun") {
        runDeathGunLottery();
        return;
    }

    // VSキリト
    if (game.isSpecialZone) {
        runBonusLottery();
        return;
    }

    // BoB予選・FINALS
    if (game.isRight) {
        runRightLottery();
        return;
    }

    // 通常時
    game.shotCount++;
    game.investment += 4;

    updateInformation();

    if (game.shotCount % CONFIG.fairStartInterval === 0) {
        checkFairStart();
    }
}

/* ========================================
   発射開始
======================================== */

function startLaunching() {

    if (game.isLaunching) return;

    game.isLaunching = true;

    $("launchStatus").textContent = "発射中";

    $("launchHandle").classList.add("handle-active");

    launchBall();

    game.launchTimer = setInterval(
    launchBall,
    CONFIG.launchInterval / game.speed
);
}


/* ========================================
   発射停止
======================================== */

function stopLaunching() {

    if (!game.isLaunching) return;

    game.isLaunching = false;

    clearInterval(game.launchTimer);

    game.launchTimer = null;

    $("launchStatus").textContent = "停止中";

    $("launchHandle").classList.remove("handle-active");
}

/* ========================================
   自動発射
======================================== */
// 自動発射を強制OFFにする
function disableAutoLaunch() {

    game.autoLaunch = false;

    clearInterval(game.autoLaunchCheckTimer);
    game.autoLaunchCheckTimer = null;

    $("autoLaunchButton").textContent = "自動発射：OFF";
    $("autoLaunchButton").classList.remove("auto-active");

    stopLaunching();
}
function toggleAutoLaunch() {

    game.autoLaunch = !game.autoLaunch;

    const button = $("autoLaunchButton");

    if (game.autoLaunch) {

        button.textContent = "自動発射：ON";
        button.classList.add("auto-active");

        // 200msごとに保留数を確認
        game.autoLaunchCheckTimer = setInterval(() => {

            if (!game.autoLaunch) return;

            if (game.hold >= 3) {

                // 保留3個以上なら停止
                stopLaunching();

            } else {

                // 保留2個以下なら再開
                if (!game.isLaunching) {
                    startLaunching();
                }

            }

        }, 200);

    } else {

        button.textContent = "自動発射：OFF";
        button.classList.remove("auto-active");

        clearInterval(game.autoLaunchCheckTimer);
        game.autoLaunchCheckTimer = null;

        stopLaunching();
    }
}

/* ========================================
   ハンドル操作
======================================== */

function setupHandle() {

    const handle = $("launchHandle");

    handle.addEventListener("pointerdown", event => {

        event.preventDefault();

        handle.setPointerCapture(event.pointerId);

        startLaunching();
    });

    handle.addEventListener("pointerup", stopLaunching);
    handle.addEventListener("pointercancel", stopLaunching);
    handle.addEventListener("lostpointercapture", stopLaunching);
}

$("resultReturnButton").addEventListener("click", () => {

    $("resultScreen").hidden = true;
    $("gameScreen").hidden = false;

    if (game.pendingPhantom) {

        game.pendingPhantom = false;

        enterPhantomMode();

    } else {

        game.isPhantom = false;

        $("gameStatus").textContent = "通常時";
        $("rotationCount").style.color = "";
        $("speedButton").textContent = "2倍速：OFF";

        showEffect("");
    }

});
/* ========================================
   初期化
======================================== */

function initGame() {

    updateInformation();
    updateHoldDisplay();

    setupHandle();
$("autoLaunchButton").addEventListener(
    "click",
    toggleAutoLaunch
);
$("speedButton").addEventListener(
    "click",
    toggleSpeed
);

    $("gameStatus").textContent =
        game.isPhantom ? "PHANTOM MODE" : "通常時";

    $("launchStatus").textContent = "停止中";

    $("rotationCount").style.color =
        game.isPhantom ? "#c45cff" : "";

    renderBonusHistory();
}

/* ========================================
   スタート画面・設定抽選
======================================== */


function startGame() {

    console.log("startGame実行");

    const randomIndex = Math.floor(
        Math.random() * SETTINGS.length
    );

    game.setting = SETTINGS[randomIndex];
// PHANTOMモード突入抽選（50%）
if (Math.random() < 0.50) {
    enterPhantomMode();
} else {
    exitPhantomMode();
}
    console.log("今回の設定:", game.setting.id);

    $("titleScreen").hidden = true;
    $("gameScreen").hidden = false;

    initGame();

    console.log("画面切り替え完了");
}



/* ========================================
   スタートボタン
======================================== */

const startButton = $("startButton");

startButton.addEventListener("click", function () {

    console.log("スタートボタンが押されました");

    startGame();

});
/* ==============================
   過去の記録画面
============================== */

$("historyButton").addEventListener("click", () => {

    renderBonusHistory();

    $("titleScreen").hidden = true;
    $("historyScreen").hidden = false;

});

$("historyBackButton").addEventListener("click", () => {

    $("historyScreen").hidden = true;
    $("titleScreen").hidden = false;

});
$("backToTitleButton").addEventListener("click", () => {

    const confirmBack = confirm(
        "ゲームを終了してスタート画面に戻りますか？"
    );

    if (!confirmBack) return;

    stopLaunching();

    $("gameScreen").hidden = true;
    $("resultScreen").hidden = true;
    $("titleScreen").hidden = false;

});