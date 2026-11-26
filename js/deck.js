/**
 * deck.js - Lớp quản lý lá bài (Card) và bộ bài 52 lá (Deck)
 */
class Card {
    /**
     * @param {string} suit - 'hearts' | 'diamonds' | 'clubs' | 'spades'
     * @param {number} rank - Giá trị từ 1 (A) đến 13 (K)
     * @param {boolean} isFaceUp - Trạng thái ngửa (true) hay úp (false)
     */
    constructor(suit, rank, isFaceUp = false) {
        this.suit = suit;
        this.rank = rank;
        this.isFaceUp = isFaceUp;
        this.id = `${suit}_${rank}`; // Định danh duy nhất
    }

    get color() {
        return (this.suit === 'hearts' || this.suit === 'diamonds') ? 'red' : 'black';
    }

    get symbol() {
        switch (this.suit) {
            case 'hearts': return '♥';
            case 'diamonds': return '♦';
            case 'clubs': return '♣';
            case 'spades': return '♠';
            default: return '';
        }
    }

    get rankLabel() {
        const item = SolitaireConfig.RANKS.find(r => r.value === this.rank);
        return item ? item.label : this.rank.toString();
    }

    get name() {
        const rItem = SolitaireConfig.RANKS.find(r => r.value === this.rank);
        const sItem = Object.values(SolitaireConfig.SUITS).find(s => s.id === this.suit);
        return `${rItem ? rItem.name : this.rank} ${sItem ? sItem.name : this.suit}`;
    }

    flip(faceUp = null) {
        this.isFaceUp = faceUp !== null ? faceUp : !this.isFaceUp;
    }

    // Sao chép sâu đối tượng lá bài
    clone() {
        return new Card(this.suit, this.rank, this.isFaceUp);
    }
}

class Deck {
    constructor() {
        this.cards = [];
        this.reset();
    }

    // Khởi tạo 52 lá bài
    reset() {
        this.cards = [];
        const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
        for (const suit of suits) {
            for (let rank = 1; rank <= 13; rank++) {
                this.cards.push(new Card(suit, rank, false));
            }
        }
    }

    // Thuật toán xáo bài Fisher-Yates shuffle chuẩn xác
    shuffle() {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }

    // Rút 1 lá bài trên cùng
    draw() {
        return this.cards.pop() || null;
    }

    get size() {
        return this.cards.length;
    }
}
