/**
 * game.js - Bộ não xử lý luật chơi Klondike Solitaire, Quản lý State, Điểm & Undo
 */
class SolitaireGame {
    constructor(audioManager) {
        this.audio = audioManager;
        this.drawMode = SolitaireConfig.RULES.DRAW_COUNT; // 1 hoặc 3
        this.reset();
    }

    reset() {
        this.deck = new Deck();
        this.stock = [];
        this.waste = [];
        this.foundations = {
            hearts: [],
            diamonds: [],
            clubs: [],
            spades: []
        };
        this.tableau = [[], [], [], [], [], [], []];

        this.score = 0;
        this.moves = 0;
        this.history = []; // Ngăn xếp lịch sử nước đi cho Undo
        this.isWon = false;
        this.startTime = null;
        this.elapsedSeconds = 0;
        this.timerInterval = null;
    }

    // Bắt đầu một ván bài mới
    deal() {
        this.stopTimer();
        this.reset();
        this.deck.shuffle();

        // Chia bài cho 7 cột Tableau
        // Cột 0: 1 lá, Cột 1: 2 lá, ..., Cột 6: 7 lá
        for (let col = 0; col < 7; col++) {
            for (let i = 0; i <= col; i++) {
                const card = this.deck.draw();
                // Lá bài trên cùng của mỗi cột được lật ngửa
                card.isFaceUp = (i === col);
                this.tableau[col].push(card);
            }
        }

        // 24 lá bài còn lại đưa vào Chồng bài nọc (Stock)
        while (this.deck.size > 0) {
            const card = this.deck.draw();
            card.isFaceUp = false;
            this.stock.push(card);
        }

        if (this.audio) this.audio.playShuffle();
        this.startTimer();
    }

    // Đồng hồ đếm thời gian
    startTimer() {
        this.startTime = Date.now();
        this.elapsedSeconds = 0;
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            this.elapsedSeconds++;
            if (this.onTimerTick) {
                this.onTimerTick(this.formatTime(this.elapsedSeconds));
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    formatTime(totalSeconds) {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    // Lưu snapshot trạng thái trước khi thực hiện nước đi để Undo
    saveHistoryState() {
        const snapshot = {
            stock: this.stock.map(c => c.clone()),
            waste: this.waste.map(c => c.clone()),
            foundations: {
                hearts: this.foundations.hearts.map(c => c.clone()),
                diamonds: this.foundations.diamonds.map(c => c.clone()),
                clubs: this.foundations.clubs.map(c => c.clone()),
                spades: this.foundations.spades.map(c => c.clone())
            },
            tableau: this.tableau.map(col => col.map(c => c.clone())),
            score: this.score,
            moves: this.moves
        };
        this.history.push(snapshot);
        // Giới hạn lịch sử 100 bước để tối ưu bộ nhớ
        if (this.history.length > 100) {
            this.history.shift();
        }
    }

    // Hoàn tác (Undo) nước đi vừa thực hiện
    undo() {
        if (this.history.length === 0 || this.isWon) return false;

        const prevState = this.history.pop();
        this.stock = prevState.stock;
        this.waste = prevState.waste;
        this.foundations = prevState.foundations;
        this.tableau = prevState.tableau;
        this.score = prevState.score;
        this.moves = prevState.moves;

        if (this.audio) this.audio.playUndo();
        return true;
    }

    // Rút bài từ Stock sang Waste
    drawFromStock() {
        this.saveHistoryState();
        this.moves++;

        // Nếu Stock còn bài: Rút theo chế độ drawMode (1 hoặc 3 lá)
        if (this.stock.length > 0) {
            const count = Math.min(this.drawMode, this.stock.length);
            for (let i = 0; i < count; i++) {
                const card = this.stock.pop();
                card.isFaceUp = true;
                this.waste.push(card);
            }
            if (this.audio) this.audio.playFlip();
            return true;
        }

        // Nếu Stock rỗng: Lấy lại toàn bộ bài từ Waste chuyển về Stock
        if (this.waste.length > 0) {
            while (this.waste.length > 0) {
                const card = this.waste.pop();
                card.isFaceUp = false;
                this.stock.push(card);
            }
            // Trừ điểm phạt nếu xào lại bài nọc (không âm điểm)
            this.score = Math.max(0, this.score + SolitaireConfig.RULES.POINTS.RECYCLE_WASTE_PENALTY);
            if (this.audio) this.audio.playShuffle();
            return true;
        }

        return false;
    }

    // Kiểm tra lá bài có thể đặt lên ô đích Foundation tương ứng không
    canMoveToFoundation(card, targetSuit) {
        if (!card || card.suit !== targetSuit) return false;

        const pile = this.foundations[targetSuit];
        if (pile.length === 0) {
            // Ô đích rỗng: Chỉ nhận lá Át (rank = 1)
            return card.rank === 1;
        } else {
            // Đã có bài: Phải cùng chất và lớn hơn lá trên cùng đúng 1 bậc
            const topCard = pile[pile.length - 1];
            return card.rank === topCard.rank + 1;
        }
    }

    // Kiểm tra lá bài có thể đặt vào cột Tableau không
    canMoveToTableau(card, colIndex) {
        if (!card || colIndex < 0 || colIndex >= 7) return false;

        const col = this.tableau[colIndex];
        if (col.length === 0) {
            // Cột trống: Chỉ nhận lá Già (King - rank = 13)
            return card.rank === 13;
        } else {
            // Cột có bài: Khác màu và nhỏ hơn lá trên cùng đúng 1 bậc
            const topCard = col[col.length - 1];
            return topCard.isFaceUp && (card.color !== topCard.color) && (card.rank === topCard.rank - 1);
        }
    }

    // Thực hiện di chuyển lá bài hoặc cụm bài
    // source: { type: 'waste' | 'tableau' | 'foundation', col?, index?, suit? }
    // target: { type: 'tableau' | 'foundation', col?, suit? }
    executeMove(source, target) {
        let cardsToMove = [];

        // Lấy danh sách quân bài cần di chuyển từ nguồn
        if (source.type === 'waste') {
            if (this.waste.length === 0) return false;
            cardsToMove = [this.waste[this.waste.length - 1]];
        } else if (source.type === 'foundation') {
            const pile = this.foundations[source.suit];
            if (!pile || pile.length === 0) return false;
            cardsToMove = [pile[pile.length - 1]];
        } else if (source.type === 'tableau') {
            const col = this.tableau[source.col];
            if (!col || source.index >= col.length) return false;
            cardsToMove = col.slice(source.index);
        }

        if (cardsToMove.length === 0) return false;
        const leadCard = cardsToMove[0];

        // Kiểm tra tính hợp lệ với đích đến
        if (target.type === 'foundation') {
            // Ô đích chỉ cho phép nhận 1 lá duy nhất
            if (cardsToMove.length > 1) return false;
            if (!this.canMoveToFoundation(leadCard, target.suit)) return false;
        } else if (target.type === 'tableau') {
            if (!this.canMoveToTableau(leadCard, target.col)) return false;
        } else {
            return false;
        }

        // Hợp lệ -> Lưu history để có thể Undo
        this.saveHistoryState();

        // Xóa bài khỏi nguồn
        if (source.type === 'waste') {
            this.waste.pop();
        } else if (source.type === 'foundation') {
            this.foundations[source.suit].pop();
        } else if (source.type === 'tableau') {
            this.tableau[source.col].splice(source.index);
            // Nếu cột còn bài và lá trên cùng đang úp -> Lật ngửa lên và cộng điểm
            const col = this.tableau[source.col];
            if (col.length > 0 && !col[col.length - 1].isFaceUp) {
                col[col.length - 1].isFaceUp = true;
                this.score += SolitaireConfig.RULES.POINTS.TURN_TABLEAU_CARD_FACE_UP;
            }
        }

        // Đưa bài vào đích
        if (target.type === 'foundation') {
            this.foundations[target.suit].push(leadCard);
            this.score += (source.type === 'waste') 
                ? SolitaireConfig.RULES.POINTS.WASTE_TO_FOUNDATION 
                : SolitaireConfig.RULES.POINTS.TABLEAU_TO_FOUNDATION;
            if (this.audio) this.audio.playScore();
        } else if (target.type === 'tableau') {
            for (const c of cardsToMove) {
                this.tableau[target.col].push(c);
            }
            if (source.type === 'waste') {
                this.score += SolitaireConfig.RULES.POINTS.WASTE_TO_TABLEAU;
            } else if (source.type === 'foundation') {
                this.score = Math.max(0, this.score + SolitaireConfig.RULES.POINTS.FOUNDATION_TO_TABLEAU);
            }
            if (this.audio) this.audio.playPlace();
        }

        this.moves++;
        this.checkWinCondition();
        return true;
    }

    // Tự động tìm nước đi thông minh khi click vào 1 lá bài (1-Click / Smart Move)
    autoMoveCard(source) {
        let card = null;
        if (source.type === 'waste' && this.waste.length > 0) {
            card = this.waste[this.waste.length - 1];
        } else if (source.type === 'tableau') {
            const col = this.tableau[source.col];
            if (col && source.index < col.length) {
                card = col[source.index];
            }
        }

        if (!card || !card.isFaceUp) return false;

        // Ưu tiên 1: Đưa lên ô đích Foundation nếu là lá trên cùng
        const isSingleCard = (source.type === 'waste') || (source.type === 'tableau' && source.index === this.tableau[source.col].length - 1);
        if (isSingleCard && this.canMoveToFoundation(card, card.suit)) {
            return this.executeMove(source, { type: 'foundation', suit: card.suit });
        }

        // Ưu tiên 2: Tìm cột Tableau nào có thể nhận dây bài này
        for (let targetCol = 0; targetCol < 7; targetCol++) {
            if (source.type === 'tableau' && source.col === targetCol) continue;
            if (this.canMoveToTableau(card, targetCol)) {
                return this.executeMove(source, { type: 'tableau', col: targetCol });
            }
        }

        if (this.audio) this.audio.playInvalid();
        return false;
    }

    // Kiểm tra điều kiện có thể tự động hoàn thành ván bài (Auto-Finish)
    // Khi Stock và Waste đã hết bài, và mọi lá trong Tableau đều đã được lật ngửa
    canAutoFinish() {
        if (this.stock.length > 0 || this.waste.length > 0) return false;
        for (const col of this.tableau) {
            for (const card of col) {
                if (!card.isFaceUp) return false;
            }
        }
        return !this.isWon;
    }

    // Kiểm tra điều kiện chiến thắng (Cả 4 ô đích đều đủ 13 lá = 52 lá)
    checkWinCondition() {
        const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
        const allCompleted = suits.every(s => this.foundations[s].length === 13);
        if (allCompleted && !this.isWon) {
            this.isWon = true;
            this.stopTimer();
            if (this.audio) this.audio.playVictory();
            if (this.onWin) this.onWin();
        }
        return this.isWon;
    }

    // Tìm gợi ý nước đi khả thi (Hint Engine)
    getHint() {
        // 1. Kiểm tra đưa từ Waste lên Foundation
        if (this.waste.length > 0) {
            const card = this.waste[this.waste.length - 1];
            if (this.canMoveToFoundation(card, card.suit)) {
                return { from: { type: 'waste' }, to: { type: 'foundation', suit: card.suit }, card };
            }
        }

        // 2. Kiểm tra đưa từ Tableau lên Foundation
        for (let c = 0; c < 7; c++) {
            const col = this.tableau[c];
            if (col.length > 0) {
                const card = col[col.length - 1];
                if (card.isFaceUp && this.canMoveToFoundation(card, card.suit)) {
                    return { from: { type: 'tableau', col: c, index: col.length - 1 }, to: { type: 'foundation', suit: card.suit }, card };
                }
            }
        }

        // 3. Kiểm tra di chuyển trong Tableau để lật thêm bài úp
        for (let fromCol = 0; fromCol < 7; fromCol++) {
            const col = this.tableau[fromCol];
            // Tìm lá bài ngửa sâu nhất trong cột
            const firstFaceUpIdx = col.findIndex(cd => cd.isFaceUp);
            if (firstFaceUpIdx !== -1) {
                const card = col[firstFaceUpIdx];
                for (let toCol = 0; toCol < 7; toCol++) {
                    if (fromCol === toCol) continue;
                    // Không chuyển K sang ô trống nếu trước K không có lá bài úp nào (tránh lặp vô nghĩa)
                    if (card.rank === 13 && firstFaceUpIdx === 0 && this.tableau[toCol].length === 0) continue;
                    if (this.canMoveToTableau(card, toCol)) {
                        return { from: { type: 'tableau', col: fromCol, index: firstFaceUpIdx }, to: { type: 'tableau', col: toCol }, card };
                    }
                }
            }
        }

        // 4. Kiểm tra đưa từ Waste vào Tableau
        if (this.waste.length > 0) {
            const card = this.waste[this.waste.length - 1];
            for (let toCol = 0; toCol < 7; toCol++) {
                if (this.canMoveToTableau(card, toCol)) {
                    return { from: { type: 'waste' }, to: { type: 'tableau', col: toCol }, card };
                }
            }
        }

        // 5. Nếu còn bài trong Stock -> Gợi ý rút bài nọc
        if (this.stock.length > 0 || this.waste.length > 0) {
            return { action: 'draw_stock' };
        }

        return null;
    }
}
