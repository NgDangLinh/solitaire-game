/**
 * main.js - Tương tác DOM, Kéo thả chuột/cảm ứng, Phím tắt & Hiệu ứng chiến thắng
 */
document.addEventListener('DOMContentLoaded', () => {
    // Khởi tạo các Manager
    const audio = new AudioManager();
    const game = new SolitaireGame(audio);

    // Truy vấn các phần tử DOM
    const scoreVal = document.getElementById('scoreVal');
    const movesVal = document.getElementById('movesVal');
    const timerVal = document.getElementById('timerVal');

    const stockPile = document.getElementById('stockPile');
    const wastePile = document.getElementById('wastePile');
    const foundationHearts = document.getElementById('foundation-hearts');
    const foundationDiamonds = document.getElementById('foundation-diamonds');
    const foundationClubs = document.getElementById('foundation-clubs');
    const foundationSpades = document.getElementById('foundation-spades');
    const tableauRow = document.getElementById('tableauRow');

    const btnNewGame = document.getElementById('btnNewGame');
    const btnUndo = document.getElementById('btnUndo');
    const btnHint = document.getElementById('btnHint');
    const btnAutoFinish = document.getElementById('btnAutoFinish');
    const btnSound = document.getElementById('btnSound');
    const themeSelect = document.getElementById('themeSelect');
    const drawModeSelect = document.getElementById('drawModeSelect');

    const winOverlay = document.getElementById('winOverlay');
    const btnPlayAgain = document.getElementById('btnPlayAgain');
    const winScore = document.getElementById('winScore');
    const winMoves = document.getElementById('winMoves');
    const winTime = document.getElementById('winTime');
    const winCanvas = document.getElementById('winCanvas');

    // Lưu danh sách các ô Foundation theo chất
    const foundationElements = {
        hearts: foundationHearts,
        diamonds: foundationDiamonds,
        clubs: foundationClubs,
        spades: foundationSpades
    };

    // Biến trạng thái kéo thả (Drag and Drop)
    let dragState = null;

    // =========================================================================
    // Hàm Render Giao diện Bàn Chơi
    // =========================================================================
    function renderBoard() {
        // 1. Cập nhật chỉ số HUD
        scoreVal.textContent = game.score;
        movesVal.textContent = game.moves;

        // 2. Render Stock Pile (Chồng bài nọc)
        renderStock();

        // 3. Render Waste Pile (Chồng bài lật)
        renderWaste();

        // 4. Render 4 Ô đích (Foundations)
        renderFoundations();

        // 5. Render 7 Cột Tableau
        renderTableau();

        // 6. Kiểm tra nút Thu bài tự động (Auto-Finish)
        if (game.canAutoFinish()) {
            btnAutoFinish.classList.remove('hidden');
        } else {
            btnAutoFinish.classList.add('hidden');
        }
    }

    // Tạo phần tử DOM quân bài
    function createCardElement(card, sourceInfo) {
        const el = document.createElement('div');
        el.className = `card ${card.isFaceUp ? 'face-up' : 'face-down'} ${card.isFaceUp ? card.color : ''}`;
        el.dataset.cardId = card.id;

        if (sourceInfo) {
            el.dataset.sourceType = sourceInfo.type;
            if (sourceInfo.col !== undefined) el.dataset.sourceCol = sourceInfo.col;
            if (sourceInfo.index !== undefined) el.dataset.sourceIndex = sourceInfo.index;
            if (sourceInfo.suit !== undefined) el.dataset.sourceSuit = sourceInfo.suit;
        }

        if (card.isFaceUp) {
            el.innerHTML = `
                <div class="card-corner top">
                    <span class="card-rank">${card.rankLabel}</span>
                    <span class="card-suit-small">${card.symbol}</span>
                </div>
                <div class="card-center">${card.symbol}</div>
                <div class="card-corner bottom">
                    <span class="card-rank">${card.rankLabel}</span>
                    <span class="card-suit-small">${card.symbol}</span>
                </div>
            `;
            // Gán sự kiện kéo thả & click thông minh
            attachCardEvents(el, sourceInfo, card);
        }

        return el;
    }

    // Render Chồng bài nọc (Stock)
    function renderStock() {
        stockPile.innerHTML = '';
        if (game.stock.length === 0) {
            const ph = document.createElement('div');
            ph.className = 'pile-placeholder';
            ph.textContent = '🔄';
            ph.title = 'Bấm để gom lại bài đã rút';
            stockPile.appendChild(ph);
        } else {
            // Hiển thị lá bài úp
            const topCard = game.stock[game.stock.length - 1];
            const cardEl = createCardElement(topCard);
            stockPile.appendChild(cardEl);
        }
    }

    // Render Chồng bài đã lật (Waste)
    function renderWaste() {
        wastePile.innerHTML = '';
        if (game.waste.length === 0) {
            const ph = document.createElement('div');
            ph.className = 'pile-placeholder';
            wastePile.appendChild(ph);
        } else {
            // Hiển thị tối đa 3 lá gần nhất nếu rút 3 lá để tạo độ xếp lớp đẹp
            const startIndex = Math.max(0, game.waste.length - Math.min(3, game.drawMode));
            for (let i = startIndex; i < game.waste.length; i++) {
                const card = game.waste[i];
                const isTop = (i === game.waste.length - 1);
                const cardEl = createCardElement(card, isTop ? { type: 'waste' } : null);
                
                // Xếp lệch nhẹ nếu rút 3 lá
                const offset = (i - startIndex) * 16;
                cardEl.style.left = `${offset}px`;
                wastePile.appendChild(cardEl);
            }
        }
    }

    // Render 4 Ô đích (Foundations)
    function renderFoundations() {
        const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
        suits.forEach(suit => {
            const pileEl = foundationElements[suit];
            pileEl.innerHTML = '';
            const cards = game.foundations[suit];

            if (cards.length === 0) {
                const sym = document.createElement('span');
                sym.className = `foundation-symbol ${suit === 'hearts' || suit === 'diamonds' ? 'red' : 'black'}`;
                sym.textContent = SolitaireConfig.SUITS[suit.toUpperCase()].symbol;
                pileEl.appendChild(sym);
            } else {
                const topCard = cards[cards.length - 1];
                const cardEl = createCardElement(topCard, { type: 'foundation', suit });
                pileEl.appendChild(cardEl);
            }
        });
    }

    // Render 7 Cột bài Tableau
    function renderTableau() {
        const colElements = tableauRow.querySelectorAll('.tableau-column');
        for (let colIdx = 0; colIdx < 7; colIdx++) {
            const colEl = colElements[colIdx];
            colEl.innerHTML = '';
            const cards = game.tableau[colIdx];

            if (cards.length === 0) {
                const ph = document.createElement('div');
                ph.className = 'pile-placeholder';
                ph.textContent = 'K';
                colEl.appendChild(ph);
            } else {
                let currentTop = 0;
                cards.forEach((card, idx) => {
                    const cardEl = createCardElement(card, { type: 'tableau', col: colIdx, index: idx });
                    cardEl.style.top = `${currentTop}px`;
                    cardEl.style.zIndex = idx + 1;
                    colEl.appendChild(cardEl);

                    // Khoảng cách giữa các lá bài (lá úp ngắn hơn lá ngửa)
                    const isSmallScreen = window.innerWidth <= 768;
                    const overlap = card.isFaceUp 
                        ? (isSmallScreen ? 18 : 28) 
                        : (isSmallScreen ? 12 : 18);
                    currentTop += overlap;
                });
            }
        }
    }

    // =========================================================================
    // Xử lý Sự kiện Kéo Thả (Pointer Events) & Click Thông Minh
    // =========================================================================
    function attachCardEvents(cardEl, sourceInfo, card) {
        if (!sourceInfo) return;

        // Xử lý Click thông minh (1-Click / Double-Click Move)
        let clickTimer = null;
        cardEl.addEventListener('click', (e) => {
            e.stopPropagation();
            // Nếu vừa kéo thả xong thì không kích hoạt click
            if (dragState && dragState.hasMoved) return;

            // Thực hiện di chuyển thông minh tức thì
            game.autoMoveCard(sourceInfo);
            renderBoard();
        });

        // Xử lý bắt đầu kéo bài bằng PointerDown
        cardEl.addEventListener('pointerdown', (e) => {
            // Chỉ nhận chuột trái hoặc cảm ứng
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            e.stopPropagation();

            startDrag(e, cardEl, sourceInfo);
        });
    }

    function startDrag(e, targetEl, sourceInfo) {
        const startX = e.clientX;
        const startY = e.clientY;
        const targetRect = targetEl.getBoundingClientRect();

        // Lấy danh sách phần tử DOM cần kéo theo (nếu kéo 1 dây bài trên Tableau)
        const draggingElements = [];
        if (sourceInfo.type === 'tableau') {
            const colEl = tableauRow.querySelectorAll('.tableau-column')[sourceInfo.col];
            const allCardsInCol = Array.from(colEl.querySelectorAll('.card'));
            for (let i = sourceInfo.index; i < allCardsInCol.length; i++) {
                draggingElements.push(allCardsInCol[i]);
            }
        } else {
            draggingElements.push(targetEl);
        }

        // Tạo container ảo trôi nổi theo chuột
        const dragGhost = document.createElement('div');
        dragGhost.className = 'drag-ghost';
        dragGhost.style.position = 'fixed';
        dragGhost.style.left = `${targetRect.left}px`;
        dragGhost.style.top = `${targetRect.top}px`;
        dragGhost.style.width = `${targetRect.width}px`;
        dragGhost.style.height = `${targetRect.height}px`;
        dragGhost.style.pointerEvents = 'none';
        dragGhost.style.zIndex = '9999';

        const isSmallScreen = window.innerWidth <= 768;
        const overlap = isSmallScreen ? 18 : 28;

        // Sao chép tạo dáng các lá bài đang kéo
        draggingElements.forEach((el, idx) => {
            const clone = el.cloneNode(true);
            clone.classList.add('dragging');
            clone.style.top = `${idx * overlap}px`;
            clone.style.left = '0px';
            dragGhost.appendChild(clone);
            // Ẩn lá bài gốc tạm thời
            el.style.visibility = 'hidden';
        });

        document.body.appendChild(dragGhost);

        dragState = {
            sourceInfo,
            draggingElements,
            dragGhost,
            startX,
            startY,
            originLeft: targetRect.left,
            originTop: targetRect.top,
            hasMoved: false
        };

        const onPointerMove = (moveEvt) => {
            const dx = moveEvt.clientX - dragState.startX;
            const dy = moveEvt.clientY - dragState.startY;

            if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
                dragState.hasMoved = true;
            }

            dragState.dragGhost.style.left = `${dragState.originLeft + dx}px`;
            dragState.dragGhost.style.top = `${dragState.originTop + dy}px`;
        };

        const onPointerUp = (upEvt) => {
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);

            if (dragState.dragGhost) {
                dragState.dragGhost.remove();
            }

            // Hiện lại các lá bài gốc
            dragState.draggingElements.forEach(el => el.style.visibility = 'visible');

            if (dragState.hasMoved) {
                // Kiểm tra đích thả (Drop target)
                handleDrop(upEvt.clientX, upEvt.clientY, dragState.sourceInfo);
            }

            dragState = null;
        };

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
    }

    // Xử lý xác định ô thả hợp lệ khi thả chuột
    function handleDrop(dropX, dropY, sourceInfo) {
        // 1. Kiểm tra thả vào 4 ô Foundation
        const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
        for (const suit of suits) {
            const rect = foundationElements[suit].getBoundingClientRect();
            if (dropX >= rect.left && dropX <= rect.right && dropY >= rect.top && dropY <= rect.bottom) {
                const success = game.executeMove(sourceInfo, { type: 'foundation', suit });
                if (!success && audio) audio.playInvalid();
                renderBoard();
                return;
            }
        }

        // 2. Kiểm tra thả vào 7 Cột Tableau
        const colElements = tableauRow.querySelectorAll('.tableau-column');
        for (let c = 0; c < 7; c++) {
            const rect = colElements[c].getBoundingClientRect();
            // Mở rộng vùng nhận diện xuống phía dưới cột
            if (dropX >= rect.left - 5 && dropX <= rect.right + 5 && dropY >= rect.top && dropY <= rect.bottom + 200) {
                const success = game.executeMove(sourceInfo, { type: 'tableau', col: c });
                if (!success && audio) audio.playInvalid();
                renderBoard();
                return;
            }
        }

        // Thả ra ngoài hoặc không hợp lệ
        if (audio) audio.playInvalid();
        renderBoard();
    }

    // =========================================================================
    // Tự động Hoàn Thành Bài (Auto-Finish)
    // =========================================================================
    function runAutoFinish() {
        btnAutoFinish.disabled = true;
        const interval = setInterval(() => {
            let moved = false;
            // Tìm quân bài nào trong 7 cột có thể đưa lên Foundation
            for (let c = 0; c < 7; c++) {
                const col = game.tableau[c];
                if (col.length > 0) {
                    const topCard = col[col.length - 1];
                    if (game.canMoveToFoundation(topCard, topCard.suit)) {
                        game.executeMove({ type: 'tableau', col: c, index: col.length - 1 }, { type: 'foundation', suit: topCard.suit });
                        moved = true;
                        renderBoard();
                        break;
                    }
                }
            }

            if (!moved || game.isWon) {
                clearInterval(interval);
                btnAutoFinish.disabled = false;
            }
        }, 120);
    }

    // =========================================================================
    // Hiển Thị Gợi Ý Nước Đi (Hint)
    // =========================================================================
    function showHint() {
        const hint = game.getHint();
        if (!hint) {
            alert('Không còn nước đi khả thi! Bạn có thể Hoàn tác (Undo) hoặc bắt đầu Ván mới.');
            return;
        }

        if (hint.action === 'draw_stock') {
            stockPile.classList.add('hint-glow');
            setTimeout(() => stockPile.classList.remove('hint-glow'), 1800);
            return;
        }

        if (hint.card) {
            const cardEl = document.querySelector(`[data-card-id="${hint.card.id}"]`);
            if (cardEl) {
                cardEl.classList.add('hint-glow');
                setTimeout(() => cardEl.classList.remove('hint-glow'), 2000);
            }
        }
    }

    // =========================================================================
    // Hiệu Ứng Chiến Thắng (Windows Classic Card Cascade)
    // =========================================================================
    let cascadeAnimationId = null;
    function startWinAnimation() {
        winScore.textContent = game.score;
        winMoves.textContent = game.moves;
        winTime.textContent = game.formatTime(game.elapsedSeconds);
        winOverlay.classList.remove('hidden');

        // Khởi động Canvas nảy bài
        winCanvas.width = window.innerWidth;
        winCanvas.height = window.innerHeight;
        const ctx = winCanvas.getContext('2d');

        const cardWidth = window.innerWidth <= 768 ? 46 : 82;
        const cardHeight = window.innerWidth <= 768 ? 68 : 118;

        // Lấy toàn bộ 52 lá bài từ 4 Foundation
        const cardsToBounce = [];
        const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
        suits.forEach(suit => {
            const pileRect = foundationElements[suit].getBoundingClientRect();
            game.foundations[suit].forEach(card => {
                cardsToBounce.push({
                    card,
                    x: pileRect.left,
                    y: pileRect.top,
                    vx: (Math.random() - 0.5) * 8 + (Math.random() > 0.5 ? 4 : -4),
                    vy: -(Math.random() * 4 + 2),
                    gravity: 0.45
                });
            });
        });

        let activeIndex = 0;
        let activeBouncers = [];
        const spawnInterval = setInterval(() => {
            if (activeIndex < cardsToBounce.length) {
                activeBouncers.push(cardsToBounce[activeIndex]);
                activeIndex++;
            } else {
                clearInterval(spawnInterval);
            }
        }, 300);

        function animate() {
            for (let i = 0; i < activeBouncers.length; i++) {
                const b = activeBouncers[i];
                b.x += b.vx;
                b.y += b.vy;
                b.vy += b.gravity;

                // Nảy khi chạm đáy màn hình
                if (b.y + cardHeight >= winCanvas.height) {
                    b.y = winCanvas.height - cardHeight;
                    b.vy = -b.vy * 0.82;
                }

                // Vẽ lá bài lên Canvas
                ctx.save();
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#d1d5db';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.roundRect(b.x, b.y, cardWidth, cardHeight, 6);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = b.card.color === 'red' ? '#dc2626' : '#111827';
                ctx.font = `bold ${cardWidth * 0.28}px sans-serif`;
                ctx.fillText(b.card.rankLabel, b.x + 4, b.y + cardHeight * 0.28);
                ctx.font = `${cardWidth * 0.24}px sans-serif`;
                ctx.fillText(b.card.symbol, b.x + 4, b.y + cardHeight * 0.48);
                ctx.restore();
            }

            cascadeAnimationId = requestAnimationFrame(animate);
        }

        animate();
    }

    function stopWinAnimation() {
        if (cascadeAnimationId) {
            cancelAnimationFrame(cascadeAnimationId);
            cascadeAnimationId = null;
        }
        winOverlay.classList.add('hidden');
    }

    // =========================================================================
    // Lắng nghe Sự kiện Nút Bấm & Phím Tắt
    // =========================================================================
    // Rút bài từ Stock
    stockPile.addEventListener('click', () => {
        game.drawFromStock();
        renderBoard();
    });

    // Ván mới
    btnNewGame.addEventListener('click', () => {
        stopWinAnimation();
        game.deal();
        renderBoard();
    });

    btnPlayAgain.addEventListener('click', () => {
        stopWinAnimation();
        game.deal();
        renderBoard();
    });

    // Hoàn tác (Undo)
    btnUndo.addEventListener('click', () => {
        if (game.undo()) {
            renderBoard();
        }
    });

    // Gợi ý (Hint)
    btnHint.addEventListener('click', showHint);

    // Thu bài tự động
    btnAutoFinish.addEventListener('click', runAutoFinish);

    // Bật / Tắt âm thanh
    btnSound.addEventListener('click', () => {
        const isMuted = audio.toggleMute();
        btnSound.textContent = isMuted ? '🔇' : '🔊';
        btnSound.title = isMuted ? 'Bật âm thanh' : 'Tắt âm thanh';
    });
    btnSound.textContent = audio.isMuted ? '🔇' : '🔊';

    // Đổi Theme
    themeSelect.addEventListener('change', (e) => {
        document.body.className = `theme-${e.target.value}`;
    });

    // Chế độ rút 1 hay 3 lá
    drawModeSelect.addEventListener('change', (e) => {
        game.drawMode = parseInt(e.target.value, 10);
        SolitaireConfig.RULES.DRAW_COUNT = game.drawMode;
    });

    // Cập nhật Timer hiển thị
    game.onTimerTick = (timeString) => {
        timerVal.textContent = timeString;
    };

    // Callback khi chiến thắng
    game.onWin = () => {
        startWinAnimation();
    };

    // Phím tắt bàn phím tiện lợi
    window.addEventListener('keydown', (e) => {
        // Ctrl + Z: Undo
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            if (game.undo()) renderBoard();
        } else if (e.key.toLowerCase() === 'h') {
            showHint();
        } else if (e.key.toLowerCase() === 'n') {
            game.deal();
            renderBoard();
        } else if (e.key.toLowerCase() === 'm') {
            const isMuted = audio.toggleMute();
            btnSound.textContent = isMuted ? '🔇' : '🔊';
        }
    });

    // Bắt đầu ván bài đầu tiên
    game.deal();
    renderBoard();
});
