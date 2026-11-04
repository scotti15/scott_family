document.addEventListener("DOMContentLoaded", () => {
  const gameMode = document.getElementById("game-mode").value;
  const twoPlayerMode = gameMode === "2";

  console.log("Game mode:", gameMode);
  console.log("Two player mode:", twoPlayerMode);

  loadDartSessions();

  // ================================
  // CONFIG
  // ================================
  const svg = document.getElementById("dartboard");
  const MARKER_COLOR = "#66ccff";
  const markers = [];

  const DEBUG_STATS = true;

  const sounds = {
    dartImpact: new Audio("sounds/dart-impact.mp3"),
    ricochet: new Audio("sounds/ricochet.mp3"),
    bust: new Audio("sounds/bust.mp3"),
    checkout: new Audio("sounds/checkout.mp3"),
    score100: new Audio("sounds/100.mp3"),
    score140: new Audio("sounds/140.mp3"),
    score180: new Audio("sounds/180.mp3"),
    targetTriple: new Audio("sounds/triple.mp3"),
  };

  sounds.dartImpact.preload = "auto";
  sounds.dartImpact.load();

  sounds.dartImpact.addEventListener("canplaythrough", () => {
    console.log("🔊 Dart impact fully loaded and ready");
  });

  let soundEnabled = true;

  const soundToggle = document.getElementById("sound-toggle");

  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    soundToggle.textContent = soundEnabled ? "🔊" : "🔇";
  });
  let totalDarts = 0;
  const markersByTurn = {};

  let games = [];

  let turnNumber = 1;
  let startingScore = 501;

  let activePlayer = 1;

  let playerScores = {
    1: startingScore,
    2: startingScore,
  };

  const currentUserIdEl = document.getElementById("current-user-id");

  let playerUsers = {
    1: currentUserIdEl ? currentUserIdEl.value : null,
    2: null,
  };

  let playerCheckouts = {
    1: null,
    2: null,
  };

  let gameFinished = false;
  let currentTurns = []; // keeps all turns for the current game

  let viewMode = "raw"; // or "wedge"
  let historyNewestFirst = false;

  let remainingScore = startingScore;
  let ricochetMode = false;

  let turnStartRemaining = remainingScore;

  const player2Select = document.getElementById("player2-user");

  if (player2Select) {
    player2Select.addEventListener("change", () => {
      playerUsers[2] = player2Select.value;

      const player2Name =
        player2Select.options[player2Select.selectedIndex].text;
      document.getElementById("player2-name").textContent = player2Name;

      console.log("Player 2 selected:", playerUsers[2]);
      console.log("Player users:", playerUsers);
    });
  }
  const checkoutRoutes3 = {
    // Impossible
    169: null,
    168: null,
    166: null,
    165: null,
    163: null,
    162: null,
    159: null,

    // 3-dart checkouts
    170: ["T20", "T20", "D25"],
    167: ["T20", "T19", "D25"],
    164: ["T20", "T18", "D25"],
    161: ["T20", "T17", "D25"],
    160: ["T20", "T20", "D20"],
    158: ["T20", "T20", "D19"],
    157: ["T20", "T19", "D20"],
    156: ["T20", "T20", "D18"],
    155: ["T20", "T19", "D19"],
    154: ["T20", "T18", "D20"],
    153: ["T20", "T19", "D18"],
    152: ["T20", "T20", "D16"],
    151: ["T20", "T17", "D20"],
    150: ["T20", "T18", "D18"],
    149: ["T20", "T19", "D16"],
    148: ["T20", "T16", "D20"],
    147: ["T20", "T17", "D18"],
    146: ["T20", "T18", "D16"],
    145: ["T20", "T15", "D20"],
    144: ["T20", "T20", "D12"],
    143: ["T20", "T17", "D16"],
    142: ["T20", "T14", "D20"],
    141: ["T20", "T19", "D12"],
    140: ["T20", "T20", "D10"],
    139: ["T19", "T14", "D20"],
    138: ["T20", "T18", "D12"],
    137: ["T20", "T19", "D10"],
    136: ["T20", "T20", "D8"],
    135: ["T20", "T17", "D12"],
    134: ["T20", "T14", "D16"],
    133: ["T20", "T19", "D8"],
    132: ["T20", "T16", "D12"],
    131: ["T20", "T13", "D16"],
    130: ["T20", "T20", "D5"],
    129: ["T19", "T16", "D12"],
    128: ["T18", "T14", "D16"],
    127: ["T20", "T17", "D8"],
    126: ["T19", "T19", "D6"],
    125: ["T20", "25", "D20"],
    124: ["T20", "T16", "D8"],
    123: ["T19", "T16", "D9"],
    122: ["T18", "T18", "D7"],
    121: ["T20", "T11", "D14"],
    120: ["T20", "20", "D20"],
    119: ["T19", "T12", "D13"],
    118: ["T20", "18", "D20"],
    117: ["T20", "17", "D20"],
    116: ["T20", "16", "D20"],
    115: ["T20", "15", "D20"],
    114: ["T20", "14", "D20"],
    113: ["T20", "13", "D20"],
    112: ["T20", "12", "D20"],
    111: ["T20", "11", "D20"],
    110: ["T20", "10", "D20"],
    109: ["T20", "9", "D20"],
    108: ["T20", "16", "D16"],
    107: ["T19", "18", "D16"],
    106: ["T20", "10", "D18"],
    105: ["T20", "13", "D16"],
    104: ["T18", "18", "D16"],
    103: ["T19", "10", "D18"],
    102: ["T20", "10", "D16"],
    101: ["T17", "10", "D20"],
    99: ["T19", "10", "D16"],
  };

  const checkoutRoutes2 = {
    // 2-dart checkouts
    110: ["T20", "D25"],
    107: ["T19", "D25"],
    104: ["T18", "D25"],
    101: ["T17", "D25"],
    100: ["T20", "D20"],
    98: ["T20", "D19"],
    97: ["T19", "D20"],
    96: ["T20", "D18"],
    95: ["T19", "D19"],
    94: ["T18", "D20"],
    93: ["T19", "D18"],
    92: ["T20", "D16"],
    91: ["T17", "D20"],
    90: ["T20", "D15"],
    89: ["T19", "D16"],
    88: ["T16", "D20"],
    87: ["T17", "D18"],
    86: ["T18", "D16"],
    85: ["T15", "D20"],
    84: ["T20", "D12"],
    83: ["T17", "D16"],
    82: ["T14", "D20"],
    81: ["T19", "D12"],
    80: ["T20", "D10"],
    79: ["T13", "D20"],
    78: ["T18", "D12"],
    77: ["T19", "D10"],
    76: ["T20", "D8"],
    75: ["T17", "D12"],
    74: ["T14", "D16"],
    73: ["T19", "D8"],
    72: ["T16", "D12"],
    71: ["T13", "D16"],
    70: ["T18", "D8"],
    69: ["T19", "D6"],
    68: ["T20", "D4"],
    67: ["T17", "D8"],
    66: ["T10", "D18"],
    65: ["25", "D20"],
    64: ["T16", "D8"],
    63: ["T13", "D12"],
    62: ["T10", "D16"],
    61: ["T15", "D8"],
    60: ["20", "D20"],
    59: ["19", "D20"],
    58: ["18", "D20"],
    57: ["17", "D20"],
    56: ["16", "D20"],
    55: ["15", "D20"],
    54: ["14", "D20"],
    53: ["13", "D20"],
    52: ["12", "D20"],
    51: ["11", "D20"],
    50: ["D25"],
    49: ["9", "D20"],
    48: ["16", "D16"],
    47: ["7", "D20"],
    46: ["6", "D20"],
    45: ["13", "D16"],
    44: ["12", "D32"],
    43: ["3", "D20"],
    42: ["10", "D16"],
    41: ["9", "D16"],

    // Continuation favouring 32 route
    40: ["D20"],
    39: ["7", "D16"],
    38: ["D19"],
    37: ["5", "D16"],
    36: ["D18"],
    35: ["3", "D16"],
    34: ["D17"],
    33: ["1", "D16"],
    32: ["D16"],
    31: ["15", "D8"],
    30: ["D15"],
    29: ["13", "D8"],
    28: ["D14"],
    27: ["11", "D8"],
    26: ["D13"],
    25: ["9", "D8"],
    24: ["D12"],
    23: ["7", "D8"],
    22: ["D11"],
    21: ["5", "D8"],
    20: ["D10"],
    19: ["3", "D8"],
    18: ["D9"],
    17: ["1", "D8"],
    16: ["D8"],
    15: ["7", "D4"],
    14: ["D7"],
    13: ["5", "D4"],
    12: ["D6"],
    11: ["3", "D4"],
    10: ["D5"],
    9: ["1", "D4"],
    8: ["D4"],
    7: ["3", "D2"],
    6: ["D3"],
    5: ["1", "D2"],
    4: ["D2"],
    3: ["1", "D1"],
    2: ["D1"],
  };

  const checkoutRoutes1 = {};

  Object.entries(checkoutRoutes2).forEach(([score, route]) => {
    checkoutRoutes1[score] = {
      route: [route[0]],
      checkoutMode: route.length === 1,
    };
  });

  let currentTarget;
  // = getTarget(remainingScore);
  // highlightTarget(currentTarget.score, currentTarget.multiplier);
  // prepareNextTarget();


const historyToggle = document.getElementById("historyToggle");

if (historyToggle) {
  historyToggle.addEventListener("change", function () {
    historyNewestFirst = this.checked;
  
    const tbody = document.getElementById("scoreboard-body");
    if (!tbody) return;
  
    const rows = Array.from(tbody.children);
  
    rows.reverse().forEach((row) => {
      tbody.appendChild(row);
    });
  
    console.log("History newest first:", historyNewestFirst);
  });
};

  const testPlayerBtn = document.getElementById("btn-test-player");

  if (testPlayerBtn) {
    testPlayerBtn.addEventListener("click", switchPlayer);
  }

  const showWinnerBtn = document.getElementById("show-winner-modal");

  if (showWinnerBtn) {
    showWinnerBtn.addEventListener("click", testWinnerModal);
  }
  const winnerModalCloseBtn = document.getElementById("winner-modal-close");

  if (winnerModalCloseBtn) {
    winnerModalCloseBtn.addEventListener("click", () => {
      document.getElementById("winner-modal").style.display = "none";
    });
  }

  const scoreboardBody = document.getElementById("scoreboard-body");
  let remainingSpan;
  if (twoPlayerMode) {
    remainingSpan = document.getElementById("player1-remaining");
  } else {
    remainingSpan = document.getElementById("remaining-score");
  }

  // ================================
  // DART SESSION STATE (B)
  // ================================
  let currentSessionId = null;
  let currentGameId = null;
  let sessionActive = false;
  let currentSessionDescription = "";

  const sessionDescriptionInput = document.getElementById("sessionDescription");

  sessionDescriptionInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      saveSessionDescription();
    }
  });

  sessionDescriptionInput.addEventListener("blur", () => {
    saveSessionDescription();
  });

  console.log("Active player:", activePlayer);
  console.log("Player scores:", playerScores);
  console.log("Current remaining score:", remainingScore);

  let turnStartScore = null;

  const toggle = document.getElementById("scoreToggle");
  toggle.addEventListener("change", () => {
    viewMode = toggle.checked ? "wedge" : "raw";

    console.log("VIEW MODE CHANGED:", viewMode);

    populateHistoryTable(currentTurns);
  });

  document
    .getElementById("newSessionBtn")
    .addEventListener("click", startNewSession);

  const loadSessionBtn = document.getElementById("loadSessionBtn");

  if (loadSessionBtn) {
    loadSessionBtn.addEventListener("click", () => {
      if (twoPlayerMode) {
        loadSelectedSession2Player();
      } else {
        loadSelectedSession();
      }
    });
  }

  document.getElementById("closeStatsBtn").addEventListener("click", () => {
    const modal = document.getElementById("gameStatsModal");
    modal.style.display = "none";
  });

  const closeInfoBtn = document.getElementById("closeInfoBtn");
  const infoModal = document.getElementById("infoModal");

  closeInfoBtn.addEventListener("click", function () {
    infoModal.style.display = "none";
  });

  document.getElementById("infoBtn").addEventListener("click", () => {
    console.log("Info icon clicked");
    const modal = document.getElementById("infoModal");
    modal.style.display = "flex";
  });

  const gameStatsBtn = document.getElementById("btn-show-stats");

  if (gameStatsBtn) {
    gameStatsBtn.addEventListener("click", () => {
      if (!currentGameId) {
        console.warn("No active game for stats");
        return;
      }
      showGameStatsUnified(currentGameId);
    });
  }

  const newGameBtn = document.getElementById("btn-new-game");

  newGameBtn.addEventListener("click", () => {
    createNewGame();
    clearLiveBoard();
  });

  /**********************************
   * KEYBOARD SHORTCUTS
   **********************************/

   document.addEventListener("keydown", (event) => {
    // Ignore keystrokes when typing in a field
    if (
      event.target.matches("input, textarea, select") ||
      event.target.isContentEditable
    ) {
      return;
    }

    // N = New Game
    if (
      event.key.toLowerCase() === "n" &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      newGameBtn.click();
    }

    // T = Set Target
if (
  event.key.toLowerCase() === "t" &&
  !event.ctrlKey &&
  !event.altKey &&
  !event.metaKey
) {
  event.preventDefault();
  setTargetBtn.click();
}


    // G = Game Stats
    if (
      event.key.toLowerCase() === "g" &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      gameStatsBtn.click();
    }

    
    // R = Ricochet
    if (
      event.key.toLowerCase() === "r" &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      ricochetBtn.click();
    }

    
    // U = Undo
    if (
      event.key.toLowerCase() === "u" &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      document.getElementById("undo-btn").click();
    }

    
    // C = Confirm Turn
    if (
      event.key.toLowerCase() === "c" &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      confirmBtn.click();
    }

    
    // I = Information
    if (
      event.key.toLowerCase() === "i" &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      document.getElementById("infoBtn").click();
    }


    // V = Toggle Raw / Wedge Values
    if (
      event.key.toLowerCase() === "v" &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      const scoreToggle = document.getElementById("scoreToggle");
      scoreToggle.checked = !scoreToggle.checked;
      scoreToggle.dispatchEvent(new Event("change"));
    }



    // F = Toggle Newest First / Oldest First
    if (
      event.key.toLowerCase() === "f" &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      const historyToggle = document.getElementById("historyToggle");
      historyToggle.checked = !historyToggle.checked;
      historyToggle.dispatchEvent(new Event("change"));
    }


    // M = Mute / Unmute
    if (
      event.key.toLowerCase() === "m" &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      soundToggle.click();
    }




  });


  document.addEventListener("change", (e) => {
    if (!e.target.classList.contains("turn-toggle")) return;

    const turnId = e.target.dataset.turnId;
    const show = e.target.checked;

    toggleTurnMarkers(turnId, show);
  });

  const toggleAllTurns = document.getElementById("toggle-all-turns");

  if (toggleAllTurns) {
    toggleAllTurns.addEventListener("change", (e) => {
      const checked = e.target.checked;

      document.querySelectorAll(".turn-toggle").forEach((cb) => {
        cb.checked = checked;
        toggleTurnMarkers(cb.dataset.turnId, checked);
      });
    });
  }

  let setTargetMode = false;
  const setTargetBtn = document.getElementById("btn-set-target");
  setTargetBtn.addEventListener("click", () => {
    setTargetMode = !setTargetMode;
    setTargetBtn.classList.toggle("active", setTargetMode); // optional visual feedback
  });

  const ricochetBtn = document.getElementById("btn-ricochet");

  ricochetBtn.addEventListener("click", () => {
    ricochetMode = !ricochetMode;
    ricochetBtn.classList.toggle("active", ricochetMode);
  });

  // ================================
  // STATE
  // ================================
  let dartIndex = 0;
  let turnTotal = 0;
  let boardLocked = false;
  let darts = [];

  const dartCells = [
    document.getElementById("d1"),
    document.getElementById("d2"),
    document.getElementById("d3"),
  ];

  const totalCell = document.getElementById("turnTotal");
  const confirmBtn = document.getElementById("confirmTurn");

  if (!svg || !confirmBtn) {
    console.error("Dartboard elements missing from DOM");
    return;
  }

  function isGameComplete(turns) {
    return (
      turns.length > 0 &&
      turns[turns.length - 1].end_score == 0 &&
      turns[turns.length - 1].turn_result === "double_out"
    );
  }
  // ================================
  // BOARD CLICK (RICHOCHET SHOW SCORE)
  // ================================
  svg.addEventListener("click", (e) => {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const cursor = pt.matrixTransform(svg.getScreenCTM().inverse());

    const el = e.target;

    // ============================
    // 1∩╕ÅΓâú Manual Target Mode
    // ============================
    if (setTargetMode && el && el.classList.contains("scoring-segment")) {
      const score = Number(el.dataset.value);
      const multiplier = Number(el.dataset.multiplier) || 1;

      currentTarget = { score, multiplier };
      highlightTarget(score, multiplier);
      updateTargetText(currentTarget);

      setTargetMode = false;
      setTargetBtn.classList.remove("active");
      return;
    }

    // ============================
    // 2∩╕ÅΓâú Normal Dart Throw Mode
    // ============================
    if (boardLocked || dartIndex >= 3) return;

    let value = 0;
    let multiplier = 1;
    let score = 0;
    let segment = "MISS";

    if (
      el &&
      (el.tagName === "path" || el.tagName === "use" || el.tagName === "circle")
    ) {
      value = Number(el.dataset.value);
      multiplier = Number(el.dataset.multiplier) || 1;
      if (!isNaN(value) && !isNaN(multiplier)) {
        score = value * multiplier;
        segment = `${multiplier}x${value}`;
      }
    }

    // ============================
    // 3∩╕ÅΓâú Ricochet Handling
    // ============================
    let isRicochet = false;
    placeMarker(cursor.x, cursor.y, turnNumber);

    if (ricochetMode) {
      isRicochet = true;
      ricochetMode = false;
      ricochetBtn.classList.remove("active");
    }

    // ============================
    // 4∩╕ÅΓâú Snapshot Target
    // ============================
    console.log("Current target before throw:", currentTarget);
    const aimedRing = currentTarget
      ? currentTarget.multiplier === 3
        ? "T"
        : currentTarget.multiplier === 2
        ? "D"
        : "S"
      : null;
    const aimedValue = currentTarget?.score ?? null;

    const target = getTargetCoordinates(aimedRing, aimedValue);

    const dx = cursor.x - target.x;
    const dy = cursor.y - target.y;

    const miss_distance = Math.sqrt(dx * dx + dy * dy);
    const miss_angle = Math.atan2(dy, dx);

    // ============================
    //  Build Dart Object
    // ============================
    const dartData = {
      dart: dartIndex + 1,
      value, // hit value
      multiplier, // hit multiplier
      ring: multiplier === 3 ? "T" : multiplier === 2 ? "D" : "S", // valid enum
      score: isRicochet ? 0 : score, // turn score = 0 for ricochet
      segment: `${multiplier}x${value}`,
      aimed_ring: aimedRing,
      aimed_value: aimedValue,

      miss_distance: miss_distance,
      miss_angle: miss_angle,

      throw_type: isRicochet ? "ricochet" : "normal",
      classes: isRicochet ? ["ricochet"] : [],
      x: cursor.x,
      y: cursor.y,
      hitTarget: false,
    };

    darts.push(dartData);

    // ============================
    // 6∩╕ÅΓâú Live Table Update
    // ============================
    dartCells[dartIndex].textContent = value * multiplier; // always show the actual hit score
    dartData.classes.forEach((cls) => dartCells[dartIndex].classList.add(cls));

    // ============================
    // 7∩╕ÅΓâú Hit Target Evaluation
    // ============================
    if (!isRicochet && aimedRing && score > 0) {
      const expectedMultiplier =
        aimedRing === "T" ? 3 : aimedRing === "D" ? 2 : 1;
      const hitTarget =
        value === aimedValue && multiplier === expectedMultiplier;

      if (hitTarget) {
        dartData.hitTarget = true;
        dartData.classes.push("hit-target");
        if (aimedRing === "T") {
          dartData.classes.push("triple");
          playSound(sounds.targetTriple);
        } else if (aimedRing === "D") {
          dartData.classes.push("double");
        } else {
          dartData.classes.push("single");
        }

        dartData.classes.forEach((cls) =>
          dartCells[dartIndex].classList.add(cls)
        );
      }
    }

    // ============================
    // 8∩╕ÅΓâú Commit score to live turn
    // ============================
    turnTotal += dartData.score; // 0 for ricochet
    totalCell.textContent = turnTotal;

    remainingScore -= dartData.score; // 0 for ricochet

    playerScores[activePlayer] = remainingScore;
    remainingSpan.textContent = remainingScore;

    // ============================
    // Finish detected — play sound immediately
    // ============================
    if (remainingScore === 0 && dartData.multiplier === 2) {
      playSound(sounds.checkout);
    }

    // ============================
    // 9∩╕ÅΓâú Bust Detection
    // ============================
    const isDoubleFinish = multiplier === 2;
    const isBust =
      remainingScore < 0 ||
      remainingScore === 1 ||
      (remainingScore === 0 && !isDoubleFinish);

    console.log("100 announcement check:", {
      dartIndex,
      turnTotal,
      isBust,
      remainingScore,
      multiplier: dartData.multiplier,
    });

    if (isBust) {
      dartCells[dartIndex].classList.add("bust-dart");
      darts[dartIndex].busted = true;
      bustThisTurn = true;
      boardLocked = true; // stop further clicks until Confirm

      // Play bust sound immediately
      playSound(sounds.bust);

      // ≡ƒö╣ AUTO-FILL REMAINING DARTS
      for (let i = dartIndex + 1; i < 3; i++) {
        darts[i] = {
          dart: i + 1,
          value: 0,
          multiplier: 0,
          ring: "S",
          score: 0,
          segment: "1",
          aimed_ring: null,
          aimed_value: null,
          hitTarget: false,
          classes: [],
          x: null,
          y: null,
          busted: false,
          isImplied: 1,
        };

        // Update live table
        dartCells[i].textContent = 0;
        dartCells[i].className = ""; // remove any prior styling
      }

      dartIndex = 2;
    } else if (dartIndex === 2 && turnTotal === 0) {
      playSound(sounds.bust); // "No score"
    }

    if (dartIndex === 2 && turnTotal === 100 && !isBust) {
      playSound(sounds.score100);
    } else if (dartIndex === 2 && turnTotal === 140 && !isBust) {
      playSound(sounds.score140);
    } else if (dartIndex === 2 && turnTotal === 180 && !isBust) {
      playSound(sounds.score180);
    }

    // ============================
    // ≡ƒöƒ Move to next dart
    // ============================
    dartIndex++;
    if (dartIndex === 3) boardLocked = true;

    // ============================
    // 1∩╕ÅΓâú1∩╕ÅΓâú Recalculate next target
    // ============================
    // if (!setTargetMode && !boardLocked) {  REPLACE BY THE FOLLOWING LINE
    if (!setTargetMode) {
      const dartsRemaining = 3 - darts.length;
      currentTarget = getTarget(remainingScore, dartsRemaining);
      console.log("Target AFTER throw:", currentTarget);
      highlightTarget(currentTarget.score, currentTarget.multiplier);
      updateTargetText(currentTarget);
    }
  });

  // ================================
  // MARKER
  // ================================

  function placeMarker(x, y, turnId) {
    const key = String(turnId);

    let marker;

    if (ricochetMode) {
      marker = createRicochetMarker(x, y);
    } else {
      marker = createNormalMarker(x, y);
    }

    svg.appendChild(marker);

    if (ricochetMode) {
      playSound(sounds.ricochet);
    } else {
      playSound(sounds.dartImpact);
    }

    markers.push(marker);

    if (!markersByTurn[key]) {
      markersByTurn[key] = [];
    }

    markersByTurn[key].push(marker);
  }

  // ================================
  // CONFIRM TURN
  // ================================
  confirmBtn.addEventListener("click", () => {
    console.group("CONFIRM TURN DEBUG");
    console.log("darts array:", darts);
    console.log("turnTotal:", turnTotal);
    console.log("remainingScore BEFORE:", remainingScore);
    console.log("activePlayer =", activePlayer);
    console.log("remainingScore =", remainingScore);
    console.log("playerScores =", playerScores);

    if (darts.length === 0) return;

    // Keep a snapshot of remainingScore BEFORE any UI reset
    const remainingScoreBeforeReset = remainingScore;

    // ≡ƒ¢æ Handle bust
    const lastDart = darts[darts.length - 1];
    const turnWasBust =
      remainingScore < 0 ||
      remainingScore === 1 ||
      (remainingScore === 0 && lastDart?.multiplier !== 2);

    if (turnWasBust) {
      remainingScore = turnStartRemaining; // reset UI
      turnTotal = 0;
    }

    
    const winningDart = darts.find(
      (d) => remainingScoreBeforeReset === 0 && d.multiplier === 2
    );

    
    if (!turnWasBust && !winningDart && darts.length < 3) {
      console.warn("Confirm blocked: fewer than 3 darts, not a bust, and no checkout.");
      return;
    }
    remainingSpan.textContent = remainingScore;

    // Build classes array for each dart if not already done
    darts.forEach((dart, i) => {
      if (!dart.classes) {
        const hitTarget =
          currentTarget &&
          dart.value === currentTarget.score &&
          dart.multiplier === currentTarget.multiplier;

        const dartClasses = [];
        if (hitTarget) {
          dartClasses.push("hit-target");
          if (currentTarget.multiplier === 3) dartClasses.push("triple");
          else if (currentTarget.multiplier === 2) dartClasses.push("double");
          else dartClasses.push("single");
        }

        dart.classes = dartClasses; // store for history
        dart.hitTarget = hitTarget; // optional
        dart.dart = i + 1; // 1-based index for table
      }
    });

    // Add row to history table
    addLiveTurnRow(darts, turnTotal, remainingScore, turnNumber);

    // Save turn to DB using the actual remaining score
    if (currentSessionId && currentGameId) {
      const payload = buildTurnPayload(remainingScoreBeforeReset);
      console.log("Saving turn payload:", payload);
      console.log("Payload JSON:", JSON.stringify(payload, null, 2));
      saveTurnToDb(payload);
      currentTurns.push(payload);
    } else {
      console.log("No active session/game – skipping DB save");
    }

    if (winningDart) {
      console.log("Winning dart detected:", winningDart);

      // Play checkout sound immediately
      finishGame("double_out"); // updates DB
      return;
    }

    // Clear live turn highlights
    dartCells.forEach((cell) => {
      cell.className = "dart-cell";
      cell.textContent = "";
    });

    // Clear markers and reset live turn
    clearMarkers();

    if (twoPlayerMode) {
      switchPlayer();
    }

    resetTurn();

    // Prepare next target if automated
    prepareNextTarget();

    // updateCheckout();

    // Increment turn number
    turnNumber++;

    if (twoPlayerMode && turnNumber === 2 && player2Select) {
      player2Select.disabled = true;
    }

    const visitEl = document.getElementById("visit-number");
    if (visitEl) {
      visitEl.textContent = `Turn #${turnNumber}`;
    }

    console.log("markersByTurn:", markersByTurn);
    console.groupEnd();
  });

  // confirmBtn.addEventListener("click", () => {
  //   console.log("CONFIRM button clicked")
  //   // Step 1: Determine the current turn number
  //   // const turnNumber = currentTurnNumber; // whatever your global variable is

  //   // Step 2: Transfer live turn ΓåÆ history table
  //   transferLiveTurnToHistory(turnNumber);

  //   // Step 3: Reset live turn for next throw
  //   resetTurn();

  //   // Step 4 (optional for now): increment turn counter
  //   turnNumber++;
  // });
  // REPLACED BY BELOW
  // function clearMarkers() {
  //   document.querySelectorAll(".dart-marker").forEach((m) => m.remove());
  // }

  function clearMarkers() {
    document.querySelectorAll(".dart-marker").forEach((m) => {
      m.style.display = "none";
    });
  }

  function resetTurn() {
    dartIndex = 0;
    turnTotal = 0;
    boardLocked = false;
    darts = [];

    dartCells.forEach((c) => (c.textContent = ""));
    totalCell.textContent = "0";
    turnStartRemaining = remainingScore;
  }

  document.getElementById("undo-btn").addEventListener("click", () => {
    if (darts.length === 0) return;

    // 1∩╕ÅΓâú Pop the last dart
    const lastDart = darts.pop();

    // 2∩╕ÅΓâú Remove the corresponding marker
    const lastMarker = markers.pop();
    if (lastMarker) lastMarker.remove();

    // 3∩╕ÅΓâú Remove from markersByTurn array
    markersByTurn[turnNumber]?.pop();

    // 4∩╕ÅΓâú Restore remaining score
    remainingScore += lastDart.score;
    remainingSpan.textContent = remainingScore;

    // 5∩╕ÅΓâú Update turn total
    turnTotal -= lastDart.score;
    totalCell.textContent = turnTotal;

    // 6∩╕ÅΓâú Clear the dart cell content and styling
    dartIndex--;
    if (dartIndex >= 0) {
      const cell = dartCells[dartIndex];
      cell.textContent = "";
      cell.className = "";
    }

    // 7∩╕ÅΓâú Unlock board for next throw
    boardLocked = false;

    // 8∩╕ÅΓâú Reset bust flag if undoing a bust
    if (lastDart.classes.includes("bust-dart")) {
      bustThisTurn = false;
    }

    // 9∩╕ÅΓâú Recalculate next target if needed
    if (!setTargetMode && !boardLocked) {
      const dartsRemaining = 3 - darts.length;

      currentTarget = getTarget(remainingScore, dartsRemaining);
      highlightTarget(currentTarget.score, currentTarget.multiplier);
      updateTargetText(currentTarget);
    }
  });

  function addLiveTurnRow(darts, turnTotal, remainingScore, turnNumber) {
    const tbody = document.getElementById("scoreboard-body");
    if (!tbody) return;

    const tr = document.createElement("tr");

    /* =========================
       Checkbox column
    ========================= */
    const tdCheck = document.createElement("td");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.classList.add("turn-toggle");
    checkbox.dataset.turnId = turnNumber;
    tdCheck.appendChild(checkbox);
    tr.appendChild(tdCheck);

    /* =========================
       Turn number
    ========================= */
    const tdTurn = document.createElement("td");
    tdTurn.textContent = turnNumber;
    tr.appendChild(tdTurn);

    /* =========================
       Dart 1ΓÇô3
    ========================= */
    for (let i = 0; i < 3; i++) {
      const td = document.createElement("td");

      if (darts[i]) {
        const d = darts[i];

        // Γ£à Display value
        if (d.throw_type === "ricochet") {
          td.textContent = "R"; // show a striking R for ricochet
          td.classList.add("ricochet"); // add ricochet class for styling
        } else {
          const dartScore = d.value * d.multiplier;
          td.textContent = dartScore;
        }

        // Γ£à Transfer all other styling from live dart
        if (d.classes && Array.isArray(d.classes)) {
          d.classes.forEach((cls) => td.classList.add(cls));
        }

        // Γ£à Bust styling
        if (d.busted) {
          td.classList.add("bust-dart");
        }
      } else {
        td.textContent = "-";
      }

      tr.appendChild(td);
    }

    /* =========================
       Turn total
    ========================= */
    const tdTotal = document.createElement("td");
    tdTotal.textContent = turnTotal;
    tr.appendChild(tdTotal);

    /* =========================
       Remaining score
    ========================= */
    const tdRemaining = document.createElement("td");
    tdRemaining.textContent = remainingScore;
    tr.appendChild(tdRemaining);

    /* =========================
   Visit accuracy
========================= */
    const tdAccuracy = document.createElement("td");

    const validDarts = darts.filter((d) => d.miss_distance != null);

    if (validDarts.length) {
      ////////////////////////////////////////  HORIZONTAL ACCURACY ///////////////////////////////////////////////
      // Use horizontal accuracy only when all three darts were aimed at T20  → COMMENTED OUT UNTIL FURTHER NOTICE
      // const horizontalAccuracy =
      //   validDarts.length === 3 &&
      //   validDarts.every(
      //     (d) =>
      //       d.aimed_ring === "T" &&
      //       Number(d.aimed_value) === 20
      //   );

      // const avg =
      //   validDarts.reduce((sum, d) => {
      //     const distance = horizontalAccuracy
      //       ? Math.abs(d.x)
      //       : d.miss_distance;

      //     return sum + distance;
      //   }, 0) / validDarts.length;
      ////////////////////////////////////////  HORIZONTAL ACCURACY ///////////////////////////////////////////////

      ////////////////////////////////////////  MISS DISTANCE ACCURACY ///////////////////////////////////////////////
      const avg =
        validDarts.reduce((sum, d) => sum + d.miss_distance, 0) /
        validDarts.length;
      ////////////////////////////////////////  MISS DISTANCE ACCURACY ///////////////////////////////////////////////

      const accuracy = avg / 10; // mm → cm

      tdAccuracy.textContent = accuracy.toFixed(1);

      ////////////////////////////////////////  HORIZONTAL ACCURACY ///////////////////////////////////////////////
      // if (horizontalAccuracy) {
      //   tdAccuracy.classList.add("accuracy-horizontal");
      // }
      ////////////////////////////////////////  HORIZONTAL ACCURACY ///////////////////////////////////////////////

      applyAccuracyClass(tdAccuracy, accuracy);
    } else {
      tdAccuracy.textContent = "-";
    }

    tr.appendChild(tdAccuracy);

    if (historyNewestFirst) {
      tbody.insertBefore(tr, tbody.firstChild);
    } else {
      tbody.appendChild(tr);
    }
  }

  function highlightTarget(segmentNumber, multiplier = 1) {
    // Clear any existing target highlight
    document.querySelectorAll(".target-suggest").forEach((el) => {
      el.classList.remove("target-suggest");
    });

    // Find the element for this segment
    const elements = svg.querySelectorAll(
      `[data-value='${segmentNumber}'][data-multiplier='${multiplier}']`
    );
    elements.forEach((el) => el.classList.add("target-suggest"));
  }

  function clearTargetHighlight() {
    document.querySelectorAll(".target-suggest").forEach((el) => {
      el.classList.remove("target-suggest");
    });
  }

  function getTarget(remainingScore, dartsRemaining) {
    console.log("getTarget", remainingScore, dartsRemaining);

    const finishMode = remainingScore <= 40;

    let route = null;
    if (dartsRemaining === 1) {
      const target1 = checkoutRoutes1[remainingScore];

      if (target1) {
        return {
          score: parseInt(target1.route[0].replace(/\D/g, "")),
          multiplier: getMultiplier(target1.route[0]),
          checkoutMode: target1.checkoutMode,
          route: target1.checkoutMode ? target1.route : null,
        };
      }
    }

    if (dartsRemaining === 3) {
      route = checkoutRoutes3[remainingScore];

      if (!route) {
        route = checkoutRoutes2[remainingScore];
      }
    } else if (dartsRemaining === 2) {
      route = checkoutRoutes2[remainingScore];
    }

    console.log("ROUTE LOOKUP", {
      remainingScore,
      dartsRemaining,
      route,
    });

    let singleRoute = null;

    if (route && dartsRemaining === 3 && getMultiplier(route[0]) === 3) {
      const firstValue = parseInt(route[0].replace(/\D/g, ""));
      const afterSingle = remainingScore - firstValue;

      singleRoute = checkoutRoutes2[afterSingle] || null;
    }

    if (route) {
      return {
        score: parseInt(route[0].replace(/\D/g, "")),
        multiplier: getMultiplier(route[0]),
        route: route,
        singleRoute: singleRoute,
        checkoutMode: true,
      };
    }

    const preferredFinishes = [40, 32, 20, 16, 10, 8, 4, 2];

    // 1∩╕ÅΓâú High score ΓåÆ triple 20
    if (remainingScore > 61) {
      return { score: 20, multiplier: 3, checkoutMode: false };
    }

    // 2∩╕ÅΓâú Exact double-out (even numbers Γëñ 40)
    if (remainingScore > 0 && remainingScore % 2 === 0 && finishMode) {
      return {
        score: remainingScore / 2,
        multiplier: 2,
        checkoutMode: true,
        route: [`D${remainingScore / 2}`],
      };
    }

    // 3∩╕ÅΓâú Double bull finish
    if (remainingScore === 50) {
      return { score: 25, multiplier: 2, checkoutMode: true }; // D25
    }

    // 4∩╕ÅΓâú Setup shot ΓåÆ leave a preferred double
    for (let finish of preferredFinishes) {
      const needed = remainingScore - finish;
      if (needed >= 1 && needed <= 20) {
        return { score: needed, multiplier: 1, checkoutMode: false };
      }
    }

    // 5∩╕ÅΓâú Safe single fallback
    return {
      score: Math.min(20, remainingScore),
      multiplier: 1,
      checkoutMode: false,
    };
  }

  function updateSuggestedTargetText({ score, multiplier }) {
    const el = document.getElementById("suggested-target");
    if (!el) return;

    let label = "";

    if (multiplier === 3) label = `T${score}`;
    else if (multiplier === 2) label = `D${score}`;
    else label = `S${score}`;

    el.textContent = label;
  }

  // function placeNormalMarker(x, y, turnId) {
  //   const marker = document.createElementNS(
  //     "http://www.w3.org/2000/svg",
  //     "circle"
  //   );

  //   marker.setAttribute("cx", x);
  //   marker.setAttribute("cy", y);
  //   marker.setAttribute("r", 2);
  //   marker.setAttribute("fill", MARKER_COLOR);
  //   marker.classList.add("dart-marker");

  //   // ≡ƒöÆ CRITICAL: marker never blocks clicks
  //   marker.style.pointerEvents = "none";

  //   // start hidden by default (important)
  //   // marker.style.display = "none";

  //   svg.appendChild(marker);

  //   // register marker by turn
  //   if (!markersByTurn[turnId]) {
  //     markersByTurn[turnId] = [];
  //   }
  //   markersByTurn[turnId].push(marker);

  //   console.log(turnId, markersByTurn);
  // }

  // function placeRicochetMarker(x, y, turnNumber) {
  //   const size = 6; // radius of star

  //   // calculate points for 5-point star
  //   const points = [];
  //   const outerRadius = size;
  //   const innerRadius = size / 2.5;
  //   for (let i = 0; i < 5; i++) {
  //     const outerX = x + outerRadius * Math.cos((Math.PI / 2 + (i * 2 * Math.PI) / 5));
  //     const outerY = y - outerRadius * Math.sin((Math.PI / 2 + (i * 2 * Math.PI) / 5));
  //     points.push(`${outerX},${outerY}`);

  //     const innerX = x + innerRadius * Math.cos((Math.PI / 2 + ((i * 2 + 1) * Math.PI) / 5));
  //     const innerY = y - innerRadius * Math.sin((Math.PI / 2 + ((i * 2 + 1) * Math.PI) / 5));
  //     points.push(`${innerX},${innerY}`);
  //   }

  //   const star = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
  //   star.setAttribute("points", points.join(" "));
  //   star.setAttribute("fill", MARKER_COLOR);
  //   star.classList.add("dart-marker", "ricochet-marker");
  //   star.style.pointerEvents = "none";

  //   svg.appendChild(star);

  //   // push to markersByTurn using the SAME turnNumber as normal markers
  //   if (!markersByTurn[turnNumber]) {
  //     markersByTurn[turnNumber] = [];
  //   }
  //   markersByTurn[turnNumber].push(star);
  // }

  function updateTargetText(target) {
    const targetEl = document.getElementById("target-text");
    const checkoutEl = document.getElementById("checkout-route");
    const singleEl = document.getElementById("checkout-single-route");
    const checkoutPanel = document.getElementById("checkout-panel");
    const targetPanel = document.getElementById("target-panel");
    const remainingContainer = document.getElementById("remaining-container");
    const targetCard = document.getElementById("target-card");
    const remainingEl = remainingSpan;
    const dartboardEl = document.getElementById("dartboard");

    const finishMode = remainingScore <= 40;

    console.log("New Target: ", target);

    console.log({
      remainingScore,
      checkoutMode: target.checkoutMode,
      route: target.route,
      finishMode,
    });

    if (!target) return;
    console.log("CHECKOUT DECISION:", {
      checkoutMode: target.checkoutMode,
      gameFinished: gameFinished,
      remainingScore: remainingScore,
      target: target,
    });

    if (target.checkoutMode && !gameFinished) {
      // Enter checkout mode
      remainingContainer.classList.add("checkout-mode");
      targetCard.classList.add("checkout-mode");
      dartboardEl.classList.add("checkout-mode");
      remainingEl.classList.add("checkout-pulse");

      console.log("Checkout display test:", {
        remainingScore,
        checkoutMode: target.checkoutMode,
        route: target.route,
      });

      if (twoPlayerMode && target.checkoutMode) {
        const playerCheckoutEl = document.getElementById(
          `player${activePlayer}-checkout`
        );

        playerCheckoutEl.textContent = target.route
          ? target.route.join(" → ")
          : "—";
      }

      if (target.route && finishMode) {
        targetCard.style.display = "none";
        remainingEl.textContent = target.route.join(" → ");
      } else {
        targetCard.style.display = "block";
        remainingEl.textContent = remainingScore;
      }

      // Hide normal target
      targetPanel.style.display = "none";

      // Show checkout
      checkoutPanel.style.display = "block";

      if (target.route) {
        checkoutEl.textContent = target.route.join(" → ");

        singleEl.textContent = target.singleRoute
          ? target.singleRoute.join(" → ")
          : "—";
      } else {
        checkoutEl.textContent = `${target.multiplier === 2 ? "D" : "T"}${
          target.score
        }`;
        singleEl.textContent = "—";
      }
    } else {
      // Leave checkout mode
      remainingContainer.classList.remove("checkout-mode");
      targetCard.classList.remove("checkout-mode");
      dartboardEl.classList.remove("checkout-mode");
      remainingEl.classList.remove("checkout-pulse");

      // Show normal target
      targetPanel.style.display = "block";

      // Hide checkout
      checkoutPanel.style.display = "none";

      let prefix = "S";
      if (target.multiplier === 2) prefix = "D";
      else if (target.multiplier === 3) prefix = "T";

      targetEl.textContent = `${prefix}${target.score}`;
    }
  }

  function prepareNextTarget() {
    const dartsRemaining = 3 - darts.length;

    currentTarget = getTarget(remainingScore, dartsRemaining);

    console.log(currentTarget);

    highlightTarget(currentTarget.score, currentTarget.multiplier);
    console.log("prepareNextTarget");
    updateTargetText(currentTarget); // "Target: T20" etc
  }

  function celebrateDoubleOut() {
    return new Promise((resolve) => {
      // First burst
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#ff0", "#f00", "#0f0", "#0ff", "#f0f"],
      });

      // Second burst
      setTimeout(() => {
        confetti({
          particleCount: 100,
          spread: 100,
          origin: { y: 0.6 },
          colors: ["#ff0", "#f00", "#0f0", "#0ff", "#f0f"],
        });

        // ≡ƒÄë Confetti sequence done
        resolve();
      }, 5000);
    });
  }

  function startNewGame() {
    console.log("Starting new game!");
    resetGameUI();
    unlockGameUI();
    prepareNextTarget();
  }

  function buildTurnPayload(actualRemainingScore) {
    let turnResult = "normal";

    if (actualRemainingScore === 0 && darts.some((d) => d.multiplier === 2)) {
      turnResult = "double_out";
    } else if (actualRemainingScore < 0 || actualRemainingScore === 1) {
      turnResult = "bust";
    }
    // Carry forward aim for implied darts
    let lastAimRing = null;
    let lastAimValue = null;

    darts.forEach((d) => {
      if (d.aimed_ring) lastAimRing = d.aimed_ring;
      if (d.aimed_value) lastAimValue = d.aimed_value;

      if (d.value === 0 && d.x == null && d.y == null) {
        d.aimed_ring = lastAimRing;
        d.aimed_value = lastAimValue;
      }
    });
    let startScore = turnStartRemaining;
    let endScore = actualRemainingScore;

    if (turnResult === "bust") {
      endScore = startScore; // 🔥 enforce rule
    }

    return {
      game_id: currentGameId,
      user_id: playerUsers[activePlayer],
      turn_number: turnNumber,
      start_score: turnStartRemaining,
      end_score: actualRemainingScore,
      turn_result: turnResult,
      darts: darts.map((d, i) => ({
        throw_number: i + 1,
        hit_score: d.value ?? 0,
        ring: d.multiplier === 3 ? "T" : d.multiplier === 2 ? "D" : "S",

        segment: d.segment ?? d.value ?? null,
        x: d.x ?? null,
        y: d.y ?? null,
        hit_target: !!d.hitTarget,
        aimed_ring: d.aimed_ring ?? null,
        aimed_value: d.aimed_value ?? null,

        miss_distance: d.miss_distance ?? null,
        miss_angle: d.miss_angle ?? null,

        is_implied: d.isImplied ? 1 : 0,
        throw_type: d.throw_type ?? "normal",
      })),
    };
  }

  function loadDartSessions() {
    fetch("list_dart_sessions.php")
      .then((res) => res.json())
      .then((data) => {
        const select = document.getElementById("sessionSelect");
        select.innerHTML = ""; // clear

        data.sessions.forEach((sess) => {
          const opt = document.createElement("option");
          opt.value = sess.session_id;

          // Display as "Session #ID <name>"
          opt.textContent = `Session #${sess.session_id} ${sess.name}`;

          select.appendChild(opt);
        });

        // Optionally, highlight active session
        if (sessionActive && currentSessionId) {
          for (let i = 0; i < select.options.length; i++) {
            select.options[i].selected =
              select.options[i].value == currentSessionId;
          }
        }
      })
      .catch((err) => console.error("Failed to load sessions", err));
  }

  function startNewSession() {
    fetch("new_dart_session.php", { method: "POST" })
      .then((res) => res.json()) // <-- convert to JSON here
      .then((data) => {
        currentSessionId = data.session_id;
        currentGameId = data.game_id;
        sessionActive = true;

        updateActiveSessionUI();
        loadDartSessions();
      })
      .catch((err) => console.error("Start session failed", err));
  }

  function loadSelectedSession2Player() {
    const select = document.getElementById("sessionSelect");
    if (!select.value) return;

    fetch(`load_dart_session.php?session_id=${select.value}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data || data.error) {
          console.error("Session load failed:", data?.error);
          return;
        }

        currentSessionId = data.session.session_id;
        currentGameId = data.game ? data.game.game_id : null;
        sessionActive = true;
        games = data.games;

        populateGameDropdown(data.games, currentGameId);
        updateSessionDescription(data.session.description);

        clearHistoryTable();
        clearMarkers();
        clearTargetHighlight();
        resetTurnUI();

        currentTurns = data.turns || [];
        if (player2Select) {
          player2Select.disabled = currentTurns.length > 0;
        }
        const turns = currentTurns;

        const complete = isGameComplete(turns);

        if (!complete) {
          prepareNextTarget();

          console.log("AFTER prepareNextTarget:", {
            remainingScore,
            turnStartRemaining,
            activePlayer,
          });
        }

        let winnerPlayer = null;

        if (complete) {
          const winningTurn = turns[turns.length - 1];

          winnerPlayer =
            String(winningTurn.user_id) === String(playerUsers[1]) ? 1 : 2;

          console.log("🏆 Winner restored:", {
            winnerPlayer,
            winnerUserId: winningTurn.user_id,
          });
        }
        // -------------------------
        // Restore player identities
        // -------------------------
        if (turns.length > 0) {
          playerUsers[1] = String(turns[0].user_id);
        }

        if (turns.length > 1) {
          playerUsers[2] = String(turns[1].user_id);
        }

        // Restore Player 2 dropdown + name
        if (playerUsers[2] && player2Select) {
          player2Select.value = playerUsers[2];

          const player2Name =
            player2Select.options[player2Select.selectedIndex].text;

          document.getElementById("player2-name").textContent = player2Name;
        }

        // -------------------------
        // Restore player scores
        // -------------------------
        if (turns.length > 0) {
          const lastTurn = turns[turns.length - 1];

          // Last turn belongs to whoever played last
          const lastPlayer =
            String(lastTurn.user_id) === String(playerUsers[1]) ? 1 : 2;

          playerScores[lastPlayer] =
            lastTurn.turn_result === "bust"
              ? lastTurn.start_score
              : lastTurn.end_score;

          // The previous turn belongs to the other player
          if (turns.length > 1) {
            const previousTurn = turns[turns.length - 2];

            const otherPlayer = lastPlayer === 1 ? 2 : 1;

            playerScores[otherPlayer] =
              previousTurn.turn_result === "bust"
                ? previousTurn.start_score
                : previousTurn.end_score;
          }
        }

        console.log("Players restored:", playerUsers);

        document.getElementById("player1-remaining").textContent =
          playerScores[1];

        document.getElementById("player2-remaining").textContent =
          playerScores[2];

        if (winnerPlayer === 1) {
          document.getElementById("player1-name").textContent += " 🏆";
        }

        if (winnerPlayer === 2) {
          document.getElementById("player2-name").textContent += " 🏆";
        }

        // -------------------------
        // Restore active player
        // -------------------------
        if (turns.length > 0) {
          const lastTurn = turns[turns.length - 1];

          if (String(lastTurn.user_id) === String(playerUsers[1])) {
            activePlayer = 2;
          } else {
            activePlayer = 1;
          }

          turnNumber = lastTurn.turn_number + 1;
        } else {
          activePlayer = 1;
          turnNumber = 1;
        }

        // Restore live turn state
        console.log("BEFORE live-state restore:", {
          activePlayer,
          playerScores,
          remainingScore,
        });

        remainingScore = playerScores[activePlayer];

        console.log("AFTER remainingScore assignment:", {
          activePlayer,
          playerScores,
          remainingScore,
        });

        remainingSpan = document.getElementById(
          `player${activePlayer}-remaining`
        );

        remainingSpan.textContent = remainingScore;

        turnStartRemaining = remainingScore;

        console.log("AFTER turnStartRemaining assignment:", {
          remainingScore,
          turnStartRemaining,
        });

        // Restore active-player UI
        const table = document.getElementById("player-scoreboard");

        if (table) {
          table.classList.remove("player1-active", "player2-active");
          table.classList.add(`player${activePlayer}-active`);
        }

        console.log("Active player restored:", activePlayer);

        if (turns.length > 0) {
          Object.keys(markersByTurn).forEach((k) => delete markersByTurn[k]);

          rebuildMarkersFromThrows(turns);
          console.log("AFTER rebuildMarkersFromThrows:", {
            remainingScore,
            turnStartRemaining,
            activePlayer,
          });
        }

        updateActiveSessionUI();
        console.log("AFTER updateActiveSessionUI:", {
          remainingScore,
          turnStartRemaining,
          activePlayer,
        });

        boardLocked = complete;

        if (complete) {
          lockGameUI();
        } else {
          unlockGameUI();
        }

        console.log("2P Session resumed:", {
          currentGameId,
          currentTurns,
          playerUsers,
          playerScores,
          activePlayer,
          remainingScore,
          turnNumber,
          turnStartRemaining,
        });
      })
      .catch((err) => console.error("Load session failed:", err));
  }

  function loadSelectedSession() {
    const select = document.getElementById("sessionSelect");
    if (!select.value) return;

    fetch(`load_dart_session.php?session_id=${select.value}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data || data.error) {
          console.error("Session load failed:", data?.error);
          return;
        }

        /* -------------------------
           1️⃣ Session + Game identity
        ------------------------- */
        currentSessionId = data.session.session_id;
        currentGameId = data.game ? data.game.game_id : null;
        sessionActive = true;
        games = data.games;

        /* -------------------------
           2️⃣ Populate dropdown
        ------------------------- */
        populateGameDropdown(data.games, currentGameId);
        updateSessionDescription(data.session.description);

        /* -------------------------
           3️⃣ Reset UI
        ------------------------- */
        clearHistoryTable();
        clearMarkers();
        clearTargetHighlight();
        resetTurnUI();

        /* -------------------------
           4️⃣ Load turns
        ------------------------- */
        currentTurns = data.turns || [];
        const turns = currentTurns;

        if (twoPlayerMode && currentTurns.length) {
          currentTurns.forEach((turn) => {
            if (turn.turn_number % 2 === 1) {
              playerUsers[1] = String(turn.user_id);
            } else {
              playerUsers[2] = String(turn.user_id);
            }
          });

          if (playerUsers[2]) {
            player2Select.value = playerUsers[2];

            const player2Name =
              player2Select.options[player2Select.selectedIndex].text;

            document.getElementById("player2-name").textContent = player2Name;
          }

          console.log("Players restored:", playerUsers);
        }
        if (turns.length > 0) {
          populateHistoryTable(turns);

          Object.keys(markersByTurn).forEach((k) => delete markersByTurn[k]);
          rebuildMarkersFromThrows(turns);

          const lastTurn = turns[turns.length - 1];

          remainingScore =
            lastTurn.turn_result === "bust"
              ? lastTurn.start_score
              : lastTurn.end_score;

          turnNumber = lastTurn.turn_number + 1;
        } else {
          // Fresh game
          turnNumber = 1;
          updateVisitDisplay();
          remainingScore = startingScore;
          turnStartRemaining = startingScore;
        }

        const remainingEl = document.getElementById("remaining-score");
        if (remainingEl) remainingEl.textContent = remainingScore;

        /* -------------------------
           5️⃣ Prepare next turn
        ------------------------- */
        prepareNextTarget();
        updateActiveSessionUI();

        /* -------------------------
           🔒 FINAL: Lock/Unlock
        ------------------------- */
        const complete = isGameComplete(turns);

        boardLocked = complete;

        if (complete) {
          lockGameUI();
        } else {
          unlockGameUI();
        }

        console.log("Board locked?", boardLocked);

        console.log("Session resumed:", {
          currentGameId,
          remainingScore,
          turnNumber,
          currentTurns,
          playerUsers,
        });
      })
      .catch((err) => console.error("Load session failed:", err));
  }

  function updateActiveSessionUI() {
    const label = document.getElementById("activeSessionLabel");

    // if (!sessionActive) {
    //   label.textContent = "No active session";
    // } else {
    //   label.textContent = `Active Session #${currentSessionId}`;
    // }
  }

  function saveTurnToDb(payload) {
    console.log("SAVE TURN PLAYER:", {
      activePlayer,
      playerUsers,
      user_id: playerUsers[activePlayer],
    });

    console.log("SAVE TURN Payload JSON:", JSON.stringify(payload, null, 2));

    fetch("save_dart_turn.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.status !== "ok") {
          // console.error("Save failed:", data);
        } else {
          // console.log("Turn saved:", data.turn_id);
        }
      })
      .catch((err) => console.error("Save error:", err));
  }

  function buildThrowsPayload(turnId) {
    return {
      turn_id: turnId,
      throws: currentTurnThrows.map((t, index) => ({
        throw_number: index + 1,
        hit_score: t.score,
        ring: t.ring, // 'S','D','T'
        segment: t.segment, // 1ΓÇô20 or 25
      })),
    };
  }

  function resetGameUI() {
    resetTurn();
    turnNumber = 1;
    remainingScore = startingScore;
    remainingSpan.textContent = remainingScore;

    // clear history
    if (scoreboardBody) {
      const rows = scoreboardBody.querySelectorAll("tr");
      rows.forEach((row) => row.remove());
    }

    clearMarkers();
    clearTargetHighlight();
    boardLocked = false;
  }

  function populateGameDropdown(games, activeGameId) {
    const gameSelect = document.getElementById("gameSelect");
    gameSelect.innerHTML = "";

    games.forEach((game) => {
      const opt = document.createElement("option");
      opt.value = game.game_id;
      opt.textContent = `#${game.game_number}`;

      if (game.game_id === activeGameId) {
        opt.selected = true;
      }

      gameSelect.appendChild(opt);
    });

    gameSelect.disabled = false;
  }

  function populateHistoryTable(turns) {
    console.log("populateHistoryTable called with turns:", turns);
    clearHistoryTable();

    if (!turns || turns.length === 0) return;

    turns.forEach((turn) => addHistoryTurnRow(turn));

    const lastTurn = turns[turns.length - 1];
    const isBust = lastTurn.turn_result === "bust";

    console.log("Last Turn object:", lastTurn);
    console.log("Is bust?", isBust);

    turnNumber = lastTurn.turn_number + 1;

    remainingScore = isBust ? lastTurn.start_score : lastTurn.end_score;

    // Critical: reset turn baseline correctly
    turnStartRemaining = remainingScore;

    const remainingEl = document.getElementById("remaining-score");
    if (remainingEl) remainingEl.textContent = remainingScore;
  }

  function clearHistoryTable() {
    const tbody = document.getElementById("scoreboard-body");
    if (tbody) {
      tbody.innerHTML = "";
    }
  }

  function addHistoryRow(turn) {
    console.group("ADD HISTORY ROW");
    console.log("Full turn object:", turn);
    console.log("Turn darts array:", turn.darts);
    console.groupEnd();

    const tbody = document.getElementById("scoreboard-body");
    if (!tbody) return;

    const tr = document.createElement("tr");

    /* =========================
     NEW: Checkbox column
  ========================= */
    const tdToggle = document.createElement("td");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.classList.add("turn-toggle");
    checkbox.dataset.turnId = turn.turn_id; // ΓåÉ critical
    tdToggle.appendChild(checkbox);
    tr.appendChild(tdToggle);

    /* =========================
     Turn #
  ========================= */
    const tdTurn = document.createElement("td");
    tdTurn.textContent = turn.turn_number;
    tr.appendChild(tdTurn);

    /* =========================
     Dart 1ΓÇô3
  ========================= */
    let turnTotal = 0;
    const isBust = turn.turn_result === "bust";
    for (let i = 0; i < 3; i++) {
      const td = document.createElement("td");
      const dart = turn.darts?.[i];
      console.log("DART OBJECT:", dart);

      if (dart) {
        let dartValue = Number(dart.score) * Number(dart.segment || 1);

        if (dart.throw_type === "ricochet") {
          td.textContent =
            viewMode === "wedge" ? `${dart.ring}${dart.score}` : dartValue;
          td.classList.add("ricochet");
        } else {
          td.textContent =
            viewMode === "wedge" ? `${dart.ring}${dart.score}` : dartValue;

          if (!isBust) {
            turnTotal += dartValue;
          }

          if (dart.hitTarget) {
            td.classList.add("hit-target");

            if (dart.ring === "T") td.classList.add("triple");
            else if (dart.ring === "D") td.classList.add("double");
            else td.classList.add("single");
          }
        }

        if (isBust) td.classList.add("bust-dart");

        if (dart.classes && Array.isArray(dart.classes)) {
          dart.classes.forEach((cls) => td.classList.add(cls));
        }
      } else {
        td.textContent = "-";
      }

      tr.appendChild(td);
    }

    /* =========================
     Turn total
  ========================= */
    const tdTotal = document.createElement("td");
    tdTotal.textContent = isBust ? 0 : turnTotal;
    tr.appendChild(tdTotal);

    /* =========================
     Remaining score
  ========================= */
    const tdScore = document.createElement("td");
    tdScore.textContent = isBust ? turn.start_score : turn.end_score;
    tr.appendChild(tdScore);

    console.log("Adding completed history turn:", turn.turn_number);
console.log("historyNewestFirst:", historyNewestFirst);

    if (historyNewestFirst) {
  tbody.insertBefore(tr, tbody.firstChild);
} else {
  tbody.appendChild(tr);
}

    /* =========================
 Accuracy
========================= */
    console.log("Full turn object:", turn);
    console.log("Turn accuracy:", turn.accuracy);

    const tdAccuracy = document.createElement("td");

    if (turn.accuracy != null) {
      tdAccuracy.textContent = turn.accuracy.toFixed(1);
      applyAccuracyClass(tdAccuracy, turn.accuracy);
    } else {
      tdAccuracy.textContent = "-";
    }

    tr.appendChild(tdAccuracy);
  }

  function updateGameHeader(gameNumber) {
    const el = document.getElementById("currentGameLabel");
    if (el) el.textContent = `${gameNumber}`;
  }

  const gameSelect = document.getElementById("gameSelect");

  if (gameSelect) {
    gameSelect.addEventListener("change", () => {
      const selectedGameId = parseInt(gameSelect.value, 10);

      if (!selectedGameId) return;

      currentGameId = selectedGameId;

      if (twoPlayerMode) {
        loadGameById2Player(currentGameId);
      } else {
        loadGameById(currentGameId);
      }
    });
  }

  function loadGameById(gameId) {
    console.log("🎯 Loading game:", gameId);

    fetch(
      `load_dart_session.php?session_id=${currentSessionId}&game_id=${gameId}`
    )
      .then((res) => res.json())
      .then((data) => {
        games = data.games;

        if (data.status !== "ok") {
          console.error("Load failed", data);
          return;
        }

        currentGameId = data.game.game_id;

        // -------------------------
        // Reset UI first
        // -------------------------
        clearHistoryTable();
        resetGameUI();

        // -------------------------
        // Load turns
        // -------------------------
        currentTurns = data.turns || [];
        console.log("Turns data from server:", currentTurns);

        currentTurns.forEach((turn) => addHistoryRow(turn));
        rebuildMarkersFromThrows(currentTurns);

        const lastTurn = currentTurns[currentTurns.length - 1];

        console.log("Last turn in loadGameById:", lastTurn);
        console.log("Turn result:", lastTurn?.turn_result);
        console.log("Start score:", lastTurn?.start_score);
        console.log("End score:", lastTurn?.end_score);

        // -------------------------
        // Restore score + turn
        // -------------------------
        if (currentTurns.length) {
          const lastTurn = currentTurns[currentTurns.length - 1];

          remainingScore =
            lastTurn.turn_result === "bust"
              ? lastTurn.start_score
              : lastTurn.end_score;
        } else {
          remainingScore = 501;
        }

                turnStartRemaining = remainingScore;
                
        console.log("Remaining BEFORE fix:", remainingScore);
        document.getElementById("remaining-score").textContent = remainingScore;

        console.log("AFTER LOAD - remainingScore:", remainingScore);
        console.log("AFTER LOAD - turnStartRemaining:", turnStartRemaining);

        turnNumber = currentTurns.length
          ? currentTurns[currentTurns.length - 1].turn_number + 1
          : 1;

        prepareNextTarget();
        console.log("LOAD CHECKOUT DEBUG:", {
          gameFinished,
          remainingScore,
          currentTarget,
        });

        // -------------------------
        // 🔒 FINAL: Lock/Unlock
        // -------------------------
        const complete = isGameComplete(currentTurns);

        boardLocked = complete;

        if (complete) {
          lockGameUI();
        } else {
          unlockGameUI();
        }

        console.log("Board locked?", boardLocked);
      })
      .catch((err) => console.error(err));
  }

  function loadGameById2Player(gameId) {
    console.log("🎯 Loading 2-player game:", gameId);

    fetch(
      `load_dart_session.php?session_id=${currentSessionId}&game_id=${gameId}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (!data || data.error || data.status !== "ok") {
          console.error("2P Load failed", data);
          return;
        }

        console.log("🎯 COMPLETE LOADED GAME DATA:", data);

        games = data.games;
        currentGameId = data.game.game_id;

        // -------------------------
        // Reset UI first
        // -------------------------
        clearHistoryTable();
        clearMarkers();
        clearTargetHighlight();
        resetTurnUI();

        // -------------------------
        // Load turns
        // -------------------------
        currentTurns = data.turns || [];
        if (twoPlayerMode && player2Select) {
          player2Select.disabled = currentTurns.length > 0;
        }
        const turns = currentTurns;

        console.log("2P Turns data from server:", turns);

        const lastTurn = turns[turns.length - 1];
        //DO NOT INVOKE CHECKOUT MODE IF THE GAME IS FINISHED.
        gameFinished = lastTurn?.end_score === 0;

        // -------------------------
        // Restore player identities
        // -------------------------
        if (turns.length > 0) {
          turns.forEach((turn) => {
            if (turn.turn_number % 2 === 1) {
              playerUsers[1] = String(turn.user_id);
            } else {
              playerUsers[2] = String(turn.user_id);
            }
          });
        } else {
          // Unstarted game: logged-in user is Player 1
          playerUsers[1] = String(currentUserIdEl.value);
          playerUsers[2] = null;

          const player1User = allUsers.find(
            (user) => String(user.ID) === playerUsers[1]
          );

          document.getElementById("player1-name").textContent = player1User
            ? player1User.username
            : "Player 1";

          document.getElementById("player2-name").textContent = "Player 2";

          if (player2Select) {
            player2Select.value = "";
          }
        }
        // -------------------------
        // Restore Player 2 dropdown + name
        // -------------------------
        if (playerUsers[2] && player2Select) {
          console.log(
            "2P dropdown options:",
            [...player2Select.options].map((o) => ({
              value: o.value,
              text: o.text,
            }))
          );

          console.log("Player 2 ID to restore:", playerUsers[2]);
          player2Select.value = playerUsers[2];
          console.log(
            "2P dropdown options:",
            [...player2Select.options].map((o) => ({
              value: o.value,
              text: o.text,
            }))
          );

          console.log("Player 2 ID to restore:", playerUsers[2]);

          // -------------------------
          // Restore Player names
          // -------------------------
          const player1User = allUsers.find(
            (user) => String(user.ID) === String(playerUsers[1])
          );

          const player2User = allUsers.find(
            (user) => String(user.ID) === String(playerUsers[2])
          );

          if (player1User) {
            document.getElementById("player1-name").textContent =
              player1User.username;
            document.getElementById("player1-checkout").textContent = "—";
          }

          if (player2User) {
            document.getElementById("player2-name").textContent =
              player2User.username;
            document.getElementById("player2-checkout").textContent = "—";
          }
          // -------------------------
          // Restore winner trophy
          // -------------------------
          if (gameFinished && lastTurn) {
            const winnerPlayer =
              String(lastTurn.user_id) === String(playerUsers[1]) ? 1 : 2;

            document.getElementById(`player${winnerPlayer}-name`).textContent +=
              " 🏆";
          }
        }

        // -------------------------
        // Restore player scores
        // -------------------------
        playerScores[1] = 501;
        playerScores[2] = 501;

        if (turns.length > 0) {
          const lastTurn = turns[turns.length - 1];

          const lastPlayer =
            String(lastTurn.user_id) === String(playerUsers[1]) ? 1 : 2;

          playerScores[lastPlayer] =
            lastTurn.turn_result === "bust"
              ? lastTurn.start_score
              : lastTurn.end_score;

          if (turns.length > 1) {
            const previousTurn = turns[turns.length - 2];

            const otherPlayer = lastPlayer === 1 ? 2 : 1;

            playerScores[otherPlayer] =
              previousTurn.turn_result === "bust"
                ? previousTurn.start_score
                : previousTurn.end_score;
          }
        }

        // -------------------------
        // Restore score display
        // -------------------------
        document.getElementById("player1-remaining").textContent =
          playerScores[1];

        document.getElementById("player2-remaining").textContent =
          playerScores[2];

        // -------------------------
        // Restore active player
        // -------------------------
        if (turns.length > 0) {
          const lastTurn = turns[turns.length - 1];

          if (String(lastTurn.user_id) === String(playerUsers[1])) {
            activePlayer = 2;
          } else {
            activePlayer = 1;
          }

          turnNumber = lastTurn.turn_number + 1;
        } else {
          activePlayer = 1;
          turnNumber = 1;
        }
        // -------------------------
        // Restore Player 2 selection state
        // -------------------------
        if (twoPlayerMode && player2Select) {
          player2Select.disabled = turnNumber >= 2;
        }

        // -------------------------
        // Restore live turn state
        // -------------------------
        remainingScore = playerScores[activePlayer];
        turnStartRemaining = remainingScore;

        remainingSpan = document.getElementById(
          `player${activePlayer}-remaining`
        );

        remainingSpan.textContent = remainingScore;

        // -------------------------
        // Restore active-player UI
        // -------------------------
        const table = document.getElementById("player-scoreboard");

        if (table) {
          table.classList.remove("player1-active", "player2-active");

          table.classList.add(`player${activePlayer}-active`);
        }

        // -------------------------
        // Restore markers
        // -------------------------
        rebuildMarkersFromThrows(turns);

        // -------------------------
        // Prepare next target
        // -------------------------
        prepareNextTarget();
        updateActiveSessionUI();

        // -------------------------
        // Lock / unlock
        // -------------------------
        const complete = isGameComplete(turns);

        boardLocked = complete;

        if (complete) {
          lockGameUI();
        } else {
          unlockGameUI();
        }

        console.log("2P Game resumed:", {
          currentGameId,
          currentTurns,
          playerUsers,
          playerScores,
          activePlayer,
          remainingScore,
          turnNumber,
          turnStartRemaining,
          boardLocked,
        });
      })
      .catch((err) => console.error("2P game load failed:", err));
  }

  function createNewGame() {
    fetch("create_new_game.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: currentSessionId,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.status !== "ok") {
          console.error("Game creation failed", data);
          return;
        }

        // Γ£à Normalize response shape
        const newGame = {
          game_id: data.game_id,
          game_number: data.game_number,
        };

        // Γ£à Update globals
        currentGameId = newGame.game_id;
        turnNumber = 1;
        remainingScore = 501;
        gameFinished = false;

        if (twoPlayerMode) {
          playerScores[1] = 501;
          playerScores[2] = 501;
          activePlayer = 1;
          gameFinished = false;
          playerUsers[2] = null;

          remainingSpan = document.getElementById("player1-remaining");
          remainingSpan.textContent = 501;

          document.getElementById("player2-remaining").textContent = 501;
          player2Select.value = "";
          document.getElementById("player2-name").textContent = "Player 2";
        }

        // Γ£à Update dropdown and auto-select
        games.push(newGame);
        populateGameDropdown(games, currentGameId);

        // Γ£à Reset UI
        clearHistoryTable();
        resetGameUI();
        if (twoPlayerMode) {
          document.getElementById("player1-checkout").textContent = "—";
          document.getElementById("player2-checkout").textContent = "—";
        }
        unlockGameUI();
        prepareNextTarget();
        updateGameHeader(newGame.game_number);

        console.log(`≡ƒÄ» New Game #${newGame.game_number} started`);
      })
      .catch((err) => console.error(err));
  }

  async function finishGame(resultType = "finished") {
    // if (gameFinished) return;
    console.log("🏆 WINNER TEST:", {
      activePlayer,
      player1: playerUsers[1],
      player2: playerUsers[2],
    });

    console.log("≡ƒÅü Finishing game");

    gameFinished = true;
    boardLocked = true;

    if (twoPlayerMode) {
      showWinnerModal();
    }

    // ≡ƒÄë Celebration first
    await celebrateDoubleOut();

    // Γ£à Build stats
    const turns = collectAllTurns(); // function to get all turns for currentGame
    const stats = calculateGameStats(turns);

    // ≡ƒôè Then stats
    showGameStatsUnified(currentGameId);

    // ≡ƒöÆ Lock UI
    clearLiveBoard();
    lockGameUI();
    disableGameActions();

    // ≡ƒÆ╛ Persist in background (donΓÇÖt block UX)
    persistFinishedGame(resultType);
  }

  function lockGameUI() {
    ["undo-btn", "btn-ricochet", "btn-set-target", "btn-loss"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = true;
    });

    document.body.classList.add("game-finished");
  }
  function unlockGameUI() {
    ["undo-btn", "btn-ricochet", "btn-set-target", "btn-loss"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = false;
    });
  }

  function disableGameActions() {
    // This is mostly semantic now, but powerful later
    // e.g. prevent keyboard shortcuts, timers, AI, etc.
  }

  function persistFinishedGame(result = "finished") {
    gameFinished = true;
    boardLocked = true;
    lockGameUI();

    fetch("finish_game.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        game_id: currentGameId,
        game_result: result,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.status !== "ok") {
          console.error("Failed to finish game", data);
        }
      })
      .catch((err) => console.error(err));
  }

  async function showGameStatsModal(gameId) {
    if (!gameId) {
      console.error("showGameStatsModal called without gameId");
      return;
    }

    document.getElementById("gameStatsModal").style.display = "block";

    try {
      const res = await fetch(`load_game_stats.php?game_id=${gameId}`);
      const data = await res.json();

      if (data.status !== "ok") {
        console.error("Stats load failed", data);
        return;
      }

      /* =========================
       Flatten turns ΓåÆ darts
    ========================= */
      const darts = data.turns.flatMap((t) =>
        (t.darts || []).map((d) => ({
          ...d,
          turn_end_score: t.end_score,
        }))
      );

      /* =========================
       Counters
    ========================= */
      let aimedT = 0,
        aimedD = 0,
        aimedS = 0;
      let hitT = 0,
        hitD = 0,
        hitS = 0;

      let t20Aimed = 0;
      let s20WhenT20 = 0;
      let totalDarts = 0;
      let gameFinished = false;

      let throwsToFinish = 0;
      let inFinishRange = false;

      /* =========================
       Iterate darts
    ========================= */
      darts.forEach((d) => {
        if (gameFinished) return;
        if (d.ring === "-") return;
        // COUNT THIS DART FIRST
        totalDarts++;
        const aimedRing = d.aimed_ring;
        const aimedValue = d.aimed_value;
        const hitRing = d.ring;
        const hitScore = d.hit_score;

        /* ----- Enter finish range (<161) ----- */
        if (!inFinishRange && d.turn_end_score < 161) {
          inFinishRange = true;
          throwsToFinish = 1; // count THIS dart
        } else if (inFinishRange) {
          throwsToFinish++;
        }

        if (aimedRing === "D") {
          console.log("Double counted:", d);
        }

        /* ----- Aimed vs Hit (exact match only) ----- */
        if (aimedRing === "S") {
          aimedS++;
          if (d.hit_target === 1) hitS++;
        }

        if (aimedRing === "D") {
          aimedD++;
          if (d.hit_target === 1) hitD++;
        }

        if (aimedRing === "T") {
          aimedT++;
          if (d.hit_target === 1) hitT++;
        }
        if (d.hit_target === 1) {
          console.log(
            "HIT:",
            "aimed:",
            d.aimed_ring + d.aimed_value,
            "hit:",
            d.ring + d.segment
          );
        }
        /* ----- S20 when T20 aimed ----- */
        if (aimedRing === "T" && aimedValue === 20 && d.hit_target != 1) {
          t20Aimed++;
          if (d.hit_target !== 1 && hitRing === "S" && hitScore === 20) {
            s20WhenT20++;
          }
        }

        /* ----- Detect game end (double-out) ----- */
        if (d.hit_target === 1 && aimedRing === "D" && d.turn_end_score === 0) {
          gameFinished = true;
        }
      });

      /* =========================
       Helpers
    ========================= */
      const pct = (hit, aimed) =>
        aimed ? ((hit / aimed) * 100).toFixed(1) + "%" : "0%";

      /* =========================
       Populate modal
    ========================= */
      document.getElementById("aimedT").textContent = aimedT;
      document.getElementById("hitsT").textContent = hitT;
      document.getElementById("pctT").textContent = pct(hitT, aimedT);

      document.getElementById("aimedD").textContent = aimedD;
      document.getElementById("hitsD").textContent = hitD;
      document.getElementById("pctD").textContent = pct(hitD, aimedD);

      document.getElementById("aimedS").textContent = aimedS;
      document.getElementById("hitsS").textContent = hitS;
      document.getElementById("pctS").textContent = pct(hitS, aimedS);

      document.getElementById(
        "statS20vsT20"
      ).textContent = `${s20WhenT20} / ${t20Aimed}`;

      document.getElementById("statTotalDarts").textContent = totalDarts;

      document.getElementById("statThrowsToFinish").textContent =
        throwsToFinish > 0 ? throwsToFinish : "ΓÇö";
    } catch (err) {
      console.error("Error loading game stats", err);
    }
  }

  function calculateGameStats(turns) {
    const stats = {
      T: { aimed: 0, hit: 0 },
      D: { aimed: 0, hit: 0 },
      S: { aimed: 0, hit: 0 },
      S20_vs_T20: { aimed: 0, hit: 0 },
      throwsToFinishRange: 0,
    };

    let runningScore = 501;
    let cumulativeThrows = 0;
    let finishRangeReached = false;

    for (let t of turns) {
      for (let d of t.darts) {
        cumulativeThrows++;

        runningScore -= d.score;

        // Count aimed vs hit by ring type
        if (d.ring === "T") {
          stats.T.aimed++;
          if (d.hit_target) stats.T.hit++;
        } else if (d.ring === "D") {
          stats.D.aimed++;
          if (d.hit_target) stats.D.hit++;
        } else if (d.ring === "S") {
          stats.S.aimed++;
          if (d.hit_target) stats.S.hit++;
        }

        // Count S20 when aiming at T20
        if (d.ring === "T" && d.segment === "20") {
          stats.S20_vs_T20.aimed++;
          if (d.hit_target === false && d.segment === "20" && d.ring === "S") {
            stats.S20_vs_T20.hit++;
          }
        }

        // Count throws to reach finish range (<161)
        if (!finishRangeReached && runningScore < 161) {
          stats.throwsToFinishRange = cumulativeThrows;
          finishRangeReached = true;
        }
      }
    }

    // Calculate percentages
    for (let key of ["T", "D", "S"]) {
      stats[key].percent =
        stats[key].aimed > 0
          ? Math.round((stats[key].hit / stats[key].aimed) * 100)
          : 0;
    }

    if (stats.S20_vs_T20.aimed > 0) {
      stats.S20_vs_T20.percent = Math.round(
        (stats.S20_vs_T20.hit / stats.S20_vs_T20.aimed) * 100
      );
    } else {
      stats.S20_vs_T20.percent = 0;
    }

    return stats;
  }

  function collectAllTurns() {
    if (!Array.isArray(currentTurns)) return [];

    return currentTurns.map((turn) => ({
      ...turn,

      darts: (turn.darts || []).map((d) => {
        // -------------------------
        // Normalize HIT data
        // -------------------------
        const value =
          d.value ??
          d.hit_score ??
          (typeof d.segment === "string"
            ? parseInt(d.segment.split("x")[1], 10)
            : null);

        const ring =
          d.ring ??
          (typeof d.segment === "string"
            ? d.segment.startsWith("3")
              ? "T"
              : d.segment.startsWith("2")
              ? "D"
              : "S"
            : null);

        // -------------------------
        // Normalize AIM data
        // -------------------------
        const aimedRing =
          d.aimedRing ??
          (turn.target_multiplier === 3
            ? "T"
            : turn.target_multiplier === 2
            ? "D"
            : turn.target_multiplier === 1
            ? "S"
            : null);

        const aimedValue = d.aimedValue ?? turn.target_value ?? null;

        // -------------------------
        // Normalize hitTarget
        // -------------------------
        const hitTarget =
          typeof d.hitTarget === "boolean"
            ? d.hitTarget
            : typeof d.hit_target === "boolean"
            ? d.hit_target
            : aimedRing && aimedValue
            ? ring === aimedRing && value === aimedValue
            : false;

        return {
          dart: d.dart ?? d.throw_number ?? null,

          // HIT
          value,
          ring,
          multiplier: ring === "T" ? 3 : ring === "D" ? 2 : 1,

          // AIM
          aimedRing,
          aimedValue,

          hitTarget,

          // passthrough
          segment: d.segment,
          x: d.x ?? null,
          y: d.y ?? null,
        };
      }),
    }));
  }

  function resetTurnUI() {
    darts = [];
    dartIndex = 0;
    clearMarkers();
    clearTargetHighlight();
    boardLocked = false;
  }

  function resetTurnState(startScore) {
    turnStartRemaining = startScore;
  }

  function addHistoryTurnRow(turn) {
    addHistoryRow(turn);
  }
  function toggleTurnMarkers(turnId, show) {
    const key = String(turnId);
    const markers = markersByTurn[key];
    if (!markers) return;

    markers.forEach((m) => {
      m.style.display = show ? "block" : "none";
    });
  }

  // NEW VERSION
  // function toggleTurnMarkers(turnId, show) {
  //   if (!markersByTurn[turnId]) return;

  //   markersByTurn[turnId].forEach((marker) => {
  //     marker.style.display = show ? "block" : "none";
  //   });
  // }

  function rebuildMarkersFromThrows(turns) {
    const target = "T20";

    turns.forEach((turn) => {
      const turnId = turn.turn_id;

      turn.darts.forEach((dart) => {
        const dartTarget = dart.aimed_ring + dart.aimed_value;

        if (dartTarget === target) {
          console.log("T20 dart found:", dart);
        }
      });
    });

    turns.forEach((turn) => {
      const turnId = turn.turn_id;

      turn.darts.forEach((dart) => {
        if (dart.x != null && dart.y != null) {
          placeNormalMarker(dart.x, dart.y, turnId); // <-- adds marker to markersByTurn
          // hide marker initially
          const lastMarker =
            markersByTurn[turnId][markersByTurn[turnId].length - 1];
          lastMarker.style.display = "none";
        }
      });
    });
    console.log(
      "markersByTurn keys after rebuild:",
      Object.keys(markersByTurn)
    );
  }

  /**
   * Transfer the current live turn to the history table
   * Copies all dart cells including formatting (classes) and values
   */
  function transferLiveTurnToHistory(turnNumber) {
    const liveRow = document.getElementById(`live-turn-${turnNumber}`);
    if (!liveRow) return;

    const historyTbody = document.getElementById("scoreboard-body");
    if (!historyTbody) return;

    const tr = document.createElement("tr");

    // 1∩╕ÅΓâú Checkbox column
    const tdCheck = document.createElement("td");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.classList.add("turn-toggle");
    checkbox.dataset.turnId = turnNumber;
    checkbox.checked = true;
    tdCheck.appendChild(checkbox);
    tr.appendChild(tdCheck);

    // 2∩╕ÅΓâú Turn number
    const tdTurn = document.createElement("td");
    tdTurn.textContent = turnNumber;
    tr.appendChild(tdTurn);

    // 3∩╕ÅΓâú Dart cells: copy from live row
    const liveDarts = liveRow.querySelectorAll(".dart-cell");
    liveDarts.forEach((liveCell) => {
      const td = document.createElement("td");
      td.textContent = liveCell.textContent;

      // Copy all classes (hit-target, single/double/triple, bust, etc.)
      liveCell.classList.forEach((cls) => td.classList.add(cls));

      tr.appendChild(td);
    });

    // 4∩╕ÅΓâú Turn total
    const tdTotal = document.createElement("td");
    const totalCell = liveRow.querySelector(".turn-total");
    tdTotal.textContent = totalCell ? totalCell.textContent : "";
    tr.appendChild(tdTotal);

    // 5∩╕ÅΓâú Remaining score
    const tdRemaining = document.createElement("td");
    const remainingCell = liveRow.querySelector(".remaining-score");
    tdRemaining.textContent = remainingCell ? remainingCell.textContent : "";
    tr.appendChild(tdRemaining);

    // Γ£à Append to history table
    historyTbody.appendChild(tr);
  }

  function createNormalMarker(x, y) {
    const circle = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle"
    );
    circle.setAttribute("cx", x);
    circle.setAttribute("cy", y);
    circle.setAttribute("r", 8);
    circle.setAttribute("fill", "#8fce00"); // normal = blue
    circle.classList.add("dart-marker");
    return circle;
  }

  function createRicochetMarker(x, y) {
    const circle = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle"
    );
    circle.setAttribute("cx", x);
    circle.setAttribute("cy", y);
    circle.setAttribute("r", 8);
    circle.classList.add("dart-marker");
    circle.setAttribute("fill", "#f08080"); // ricochet = red
    return circle;
  }

  function placeNormalMarker(x, y, turnId) {
    placeMarker(x, y, turnId);
  }

  // ADD REGULAR FUNCTIONS HERE//

  //GAME STATS FUNCTIONS//

  // function compileGameStatsFromDarts(darts) {→ Unused Version
  //   return {
  //     throws: darts.length,
  //     scoringThrows: darts.filter((d) => d.score > 0).length,
  //     ricochets: darts.filter((d) => d.throw_type === "ricochet").length,
  //     targetAttempts: darts.filter((d) => d.aimedRing).length,
  //     targetHits: darts.filter((d) => d.hitTarget).length,
  //   };
  // }

  async function showGameStatsUnified(gameId) {
    console.log("showGameStatsUnified fired", gameId);
    try {
      const darts = await getDartsForGame(gameId);
      console.log(darts);

      const accuracyStats = compileGameStatsFromDarts(darts);
      populateTargetAccuracy(accuracyStats);

      const keyStats = compileKeyStatsFromDarts(darts);
      populateKeyStats(keyStats);

      document.getElementById("gameStatsModal").style.display = "block";
    } catch (err) {
      console.error("Stats error:", err);
    }
  }

  async function getDartsForGame(gameId) {
    const res = await fetch(`load_game_stats.php?game_id=${gameId}`);
    const data = await res.json();

    if (data.status !== "ok") {
      throw new Error("Failed to load game stats");
    }

    const allDarts = data.turns.flatMap((t) =>
      (t.darts || []).map((d) => ({
        // HIT
        ring: d.ring,
        value: d.hit_score,
        hitTarget: d.hit_target === 1,

        // AIM
        aimedRing: d.aimed_ring,
        aimedValue: d.aimed_value,

        // META
        throwType: d.throw_type ?? "normal",
        x: d.x,
        y: d.y,

        // accuracy metrics
        missDistance: d.miss_distance,
        missAngle: d.miss_angle,
      }))
    );

    const target = "T20";

    const filteredDarts = allDarts.filter(
      (d) => d.aimedRing + d.aimedValue === target && d.x != null && d.y != null
    );

    console.log("Filtered darts:", filteredDarts);

    const groupingRadius = calculateGroupingRadius(filteredDarts);

    console.log("Grouping radius:", groupingRadius);

    return allDarts;
  }

  // ---------------------------
  // 1️⃣ Compile Game Stats from Darts
  // ---------------------------
  function compileGameStatsFromDarts(darts) {
    // missDistance is stored in SVG units, which correspond to mm.
    // 170 SVG units = 170 mm = 17 cm.
    const MM_TO_CM = 1 / 10;

    const stats = {
      T: { aimed: 0, hit: 0, missDistances: [] },
      D: { aimed: 0, hit: 0, missDistances: [] },
      S: { aimed: 0, hit: 0, missDistances: [] },
    };

    darts.forEach((d) => {
      if (!d.aimedRing) return;

      const ring = d.aimedRing;
      stats[ring].aimed++;

      let missCm = 0;
      missCm = d.missDistance * MM_TO_CM;

      if (d.hitTarget === true) {
        stats[ring].hit++;
      }

      stats[ring].missDistances.push(missCm);
    });

    return stats;
  }

  // ---------------------------
  // 2️⃣ Populate Modal Accuracy
  // ---------------------------
  function populateTargetAccuracy(stats) {
    const pct = (h, a) => (a ? ((h / a) * 100).toFixed(1) + "%" : "0.0%");
    const avg = (distances) =>
      distances.length
        ? (distances.reduce((sum, d) => sum + d, 0) / distances.length).toFixed(
            1
          )
        : "0.0";

    // ---------- Triple ----------
    document.getElementById("aimedT").textContent = stats.T.aimed;
    document.getElementById("hitsT").textContent = stats.T.hit;
    document.getElementById("pctT").textContent = pct(
      stats.T.hit,
      stats.T.aimed
    );
    document.getElementById("accT").textContent =
      avg(stats.T.missDistances) + " cm";

    // ---------- Double ----------
    document.getElementById("aimedD").textContent = stats.D.aimed;
    document.getElementById("hitsD").textContent = stats.D.hit;
    document.getElementById("pctD").textContent = pct(
      stats.D.hit,
      stats.D.aimed
    );
    document.getElementById("accD").textContent =
      avg(stats.D.missDistances) + " cm";

    // ---------- Single ----------
    document.getElementById("aimedS").textContent = stats.S.aimed;
    document.getElementById("hitsS").textContent = stats.S.hit;
    document.getElementById("pctS").textContent = pct(
      stats.S.hit,
      stats.S.aimed
    );
    document.getElementById("accS").textContent =
      avg(stats.S.missDistances) + " cm";
  }

  function compileKeyStatsFromDarts(darts, startingScore = 501) {
    let remaining = startingScore;

    let totalDarts = 0;
    let totalScore = 0;

    let preFinishDarts = 0;
    let preFinishScore = 0;
    let dartsToFinishRange = null;

    let t20Attempts = 0;
    let t20WedgeHits = 0;

    let groupingDarts = [];

    for (let i = 0; i < darts.length; i++) {
      const d = darts[i];

      if (
        d.aimedRing === "T" &&
        Number(d.aimedValue) === 20 &&
        d.x != null &&
        d.y != null
      ) {
        groupingDarts.push({ x: Number(d.x), y: Number(d.y) });
      }
      // ---------- Compute actual score including multiplier ----------

      const isRicochet = d.throwType === "ricochet";

      let dartScore = 0;
      if (!isRicochet) {
        dartScore = d.value || 0;
        if (d.ring === "T") dartScore *= 3;
        else if (d.ring === "D") dartScore *= 2;
      }

      totalDarts++;
      totalScore += dartScore;

      // ---------- A: 20 while targeting T20 ----------
      if (d.aimedRing === "T" && d.aimedValue === 20) {
        t20Attempts++;
        // Count any hit in 20 wedge (S, D, T)
        if (d.value === 20) t20WedgeHits++;
      }

      const nextRemaining = remaining - dartScore;

      // ---------- B: Darts to reach finish range (<161) ----------
      if (dartsToFinishRange === null && nextRemaining <= 160) {
        dartsToFinishRange = totalDarts;
      }

      // ---------- Pre-finish scoring ----------
      if (remaining > 160) {
        preFinishDarts++;
        preFinishScore += dartScore;
      }

      // ---------- Finish detection ----------
      const isWinningDart = nextRemaining === 0 && d.ring === "D";
      if (isWinningDart) break; // stop immediately

      // ---------- Bust ----------
      const isBust =
        nextRemaining < 0 ||
        nextRemaining === 1 ||
        (nextRemaining === 0 && d.ring !== "D");

      // Only update remaining if no bust
      if (!isBust) {
        remaining = nextRemaining;
      }
      // else remaining stays the same; totalDarts still counts the dart
    }

    // ---------- 3-Dart Averages ----------
    const overall3DA =
      totalDarts > 0 ? ((totalScore / totalDarts) * 3).toFixed(2) : "0.00";

    const preFinish3DA =
      preFinishDarts > 0
        ? ((preFinishScore / preFinishDarts) * 3).toFixed(2)
        : "0.00";

    const groupingRadius =
      groupingDarts.length > 1 ? calculateGroupingRadius(groupingDarts) : null;
    return {
      // Key stats
      t20WedgeHits,
      t20Attempts,
      dartsToFinishRange,
      totalDarts,

      // 3-Dart Averages
      overall3DA,
      preFinish3DA,

      // Accuracy
      groupingRadius,
    };
  }

  function populateKeyStats(stats) {
    document.getElementById(
      "statS20vsT20"
    ).textContent = `${stats.t20WedgeHits} / ${stats.t20Attempts}`;

    document.getElementById("statThrowsToFinish").textContent =
      stats.dartsToFinishRange ?? "-";

    document.getElementById("statTotalDarts").textContent = stats.totalDarts;

    document.getElementById("stat3DAOverall").textContent = stats.overall3DA;

    document.getElementById("stat3DAPreFinish").textContent =
      stats.preFinish3DA;

    document.getElementById("statGroupingRadius").textContent =
      stats.groupingRadius != null
        ? `${stats.groupingRadius.toFixed(1)} mm`
        : "-";
  }

  function clearLiveBoard() {
    dartCells.forEach((cell) => {
      cell.textContent = 0;
      cell.className = ""; // remove any prior styling
    });
  }

  function getTargetCoordinates(ring, value) {
    // bull targets
    if (value == 25) {
      return { x: 0, y: 0 };
    }

    const segmentOrder = [
      20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
    ];

    const index = segmentOrder.indexOf(Number(value));

    // 360 / 20 segments
    const angle = ((index * 18 - 90) * Math.PI) / 180;

    let radius;

    if (ring === "T") radius = 103; // triple ring center
    else if (ring === "D") radius = 166; // double ring center
    else radius = 140; // single ring (approx middle)

    const x = radius * Math.cos(angle);
    const y = radius * Math.sin(angle);

    return { x, y };
  }

  function calculateGroupingRadius(darts) {
    if (!darts.length) return 0;

    // find group center
    const centerX = darts.reduce((sum, d) => sum + d.x, 0) / darts.length;
    const centerY = darts.reduce((sum, d) => sum + d.y, 0) / darts.length;

    // average distance from center
    const avgDistance =
      darts.reduce((sum, d) => {
        const dx = d.x - centerX;
        const dy = d.y - centerY;
        return sum + Math.sqrt(dx * dx + dy * dy);
      }, 0) / darts.length;

    return avgDistance;
  }

  function getMultiplier(target) {
    if (target.startsWith("T")) return 3;
    if (target.startsWith("D")) return 2;

    return 1;
  }

  function applyAccuracyClass(cell, accuracy) {
    if (accuracy <= 2.0) {
      cell.classList.add("accuracy-hot");
    } else if (accuracy <= 3.0) {
      cell.classList.add("accuracy-warm");
    } else if (accuracy <= 4.0) {
      cell.classList.add("accuracy-neutral");
    } else if (accuracy <= 5.0) {
      cell.classList.add("accuracy-cool");
    } else {
      cell.classList.add("accuracy-cold");
    }
  }

  function updateVisitDisplay() {
    const visitEl = document.getElementById("visit-number");
    if (visitEl) {
      visitEl.textContent = `Turn #${turnNumber}`;
    }
  }

  function updateSessionDescription(description) {
    if (!sessionDescriptionInput) return;

    sessionDescriptionInput.value = description || "";
    sessionDescriptionInput.disabled = false;
  }

  function saveSessionDescription() {
    if (!currentSessionId || !sessionDescriptionInput) {
      return;
    }

    const description = sessionDescriptionInput.value.trim();

    fetch("update_session_description.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        session_id: currentSessionId,
        description: description,
      }),
    })
      .then((response) => response.json())
      .then((data) => {
        console.log("Save result:", data);
      })
      .catch((error) => {
        console.error("Save failed:", error);
      });
  }

  function switchPlayer() {
    if (gameFinished) return;
    activePlayer = activePlayer === 1 ? 2 : 1;

    remainingScore = playerScores[activePlayer];

    remainingSpan = document.getElementById(`player${activePlayer}-remaining`);

    remainingSpan.textContent = remainingScore;

    prepareNextTarget();

    console.log("Active player:", activePlayer);
    console.log("Remaining score:", remainingScore);
    console.log("Player scores:", playerScores);

    const table = document.getElementById("player-scoreboard");

    table.classList.remove("player1-active", "player2-active");
    table.classList.add(`player${activePlayer}-active`);
  }

  function testWinnerModal() {
    const winnerUser = allUsers.find(
      (user) => String(user.ID) === String(playerUsers[activePlayer])
    );

    document.getElementById("winner-name").textContent = winnerUser
      ? winnerUser.username
      : "Winner";

    const modal = document.getElementById("winner-modal");

    if (modal) {
      modal.style.display = "flex";
    }
  }

  function showWinnerModal() {
    const winnerUser = allUsers.find(
      (user) => String(user.ID) === String(playerUsers[activePlayer])
    );

    const winnerNameEl = document.getElementById("winner-name");

    if (winnerNameEl) {
      winnerNameEl.textContent = winnerUser ? winnerUser.username : "Winner";
    }

    document.getElementById("winner-modal").style.display = "flex";
  }

  function logPlayerState(label) {
    console.log(`👥 PLAYER STATE — ${label}`, {
      activePlayer,
      playerUsers: { ...playerUsers },
      player1Display: document.getElementById("player1-name")?.textContent,
      player2Display: document.getElementById("player2-name")?.textContent,
      player2Select: player2Select?.value,
    });
  }

  function playSound(sound) {
    if (!soundEnabled) return;

    sound.currentTime = 0;
    sound.play();
  }

  function reverseHistoryTable() {
    const tbody = document.getElementById("scoreboard-body");
    if (!tbody) return;
  
    const rows = Array.from(tbody.children);
  
    rows.reverse().forEach((row) => {
      tbody.appendChild(row);
    });
  }
  
  
  
  

  //ADD NEW FUNCTIONS HERE
  prepareNextTarget();
});
