/**
 * config.js - Các hằng số, quy tắc và thiết lập giao diện cho Solitaire
 */
const SolitaireConfig = {
    // 4 Chất bài chuẩn
    SUITS: {
        HEARTS: { id: 'hearts', symbol: '♥', color: 'red', name: 'Cơ' },
        DIAMONDS: { id: 'diamonds', symbol: '♦', color: 'red', name: 'Rô' },
        CLUBS: { id: 'clubs', symbol: '♣', color: 'black', name: 'Tép/Chuồn' },
        SPADES: { id: 'spades', symbol: '♠', color: 'black', name: 'Bích' }
    },

    // 13 Bậc bài từ A (1) đến K (13)
    RANKS: [
        { value: 1, label: 'A', name: 'Át' },
        { value: 2, label: '2', name: '2' },
        { value: 3, label: '3', name: '3' },
        { value: 4, label: '4', name: '4' },
        { value: 5, label: '5', name: '5' },
        { value: 6, label: '6', name: '6' },
        { value: 7, label: '7', name: '7' },
        { value: 8, label: '8', name: '8' },
        { value: 9, label: '9', name: '9' },
        { value: 10, label: '10', name: '10' },
        { value: 11, label: 'J', name: 'Bồi (J)' },
        { value: 12, label: 'Q', name: 'Đầm (Q)' },
        { value: 13, label: 'K', name: 'Già (K)' }
    ],

    // Thiết lập luật chơi
    RULES: {
        DRAW_COUNT: 1,          // Số lá rút từ Stock: 1 (dễ) hoặc 3 (thử thách)
        TABLEAU_COLUMNS: 7,     // 7 cột bài
        FOUNDATION_PILES: 4,    // 4 ô đích
        POINTS: {
            WASTE_TO_TABLEAU: 5,
            WASTE_TO_FOUNDATION: 10,
            TABLEAU_TO_FOUNDATION: 10,
            TURN_TABLEAU_CARD_FACE_UP: 5,
            FOUNDATION_TO_TABLEAU: -15, // Phạt khi kéo từ đích xuống lại
            RECYCLE_WASTE_PENALTY: -20  // Phạt nhẹ khi xào lại bài nọc
        }
    },

    // Chủ đề bàn chơi (Themes)
    THEMES: {
        classic: {
            id: 'classic',
            name: 'Bàn Nỉ Xanh Cổ Điển',
            bgGradient: 'radial-gradient(ellipse at center, #1b5e20 0%, #0d3813 100%)',
            feltColor: '#1b5e20',
            cardBack: '#1e3a8a',
            accent: '#facc15'
        },
        dark: {
            id: 'dark',
            name: 'Đêm Huyền Bí (Dark)',
            bgGradient: 'radial-gradient(ellipse at center, #1e293b 0%, #0f172a 100%)',
            feltColor: '#1e293b',
            cardBack: '#be123c',
            accent: '#38bdf8'
        },
        synthwave: {
            id: 'synthwave',
            name: 'Cyberpunk Synthwave',
            bgGradient: 'radial-gradient(ellipse at center, #2e1065 0%, #090014 100%)',
            feltColor: '#2e1065',
            cardBack: '#9333ea',
            accent: '#ec4899'
        }
    }
};
